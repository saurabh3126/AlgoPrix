import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAccounts, hashPassword, verifyPassword } from '../server/accounts.js';
import { createApp } from '../server/app.js';
import { validateConfig } from '../server/config.js';

// Test-only persistence double. Production never imports or falls back to it.
function memoryStore() {
  const users = new Map(), sessions = new Map(), limits = new Map();
  return {
    users, sessions,
    async createUser(user) { if ([...users.values()].some(x => x.email === user.email || (user.loginKey && x.loginKey === user.loginKey))) throw Object.assign(new Error('duplicate'), { code: 11000 }); users.set(user._id, structuredClone(user)); },
    async findUserByEmail(email) { return [...users.values()].find(x => x.email === email); },
    async findUserByLoginKey(loginKey) { return [...users.values()].find(x => x.loginKey === loginKey); },
    async getUser(id) { return users.get(id); },
    async createSession(session) { sessions.set(session._id, structuredClone(session)); },
    async getSession(id) { return sessions.get(id); },
    async deleteSession(id) { sessions.delete(id); },
    async consumeLimit(id) { const value = (limits.get(id) || 0) + 1; limits.set(id, value); return value; },
    async ping() { return { ok: 1 }; }
  };
}
async function fixture(t) {
  const store = memoryStore(); let time = Date.now();
  const accounts = createAccounts(store, { now: () => time });
  const judge = { configured: true, languages: async () => [{ id: 1, name: 'Python (test)' }], submit: async () => 'provider', result: async () => ({ status: { id: 3, description: 'Accepted' }, stdout: '12' }) };
  const server = createApp({ env: {}, accounts, judge });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const url = `http://127.0.0.1:${server.address().port}`;
  const call = (path, body, session = {}) => fetch(`${url}${path}`, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', Origin: url, ...(session.cookie ? { Cookie: session.cookie } : {}), ...(session.csrfToken ? { 'X-CSRF-Token': session.csrfToken } : {}) }, body: body ? JSON.stringify(body) : undefined });
  async function signup(email = 'learner@example.test') {
    const response = await call('/api/auth/signup', { name: 'Learner', email, password: 'a sufficiently long password' });
    assert.equal(response.status, 201); const data = await response.json();
    return { ...data, cookie: response.headers.get('set-cookie').split(';')[0], fullCookie: response.headers.get('set-cookie') };
  }
  return { store, accounts, call, signup, url, advance: ms => { time += ms; } };
}
test('passwords are salted and verified without plaintext storage', async () => {
  const first = await hashPassword('a sufficiently long password');
  const second = await hashPassword('a sufficiently long password');
  assert.notEqual(first, second); assert.ok(!first.includes('password'));
  assert.equal(await verifyPassword('a sufficiently long password', first), true);
  assert.equal(await verifyPassword('wrong', first), false);
});
test('signup normalizes identity, ignores privileged fields and hashes session tokens', async t => {
  const { call, store } = await fixture(t);
  const response = await call('/api/auth/signup', { name: ' Learner ', email: ' ME@Example.test ', password: 'a sufficiently long password', role: 'admin', _id: 'forged' });
  assert.equal(response.status, 201); const data = await response.json();
  assert.equal(data.user.email, 'me@example.test'); assert.equal(data.user.name, 'Learner'); assert.notEqual(data.user.id, 'forged');
  assert.equal(data.user.passwordHash, undefined); assert.equal(data.user.role, 'student'); assert.deepEqual(data.user.permissions, []); assert.equal([...store.users.values()][0].role, 'student');
  const cookie = response.headers.get('set-cookie'); assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/);
  const raw = cookie.split(';')[0].split('=')[1]; assert.ok(!store.sessions.has(raw)); assert.equal(store.sessions.size, 1);
});
test('login rotates sessions; logout revokes and expiry is enforced before TTL cleanup', async t => {
  const { signup, call, advance } = await fixture(t);
  const original = await signup();
  const bad = await call('/api/auth/login', { email: original.user.email, password: 'incorrect' }); assert.equal(bad.status, 401);
  const response = await call('/api/auth/login', { email: original.user.email, password: 'a sufficiently long password' }, original);
  assert.equal(response.status, 200); const active = { ...(await response.json()), cookie: response.headers.get('set-cookie').split(';')[0] };
  assert.notEqual(active.cookie, original.cookie); assert.equal((await call('/api/auth/me', null, original)).status, 401);
  assert.equal((await call('/api/auth/me', null, active)).status, 200);
  assert.equal((await call('/api/auth/logout', {}, { cookie: active.cookie })).status, 403);
  assert.equal((await call('/api/auth/logout', {}, active)).status, 200);
  assert.equal((await call('/api/auth/me', null, active)).status, 401);
  const another = await signup('second@example.test'); advance(8 * 86400000);
  assert.equal((await call('/api/auth/me', null, another)).status, 401);
});
test('compiler runs require login and CSRF and cannot be read by another user', async t => {
  const { call, signup } = await fixture(t);
  const body = { languageId: 1, source: 'print(12)', stdin: '' };
  assert.equal((await call('/api/runs', body)).status, 401);
  const alice = await signup('alice@example.test'), bob = await signup('bob@example.test');
  assert.equal((await call('/api/runs', body, { cookie: alice.cookie })).status, 403);
  const response = await call('/api/runs', body, alice); assert.equal(response.status, 202);
  const { id } = await response.json();
  assert.equal((await call(`/api/runs/${id}`, null, bob)).status, 404);
  assert.equal((await call(`/api/runs/${id}`, null, alice)).status, 200);
});
test('malformed inputs, cross-site login and duplicate normalized emails are rejected', async t => {
  const { call, signup, url } = await fixture(t);
  assert.equal((await call('/api/auth/signup', { name: 'x', email: 'e@example.test', password: 'short' })).status, 400);
  assert.equal((await call('/api/auth/login', { email: { $ne: null }, password: 'secret' })).status, 400);
  const original = await signup();
  assert.equal((await call('/api/auth/signup', { name: 'x', email: original.user.email.toUpperCase(), password: 'a sufficiently long password' })).status, 409);
  assert.equal((await fetch(`${url}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://attacker.test' }, body: '{}' })).status, 403);
});
test('auth throttling runs before costly password work', async t => {
  const { store, call } = await fixture(t);
  store.consumeLimit = async () => 100;
  assert.equal((await call('/api/auth/login', { email: 'user@example.test', password: 'incorrect' })).status, 429);
});
test('production startup refuses missing database or insecure origin', () => {
  assert.throws(() => validateConfig({ NODE_ENV: 'production', COMPILER_ACCESS_TOKEN: 'x'.repeat(32) }), /MONGO_URI/);
  assert.throws(() => validateConfig({ NODE_ENV: 'production', COMPILER_ACCESS_TOKEN: 'x'.repeat(32), MONGO_URI: 'mongodb://localhost', APP_ORIGIN: 'http://example.test' }), /HTTPS/);
  assert.equal(validateConfig({ NODE_ENV: 'production', COMPILER_ACCESS_TOKEN: 'x'.repeat(32), MONGO_URI: 'mongodb://localhost', APP_ORIGIN: 'https://example.test' }).secure, true);
});
test('secure session uses __Host cookie and database failures revoke readiness', async t => {
  const store = memoryStore(); const accounts = createAccounts(store, { secure: true });
  const result = await accounts.credentials({ email: 'u@example.test', name: 'U', password: 'a sufficiently long password' }, { headers: {}, socket: { remoteAddress: 'test' } }, true);
  assert.match(result.cookie, /^__Host-algonix_session=/); assert.match(result.cookie, /; Secure/);
  const fixtureState = await fixture(t); assert.equal((await fixtureState.call('/api/ready')).status, 200);
  fixtureState.store.ping = async () => { throw new Error('database offline'); };
  assert.equal((await fixtureState.call('/api/ready')).status, 503);
});

test('student login is scoped by college code and registration number', async t => {
  const { store, call } = await fixture(t);
  store.users.set('student-id', { _id: 'student-id', name: 'Student', email: 'demo.reg1@students.algonix.local', loginKey: 'DEMO:REG1', collegeId: 'college-id', registrationNumber: 'REG1', role: 'student', mustChangePassword: true, passwordHash: await hashPassword('temporary password 123'), createdAt: new Date() });
  const response = await call('/api/auth/login', { collegeCode: 'demo', registrationNumber: 'reg1', password: 'temporary password 123' });
  assert.equal(response.status, 200, await response.clone().text()); const body = await response.json(); assert.equal(body.user.role, 'student'); assert.equal(body.user.registrationNumber, 'REG1'); assert.equal(body.user.mustChangePassword, true);
  assert.equal((await call('/api/auth/login', { collegeCode: 'other', registrationNumber: 'reg1', password: 'temporary password 123' })).status, 401);
});
