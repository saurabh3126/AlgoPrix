import { createApp } from './app.js';
import { connectDatabase } from './database.js';
import { createAccounts } from './accounts.js';
import { validateConfig } from './config.js';
import { createJudge0 } from './judge0.js';
import { createRuns, startRunWorker } from './runs.js';
import { createLearning } from './learning.js';
import { createPractice } from './practice.js';
import { createPlatform } from './platform.js';
import { createSecurity } from './security.js';
import { readCourse, readProblems, readCohort } from './content.js';
const { host, port, secure } = validateConfig(process.env);
let database;
try { database = await connectDatabase(); }
catch { console.error('MongoDB connection or index setup failed. Check MONGO_URI, database access and connectivity.'); process.exit(1); }
const judge = createJudge0();
const runService = database ? createRuns(database, judge) : null;
const stopWorker = runService ? startRunWorker(runService, () => console.error('Compiler result refresh failed; database readiness should be checked.')) : async () => {};
const server = createApp({ judge, accounts: database ? createAccounts(database, { secure, adminUserIds: process.env.ADMIN_USER_IDS, allowSignup: process.env.ALLOW_PUBLIC_SIGNUP === 'true' }) : null, runService, learning: database ? createLearning(database) : null, practice: database ? createPractice(database) : null, platform: database ? createPlatform(database) : null, security: database ? createSecurity(database) : null, content: { course: () => readCourse(database), problems: () => readProblems(database), cohort: id => readCohort(database, id) } });
server.requestTimeout = 15000;
server.headersTimeout = 10000;
server.on('error', async error => { console.error(`Server could not start (${error.code || 'unknown error'}).`); await stopWorker(); await database?.close(); process.exit(1); });
server.listen(port, host, () => console.log(`AlgoPrix: http://${host}:${port} · Accounts: ${database ? 'enabled' : 'not configured'}`));
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => { server.close(async () => { await stopWorker(); await database?.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(1), 15000).unref(); });
