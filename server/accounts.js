import { randomBytes, randomUUID, createHash, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { ServiceError } from './judge0.js';
import { createAuthorization, normalizeRole } from './authorization.js';

const derive = promisify(scrypt);
const parameters = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const hash = value => createHash('sha256').update(value).digest('hex');
const lifetime = 7 * 24 * 60 * 60 * 1000;
const dummy = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`;
export const publicUser = (user, authorization = createAuthorization()) => ({ id: user._id, name: user.name, email: user.email, collegeId: user.collegeId, registrationNumber: user.registrationNumber, mustChangePassword: Boolean(user.mustChangePassword), emailVerified: Boolean(user.emailVerified), role: authorization.roleFor(user), permissions: authorization.permissionsFor(user), createdAt: user.createdAt });
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 64, parameters);
  return `scrypt$${salt}$${key.toString('hex')}`;
}
export async function verifyPassword(password, encoded) {
  const [algorithm, salt, expected] = encoded.split('$');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(expected)) return false;
  const key = await derive(password, salt, 64, parameters);
  return timingSafeEqual(key, Buffer.from(expected, 'hex'));
}
export function createAccounts(store, { secure = false, now = Date.now, adminUserIds = '', allowSignup = true } = {}) {
  const authorization = createAuthorization({ ADMIN_USER_IDS: adminUserIds });
  const cookieName = secure ? '__Host-algonix_session' : 'algonix_session';
  let hashing = 0;
  const cookie = (token, expires) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${expires ? lifetime / 1000 : 0}${secure ? '; Secure' : ''}`;
  function readToken(req) {
    const value = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    return /^[a-f0-9]{64}$/.test(value || '') ? value : null;
  }
  async function limit(ip, email) {
    const rules = [[`ip:${ip}`, 60000, 8], [`email:${email}`, 900000, 12]];
    for (const [key, interval, max] of rules) {
      const window = Math.floor(now() / interval);
      const count = await store.consumeLimit(`${hash(key)}:${window}`, new Date((window + 1) * interval));
      if (count > max) throw new ServiceError(429, 'Too many account attempts. Please try again later.');
    }
  }
  async function session(user, previousToken) {
    if (previousToken) await store.deleteSession(hash(previousToken));
    const token = randomBytes(32).toString('hex'), csrfToken = randomBytes(32).toString('hex');
    await store.createSession({ _id: hash(token), userId: user._id, csrfToken, expiresAt: new Date(now() + lifetime), createdAt: new Date(now()) });
    return { cookie: cookie(token, true), user: publicUser(user, authorization), csrfToken };
  }
  return {
    async authenticate(req) {
      const token = readToken(req); if (!token) return null;
      const record = await store.getSession(hash(token));
      // TTL cleanup is asynchronous; never rely on it to enforce expiry.
      if (!record || record.expiresAt.getTime() <= now()) return null;
      const user = await store.getUser(record.userId); if (!user) return null;
      return { user: publicUser(user, authorization), csrfToken: record.csrfToken, sessionId: record._id };
    },
    async credentials(body, req, signup) {
      if (!body || typeof body.password !== 'string') throw new ServiceError(400, 'Login details and password are required.');
      if (signup && !allowSignup) throw new ServiceError(403, 'Accounts are created by your college administrator.');
      const studentLogin = !signup && typeof body.registrationNumber === 'string' && !body.email;
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '', password = body.password;
      const collegeCode = studentLogin && typeof body.collegeCode === 'string' ? body.collegeCode.trim().toUpperCase() : '';
      const registrationNumber = studentLogin ? body.registrationNumber.trim().toUpperCase() : '';
      const loginKey = studentLogin ? (collegeCode ? `${collegeCode}:${registrationNumber}` : registrationNumber) : email;
      if ((!studentLogin && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || (studentLogin && (!/^[A-Z0-9._\/-]{1,50}$/.test(registrationNumber) || (collegeCode && !/^[A-Z0-9-]{2,16}$/.test(collegeCode)))) || password.length < (signup ? 12 : 1) || Buffer.byteLength(password) > 128) throw new ServiceError(400, 'Enter valid login details and password.');
      const name = signup && typeof body.name === 'string' ? body.name.trim() : '';
      if (signup && (!name || name.length > 80)) throw new ServiceError(400, 'Name must be between 1 and 80 characters.');
      const forwardedIp = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : '';
      const clientAddress = (typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'].trim() : '') || forwardedIp || req.socket?.remoteAddress || 'unknown';
      await limit(clientAddress, loginKey);
      if (hashing >= 4) throw new ServiceError(503, 'Account service is busy. Please try again.');
      hashing++;
      try {
        let user;
        if (signup) {
          const passwordHash = await hashPassword(password);
          user = { _id: randomUUID(), name, email, passwordHash, role: normalizeRole(), createdAt: new Date(now()) };
          try { await store.createUser(user); }
          catch (e) { if (e.code === 11000) throw new ServiceError(409, 'Account could not be created. Try signing in.'); throw e; }
        } else {
          user = studentLogin ? (collegeCode || !store.findUserByRegistrationNumber ? await store.findUserByLoginKey(loginKey) : await store.findUserByRegistrationNumber(registrationNumber)) : await store.findUserByEmail(email);
          const valid = await verifyPassword(password, user?.passwordHash || dummy);
          if (!user || user.disabled || !valid) throw new ServiceError(401, 'Login details or password are incorrect.');
        }
        return await session(user, readToken(req));
      } finally { hashing--; }
    },
    requireCsrf(req, identity) {
      const provided = req.headers['x-csrf-token'];
      if (typeof provided !== 'string' || !/^[a-f0-9]{64}$/.test(provided) || !timingSafeEqual(Buffer.from(provided), Buffer.from(identity.csrfToken))) throw new ServiceError(403, 'Session verification failed. Refresh and try again.');
    },
    async logout(identity) { await store.deleteSession(identity.sessionId); return cookie('', false); },
    async ready() { return store.ping(); }
  };
}
