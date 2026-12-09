import { createApp } from '../server/app.js';
import { connectDatabase } from '../server/database.js';
import { createAccounts } from '../server/accounts.js';
import { createJudge0 } from '../server/judge0.js';
import { createRuns } from '../server/runs.js';
import { createLearning } from '../server/learning.js';
import { createPractice } from '../server/practice.js';
import { createPlatform } from '../server/platform.js';
import { createSecurity } from '../server/security.js';
import { readCourse, readProblems, readCohort } from '../server/content.js';

let serverPromise;

/**
 * Lazily connects to MongoDB and builds the HTTP request handler once per warm serverless instance.
 */
async function getServer() {
  if (!serverPromise) {
    serverPromise = (async () => {
      const database = await connectDatabase(process.env);
      const secure = Boolean(
        process.env.APP_ORIGIN?.startsWith('https:') ||
        process.env.NODE_ENV === 'production' ||
        (process.env.VERCEL === '1' && process.env.VERCEL_ENV !== 'development')
      );
      const judge = createJudge0(process.env);
      const runService = database ? createRuns(database, judge) : null;
      return createApp({
        env: process.env,
        judge,
        accounts: database
          ? createAccounts(database, {
              secure,
              adminUserIds: process.env.ADMIN_USER_IDS,
              allowSignup: process.env.ALLOW_PUBLIC_SIGNUP === 'true'
            })
          : null,
        runService,
        learning: database ? createLearning(database) : null,
        practice: database ? createPractice(database) : null,
        platform: database ? createPlatform(database) : null,
        security: database ? createSecurity(database) : null,
        content: {
          course: () => readCourse(database),
          problems: () => readProblems(database),
          cohort: id => readCohort(database, id)
        }
      });
    })().catch(error => {
      serverPromise = null;
      throw error;
    });
  }
  return serverPromise;
}

/**
 * Vercel Serverless Function entrypoint forwarding all web and API routes into createApp.
 */
export default async function handler(req, res) {
  let server;
  try {
    server = await getServer();
  } catch (error) {
    console.error('Serverless initialization failed:', error?.message || error);
    res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ error: 'Database or service startup failed. Check MONGO_URI and Atlas network access.' }));
    return;
  }
  await new Promise(resolve => {
    res.once('finish', resolve);
    res.once('close', resolve);
    server.emit('request', req, res);
  });
}
