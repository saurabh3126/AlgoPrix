import { randomBytes, createHash } from 'node:crypto';
import { hashPassword, verifyPassword } from './accounts.js';
import { ServiceError } from './judge0.js';
const digest = value => createHash('sha256').update(value).digest('hex');
export function createSecurity(store, env = process.env) {
  const tokens = store.platform.securityTokens, users = store.platform.users;
  let hashing = 0;
  const error = (status, message) => { throw new ServiceError(status, message); };
  const configured = Boolean(env.EMAIL_GATEWAY_URL && env.EMAIL_GATEWAY_TOKEN && env.APP_ORIGIN);
  async function limit(key, maximum = 5) { const hour = Math.floor(Date.now() / 3600000); if (await store.consumeLimit(`security:${digest(key)}:${hour}`, new Date((hour + 1) * 3600000)) > maximum) error(429, 'Too many attempts. Please try again later.'); }
  async function password(value) { if (typeof value !== 'string' || value.length < 12 || Buffer.byteLength(value) > 128) error(400, 'Use a password of at least 12 characters and at most 128 bytes.'); if (hashing >= 2) error(503, 'Account service is busy.'); hashing++; try { return await hashPassword(value); } finally { hashing--; } }
  async function send(user, kind) {
    if (!configured) error(503, 'Email delivery is not configured.');
    let endpoint; try { endpoint = new URL(env.EMAIL_GATEWAY_URL); } catch { error(503, 'Email configuration is invalid.'); } if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) error(503, 'Email gateway requires HTTPS.');
    const raw = randomBytes(32).toString('hex'), id = digest(raw);
    await tokens.insertOne({ _id: id, userId: user._id, kind, expiresAt: new Date(Date.now() + 1800000), createdAt: new Date() });
    try { const response = await fetch(endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.EMAIL_GATEWAY_TOKEN}` }, body: JSON.stringify({ to: user.email, template: kind, link: `${env.APP_ORIGIN}/account-security#${kind}:${raw}` }) }); await response.body?.cancel(); if (!response.ok) throw new Error('provider'); }
    catch { await tokens.deleteOne({ _id: id }); error(502, 'Email could not be delivered. Try again later.'); }
  }
  return {
    async handle({ path, method, input, identity, ip }) {
      if (path === '/capabilities' && method === 'GET') return { emailConfigured: configured };
      if (method !== 'POST') error(404, 'Not found.');
      if (!input || typeof input !== 'object' || Array.isArray(input)) error(400, 'Provide a JSON object.');
      await limit('ip:' + ip, 20);
      if (path === '/request-reset') {
        if (!configured) error(503, 'Password recovery needs an email provider.');
        if (typeof input.email !== 'string' || input.email.length > 254) error(400, 'Enter your email address.');
        const email = input.email.trim().toLowerCase(); await limit('email:' + email);
        const user = await store.findUserByEmail(email);
        if (user && !user.disabled) { try { await send(user, 'reset'); } catch { /* Keep account existence private, including delivery failures. */ } }
        return { message: 'If this account exists, a recovery email will be sent. Check your inbox and spam folder.' };
      }
      if (path === '/reset' || path === '/verify') {
        if (typeof input.token !== 'string' || !/^[a-f0-9]{64}$/.test(input.token)) error(400, 'Invalid or expired link.');
        const kind = path === '/reset' ? 'reset' : 'verify';
        const query = { _id: digest(input.token), kind, expiresAt: { $gt: new Date() } };
        const record = await tokens.findOne(query); if (!record) error(400, 'Invalid or expired link.');
        const user = await store.getUser(record.userId); if (!user) error(400, 'Invalid or expired link.');
        const passwordHash = kind === 'reset' ? await password(input.password) : null;
        if (!await tokens.findOneAndDelete(query)) error(400, 'This link was already used.');
        await users.updateOne({ _id: user._id, disabled: { $ne: true } }, { $set: kind === 'reset' ? { passwordHash } : { emailVerified: true } });
        if (kind === 'reset') { await store.platform.sessions.deleteMany({ userId: user._id }); await tokens.deleteMany({ userId: user._id, kind: 'reset' }); }
        return { message: kind === 'reset' ? 'Password updated. Sign in again on your devices.' : 'Email verified.' };
      }
      if (!identity) error(401, 'Sign in to continue.');
      const user = await store.getUser(identity.user.id); if (!user) error(401, 'Sign in again.'); await limit('user:' + user._id);
      if (path === '/request-verification') { if (!user.emailVerified) await send(user, 'verify'); return { message: user.emailVerified ? 'Your email is already verified.' : 'Verification email sent.' }; }
      if (path === '/password' || path === '/delete-account') {
        if (typeof input.currentPassword !== 'string' || Buffer.byteLength(input.currentPassword) > 128) error(400, 'Enter your current password.');
        if (hashing >= 2) error(503, 'Account service is busy.'); hashing++; let valid; try { valid = await verifyPassword(input.currentPassword, user.passwordHash); } finally { hashing--; } if (!valid) error(400, 'Current password is incorrect.');
        if (path === '/password') { const passwordHash = await password(input.password); await users.updateOne({ _id: user._id }, { $set: { passwordHash, mustChangePassword: false, passwordChangedAt: new Date() } }); await store.platform.sessions.deleteMany({ userId: user._id }); return { message: 'Password changed. Sign in again on your devices.' }; }
        if (input.confirmation !== 'DELETE') error(400, 'Type DELETE to confirm.');
        await users.updateOne({ _id: user._id }, { $set: { disabled: true } });
        await store.platform.sessions.deleteMany({ userId: user._id });
        await store.deleteAccountData(user._id);
        return { message: 'Account deleted. Saved application data has been removed; backups and external provider copies follow their retention policies.' };
      }
      error(404, 'Not found.');
    }
  };
}
