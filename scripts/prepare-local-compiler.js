import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

try {
  const version = execFileSync('docker', ['info', '--format', '{{.OSType}} {{.CgroupVersion}}'], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  if (version !== 'linux 1') throw new Error('incompatible');
  execFileSync('docker', ['compose', 'version'], { timeout: 10000, stdio: 'ignore' });
} catch {
  console.error('A running Linux Docker daemon with cgroup v1 and Compose is required. WSL/Docker Desktop with cgroup v2 is not a verified Judge0 host. Use a compatible dedicated Linux VM if necessary.');
  process.exit(1);
}
const destination = new URL('../infra/judge0/judge0.conf', import.meta.url);
if (existsSync(destination)) {
  console.log('Existing compiler configuration preserved.');
} else {
  const template = readFileSync(new URL('../infra/judge0/judge0.conf.example', import.meta.url), 'utf8');
  const content = template.replace(/GENERATE_(AUTH_TOKEN|REDIS_PASSWORD|POSTGRES_PASSWORD)/g, () => randomBytes(32).toString('hex'));
  writeFileSync(destination, content, { flag: 'wx', mode: 0o600 });
  console.log('Local compiler configuration generated. Secret values omitted. Application .env unchanged.');
}
console.log('Before launch, review infra/judge0/README.md. No containers were started.');
