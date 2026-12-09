import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { createJudge0 } from '../server/judge0.js';
async function fixture(t, options = {}) {
  const server = createApp(options); await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}`;
}
const post = data => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
test('unconfigured compiler fails explicitly; private files are not served', async t => {
  const url = await fixture(t, { env: {} });
  assert.equal((await fetch(url)).status, 200);
  assert.equal((await fetch(`${url}/.env`)).status, 404);
  assert.equal((await fetch(`${url}/server/app.js`)).status, 404);
  assert.equal((await fetch(`${url}/api/languages`)).status, 503);
});
test('private access and cross-origin requests are rejected', async t => {
  const url = await fixture(t, { env: { COMPILER_ACCESS_TOKEN: 'secret' } });
  assert.equal((await fetch(`${url}/api/languages`)).status, 401);
  assert.equal((await fetch(`${url}/api/runs`, { ...post({}), headers: { Origin: 'https://attacker.example' } })).status, 403);
});
test('validates input, creates opaque runs and caches completed results', async t => {
  let calls = 0;
  const judge = { configured: true, submit: async input => { assert.equal(input.stdin, '5 7'); return 'private-provider-token'; }, result: async () => { calls++; return { status: { id: 3, description: 'Accepted' }, stdout: '12\n' }; } };
  const url = await fixture(t, { env: {}, judge });
  assert.equal((await fetch(`${url}/api/runs`, post({ source: 'hello' }))).status, 400);
  assert.equal((await fetch(`${url}/api/runs`, post({ languageId: 54, source: 'x'.repeat(50001) }))).status, 400);
  const response = await fetch(`${url}/api/runs`, post({ languageId: 54, source: 'code', stdin: '5 7' }));
  assert.equal(response.status, 202); const { id } = await response.json(); assert.match(id, /^[a-f0-9]{48}$/);
  assert.equal((await (await fetch(`${url}/api/runs/${id}`)).json()).stdout, '12\n');
  await fetch(`${url}/api/runs/${id}`); assert.equal(calls, 1);
  assert.equal((await fetch(`${url}/api/runs/${'a'.repeat(48)}`)).status, 404);
});
test('submission limits prevent unbounded spend', async t => {
  const url = await fixture(t, { env: {}, judge: { submit: async () => 'token' } });
  for (let i = 0; i < 10; i++) assert.equal((await fetch(`${url}/api/runs`, post({ languageId: 54, source: 'x' }))).status, 202);
  assert.equal((await fetch(`${url}/api/runs`, post({ languageId: 54, source: 'x' }))).status, 429);
});
test('Judge0 adapter uses discovered ids, base64 and server-enforced limits', async () => {
  const calls = [];
  const transport = async (url, options) => {
    calls.push({ url, options });
    const data = url.endsWith('/languages') ? [{ id: 999, name: 'Python (test)' }, { id: 1, name: 'Bash' }] : options.method === 'POST' ? { token: 'provider-token' } : { status: { id: 3, description: 'Accepted' }, stdout: Buffer.from('你好\n').toString('base64') };
    return new Response(JSON.stringify(data));
  };
  const judge = createJudge0({ JUDGE0_URL: 'https://judge.example', JUDGE0_AUTH_TOKEN: 'server-secret' }, transport);
  assert.equal((await judge.languages()).length, 1);
  await assert.rejects(judge.submit({ languageId: 1, source: 'x', stdin: '' }), /available language/);
  await judge.submit({ languageId: 999, source: 'print("你好")', stdin: '' });
  const payload = JSON.parse(calls[1].options.body);
  assert.equal(payload.enable_network, false); assert.equal(payload.cpu_time_limit, 3); assert.equal(payload.wall_time_limit, 10);
  assert.equal(payload.max_file_size, 64); assert.equal(payload.memory_limit, 256000);
  assert.equal(Buffer.from(payload.source_code, 'base64').toString(), 'print("你好")');
  assert.equal(calls[1].options.headers['X-Auth-Token'], 'server-secret');
  assert.equal((await judge.result('provider-token')).stdout, '你好\n');
});
test('provider failures do not leak response secrets', async () => {
  const judge = createJudge0({ JUDGE0_URL: 'https://judge.example' }, async () => new Response('secret internal data', { status: 401 }));
  await assert.rejects(judge.languages(), error => error.status === 502 && !error.message.includes('secret internal'));
});
test('compile errors and runtime errors remain distinct streams', async () => {
  const judge = createJudge0({ JUDGE0_URL: 'https://judge.example' }, async () => new Response(JSON.stringify({ status: { id: 6, description: 'Compilation Error' }, compile_output: Buffer.from('syntax error').toString('base64'), stderr: null })));
  const result = await judge.result('token'); assert.equal(result.compileOutput, 'syntax error'); assert.equal(result.stderr, ''); assert.equal(result.status.id, 6);
});
