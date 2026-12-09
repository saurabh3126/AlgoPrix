import { MongoClient } from 'mongodb';

export async function connectDatabase(env = process.env) {
  if (!env.MONGO_URI) return null;
  const client = new MongoClient(env.MONGO_URI, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000, socketTimeoutMS: 10000, maxPoolSize: 10 });
  try {
    await client.connect();
    const db = client.db(env.MONGO_DB || 'algonixnew');
    const users = db.collection('users'), sessions = db.collection('sessions'), limits = db.collection('authLimits'), runs = db.collection('compilerRuns');
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      users.createIndex({ loginKey: 1 }, { unique: true, sparse: true }),
      sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      sessions.createIndex({ userId: 1 }),
      limits.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      runs.createIndex({ userId: 1, idempotencyKey: 1 }, { unique: true }),
      runs.createIndex({ userId: 1, createdAt: -1, _id: -1 }),
      runs.createIndex({ state: 1, nextPollAt: 1, createdAt: 1 }),
      runs.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
    ]);
    const learning = db.collection('learningProgress');
    await learning.createIndex({ userId: 1, lessonId: 1 }, { unique: true });
    const bookmarks = db.collection('problemBookmarks');
    await bookmarks.createIndex({ userId: 1, problemId: 1 }, { unique: true });
    const solved = db.collection('problemProgress');
    await solved.createIndex({ userId: 1, problemId: 1 }, { unique: true });
    const platform = Object.fromEntries(['profiles', 'studentProfiles', 'tpoProfiles', 'colleges', 'courseOverrides', 'enrollments', 'projectProgress', 'careerProgress', 'posts', 'comments', 'reports', 'events', 'registrations', 'interviewSessions', 'activity', 'messages', 'auditLogs'].map(name => [name, db.collection(name)]));
    platform.users = users;
    for (const name of ['sections', 'teacherProfiles', 'classCoverage']) platform[name] = db.collection(name);
    await platform.sections.createIndex({ collegeId: 1, department: 1, batch: 1, name: 1 }, { unique: true });
    await platform.classCoverage.createIndex({ sectionId: 1, courseId: 1, topic: 1, date: 1 }, { unique: true });
    platform.sessions = sessions;
    platform.securityTokens = db.collection('securityTokens');
    platform.content = db.collection('content');
    await platform.securityTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await Promise.all([
      ...['projectProgress', 'careerProgress', 'registrations', 'interviewSessions', 'activity', 'messages'].map(name => platform[name].createIndex({ userId: 1, createdAt: -1 })),
      platform.posts.createIndex({ hidden: 1, createdAt: -1 }),
      platform.comments.createIndex({ postId: 1, createdAt: 1 }),
      platform.events.createIndex({ published: 1, startsAt: 1 }),
      platform.auditLogs.createIndex({ createdAt: -1 }),
      platform.colleges.createIndex({ code: 1 }, { unique: true }),
      platform.studentProfiles.createIndex({ collegeId: 1, graduationYear: 1, branch: 1 }),
      platform.tpoProfiles.createIndex({ collegeId: 1 }),
      platform.enrollments.createIndex({ studentId: 1, courseId: 1 }, { unique: true }),
      platform.enrollments.createIndex({ collegeId: 1, courseId: 1 })
    ]);
    return {
      platform,
      async deleteAccountData(userId) {
        for (const collection of [sessions, runs, learning, bookmarks, solved, ...Object.entries(platform).filter(([key]) => !['users', 'profiles', 'sessions', 'events'].includes(key)).map(([, value]) => value)]) await collection.deleteMany({ userId });
        await platform.profiles.deleteOne({ _id: userId });
        await users.deleteOne({ _id: userId, disabled: true });
      },
      getBookmarks: userId => bookmarks.find({ userId }, { projection: { problemId: 1 } }).toArray(),
      async saveBookmark(userId, problemId, saved) {
        const filter = { userId, problemId };
        if (!saved) { await bookmarks.deleteOne(filter); return; }
        try { await bookmarks.updateOne(filter, { $setOnInsert: { createdAt: new Date() } }, { upsert: true }); }
        catch (error) { if (error.code !== 11000) throw error; }
      },
      getSolvedProblems: userId => solved.find({ userId, solved: true }, { projection: { problemId: 1, updatedAt: 1 } }).toArray(),
      async saveSolvedProblem(userId, problemId, isSolved) {
        const filter = { userId, problemId }, update = { $set: { solved: isSolved, updatedAt: new Date() } };
        try { await solved.updateOne(filter, update, { upsert: true }); }
        catch (error) { if (error.code !== 11000) throw error; await solved.updateOne(filter, update); }
      },
      getLearningProgress: userId => learning.find({ userId }, { projection: { lessonId: 1, completed: 1, updatedAt: 1 } }).toArray(),
      async saveLearningProgress(userId, lessonId, completed) {
        const filter = { userId, lessonId }, update = { $set: { completed, updatedAt: new Date() } };
        try { await learning.updateOne(filter, update, { upsert: true }); }
        catch (error) { if (error.code !== 11000) throw error; await learning.updateOne(filter, update); }
      },
      createUser: user => users.insertOne(user),
      findUserByEmail: email => users.findOne({ email }),
      findUserByLoginKey: loginKey => users.findOne({ loginKey }),
      findUserByRegistrationNumber: registrationNumber => users.findOne({ registrationNumber }),
      getUser: id => users.findOne({ _id: id, disabled: { $ne: true } }),
      createSession: session => sessions.insertOne(session),
      getSession: id => sessions.findOne({ _id: id }),
      deleteSession: id => sessions.deleteOne({ _id: id }),
      findRunByKey: (userId, idempotencyKey) => runs.findOne({ userId, idempotencyKey }),
      insertRun: run => runs.insertOne(run),
      getRun: (id, userId) => runs.findOne({ _id: id, userId }),
      updateRun: (id, userId, fields) => runs.updateOne({ _id: id, userId }, { $set: fields }),
      markUnconfirmed: (id, userId, result) => runs.updateOne({ _id: id, userId, state: 'submitting', providerToken: { $exists: false } }, { $set: { state: 'submission_unknown', result } }),
      findPendingRuns(now, limit) {
        return runs.find({
          expiresAt: { $gt: now }, createdAt: { $gte: new Date(now.getTime() - 600000) },
          $and: [
            { $or: [{ state: { $in: ['queued', 'running'] } }, { state: 'submitting', createdAt: { $lt: new Date(now.getTime() - 60000) } }] },
            { $or: [{ nextPollAt: { $exists: false } }, { nextPollAt: { $lte: now } }] },
            { $or: [{ pollUntil: { $exists: false } }, { pollUntil: { $lte: now } }] }
          ]
        }, { projection: { _id: 1, userId: 1 } }).sort({ nextPollAt: 1, createdAt: 1 }).limit(limit).toArray();
      },
      listRuns(userId, { limit, cursor, now }) {
        const filter = { userId, expiresAt: { $gt: now } };
        if (cursor) filter.$or = [{ createdAt: { $lt: cursor.date } }, { createdAt: cursor.date, _id: { $lt: cursor.id } }];
        return runs.find(filter, { projection: { source: 0, stdin: 0, providerToken: 0, requestHash: 0, idempotencyKey: 0, 'result.stdout': 0, 'result.stderr': 0, 'result.compileOutput': 0 } }).sort({ createdAt: -1, _id: -1 }).limit(limit).toArray();
      },
      claimRunPoll(id, userId, pollLease, now, leaseUntil) {
        return runs.findOneAndUpdate({ _id: id, userId, state: { $in: ['queued', 'running'] }, $and: [{ $or: [{ pollUntil: { $exists: false } }, { pollUntil: { $lte: now } }] }, { $or: [{ nextPollAt: { $exists: false } }, { nextPollAt: { $lte: now } }] }] }, { $set: { pollLease, pollUntil: leaseUntil } }, { returnDocument: 'after' });
      },
      finishRunPoll(id, userId, pollLease, fields) {
        return runs.updateOne({ _id: id, userId, pollLease }, { $set: fields, $unset: { pollLease: '', pollUntil: '' } });
      },
      async consumeLimit(id, expiresAt) {
        const update = { $inc: { count: 1 }, $setOnInsert: { expiresAt } };
        try { return (await limits.findOneAndUpdate({ _id: id }, update, { upsert: true, returnDocument: 'after' })).count; }
        catch (e) {
          // Two first requests can race on an upsert; retry against the winner.
          if (e.code !== 11000) throw e;
          return (await limits.findOneAndUpdate({ _id: id }, { $inc: { count: 1 } }, { returnDocument: 'after' })).count;
        }
      },
      ping: () => db.command({ ping: 1 }),
      close: () => client.close()
    };
  } catch (e) { await client.close(); throw e; }
}
