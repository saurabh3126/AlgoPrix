import { randomBytes, randomUUID } from 'node:crypto';
import { ServiceError } from './judge0.js';
import { projects, careers, interviews } from './catalog.js';
import { readCourse, readProblems, readCohort, saveContent } from './content.js';
import { ASSIGNABLE_ROLES, createAuthorization } from './authorization.js';
import { programmeCohorts } from './programme-cohorts.js';
import { hashPassword } from './accounts.js';
import { academicRequest } from './academics.js';

const fail = (status, message) => { throw new ServiceError(status, message); };
function text(value, max, required = true) { if (typeof value !== 'string' || value.length > max || (required && !value.trim())) fail(400, `Enter text between ${required ? 1 : 0} and ${max} characters.`); return value.trim(); }
function url(value) { if (!value) return ''; const parsed = new URL(text(value, 2048)); if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) fail(400, 'Use a public HTTP or HTTPS URL without credentials.'); return parsed.href; }
export function createPlatform(store, env = process.env) {
  const c = store.platform;
  const authorization = createAuthorization(env);
  const requirePermission = (user, permission) => { if (!authorization.has(user, permission)) fail(403, 'You do not have permission to perform this action.'); };
  async function limited(userId, key, maximum = 30) { const minute = Math.floor(Date.now() / 60000); if (await store.consumeLimit(`platform:${userId}:${key}:${minute}`, new Date((minute + 1) * 60000)) > maximum) fail(429, 'Too many changes. Please wait a minute.'); }
  async function put(collection, id, fields) { try { await collection.updateOne({ _id: id }, { $set: fields }, { upsert: true }); } catch (error) { if (error.code !== 11000) throw error; await collection.updateOne({ _id: id }, { $set: fields }); } }
  async function activity(userId, key, label, coins = 0, createdAt = new Date()) {
    const id = `${userId}:${key}`;
    try { await c.activity.insertOne({ _id: id, userId, label, coins, createdAt, read: false }); } catch (error) { if (error.code !== 11000) throw error; }
  }
  async function audit(userId, action, target = '', details = {}) {
    await c.auditLogs.insertOne({ _id: randomUUID(), userId, action, target, details, createdAt: new Date() });
  }
  const temporaryPassword = () => `Ax!${randomBytes(14).toString('base64url')}`;
  const cleanPost = post => ({ id: post._id, userId: post.userId, author: post.author, title: post.title, body: post.body, createdAt: post.createdAt });
  return {
    async handle({ path, method, input, identity, query }) {
      if (method !== 'GET' && (!input || typeof input !== 'object' || Array.isArray(input))) fail(400, 'Provide a JSON object.');
      const user = identity?.user;
      if (path === '/catalog' && method === 'GET') return { projects, careers, interviews, mentorConfigured: Boolean(env.MENTOR_GATEWAY_URL && env.MENTOR_GATEWAY_TOKEN), emailConfigured: Boolean(env.EMAIL_GATEWAY_URL && env.EMAIL_GATEWAY_TOKEN) };
      if (path === '/events' && method === 'GET') return { events: await c.events.find({ published: true, startsAt: { $gt: new Date() } }).sort({ startsAt: 1 }).limit(100).toArray() };
      if (path === '/community' && method === 'GET') return { posts: (await c.posts.find({ hidden: { $ne: true } }).sort({ createdAt: -1, _id: -1 }).limit(50).toArray()).map(cleanPost) };
      const postMatch = /^\/community\/([a-f0-9-]{36})$/.exec(path);
      if (postMatch && method === 'GET') { const post = await c.posts.findOne({ _id: postMatch[1], hidden: { $ne: true } }); if (!post) fail(404, 'Discussion not found.'); return { post: cleanPost(post), comments: await c.comments.find({ postId: post._id, hidden: { $ne: true } }, { projection: { author: 1, body: 1, createdAt: 1, userId: 1 } }).sort({ createdAt: 1 }).limit(100).toArray() }; }
      if (!user) fail(401, 'Sign in to continue.');
      const userId = user.id;
      if(path==='/college/demo-dashboard' && method==='GET'){
        const tpoProfile = user.collegeId ? null : await c.tpoProfiles.findOne({ _id: userId });
        const collegeId = user.collegeId || tpoProfile?.collegeId;
        if(authorization.roleFor(user)!=='tpo'||!collegeId)fail(403,'College account required.');
        const rangeDays = query?.get?.('range') === '7d' ? 7 : query?.get?.('range') === '90d' ? 90 : 30;
        const since = new Date(Date.now() - rangeDays * 86400000);
        const [college, users, profiles, sections, events, collegeEnrollments] = await Promise.all([
          c.colleges.findOne({ _id: collegeId }, { projection: { name: 1, code: 1, city: 1, state: 1 } }),
          c.users.find({ collegeId, role: { $in: ['student', 'learner'] }, disabled: { $ne: true } }, { projection: { _id: 1, name: 1, email: 1, registrationNumber: 1, demo: 1, createdAt: 1 } }).toArray(),
          c.studentProfiles.find({ collegeId }).toArray(),
          c.sections.find({ collegeId }).toArray(),
          c.events.find({ published: true, startsAt: { $gt: new Date() } }).sort({ startsAt: 1 }).limit(10).toArray(),
          c.enrollments?.find({ collegeId }).toArray().catch(() => []) ?? []
        ]);
        const userIds = users.map(s => s._id);
        const [allActivity, projectRows, interviewRows, learningByUser, bookmarksByUser] = userIds.length ? await Promise.all([
          c.activity.find({ userId: { $in: userIds } }, { projection: { userId: 1, kind: 1, topic: 1, label: 1, coins: 1, demo: 1, createdAt: 1 } }).sort({ createdAt: 1 }).toArray(),
          c.projectProgress.find({ userId: { $in: userIds } }).toArray(),
          c.interviewSessions.find({ userId: { $in: userIds } }).toArray(),
          Promise.all(userIds.slice(0, 200).map(id => store.getLearningProgress?.(id).catch(() => []) ?? [])),
          Promise.all(userIds.slice(0, 200).map(id => store.getBookmarks?.(id).catch(() => []) ?? []))
        ]) : [[], [], [], [], []];
        const profileMap = new Map(profiles.map(p => [p._id, p]));
        const inRange = allActivity.filter(r => r.createdAt && new Date(r.createdAt) >= since);
        const isSolve = r => r.kind === 'demo-solve' || (r.coins || 0) > 0;
        const solveRows = inRange.filter(isSolve);
        const demoRows = allActivity.filter(r => r.kind === 'demo-solve' && r.demo);
        const studentList = users.map((u, idx) => {
          const prof = profileMap.get(u._id) || {};
          const uAll = allActivity.filter(r => r.userId === u._id);
          const uRange = inRange.filter(r => r.userId === u._id);
          const uSolves = uRange.filter(isSolve);
          const totalSolves = uAll.filter(isSolve).length;
          const lessonsDone = (learningByUser[idx] || []).filter(l => l.completed).length;
          const bookmarks = (bookmarksByUser[idx] || []).length;
          const projectsDone = projectRows.filter(p => p.userId === u._id && (p.completed?.length || 0) > 0).length;
          const interviewsDone = interviewRows.filter(s => s.userId === u._id && s.submitted).length;
          const topicMap = {};
          for (const r of uSolves) { const t = r.topic || 'General'; topicMap[t] = (topicMap[t] || 0) + 1; }
          const topicsList = Object.entries(topicMap).sort((a, b) => b[1] - a[1]);
          const topicBreadth = topicsList.length;
          const practicePts = Math.min(70, Math.round((uSolves.length / 30) * 70));
          const breadthPts = Math.min(20, topicBreadth * 4);
          const milestonePts = Math.min(10, lessonsDone * 2 + projectsDone * 5 + interviewsDone * 5);
          const readiness = Math.min(100, practicePts + breadthPts + milestonePts);
          const lastActiveAt = uRange.length ? uRange[uRange.length - 1].createdAt : (uAll.length ? uAll[uAll.length - 1].createdAt : null);
          const status = readiness >= 70 ? 'Placement Ready' : uRange.length > 0 || lessonsDone > 0 ? 'Active Learner' : 'At Risk';
          return {
            id: u._id,
            name: u.name,
            registrationNumber: u.registrationNumber || prof.enrollmentNumber || 'N/A',
            branch: prof.branch || 'Computer Science',
            section: prof.section || 'A',
            graduationYear: prof.graduationYear || 2027,
            demo: Boolean(u.demo),
            solved: uSolves.length,
            totalSolved: totalSolves,
            lessonsCompleted: lessonsDone,
            bookmarks,
            projectsActive: projectsDone,
            interviewsCompleted: interviewsDone,
            readiness,
            topics: topicMap,
            topTopic: topicsList[0]?.[0] || 'None yet',
            lastActiveAt,
            status
          };
        }).sort((a, b) => b.readiness - a.readiness || b.solved - a.solved || a.name.localeCompare(b.name));

        const topicTotals = {};
        for (const r of solveRows) { const t = r.topic || 'General'; topicTotals[t] = (topicTotals[t] || 0) + 1; }
        const topicsSorted = Object.entries(topicTotals).sort((a, b) => b[1] - a[1]);
        const maxTopicSolves = Math.max(1, topicsSorted[0]?.[1] || 0);
        const skills = topicsSorted.map(([name, count]) => ({
          name,
          count,
          pct: Math.min(100, Math.round((count / maxTopicSolves) * 100)),
          studentsCount: studentList.filter(s => (s.topics[name] || 0) > 0).length
        }));

        const dayMap = {};
        for (const r of solveRows) {
          const day = new Date(r.createdAt).toISOString().slice(0, 10);
          dayMap[day] = (dayMap[day] || 0) + 1;
        }
        const days = Object.entries(dayMap).sort(([a], [b]) => a.localeCompare(b));

        // Build real time-bucket progression series from timestamped rows
        const bucketCount = rangeDays === 7 ? 7 : 4;
        const bucketMs = (rangeDays * 86400000) / bucketCount;
        const buckets = [];
        for (let b = 0; b < bucketCount; b++) {
          const endMs = since.getTime() + (b + 1) * bucketMs;
          const startMs = since.getTime() + b * bucketMs;
          const upTo = solveRows.filter(r => new Date(r.createdAt).getTime() <= endMs);
          const inBucket = solveRows.filter(r => { const t = new Date(r.createdAt).getTime(); return t >= startMs && t <= endMs; });
          const activeInBucket = new Set(inBucket.map(r => r.userId)).size;
          const overallPct = users.length ? Math.min(100, Math.round((upTo.length / Math.max(1, users.length * 18)) * 100)) : 0;
          const readyUpTo = studentList.filter(s => {
            const subSolves = upTo.filter(r => r.userId === s.id).length;
            const subTopics = new Set(upTo.filter(r => r.userId === s.id).map(r => r.topic || 'General')).size;
            const score = Math.min(100, Math.min(70, Math.round((subSolves / 30) * 70)) + Math.min(20, subTopics * 4) + Math.min(10, s.lessonsCompleted * 2));
            return score >= 70;
          }).length;
          const readyPct = users.length ? Math.round((readyUpTo / users.length) * 100) : 0;
          buckets.push({
            label: rangeDays === 7 ? `Day ${b + 1}` : rangeDays === 90 ? `Period ${b + 1}` : `Week ${b + 1}`,
            solves: inBucket.length,
            activeStudents: activeInBucket,
            overallPct,
            readyPct
          });
        }

        const totalStudents = studentList.length;
        const demoStudents = studentList.filter(s => s.demo).length;
        const activeLearners = studentList.filter(s => s.solved > 0 || s.lessonsCompleted > 0).length;
        const placementReady = studentList.filter(s => s.readiness >= 70).length;
        const atRisk = studentList.filter(s => s.status === 'At Risk').length;
        const avgReadiness = totalStudents ? Math.round(studentList.reduce((sum, s) => sum + s.readiness, 0) / totalStudents) : 0;

        // Branch breakdown computed from studentProfiles
        const branchGroups = new Map();
        for (const s of studentList) {
          const key = `${s.branch} · Sec ${s.section}`;
          if (!branchGroups.has(key)) branchGroups.set(key, []);
          branchGroups.get(key).push(s);
        }
        const branches = [...branchGroups.entries()].map(([name, group]) => ({
          name,
          students: group.length,
          readyPct: Math.round(group.reduce((a, x) => a + x.readiness, 0) / group.length),
          totalSolves: group.reduce((a, x) => a + x.solved, 0)
        }));

        const cohorts = await Promise.all(Object.values(programmeCohorts).map(async cohort => {
          const current = (await readCohort(store, cohort.id).catch(() => null)) || { ...cohort, active: true };
          const modules = Array.isArray(current.modules) ? current.modules : [];
          return {
            id: current.id,
            name: current.name || current.title || current.id,
            description: current.description || '',
            active: current.active !== false,
            unitCount: modules.length,
            questionCount: modules.reduce((sum, unit) => sum + (unit.problemIds?.length || 0), 0),
            assignedCount: collegeEnrollments.filter(row => row.courseId === current.id).length,
            units: modules.map(unit => ({
              id: unit.id,
              title: unit.title,
              questionCount: unit.problemIds?.length || 0
            }))
          };
        }));

        return {
          demo: true,
          range: rangeDays === 7 ? '7d' : rangeDays === 90 ? '90d' : '30d',
          college: college ? { id: college._id, name: college.name, code: college.code, city: college.city || '', state: college.state || '' } : { id: collegeId, name: 'AlgoPrix Demo College', code: 'MOCKUNI' },
          summary: {
            totalStudents,
            demoStudents,
            activeLearners,
            placementReady,
            atRisk,
            avgReadiness,
            totalSolves: solveRows.length,
            totalLessonsCompleted: studentList.reduce((a, s) => a + s.lessonsCompleted, 0),
            activeRatePct: totalStudents ? Math.round((activeLearners / totalStudents) * 1000) / 10 : 0,
            atRiskPct: totalStudents ? Math.round((atRisk / totalStudents) * 1000) / 10 : 0,
            sectionsCount: sections.length
          },
          students: studentList,
          topics: topicsSorted,
          skills,
          days,
          buckets,
          branches,
          cohorts,
          careers: careers.map(track => ({
            id: track.id,
            title: track.title,
            description: track.description,
            minReadiness: track.id.includes('systems') ? 75 : track.id.includes('backend') ? 70 : 60,
            eligibleCount: studentList.filter(s => s.readiness >= (track.id.includes('systems') ? 75 : track.id.includes('backend') ? 70 : 60)).length
          })),
          events: events.map(ev => ({ id: ev._id, title: ev.title, description: ev.description, startsAt: ev.startsAt, url: ev.url || '' })),
          demoRowsCount: demoRows.length
        };
      }
      if (method !== 'GET') await limited(userId, 'writes');
      if (path.startsWith('/academics')) return academicRequest({ c, store, authorization, user, path, method, input });
      if (path === '/me' && method === 'GET') {
        const summary = query?.get?.('summary') === '1';
        const [learningRows, activityRowsRaw, profile, projectsDone, careerDone, registrations, sessions] = await Promise.all([
          store.getLearningProgress(userId),
          c.activity.find({ userId }).sort({ createdAt: -1 }).limit(1000).toArray(),
          summary ? null : c.profiles.findOne({ _id: userId }),
          summary ? [] : c.projectProgress.find({ userId }).toArray(),
          summary ? [] : c.careerProgress.find({ userId }).toArray(),
          summary ? [] : c.registrations.find({ userId }).toArray(),
          summary ? [] : c.interviewSessions.find({ userId }).sort({ createdAt: -1 }).limit(20).toArray()
        ]);
        const seenIds = new Set(activityRowsRaw.map(row => row._id));
        const missing = learningRows.filter(row => row.completed && !seenIds.has(`${userId}:lesson:${row.lessonId}`)).map(row => ({ _id: `${userId}:lesson:${row.lessonId}`, userId, label: 'Completed a learning lesson', coins: 10, createdAt: row.updatedAt || new Date(), read: false }));
        if (missing.length) {
          try { await c.activity.insertMany(missing, { ordered: false }); } catch (error) { if (!(error.writeErrors || [error]).every(e => e.code === 11000)) throw error; }
        }
        const activityRows = missing.length ? [...missing, ...activityRowsRaw].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 1000) : activityRowsRaw;
        const coins = activityRows.length < 1000 ? activityRows.reduce((sum, row) => sum + (row.coins || 0), 0) : ((await c.activity.aggregate([{ $match: { userId } }, { $group: { _id: null, coins: { $sum: '$coins' } } }]).toArray())[0]?.coins || 0);
        const dates = new Set(activityRows.map(row => row.createdAt.toISOString().slice(0, 10)));
        let day = new Date(); let streak = 0;
        if (!dates.has(day.toISOString().slice(0, 10))) day.setUTCDate(day.getUTCDate() - 1);
        while (dates.has(day.toISOString().slice(0, 10))) { streak++; day.setUTCDate(day.getUTCDate() - 1); }
        const permissions = authorization.permissionsFor(user);
        return { user: { ...user, role: authorization.roleFor(user), permissions }, admin: authorization.hasAnyManagement(user), permissions, profile: profile || {}, projects: projectsDone, career: careerDone, registrations, sessions, notifications: activityRows.slice(0, 30), coins, streak, streakTimezone: 'UTC', lastActivityAt: activityRows[0]?.createdAt || null, streakActiveToday: dates.has(new Date().toISOString().slice(0, 10)), badges: activityRows.some(row => row.coins > 0) ? ['First steps'] : [] };
      }
      if (path === '/profile' && method === 'PUT') { const name = text(input.name, 80), bio = text(input.bio ?? '', 500, false), goal = text(input.goal ?? '', 250, false); await c.users.updateOne({ _id: userId }, { $set: { name } }); await put(c.profiles, userId, { bio, goal }); return { ok: true }; }
      if (path === '/notifications/read' && method === 'POST') { await c.activity.updateMany({ userId, read: false }, { $set: { read: true } }); return { ok: true }; }
      const projectMatch = /^\/projects\/([a-z-]+)$/.exec(path);
      if (projectMatch && method === 'PUT') {
        const project = projects.find(item => item.id === projectMatch[1]); if (!project) fail(404, 'Project not found.');
        if (!Array.isArray(input.completed) || input.completed.length > project.milestones.length || input.completed.some(index => !Number.isInteger(index) || index < 0 || index >= project.milestones.length)) fail(400, 'Invalid milestones.');
        const completed = [...new Set(input.completed)]; let repository;
        try { repository = url(input.repository); } catch { fail(400, 'Enter a valid repository URL.'); }
        await put(c.projectProgress, `${userId}:${project.id}`, { userId, projectId: project.id, completed, repository, notes: text(input.notes ?? '', 2000, false), updatedAt: new Date() });
        if (completed.length === project.milestones.length) await activity(userId, `project:${project.id}`, `Completed ${project.title}`, 50);
        return { ok: true };
      }
      const careerMatch = /^\/career\/([a-z-]+)$/.exec(path);
      if (careerMatch && method === 'PUT') { const guide = careers.find(item => item.id === careerMatch[1]); if (!guide) fail(404, 'Guide not found.'); if (!Array.isArray(input.completed) || input.completed.length > guide.checklist.length || input.completed.some(index => !Number.isInteger(index) || index < 0 || index >= guide.checklist.length)) fail(400, 'Invalid checklist.'); await put(c.careerProgress, `${userId}:${guide.id}`, { userId, guideId: guide.id, completed: [...new Set(input.completed)] }); return { ok: true }; }
      if (path === '/community' && method === 'POST') { await limited(userId, 'posts', 3); const post = { _id: randomUUID(), userId, author: user.name, title: text(input.title, 120), body: text(input.body, 5000), createdAt: new Date(), hidden: false }; await c.posts.insertOne(post); return { id: post._id }; }
      if (postMatch && method === 'DELETE') { const post = await c.posts.findOne({ _id: postMatch[1] }); if (!post || (post.userId !== userId && !authorization.has(user, 'moderation.manage'))) fail(404, 'Discussion not found.'); await c.posts.updateOne({ _id: post._id }, { $set: { hidden: true } }); return { ok: true }; }
      const commentMatch = /^\/community\/([a-f0-9-]{36})\/comments$/.exec(path);
      if (commentMatch && method === 'POST') { await limited(userId, 'comments', 8); if (!await c.posts.findOne({ _id: commentMatch[1], hidden: { $ne: true } })) fail(404, 'Discussion not found.'); await c.comments.insertOne({ _id: randomUUID(), postId: commentMatch[1], userId, author: user.name, body: text(input.body, 2000), createdAt: new Date() }); return { ok: true }; }
      const commentDelete = /^\/comments\/([a-f0-9-]{36})$/.exec(path);
      if (commentDelete && method === 'DELETE') { const comment = await c.comments.findOne({ _id: commentDelete[1] }); if (!comment || (comment.userId !== userId && !authorization.has(user, 'moderation.manage'))) fail(404, 'Comment not found.'); await c.comments.updateOne({ _id: comment._id }, { $set: { hidden: true } }); return { ok: true }; }
      if (path === '/reports' && method === 'POST') { if (!['post', 'comment'].includes(input.kind)) fail(400, 'Invalid report type.'); const target = text(input.target, 36); if (!await (input.kind === 'post' ? c.posts : c.comments).findOne({ _id: target, hidden: { $ne: true } })) fail(404, 'Content not found.'); await put(c.reports, `${userId}:${input.kind}:${target}`, { userId, kind: input.kind, target, reason: text(input.reason, 500), createdAt: new Date(), resolved: false }); return { ok: true }; }
      const registration = /^\/events\/([a-f0-9-]{36})\/registration$/.exec(path);
      if (registration && method === 'PUT') { if (typeof input.registered !== 'boolean') fail(400, 'registered must be a boolean.'); if (!input.registered) { await c.registrations.deleteOne({ _id: `${userId}:${registration[1]}` }); return { ok: true }; } const event = await c.events.findOne({ _id: registration[1], published: true, startsAt: { $gt: new Date() } }); if (!event) fail(404, 'Upcoming event not found.'); const id = `${userId}:${event._id}`; if (input.registered) { await put(c.registrations, id, { userId, eventId: event._id, title: event.title, startsAt: event.startsAt }); await activity(userId, `event:${event._id}`, `Registered for ${event.title}`); } else await c.registrations.deleteOne({ _id: id }); return { ok: true }; }
      if (path === '/interviews' && method === 'POST') { const template = interviews.find(item => item.id === input.templateId); if (!template) fail(400, 'Unknown interview.'); await limited(userId, 'interviews', 2); const session = { _id: randomUUID(), userId, templateId: template.id, createdAt: new Date(), deadline: new Date(Date.now() + template.minutes * 60000), answers: template.prompts.map(() => ''), submitted: false }; await c.interviewSessions.insertOne(session); return session; }
      const interviewMatch = /^\/interviews\/([a-f0-9-]{36})$/.exec(path);
      if (interviewMatch && method === 'PUT') { const session = await c.interviewSessions.findOne({ _id: interviewMatch[1], userId }); if (!session) fail(404, 'Session not found.'); if (session.submitted) fail(409, 'This session is already finished.'); if (!Array.isArray(input.answers) || input.answers.length !== session.answers.length || typeof input.finish !== 'boolean') fail(400, 'Invalid answers.'); const answers = input.answers.map(answer => text(answer, 5000, false)); const result = await c.interviewSessions.updateOne({ _id: session._id, userId, submitted: false }, { $set: { answers, submitted: input.finish, updatedAt: new Date(), overtime: Date.now() > session.deadline.getTime() } }); if (!result.modifiedCount && input.finish) fail(409, 'Session already finished.'); if (input.finish) await activity(userId, `interview:${session._id}`, 'Finished an interview practice session'); return { ok: true }; }
      if (path === '/mentor' && method === 'GET') return { messages: await c.messages.find({ userId }, { projection: { question: 1, answer: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(20).toArray(), configured: Boolean(env.MENTOR_GATEWAY_URL && env.MENTOR_GATEWAY_TOKEN) };
      if (path === '/mentor' && method === 'POST') { if (!env.MENTOR_GATEWAY_URL || !env.MENTOR_GATEWAY_TOKEN) fail(503, 'AI Mentor needs a configured provider. No AI request was sent.'); const question = text(input.question, 3000); await limited(userId, 'mentor', 3); const date = new Date().toISOString().slice(0, 10); if (await store.consumeLimit(`mentor-daily:${userId}:${date}`, new Date(Date.now() + 172800000)) > 20) fail(429, 'Daily mentor limit reached.'); if (await store.consumeLimit(`mentor-global:${date}`, new Date(Date.now() + 172800000)) > 1000) fail(429, 'The site mentor quota is reached for today.'); let endpoint; try { endpoint = new URL(env.MENTOR_GATEWAY_URL); } catch { fail(503, 'Mentor configuration is invalid.'); } if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) fail(503, 'Mentor requires a trusted HTTPS endpoint.'); let answer;
        try { const response = await fetch(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.MENTOR_GATEWAY_TOKEN}` }, body: JSON.stringify({ question, instruction: 'Act as a DSA tutor. Give hints and explanations. Do not claim code was executed.' }) }); if (!response.ok) throw new Error('provider'); const reader = response.body.getReader(); let size = 0; const chunks = []; while (true) { const { done, value } = await reader.read(); if (done) break; size += value.length; if (size > 64000) { await reader.cancel(); throw new Error('size'); } chunks.push(value); } const data = JSON.parse(Buffer.concat(chunks).toString('utf8')); answer = text(data.answer, 20000); } catch { fail(502, 'Mentor provider is unavailable. Try again later.'); }
        await c.messages.insertOne({ _id: randomUUID(), userId, question, answer, createdAt: new Date() }); return { answer };
      }
      if (path.startsWith('/tpo')) {
        if(path==='/tpo/students'&&method==='POST') fail(403,'Student accounts are now created by Admin through the college section dashboard.');
        requirePermission(user, 'students.college.manage');
        const tpoProfile = await c.tpoProfiles.findOne({ _id: userId }); if (!tpoProfile?.collegeId) fail(403, 'TPO account is not assigned to a college.');
        const college = await c.colleges.findOne({ _id: tpoProfile.collegeId, active: { $ne: false } }); if (!college) fail(403, 'College access is inactive.');
        if (path === '/tpo/students' && method === 'GET') { const profiles = await c.studentProfiles.find({ collegeId: college._id }).toArray(); const ids = profiles.map(row => row._id); const users = ids.length ? await c.users.find({ _id: { $in: ids } }, { projection: { passwordHash: 0 } }).toArray() : []; return { college: { id: college._id, name: college.name, code: college.code }, students: users.map(row => ({ ...row, profile: profiles.find(profile => profile._id === row._id) })) }; }
        if (path === '/tpo/students' && method === 'POST') { const registrationNumber = text(input.registrationNumber, 50).toUpperCase(); if (!/^[A-Z0-9._\/-]+$/.test(registrationNumber)) fail(400, 'Registration number may use letters, numbers, dots, slashes, underscores, and hyphens.'); const loginKey = `${college.code}:${registrationNumber}`, password = temporaryPassword(), studentId = randomUUID(); const email = `${college.code.toLowerCase()}.${registrationNumber.toLowerCase().replace(/[^a-z0-9]+/g,'.')}@students.algonix.local`; const student = { _id: studentId, name: text(input.name, 80), email, loginKey, collegeId: college._id, registrationNumber, passwordHash: await hashPassword(password), role: 'student', mustChangePassword: true, emailVerified: false, createdAt: new Date(), createdBy: userId }; try { await c.users.insertOne(student); } catch (error) { if (error.code === 11000) fail(409, 'That registration number already has an account in this college.'); throw error; } const graduationYear=Number(input.graduationYear),academicYear=Number(input.academicYear); if(!Number.isInteger(graduationYear)||graduationYear<2020||graduationYear>2100||!Number.isInteger(academicYear)||academicYear<1||academicYear>8){await c.users.deleteOne({_id:studentId});fail(400,'Enter valid academic and graduation years.');} await c.studentProfiles.insertOne({ _id: studentId, collegeId: college._id, enrollmentNumber: registrationNumber, branch: text(input.branch,80), section:text(input.section??'',30,false), graduationYear, academicYear, createdAt:new Date(),createdBy:userId }); await audit(userId,'student.credentials_created',studentId,{collegeId:college._id,registrationNumber}); return { student: { id:studentId,name:student.name,registrationNumber }, credentials: { collegeCode:college.code, registrationNumber, temporaryPassword:password } }; }
        fail(404, 'Not found.');
      }
      if (path.startsWith('/admin')) {
        if (!authorization.hasAnyManagement(user)) fail(403, 'Management access required.');
        if (path === '/admin/dashboard' && method === 'GET') {
          requirePermission(user, 'analytics.manage');
          const [users, colleges, profiles, tpoProfiles, enrollments] = await Promise.all([
            c.users.find({}, { projection: { name: 1, email: 1, role: 1, disabled: 1, emailVerified: 1, createdAt: 1 } }).sort({ createdAt: -1 }).limit(5000).toArray(),
            c.colleges.find({}).sort({ name: 1 }).limit(1000).toArray(), c.studentProfiles.find({}).limit(5000).toArray(), c.tpoProfiles.find({}).limit(1000).toArray(), c.enrollments.find({}).limit(20000).toArray()
          ]);
          const profileById = new Map(profiles.map(row => [row._id, row]));
          const enrollmentsByStudent = new Map();
          for (const row of enrollments) { const list = enrollmentsByStudent.get(row.studentId) || []; list.push(row); enrollmentsByStudent.set(row.studentId, list); }
          const students = users.filter(row => ['student', 'learner', undefined].includes(row.role)).map(row => ({ ...row, role: 'student', profile: profileById.get(row._id) || {}, enrollments: enrollmentsByStudent.get(row._id) || [] }));
          const tpos = users.filter(row => row.role === 'tpo').map(row => ({ ...row, profile: tpoProfiles.find(profile => profile._id === row._id) || {} }));
          const collegeRows = colleges.map(college => ({ ...college, studentCount: students.filter(student => student.profile.collegeId === college._id).length, tpoCount: tpos.filter(tpo => tpo.profile.collegeId === college._id).length, enrollmentCount: enrollments.filter(row => row.collegeId === college._id).length }));
          const courses = await Promise.all(Object.values(programmeCohorts).map(async cohort => { const current = await readCohort(store, cohort.id); return { id: current.id, name: current.name || current.title || current.id, description: current.description, eligibility: current.eligibility, active: current.active !== false, unitCount: current.modules.length, questionCount: current.modules.reduce((sum, unit) => sum + unit.problemIds.length, 0), enrollmentCount: enrollments.filter(row => row.courseId === current.id).length }; }));
          return { colleges: collegeRows, students, tpos, courses, unassignedStudents: students.filter(student => !student.profile.collegeId).length };
        }
        if (path === '/admin/colleges' && method === 'POST') {
          requirePermission(user, 'colleges.manage'); const code = text(input.code, 16).toUpperCase(); if (!/^[A-Z0-9-]{2,16}$/.test(code)) fail(400, 'College code must use 2–16 letters, numbers, or hyphens.');
          const college = { _id: randomUUID(), name: text(input.name, 160), code, city: text(input.city ?? '', 80, false), state: text(input.state ?? '', 80, false), active: true, createdAt: new Date(), createdBy: userId };
          try { await c.colleges.insertOne(college); } catch (error) { if (error.code === 11000) fail(409, 'That college code already exists.'); throw error; }
          const tpoEmail=text(input.tpoEmail,254).toLowerCase(); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tpoEmail)){await c.colleges.deleteOne({_id:college._id});fail(400,'Enter a valid TPO email address.');} const password=temporaryPassword(),tpoId=randomUUID(); const tpo={_id:tpoId,name:text(input.tpoName,80),email:tpoEmail,passwordHash:await hashPassword(password),role:'tpo',collegeId:college._id,mustChangePassword:true,emailVerified:false,createdAt:new Date(),createdBy:userId}; try{await c.users.insertOne(tpo);await c.tpoProfiles.insertOne({_id:tpoId,collegeId:college._id,designation:text(input.tpoDesignation??'Training and Placement Officer',100),createdAt:new Date(),createdBy:userId});}catch(error){await c.colleges.deleteOne({_id:college._id});await c.users.deleteOne({_id:tpoId});if(error.code===11000)fail(409,'That TPO email already has an account.');throw error;} await audit(userId, 'college.created', college._id, { name: college.name, code, tpoId }); return { college, tpo:{id:tpoId,name:tpo.name,email:tpo.email},credentials:{email:tpo.email,temporaryPassword:password} };
        }
        const collegeMatch = /^\/admin\/colleges\/([a-f0-9-]{36})$/.exec(path);
        if (collegeMatch && method === 'PUT') { requirePermission(user, 'colleges.manage'); const current = await c.colleges.findOne({ _id: collegeMatch[1] }); if (!current) fail(404, 'College not found.'); const fields = { name: text(input.name ?? current.name, 160), city: text(input.city ?? current.city ?? '', 80, false), state: text(input.state ?? current.state ?? '', 80, false), active: input.active === undefined ? current.active !== false : Boolean(input.active), updatedAt: new Date(), updatedBy: userId }; await c.colleges.updateOne({ _id: current._id }, { $set: fields }); await audit(userId, 'college.updated', current._id, { active: fields.active }); return { ok: true }; }
        const studentMatch = /^\/admin\/students\/([a-f0-9-]{36})$/.exec(path);
        if (studentMatch && method === 'PUT') { requirePermission(user, 'users.manage'); const target = await c.users.findOne({ _id: studentMatch[1] }); if (!target || !['student', 'learner', undefined].includes(target.role)) fail(404, 'Student account not found.'); const college = await c.colleges.findOne({ _id: text(input.collegeId, 36), active: { $ne: false } }); if (!college) fail(400, 'Choose an active college.'); const graduationYear = Number(input.graduationYear), academicYear = Number(input.academicYear); if (!Number.isInteger(graduationYear) || graduationYear < 2020 || graduationYear > 2100 || !Number.isInteger(academicYear) || academicYear < 1 || academicYear > 8) fail(400, 'Enter a valid graduation year and academic year.'); const profile = { _id: target._id, collegeId: college._id, enrollmentNumber: text(input.enrollmentNumber, 50), branch: text(input.branch, 80), section: text(input.section ?? '', 30, false), graduationYear, academicYear, updatedAt: new Date(), updatedBy: userId }; await c.studentProfiles.updateOne({ _id: target._id }, { $set: profile }, { upsert: true }); await audit(userId, 'student.profile_updated', target._id, { collegeId: college._id }); return { ok: true }; }
        if (path === '/admin/enrollments' && method === 'POST') { requirePermission(user, 'cohorts.manage'); const student = await c.users.findOne({ _id: text(input.studentId, 36) }); const profile = student && await c.studentProfiles.findOne({ _id: student._id }); if (!student || !profile) fail(400, 'Complete the student’s college profile first.'); if (!Object.hasOwn(programmeCohorts, input.courseId)) fail(400, 'Choose a valid course.'); const id = `${student._id}:${input.courseId}`; await c.enrollments.updateOne({ _id: id }, { $set: { studentId: student._id, collegeId: profile.collegeId, courseId: input.courseId, status: 'active', assignedBy: userId, assignedAt: new Date() } }, { upsert: true }); await audit(userId, 'student.enrolled', student._id, { courseId: input.courseId }); return { ok: true }; }
        const courseMatch = /^\/admin\/courses\/([a-z][a-z0-9-]{0,79})$/.exec(path);
        if (courseMatch && method === 'PUT') { requirePermission(user, 'cohorts.manage'); if (!Object.hasOwn(programmeCohorts, courseMatch[1])) fail(404, 'Course not found.'); const value = { name: text(input.name, 120), description: text(input.description, 1500), eligibility: text(input.eligibility ?? '', 1000, false), active: input.active !== false, updatedAt: new Date(), updatedBy: userId }; await c.courseOverrides.updateOne({ _id: courseMatch[1] }, { $set: value }, { upsert: true }); await audit(userId, 'course.updated', courseMatch[1], { active: value.active }); return { ok: true }; }
        if (path === '/admin/users' && method === 'GET') { requirePermission(user, 'users.manage'); return { roles: ASSIGNABLE_ROLES, canAssignRoles: authorization.has(user, 'roles.assign'), users: await c.users.find({}, { projection: { name: 1, email: 1, role: 1, disabled: 1, createdAt: 1, emailVerified: 1 } }).sort({ createdAt: -1 }).limit(100).toArray() }; }
        const userDetailsMatch = /^\/admin\/users\/([a-f0-9-]{36})$/.exec(path);
        if (userDetailsMatch && method === 'PUT') { requirePermission(user, 'users.manage'); const target = await c.users.findOne({ _id: userDetailsMatch[1] }); if (!target) fail(404, 'Account not found.'); if (authorization.isOwner(target)) fail(400, 'The bootstrap administrator is protected.'); const email = text(input.email, 254).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, 'Enter a valid email address.'); const changedEmail = email !== target.email; try { await c.users.updateOne({ _id: target._id }, { $set: { name: text(input.name, 80), email, ...(changedEmail ? { emailVerified: false } : {}), updatedAt: new Date(), updatedBy: userId } }); } catch (error) { if (error.code === 11000) fail(409, 'That email address is already registered.'); throw error; } if (changedEmail) await c.sessions.deleteMany({ userId: target._id }); await audit(userId, 'user.details_updated', target._id, { emailChanged: changedEmail }); return { ok: true }; }
        if (path === '/admin/users' && method === 'PUT') {
          requirePermission(user, 'users.manage');
          if (typeof input.id !== 'string' || typeof input.disabled !== 'boolean') fail(400, 'Invalid account update.');
          if (input.id === userId) fail(400, 'You cannot disable your own account.');
          const target = await c.users.findOne({ _id: input.id });
          if (!target) fail(404, 'Account not found.');
          if (authorization.isOwner(target)) fail(400, 'The bootstrap administrator is protected by server configuration.');
          const result = await c.users.updateOne({ _id: input.id }, { $set: { disabled: input.disabled } });
          if (input.disabled) await c.sessions.deleteMany({ userId: input.id });
          await audit(userId, input.disabled ? 'user.disabled' : 'user.enabled', input.id);
          return { ok: true };
        }
        if (path === '/admin/users/role' && method === 'PUT') { requirePermission(user, 'roles.assign'); if (typeof input.id !== 'string' || !ASSIGNABLE_ROLES.includes(input.role)) fail(400, 'Choose a valid role.'); if (input.id === userId || authorization.isOwner({ id: input.id })) fail(400, 'You cannot change this administrator role.'); const result = await c.users.updateOne({ _id: input.id }, { $set: { role: input.role, roleUpdatedAt: new Date(), roleUpdatedBy: userId } }); if (!result.matchedCount) fail(404, 'Account not found.'); await c.sessions.deleteMany({ userId: input.id }); await audit(userId, 'user.role_changed', input.id, { role: input.role }); return { ok: true, role: input.role }; }
        if (path === '/admin/content' && method === 'GET') { requirePermission(user, 'content.manage'); return { course: await readCourse(store), problems: await readProblems(store) }; }
        if (path === '/admin/content' && method === 'PUT') { requirePermission(user, 'content.manage'); const saved = await saveContent(store, input.kind, input.value); await audit(userId, 'content.published', input.kind); return saved; }
        if (path === '/admin' && method === 'GET') {
          requirePermission(user, 'analytics.manage');
          const [totalUsers, activeUsers, students, tpos, admins, reports, events, auditRows] = await Promise.all([
            c.users.countDocuments({}), c.users.countDocuments({ disabled: { $ne: true } }),
            c.users.countDocuments({ role: { $in: ['student', 'learner'] } }), c.users.countDocuments({ role: 'tpo' }), c.users.countDocuments({ role: 'admin' }),
            c.reports.find({ resolved: false }).sort({ createdAt: -1 }).limit(100).toArray(),
            c.events.find({}).sort({ startsAt: -1 }).limit(100).toArray(),
            c.auditLogs.find({}).sort({ createdAt: -1 }).limit(20).toArray()
          ]);
          return { permissions: authorization.permissionsFor(user), metrics: { totalUsers, activeUsers, students, tpos, admins, openReports: reports.length, events: events.length }, reports, events, auditLogs: auditRows };
        }
        if (path === '/admin/events' && method === 'POST') { requirePermission(user, 'events.manage'); const startsAt = new Date(input.startsAt); if (!Number.isFinite(startsAt.getTime()) || startsAt < new Date()) fail(400, 'Choose a future event date.'); let location; try { location = url(input.url); } catch { fail(400, 'Invalid event link.'); } const event = { _id: randomUUID(), title: text(input.title, 120), description: text(input.description, 2000), startsAt, url: location, published: true, createdBy: userId }; await c.events.insertOne(event); await audit(userId, 'event.published', event._id, { title: event.title }); return { id: event._id }; }
        const eventId = /^\/admin\/events\/([a-f0-9-]{36})$/.exec(path);
        if (eventId && method === 'PUT') { requirePermission(user, 'events.manage'); const current = await c.events.findOne({ _id: eventId[1] }); if (!current) fail(404, 'Event not found.'); const startsAt = new Date(input.startsAt); if (!Number.isFinite(startsAt.getTime())) fail(400, 'Choose a valid event date.'); let location; try { location = url(input.url); } catch { fail(400, 'Invalid event link.'); } const fields = { title: text(input.title, 120), description: text(input.description, 2000), startsAt, url: location, published: input.published !== false, updatedAt: new Date(), updatedBy: userId }; await c.events.updateOne({ _id: current._id }, { $set: fields }); await audit(userId, 'event.updated', current._id, { title: fields.title }); return { ok: true }; }
        if (eventId && method === 'DELETE') { requirePermission(user, 'events.manage'); const result = await c.events.updateOne({ _id: eventId[1] }, { $set: { published: false } }); if (!result.matchedCount) fail(404, 'Event not found.'); return { ok: true }; }
        if (path === '/admin/reports' && method === 'PUT') { requirePermission(user, 'moderation.manage'); const report = await c.reports.findOne({ _id: text(input.id, 150) }); if (!report) fail(404, 'Report not found.'); if (typeof input.hide !== 'boolean') fail(400, 'Invalid moderation decision.'); if (input.hide) await (report.kind === 'post' ? c.posts : c.comments).updateOne({ _id: report.target }, { $set: { hidden: true } }); await c.reports.updateOne({ _id: report._id }, { $set: { resolved: true, resolvedBy: userId } }); return { ok: true }; }
      }
      fail(404, 'Not found.');
    }
  };
}
