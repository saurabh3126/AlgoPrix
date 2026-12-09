import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Disposable MongoDB process. Never imports or reads the project's .env file.
const mongo = await MongoMemoryServer.create({ binary: { downloadDir: fileURLToPath(new URL('../node_modules/.cache/mongodb-binaries/', import.meta.url)) }, instance: { ip: '127.0.0.1' } });
try {
  const child = spawn(process.execPath, ['--test'], { stdio: 'inherit', env: { ...process.env, TEST_MONGO_URI: mongo.getUri() } });
  const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('exit', resolve); });
  process.exitCode = code ?? 1;
} finally { await mongo.stop(); }
