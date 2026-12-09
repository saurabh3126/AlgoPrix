import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { connectDatabase } from '../server/database.js';
import { createRuns } from '../server/runs.js';
import { createApp } from '../server/app.js';

const enabled = { skip: !process.env.TEST_MONGO_URI };
const input = { languageId: 54, source: 'secret source code', stdin: '5 7' };
const done = { status: { id: 3, description: 'Accepted' }, stdout: '12\n', stderr: '', compileOutput: '', time: '0.02', memory: 1000, exitCode: 0 };
async function setup(t, overrides = {}) {
  const name = `algonix_test_${randomUUID().replaceAll('-', '')}`;
  const config = { MONGO_URI: process.env.TEST_MONGO_URI, MONGO_DB: name };
  const store = await connectDatabase(config);
  t.after(async () => {
    await store.close();
    const client = new MongoClient(config.MONGO_URI);
    try { await client.connect(); await client.db(name).dropDatabase(); } finally { await client.close(); }
  });
  let time = Date.now(); let submits = 0, polls = 0;
  const judge = {
    configured: true,
    submit: async () => { submits++; return 'private-provider-token'; },
    result: async () => { polls++; return done; }, ...overrides
  };
  return { store, config, judge, service: createRuns(store, judge, { now: () => time }), now: () => time, advance: n => { time += n; }, counts: () => ({ submits, polls }) };
}
test('durable runs recover after reconnect, preserve output and scope all access to owners', enabled, async t => {
  const f = await setup(t); const key = randomUUID();
  const created = await f.service.submit('alice', input, key);
  const reconnected = await connectDatabase(f.config); t.after(() => reconnected.close());
  const resumed = createRuns(reconnected, f.judge);
  await assert.rejects(resumed.get('bob', created.id), error => error.status === 404);
  const result = await resumed.get('alice', created.id);
  assert.equal(result.stdout, '12\n'); assert.equal(result.source, input.source); assert.equal(result.providerToken, undefined);
  assert.equal(result.idempotencyKey, undefined); assert.equal(result.state, 'completed');
  const again = createRuns(reconnected, { result: async () => { throw new Error('must not fetch completed result'); } });
  assert.equal((await again.get('alice', created.id)).stdout, '12\n');
  assert.equal((await again.list('bob', new URLSearchParams())).items.length, 0);
});
test('concurrent duplicate submissions are executed once, different payloads conflict', enabled, async t => {
  const f = await setup(t); const key = randomUUID();
  const responses = await Promise.all(Array.from({ length: 5 }, () => f.service.submit('alice', input, key)));
  assert.equal(new Set(responses.map(r => r.id)).size, 1); assert.equal(f.counts().submits, 1);
  await assert.rejects(f.service.submit('alice', { ...input, stdin: 'new' }, key), error => error.status === 409);
  const bob = await f.service.submit('bob', input, key); assert.notEqual(bob.id, responses[0].id);
});
test('history paginates ties without duplicates and omits source, input and provider secrets', enabled, async t => {
  const f = await setup(t);
  for (let i = 0; i < 5; i++) await f.service.submit('alice', input, randomUUID());
  await f.service.submit('bob', input, randomUUID());
  const ids = []; let cursor;
  do {
    const page = await f.service.list('alice', new URLSearchParams({ limit: '2', ...(cursor ? { cursor } : {}) }));
    ids.push(...page.items.map(r => r.id)); cursor = page.nextCursor;
    assert.ok(!JSON.stringify(page).includes('secret source')); assert.ok(!JSON.stringify(page).includes('private-provider-token')); assert.ok(!JSON.stringify(page).includes('idempotencyKey'));
  } while (cursor);
  assert.equal(ids.length, 5); assert.equal(new Set(ids).size, 5);
  await assert.rejects(f.service.list('alice', new URLSearchParams('limit=200')), error => error.status === 400);
  await assert.rejects(f.service.list('alice', new URLSearchParams('cursor=invalid')), error => error.status === 400);
});
test('expired runs are hidden immediately, without depending on TTL cleanup', enabled, async t => {
  const f = await setup(t); const key = randomUUID(); const run = await f.service.submit('alice', input, key);
  f.advance(31 * 86400000);
  await assert.rejects(f.service.get('alice', run.id), error => error.status === 404);
  assert.equal((await f.service.list('alice', new URLSearchParams())).items.length, 0);
  await assert.rejects(f.service.submit('alice', input, key), error => error.status === 410);
});
test('ambiguous provider failure is saved and never automatically resubmitted', enabled, async t => {
  let calls = 0;
  const f = await setup(t, { submit: async () => { calls++; throw new Error('sensitive provider failure'); } });
  const key = randomUUID(); const created = await f.service.submit('alice', input, key);
  const result = await f.service.get('alice', created.id);
  assert.equal(result.state, 'submission_unknown'); assert.equal(result.status.id, 1000); assert.ok(!JSON.stringify(result).includes('sensitive'));
  const retry = await f.service.submit('alice', input, key); assert.equal(retry.id, created.id); assert.equal(calls, 1);
});
test('restart in the reservation window marks the run unconfirmed without rerunning', enabled, async t => {
  const f = await setup(t); const created = await f.service.submit('alice', input, randomUUID());
  // Simulate a durable reservation that never received the acknowledgement.
  await f.store.updateRun(created.id, 'alice', { state: 'submitting', providerToken: null });
  // Mongo's safety predicate requires no token field at all.
  const client = new MongoClient(f.config.MONGO_URI);
  try { await client.connect(); await client.db(f.config.MONGO_DB).collection('compilerRuns').updateOne({ _id: created.id }, { $unset: { providerToken: '' } }); } finally { await client.close(); }
  f.advance(61000); const result = await f.service.get('alice', created.id);
  assert.equal(result.state, 'submission_unknown'); assert.equal(f.counts().submits, 1);
});
test('a token-persistence failure never causes a second provider submission', enabled, async t => {
  const f = await setup(t); const key = randomUUID(); const original = f.store.updateRun;
  f.store.updateRun = async () => { throw new Error('write unavailable'); };
  await assert.rejects(f.service.submit('alice', input, key), error => error.status === 503);
  f.store.updateRun = original;
  const saved = await f.store.findRunByKey('alice', key); assert.ok(saved);
  f.advance(61000); assert.equal((await f.service.get('alice', saved._id)).state, 'submission_unknown');
  assert.equal((await f.service.submit('alice', input, key)).id, saved._id); assert.equal(f.counts().submits, 1);
});
test('a crashed polling process releases ownership through lease expiry', enabled, async t => {
  const f = await setup(t); const run = await f.service.submit('alice', input, randomUUID());
  await f.store.claimRunPoll(run.id, 'alice', 'crashed-worker', new Date(f.now()), new Date(f.now() + 20000));
  assert.equal((await f.service.get('alice', run.id)).state, 'queued'); assert.equal(f.counts().polls, 0);
  f.advance(21000); assert.equal((await f.service.get('alice', run.id)).state, 'completed'); assert.equal(f.counts().polls, 1);
});
test('database poll lease prevents duplicate provider polling across service instances', enabled, async t => {
  let release; const waiting = new Promise(resolve => { release = resolve; }); let calls = 0;
  const f = await setup(t, { result: async () => { calls++; await waiting; return done; } });
  const run = await f.service.submit('alice', input, randomUUID());
  const second = createRuns(f.store, f.judge, { now: f.now });
  const requests = [f.service.get('alice', run.id), second.get('alice', run.id)];
  // One poll can wait; the other should return persisted queued state.
  const first = await Promise.race(requests); assert.equal(first.state, 'queued');
  release(); await Promise.all(requests); assert.equal(calls, 1);
  assert.equal((await second.get('alice', run.id)).state, 'completed');
});
test('poll failures preserve queued runs for a later retry and release their lease', enabled, async t => {
  let failing = true;
  const f = await setup(t, { result: async () => { if (failing) throw new Error('temporary'); return done; } });
  const run = await f.service.submit('alice', input, randomUUID());
  await assert.rejects(f.service.get('alice', run.id), /temporary/);
  assert.equal((await f.store.getRun(run.id, 'alice')).state, 'queued');
  failing = false; f.advance(5100);
  assert.equal((await f.service.get('alice', run.id)).state, 'completed');
});
test('background refresh saves results even without browser polling, bounded to recent runs', enabled, async t => {
  const f = await setup(t);
  const saved = await f.service.submit('alice', input, randomUUID());
  await f.service.refreshPending();
  assert.equal((await f.store.getRun(saved.id, 'alice')).state, 'completed');
  const older = await f.service.submit('alice', input, randomUUID());
  f.advance(11 * 60000); await f.service.refreshPending();
  assert.equal((await f.store.getRun(older.id, 'alice')).state, 'queued');
  assert.equal((await f.service.get('alice', older.id)).state, 'completed');
});
test('shared per-account quota prevents excess execution and persists rejection', enabled, async t => {
  const f = await setup(t);
  for (let i = 0; i < 10; i++) await f.service.submit('alice', input, randomUUID());
  const over = await f.service.submit('alice', input, randomUUID());
  assert.equal((await f.service.get('alice', over.id)).state, 'rejected'); assert.equal(f.counts().submits, 10);
});
test('actual HTTP routes enforce history identity and durable run idempotency', enabled, async t => {
  const f = await setup(t);
  // Authentication is tested separately; this adapter supplies verified identities for route tests.
  const accounts = { authenticate: async req => req.headers['x-test-user'] ? { user: { id: req.headers['x-test-user'] } } : null, requireCsrf() {} };
  const app = createApp({ env: {}, judge: f.judge, accounts, runService: f.service });
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { app.close(resolve); app.closeAllConnections(); }));
  const base = `http://127.0.0.1:${app.address().port}`;
  assert.equal((await fetch(`${base}/api/runs`)).status, 401);
  const headers = { 'Content-Type': 'application/json', 'x-test-user': 'alice', 'Idempotency-Key': randomUUID() };
  const result = await fetch(`${base}/api/runs`, { method: 'POST', headers, body: JSON.stringify(input) }); assert.equal(result.status, 202);
  const { id } = await result.json();
  assert.equal((await fetch(`${base}/api/runs/${id}`, { headers: { 'x-test-user': 'bob' } })).status, 404);
  const history = await (await fetch(`${base}/api/runs`, { headers })).json(); assert.equal(history.items[0].id, id);
});
