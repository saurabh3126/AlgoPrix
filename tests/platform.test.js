import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { connectDatabase } from '../server/database.js';
import { createAccounts } from '../server/accounts.js';
import { createApp } from '../server/app.js';
import { createPlatform } from '../server/platform.js';
import { createSecurity } from '../server/security.js';

async function fixture(t) {
  const config = { MONGO_URI: process.env.TEST_MONGO_URI, MONGO_DB: `algonix_test_${randomUUID().replaceAll('-', '')}` };
  const store = await connectDatabase(config), env = {};
  const security = createSecurity(store, env);
  let platform = createPlatform(store, env);
  const server = createApp({ env, accounts: createAccounts(store), platform: { handle: input => platform.handle(input) }, security });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const call = (path, method = 'GET', input, user = {}, extra = {}) => fetch(origin + path, { method, headers: { Origin: origin, 'Content-Type': 'application/json', ...(user.cookie ? { Cookie: user.cookie } : {}), ...(user.csrfToken ? { 'X-CSRF-Token': user.csrfToken } : {}), ...extra }, body: input === undefined ? undefined : JSON.stringify(input) });
  const api = (path, method, input, user) => call('/api/platform' + path, method, input, user);
  async function signup(email) { const response = await call('/api/auth/signup', 'POST', { name: email.split('@')[0], email, password: 'original password long enough' }); assert.equal(response.status, 201); return { ...await response.json(), cookie: response.headers.get('set-cookie').split(';')[0] }; }
  t.after(async () => { await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }); await store.close(); const client = new MongoClient(config.MONGO_URI); try { await client.connect(); await client.db(config.MONGO_DB).dropDatabase(); } finally { await client.close(); } });
  return { store, call, api, signup, makeAdmin: id => { platform = createPlatform(store, { ADMIN_USER_IDS: id }); } };
}
test('platform authorization, owner isolation, milestones, events and moderation', { skip: !process.env.TEST_MONGO_URI }, async t => {
  const { store, api, signup, makeAdmin } = await fixture(t), alice = await signup('alice@example.test'), bob = await signup('bob@example.test');
  assert.equal((await api('/catalog')).status, 200);
  assert.equal((await api('/me')).status, 401);
  assert.equal((await api('/profile', 'PUT', { name: 'Hack' }, { cookie: alice.cookie })).status, 403);
  assert.equal((await api('/admin', 'GET', undefined, alice)).status, 403);
  assert.equal((await api('/profile', 'PUT', { name: 'Alice', bio: '<script>hi</script>', goal: '', admin: true }, alice)).status, 200);
  assert.equal((await api('/admin', 'GET', undefined, alice)).status, 403);
  assert.equal((await api('/projects/study-planner', 'PUT', { completed: [99] }, alice)).status, 400);
  const project = { completed: [0, 1, 2, 3], notes: 'Done', repository: 'https://example.com/repository', userId: bob.user.id };
  assert.equal((await api('/projects/study-planner', 'PUT', { ...project, repository: 'javascript:alert(1)' }, alice)).status, 400);
  for (let i = 0; i < 2; i++) assert.equal((await api('/projects/study-planner', 'PUT', project, alice)).status, 200);
  const a = await (await api('/me', 'GET', undefined, alice)).json(), b = await (await api('/me', 'GET', undefined, bob)).json();
  assert.equal(a.coins, 50); assert.equal(a.projects.length, 1); assert.equal(b.projects.length, 0); assert.equal(b.coins, 0);
  const post = await (await api('/community', 'POST', { title: 'A question', body: '<b>Plain text</b>' }, alice)).json();
  assert.equal((await api('/community/' + post.id, 'DELETE', {}, bob)).status, 404);
  assert.equal((await api('/community/' + post.id + '/comments', 'POST', { body: 'Reply' }, bob)).status, 200);
  assert.equal((await api('/reports', 'POST', { kind: 'post', target: post.id, reason: 'Please review' }, bob)).status, 200);
  makeAdmin(alice.user.id);
  const content = await (await api('/admin/content', 'GET', undefined, alice)).json();
  assert.equal((await api('/admin/content', 'PUT', { kind: 'course', value: { ...content.course, lessons: [] } }, alice)).status, 400);
  content.course.title = 'Updated foundations';
  assert.equal((await api('/admin/content', 'PUT', { kind: 'course', value: content.course }, bob)).status, 403);
  assert.equal((await api('/admin/content', 'PUT', { kind: 'course', value: content.course }, alice)).status, 200);
  assert.equal((await store.platform.content.findOne({ _id: 'course' })).value.title, 'Updated foundations');
  const queue = await (await api('/admin', 'GET', undefined, alice)).json(); assert.equal(queue.reports.length, 1);
  assert.equal((await api('/admin/reports', 'PUT', { id: queue.reports[0]._id, hide: true }, alice)).status, 200);
  assert.equal((await api('/community/' + post.id)).status, 404);
  const event = await (await api('/admin/events', 'POST', { title: 'Workshop', description: 'Practice session', startsAt: new Date(Date.now() + 86400000).toISOString(), url: '' }, alice)).json(); assert.ok(event.id);
  assert.equal((await api('/events/' + event.id + '/registration', 'PUT', { registered: true }, bob)).status, 200);
  assert.equal((await api('/events/' + event.id + '/registration', 'PUT', { registered: true }, bob)).status, 200);
  assert.equal(await store.platform.registrations.countDocuments({ userId: bob.user.id }), 1);
  assert.equal((await api('/admin/events/' + event.id, 'DELETE', {}, alice)).status, 200);
  assert.equal((await api('/events/' + event.id + '/registration', 'PUT', { registered: true }, bob)).status, 404);
  assert.equal((await api('/events/' + event.id + '/registration', 'PUT', { registered: false }, bob)).status, 200);
  const session = await (await api('/interviews', 'POST', { templateId: 'problem-solving' }, bob)).json();
  assert.equal((await api('/interviews/' + session._id, 'PUT', { answers: ['', '', ''], finish: true }, alice)).status, 404);
  assert.equal((await api('/interviews/' + session._id, 'PUT', { answers: ['One', 'Two', 'Three'], finish: true }, bob)).status, 200);
  assert.equal((await api('/interviews/' + session._id, 'PUT', { answers: ['', '', ''], finish: true }, bob)).status, 409);
  assert.equal((await api('/mentor', 'POST', { question: 'Explain BFS' }, bob)).status, 503);
  assert.equal((await api('/admin/users', 'PUT', { id: alice.user.id, disabled: true }, alice)).status, 400);
  assert.equal((await api('/admin/users', 'GET', undefined, bob)).status, 403);
  assert.equal((await api('/admin/users', 'PUT', { id: bob.user.id, disabled: true }, alice)).status, 200);
  assert.equal((await api('/me', 'GET', undefined, bob)).status, 401);
});

test('server owner assigns scoped roles and role changes revoke sessions', { skip: !process.env.TEST_MONGO_URI }, async t => {
  const { store, call, api, signup, makeAdmin } = await fixture(t);
  const owner = await signup('owner@example.test'), teacher = await signup('teacher@example.test'), administrator = await signup('administrator@example.test');
  assert.equal(teacher.user.role, 'student');
  makeAdmin(owner.user.id);
  const users = await (await api('/admin/users', 'GET', undefined, owner)).json();
  assert.equal(users.canAssignRoles, true); assert.deepEqual(users.roles, ['student', 'tpo', 'admin']);
  assert.equal((await api('/admin/users/role', 'PUT', { id: teacher.user.id, role: 'tpo' }, owner)).status, 200);
  assert.equal((await store.getUser(teacher.user.id)).role, 'tpo');
  assert.equal((await call('/api/auth/me', 'GET', undefined, teacher)).status, 401);
  const teacherLogin = await call('/api/auth/login', 'POST', { email: teacher.user.email, password: 'original password long enough' });
  const teacherSession = { ...await teacherLogin.json(), cookie: teacherLogin.headers.get('set-cookie').split(';')[0] };
  assert.equal(teacherSession.user.role, 'tpo'); assert.ok(teacherSession.user.permissions.includes('students.college.view'));
  assert.equal((await api('/admin/content', 'GET', undefined, teacherSession)).status, 403);
  assert.equal((await api('/admin/users', 'GET', undefined, teacherSession)).status, 403);
  assert.equal((await api('/admin/users/role', 'PUT', { id: administrator.user.id, role: 'admin' }, owner)).status, 200);
  const adminLogin = await call('/api/auth/login', 'POST', { email: administrator.user.email, password: 'original password long enough' });
  const adminSession = { ...await adminLogin.json(), cookie: adminLogin.headers.get('set-cookie').split(';')[0] };
  assert.equal((await api('/admin/users', 'GET', undefined, adminSession)).status, 200);
  assert.equal((await api('/admin/users/role', 'PUT', { id: teacher.user.id, role: 'student' }, adminSession)).status, 200);
  assert.equal((await api('/admin/users/role', 'PUT', { id: teacher.user.id, role: 'owner' }, owner)).status, 400);
});

test('security tokens are expiring and single use; password reset revokes sessions; account deletion removes private data', { skip: !process.env.TEST_MONGO_URI }, async t => {
  const { store, call, api, signup } = await fixture(t), alice = await signup('alice@example.test');
  assert.equal((await call('/api/security/request-reset', 'POST', { email: alice.user.email })).status, 503);
  assert.equal((await call('/api/security/password', 'POST', { currentPassword: 'wrong', password: 'new long password here' }, alice)).status, 400);
  assert.equal((await call('/api/security/password', 'POST', { currentPassword: 'original password long enough', password: 'new long password here' }, { cookie: alice.cookie })).status, 403);
  const raw = 'a'.repeat(64), id = createHash('sha256').update(raw).digest('hex');
  await store.platform.securityTokens.insertOne({ _id: id, kind: 'reset', userId: alice.user.id, expiresAt: new Date(Date.now() + 60000) });
  const reset = { token: raw, password: 'new long password here' };
  assert.equal((await call('/api/security/reset', 'POST', reset)).status, 200);
  assert.equal((await call('/api/security/reset', 'POST', reset)).status, 400);
  assert.equal((await call('/api/auth/me', 'GET', undefined, alice)).status, 401);
  const login = await call('/api/auth/login', 'POST', { email: alice.user.email, password: reset.password }); assert.equal(login.status, 200);
  const fresh = { ...await login.json(), cookie: login.headers.get('set-cookie').split(';')[0] };
  const expired = 'b'.repeat(64); await store.platform.securityTokens.insertOne({ _id: createHash('sha256').update(expired).digest('hex'), kind: 'verify', userId: alice.user.id, expiresAt: new Date(Date.now() - 60000) });
  assert.equal((await call('/api/security/verify', 'POST', { token: expired })).status, 400);
  await api('/profile', 'PUT', { name: 'Alice', bio: 'bio', goal: 'goal' }, fresh);
  assert.equal((await call('/api/security/delete-account', 'POST', { currentPassword: reset.password, confirmation: 'DELETE' }, fresh)).status, 200);
  assert.equal(await store.getUser(alice.user.id), null); assert.equal(await store.platform.profiles.countDocuments({ _id: alice.user.id }), 0);
  assert.equal((await call('/api/auth/me', 'GET', undefined, fresh)).status, 401);
});

test('configured gateways store mentor output and issue hashed single-use verification tokens', { skip: !process.env.TEST_MONGO_URI }, async t => {
  const { store, signup } = await fixture(t), alice = await signup('alice@example.test');
  const identity = { user: alice.user };
  const env = { APP_ORIGIN: 'https://algonix.example', EMAIL_GATEWAY_URL: 'https://email.example/send', EMAIL_GATEWAY_TOKEN: 'test-only-email', MENTOR_GATEWAY_URL: 'https://mentor.example/answer', MENTOR_GATEWAY_TOKEN: 'test-only-mentor' };
  const security = createSecurity(store, env), platform = createPlatform(store, env);
  const original = globalThis.fetch; let sent;
  try {
    globalThis.fetch = async (url, options) => { const data = JSON.parse(options.body); if (String(url).includes('email.example')) { sent = data; return new Response('{}', { status: 200 }); } return new Response(JSON.stringify({ answer: 'BFS explores one distance layer at a time.' }), { status: 200 }); };
    await security.handle({ path: '/request-verification', method: 'POST', input: {}, identity, ip: 'gateway-test' });
    assert.equal(sent.to, alice.user.email); assert.equal(sent.template, 'verify');
    const token = new URL(sent.link).hash.split(':')[1]; assert.match(token, /^[a-f0-9]{64}$/);
    assert.equal(await store.platform.securityTokens.countDocuments({ _id: token }), 0);
    await security.handle({ path: '/verify', method: 'POST', input: { token }, ip: 'gateway-test' });
    assert.equal((await store.getUser(alice.user.id)).emailVerified, true);
    await assert.rejects(security.handle({ path: '/verify', method: 'POST', input: { token }, ip: 'gateway-test' }), error => error.status === 400);
    const answer = await platform.handle({ path: '/mentor', method: 'POST', input: { question: 'Explain BFS' }, identity });
    assert.match(answer.answer, /BFS/); assert.equal(await store.platform.messages.countDocuments({ userId: alice.user.id }), 1);
    globalThis.fetch = async () => new Response('private provider error', { status: 500 });
    await assert.rejects(platform.handle({ path: '/mentor', method: 'POST', input: { question: 'Explain DFS' }, identity }), error => error.status === 502 && !error.message.includes('private provider'));
  } finally { globalThis.fetch = original; }
});
