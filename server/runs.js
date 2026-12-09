import { randomBytes, createHash } from 'node:crypto';
import { ServiceError } from './judge0.js';

const retentionMs = 30 * 86400000;
const queued = { status: { id: 1, description: 'Queued' }, stdout: '', stderr: '', compileOutput: '' };
const unknown = { ...queued, status: { id: 1000, description: 'Submission unconfirmed' }, stderr: 'The compiler submission could not be confirmed. It may have executed. This run will not be automatically resubmitted.' };
const digest = value => createHash('sha256').update(value).digest('hex');

function summary(run) {
  return { id: run._id, languageId: run.languageId, createdAt: run.createdAt, expiresAt: run.expiresAt, state: run.state, status: run.result.status, time: run.result.time ?? null, memory: run.result.memory ?? null };
}
function detail(run) { return { ...summary(run), ...run.result, source: run.source, stdin: run.stdin }; }
function encodeCursor(run) { return Buffer.from(JSON.stringify({ date: run.createdAt.toISOString(), id: run._id })).toString('base64url'); }
function decodeCursor(value) {
  if (!value) return null;
  try {
    if (value.length > 200 || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error();
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString());
    const date = new Date(parsed.date);
    if (Number.isNaN(date.getTime()) || !/^[a-f0-9]{48}$/.test(parsed.id)) throw new Error();
    return { date, id: parsed.id };
  } catch { throw new ServiceError(400, 'Invalid history cursor.'); }
}

export function createRuns(store, judge, { now = Date.now } = {}) {
  return {
    async refreshPending() {
      const runs = await store.findPendingRuns(new Date(now()), 6);
      // Bounded concurrency; database leases also coordinate multiple web instances.
      for (let start = 0; start < runs.length; start += 2) {
        await Promise.allSettled(runs.slice(start, start + 2).map(run => this.get(run.userId, run._id)));
      }
    },
    async submit(userId, input, key) {
      if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{16,100}$/.test(key)) throw new ServiceError(400, 'Provide an Idempotency-Key (16–100 letters, digits, underscores or hyphens).');
      const requestHash = digest(JSON.stringify([input.languageId, input.source, input.stdin || '']));
      const existing = await store.findRunByKey(userId, key);
      if (existing) return reused(existing);
      if (judge.configured === false) throw new ServiceError(503, 'Compiler service is not configured. Set JUDGE0_URL on the server.');
      function reused(run) {
        if (run.expiresAt.getTime() <= now()) throw new ServiceError(410, 'This submission has expired. Start a new run.');
        if (run.requestHash !== requestHash) throw new ServiceError(409, 'This submission key was already used with different code or input.');
        return { id: run._id, reused: true };
      }
      const createdAt = new Date(now());
      const record = { _id: randomBytes(24).toString('hex'), userId, idempotencyKey: key, requestHash, languageId: input.languageId, source: input.source, stdin: input.stdin || '', createdAt, expiresAt: new Date(now() + retentionMs), state: 'submitting', result: queued };
      // Unique (userId, idempotencyKey) is the cross-process reservation.
      try { await store.insertRun(record); }
      catch (e) {
        if (e.code !== 11000) throw e;
        const winner = await store.findRunByKey(userId, key);
        if (!winner) throw new ServiceError(503, 'Submission reservation unavailable. Retry with the same key.');
        return reused(winner);
      }
      const window = Math.floor(now() / 60000);
      let quota;
      try { quota = await store.consumeLimit(`compiler:${userId}:${window}`, new Date((window + 1) * 60000)); }
      catch { throw new ServiceError(503, 'Submission saved, but quota checking failed. Check history before starting another run.'); }
      if (quota > 10) {
        await store.updateRun(record._id, userId, { state: 'rejected', result: { ...unknown, status: { id: 1001, description: 'Run limit reached' }, stderr: 'No code was submitted. Wait a minute, then start a new run.' } });
        return { id: record._id, reused: false };
      }
      let token;
      try { token = await judge.submit(input); }
      catch (e) {
        // A timed-out POST can have succeeded upstream. Do not resend it.
        const rejected = e.status === 400 || e.status === 429;
        await store.updateRun(record._id, userId, { state: rejected ? 'rejected' : 'submission_unknown', result: rejected ? { ...unknown, status: { id: 1002, description: 'Submission rejected' }, stderr: 'The compiler rejected this request. Check the available language or wait before creating a new run.' } : unknown });
        return { id: record._id, reused: false };
      }
      try { await store.updateRun(record._id, userId, { providerToken: token, state: 'queued' }); }
      catch { throw new ServiceError(503, 'Run saved but compiler acknowledgement could not be stored. Check history; do not blindly resubmit.'); }
      return { id: record._id, reused: false };
    },
    async list(userId, params) {
      const limit = params.get('limit') === null ? 10 : Number(params.get('limit'));
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new ServiceError(400, 'History limit must be between 1 and 50.');
      const cursor = decodeCursor(params.get('cursor'));
      const runs = await store.listRuns(userId, { limit: limit + 1, cursor, now: new Date(now()) });
      const items = runs.slice(0, limit);
      return { items: items.map(summary), nextCursor: runs.length > limit ? encodeCursor(items.at(-1)) : null, retentionDays: 30 };
    },
    async get(userId, id) {
      let run = await store.getRun(id, userId);
      if (!run || run.expiresAt.getTime() <= now()) throw new ServiceError(404, 'Run expired or not found.');
      // A crash between reservation and token persistence cannot be safely retried.
      if (run.state === 'submitting' && now() - run.createdAt.getTime() > 60000) {
        await store.markUnconfirmed(id, userId, unknown);
        run = await store.getRun(id, userId);
      }
      if (!run.providerToken || !['queued', 'running'].includes(run.state)) return detail(run);
      const lease = randomBytes(16).toString('hex');
      const claimed = await store.claimRunPoll(id, userId, lease, new Date(now()), new Date(now() + 20000));
      if (!claimed) return detail(run);
      try {
        const result = await judge.result(run.providerToken);
        await store.finishRunPoll(id, userId, lease, { result, state: result.status.id > 2 ? 'completed' : result.status.id === 2 ? 'running' : 'queued', nextPollAt: new Date(now() + 1200) });
      } catch (e) {
        await store.finishRunPoll(id, userId, lease, { nextPollAt: new Date(now() + 5000) });
        throw e;
      }
      return detail(await store.getRun(id, userId));
    }
  };
}

export function startRunWorker(service, onError = () => {}) {
  let pending = null;
  const timer = setInterval(() => {
    if (!pending) pending = service.refreshPending().catch(onError).finally(() => { pending = null; });
  }, 3000);
  timer.unref();
  return async () => { clearInterval(timer); if (pending) await pending; };
}
