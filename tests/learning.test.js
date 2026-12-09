import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { connectDatabase } from '../server/database.js';
import { createAccounts } from '../server/accounts.js';
import { createApp } from '../server/app.js';
import { createLearning } from '../server/learning.js';

test('learning progress persists, isolates accounts, validates lessons and requires CSRF', { skip: !process.env.TEST_MONGO_URI }, async () => {
  const name = `algonix_test_${randomUUID().replaceAll('-', '')}`;
  const config = { MONGO_URI: process.env.TEST_MONGO_URI, MONGO_DB: name };
  let store, server;
  try {
    store = await connectDatabase(config);
    server = createApp({ env: { COMPILER_ACCESS_TOKEN: 'compiler-gate-does-not-gate-learning' }, accounts: createAccounts(store), learning: createLearning(store) });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${server.address().port}`;
    const call = (path, method = 'GET', body, session = {}) => fetch(url + path, { method, headers: { Origin: url, 'Content-Type': 'application/json', ...(session.cookie ? { Cookie: session.cookie } : {}), ...(session.csrfToken ? { 'X-CSRF-Token': session.csrfToken } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const course = await (await call('/api/learn/course')).json(); assert.equal(course.lessons.length, 6);
    assert.equal((await call('/api/learn/progress')).status, 401);
    async function signup(email) { const response = await call('/api/auth/signup', 'POST', { name: 'Learner', email, password: 'test password long enough' }); assert.equal(response.status, 201); return { ...await response.json(), cookie: response.headers.get('set-cookie').split(';')[0] }; }
    const alice = await signup('alice@example.test'), bob = await signup('bob@example.test');
    const route = '/api/learn/lessons/complexity';
    assert.equal((await call(route, 'PUT', { completed: true }, { cookie: alice.cookie })).status, 403);
    assert.equal((await call(route, 'PUT', { completed: 'true' }, alice)).status, 400);
    assert.equal((await call('/api/learn/lessons/unknown', 'PUT', { completed: true }, alice)).status, 404);
    const writes = await Promise.all(Array.from({ length: 5 }, () => call(route, 'PUT', { completed: true, userId: bob.user.id }, alice)));
    assert.ok(writes.every(response => response.status === 200));
    const progress = await (await call('/api/learn/progress', 'GET', null, alice)).json();
    assert.deepEqual(progress.completed, ['complexity']); assert.equal(progress.percent, 17);
    assert.deepEqual((await (await call('/api/learn/progress', 'GET', null, bob)).json()).completed, []);
    await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }); server = null;
    await store.close(); store = await connectDatabase(config);
    const learning = createLearning(store); assert.deepEqual((await learning.progress(alice.user.id)).completed, ['complexity']);
    await learning.update(alice.user.id, 'complexity', { completed: false }); assert.deepEqual((await learning.progress(alice.user.id)).completed, []);
  } finally {
    if (server) await new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
    await store?.close(); const cleanup = new MongoClient(config.MONGO_URI);
    try { await cleanup.connect(); await cleanup.db(name).dropDatabase(); } finally { await cleanup.close(); }
  }
});
