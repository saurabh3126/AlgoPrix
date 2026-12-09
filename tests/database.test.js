import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { connectDatabase } from '../server/database.js';

test('MongoDB persistence, uniqueness, counters and session revocation', { skip: !process.env.TEST_MONGO_URI }, async () => {
  // Only this randomly named test database is created and removed.
  const name = `algonix_test_${randomUUID().replaceAll('-', '')}`;
  const config = { MONGO_URI: process.env.TEST_MONGO_URI, MONGO_DB: name };
  let store;
  try {
    store = await connectDatabase(config);
    const user = { _id: randomUUID(), email: 'test@example.test', name: 'Test', passwordHash: 'test-only' };
    await store.createUser(user);
    await assert.rejects(store.createUser({ ...user, _id: randomUUID() }), error => error.code === 11000);
    await store.createSession({ _id: 'hashed-test-token', userId: user._id, expiresAt: new Date(Date.now() + 60000) });
    const counts = await Promise.all(Array.from({ length: 10 }, () => store.consumeLimit('counter', new Date(Date.now() + 60000))));
    assert.equal(Math.max(...counts), 10);
    await store.close(); store = await connectDatabase(config);
    assert.equal((await store.findUserByEmail(user.email))._id, user._id);
    assert.equal((await store.getSession('hashed-test-token')).userId, user._id);
    await store.deleteSession('hashed-test-token'); assert.equal(await store.getSession('hashed-test-token'), null);
  } finally {
    await store?.close();
    const cleanup = new MongoClient(config.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    try { await cleanup.connect(); await cleanup.db(name).dropDatabase(); } finally { await cleanup.close(); }
  }
});
