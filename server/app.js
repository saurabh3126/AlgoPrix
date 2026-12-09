import { programmeCohorts } from './programme-cohorts.js';
import { basicCohort } from './basic-cohort.js';
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createJudge0, ServiceError } from './judge0.js';
import { readJson } from './http.js';
import { course } from './learning.js';
import { problems, practiceSections } from './practice.js';
import { dsaTopics } from './dsa-catalog.js';

const files = { '/': ['dashboard.html', 'text/html'], '/playground': ['index.html', 'text/html'], '/dashboard.js': ['dashboard.js', 'text/javascript'], '/dashboard.css': ['dashboard.css', 'text/css'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'] };
const equal = (a, b) => { const x = Buffer.from(a || ''), y = Buffer.from(b || ''); return x.length === y.length && timingSafeEqual(x, y); };
function clientIp(req) {
  const realIp = typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'].trim() : '';
  if (realIp) return realIp;
  const forwarded = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : '';
  return forwarded || req.socket?.remoteAddress || 'unknown';
}
function resolveOrigin(req, env) {
  const hostHeader = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';
  if (env.VERCEL === '1') {
    const allowedHosts = new Set([env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean));
    if (env.APP_ORIGIN) {
      try { allowedHosts.add(new URL(env.APP_ORIGIN).host); } catch {}
    }
    try {
      const candidate = new URL(`https://${hostHeader}`);
      if (allowedHosts.has(hostHeader)) return `https://${hostHeader}`;
      if (!env.APP_ORIGIN && ['127.0.0.1', 'localhost', '::1'].includes(candidate.hostname)) {
        const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
        return `${proto}://${hostHeader}`;
      }
    } catch {}
    throw new ServiceError(403, 'Host not allowed.');
  }
  const origin = env.APP_ORIGIN || `http://${hostHeader}`;
  if (!env.APP_ORIGIN && !['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname)) throw new ServiceError(403, 'Host not allowed.');
  return origin;
}
files['/learn'] = ['learn.html', 'text/html'];
files['/guest-programmes.js'] = ['guest-programmes.js', 'text/javascript'];
files['/guest-programmes.css'] = ['guest-programmes.css', 'text/css'];
files['/learn.js'] = ['learn.js', 'text/javascript'];
files['/learn.css'] = ['learn.css', 'text/css'];
files['/practice'] = ['practice-sections.html', 'text/html'];
files['/practice/'] = ['practice-sections.html', 'text/html'];
files['/practice/dsa'] = ['practice-dsa.html', 'text/html'];
files['/cohorts/basic-dsa'] = ['practice-dsa.html', 'text/html'];
files['/cohorts/basic-dsa/'] = ['practice-dsa.html', 'text/html'];
files['/practice/dsa/'] = ['practice-dsa.html', 'text/html'];
files['/dsa-practice.js'] = ['dsa-practice.js', 'text/javascript'];
files['/practice-sections.js'] = ['practice-sections.js', 'text/javascript'];
files['/practice.js'] = ['practice.js', 'text/javascript'];
files['/practice.css'] = ['practice.css', 'text/css'];
files['/patterns'] = ['patterns.html', 'text/html'];
files['/patterns.js'] = ['patterns.js', 'text/javascript'];
files['/patterns.css'] = ['patterns.css', 'text/css'];
for (const page of ['projects', 'community', 'career', 'interviews', 'events', 'mentor', 'profile', 'settings', 'rewards', 'notifications', 'admin', 'help']) files['/' + page] = ['hub.html', 'text/html'];
files['/hub.js'] = ['hub.js', 'text/javascript'];
files['/hub.css'] = ['hub.css', 'text/css'];
files['/admin.css'] = ['admin.css', 'text/css'];
files['/admin-dashboard.css'] = ['admin-dashboard.css', 'text/css'];
files['/account-security'] = ['security.html', 'text/html'];
files['/security.js'] = ['security.js', 'text/javascript'];
files['/teacher'] = ['teacher.html', 'text/html'];
files['/college'] = ['college.html', 'text/html'];
files['/college/'] = ['college.html', 'text/html'];
files['/college.js'] = ['college.js', 'text/javascript'];
files['/college.css'] = ['college.css', 'text/css'];
files['/teacher/'] = ['teacher.html', 'text/html'];
files['/teacher.js'] = ['teacher.js', 'text/javascript'];
files['/robot-hero.js'] = ['robot-hero.js', 'text/javascript'];
files['/robot-realistic.png'] = ['robot-realistic.png', 'image/png'];
files['/robot-realistic.webp'] = ['robot-realistic.webp', 'image/webp'];
files['/algonix-logo.png'] = ['algonix-logo.png', 'image/png'];
export function createApp({ env = process.env, judge = createJudge0(env), accounts = null, runService = null, learning = null, practice = null, platform = null, security = null, content = null, now = Date.now } = {}) {
  const jobs = new Map(), rates = new Map();
  function clean() {
    for (const [key, job] of jobs) if (job.expires < now()) jobs.delete(key);
    for (const [key, rate] of rates) if (rate.until < now()) rates.delete(key);
  }
  return http.createServer(async (req, res) => {
    const headers = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'" };
    const json = (status, data) => { res.writeHead(status, { ...headers, 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };
    try {
      const url = new URL(req.url, 'http://localhost');
      const path = url.pathname;
      const origin = resolveOrigin(req, env);
      if (req.method === 'GET' && files[path]) {
        const [name, type] = files[path];
        const fileUrl = new URL(`../public/${name}`, import.meta.url);
        if (type === 'text/html') {
          const content = await readFile(fileUrl);
          res.writeHead(200, { ...headers, 'Content-Type': `${type}; charset=utf-8` }); return res.end(content);
        }
        const info = await stat(fileUrl);
        const etag = `W/"${info.size}-${Math.trunc(info.mtimeMs)}"`;
        const cacheControl = type.startsWith('image/') ? 'public, max-age=3600' : 'no-cache';
        const assetHeaders = { ...headers, 'Cache-Control': cacheControl, ETag: etag };
        if (req.headers['if-none-match'] === etag) { res.writeHead(304, assetHeaders); return res.end(); }
        const content = await readFile(fileUrl);
        res.writeHead(200, { ...assetHeaders, 'Content-Type': `${type}${type.startsWith('text/') ? '; charset=utf-8' : ''}` }); return res.end(content);
      }
      if (path === '/api/health' && req.method === 'GET') return json(200, { ok: true, compilerConfigured: judge.configured, accessRequired: Boolean(env.COMPILER_ACCESS_TOKEN), accountsConfigured: Boolean(accounts), persistentRuns: Boolean(runService) });
      if (path === '/api/ready' && req.method === 'GET') {
        if (!accounts) return json(503, { ready: false });
        try { await accounts.ready(); return json(200, { ready: true }); } catch { return json(503, { ready: false }); }
      }
      if (!path.startsWith('/api/')) return json(404, { error: 'Not found' });
      if (req.headers.origin && req.headers.origin !== origin) throw new ServiceError(403, 'Origin not allowed.');
      clean();
      const ip = clientIp(req);
      const rate = rates.get(ip) || { count: 0, runs: 0, until: now() + 60000 };
      if (rates.size > 10000 && !rates.has(ip)) throw new ServiceError(503, 'Server is busy.');
      rates.set(ip, rate);
      if (++rate.count > 150) throw new ServiceError(429, 'Too many requests. Wait one minute.');
      if (path.startsWith('/api/security/')) {
        if (!security) throw new ServiceError(503, 'Account security needs a database connection.');
        const identity = accounts ? await accounts.authenticate(req) : null;
        if (req.method !== 'GET') {
          if (req.headers.origin !== origin) throw new ServiceError(403, 'Same-origin request required.');
          if (!['/api/security/request-reset', '/api/security/reset', '/api/security/verify'].includes(path)) { if (!identity) throw new ServiceError(401, 'Sign in to continue.'); accounts.requireCsrf(req, identity); }
        }
        return json(200, await security.handle({ path: path.slice('/api/security'.length), method: req.method, input: req.method === 'GET' ? {} : await readJson(req, 4096), identity, ip }));
      }
      if (path.startsWith('/api/auth/')) {
        if (!accounts) throw new ServiceError(503, 'Accounts need a MongoDB connection. Configure MONGO_URI on the server.');
        if (['/api/auth/signup', '/api/auth/login'].includes(path) && req.method === 'POST') {
          if (req.headers.origin !== origin) throw new ServiceError(403, 'Same-origin request required.');
          const signup = path.endsWith('/signup');
          const result = await accounts.credentials(await readJson(req, 4096), req, signup);
          res.setHeader('Set-Cookie', result.cookie);
          return json(signup ? 201 : 200, { user: result.user, csrfToken: result.csrfToken });
        }
        const identity = await accounts.authenticate(req);
        if (!identity) throw new ServiceError(401, 'Sign in to continue.');
        if (path === '/api/auth/me' && req.method === 'GET') return json(200, { user: identity.user, csrfToken: identity.csrfToken });
        if (path === '/api/auth/logout' && req.method === 'POST') {
          accounts.requireCsrf(req, identity);
          res.setHeader('Set-Cookie', await accounts.logout(identity)); return json(200, { ok: true });
        }
        return json(404, { error: 'Not found' });
      }
      if (path.startsWith('/api/platform/')) {
        if (!platform) throw new ServiceError(503, 'This module needs a database connection.');
        const identity = accounts ? await accounts.authenticate(req) : null;
        if (req.method !== 'GET') {
          if (!identity) throw new ServiceError(401, 'Sign in to continue.');
          accounts.requireCsrf(req, identity);
        }
        return json(200, await platform.handle({ path: path.slice('/api/platform'.length), method: req.method, input: req.method === 'GET' ? {} : await readJson(req, path === '/api/platform/admin/content' ? 500000 : 20000), identity, query: url.searchParams }));
      }
      if (path === '/api/learn/course' && req.method === 'GET') return json(200, content ? await content.course() : course);
      if (path === '/api/practice/sections' && req.method === 'GET') {
        const catalogue = content ? await content.problems() : problems;
        return json(200, { sections: practiceSections.map(section => ({ ...section, problemCount: catalogue.filter(problem => problem.section === section.id).length, topicCount: new Set(catalogue.filter(problem => problem.section === section.id).map(problem => problem.topic)).size })), topics: dsaTopics });
      }
      if (path.startsWith('/api/practice/cohorts/') && req.method === 'GET') {
        const cohortId = path.slice('/api/practice/cohorts/'.length);
        const cohort = content?.cohort ? await content.cohort(cohortId) : (Object.hasOwn(programmeCohorts, cohortId) ? programmeCohorts[cohortId] : null);
        const previewIdentity = cohort?.active === false && accounts ? await accounts.authenticate(req) : null;
        const canPreviewInactive = previewIdentity?.user?.permissions?.includes('cohorts.manage');
        if (!cohort || (cohort.active === false && !canPreviewInactive)) throw new ServiceError(404, 'Programme not found.');
        const catalogue = content ? await content.problems() : problems;
        const byId = new Map(catalogue.map(problem => [problem.id, problem]));
        let cohortOrder = 0;
        const selected = cohort.modules.flatMap(module => module.problemIds.map(id => {
          const problem = byId.get(id);
          if (!problem) throw new ServiceError(503, 'A cohort question is unavailable.');
          return { ...problem, originalTopic: problem.topic, topic: module.title, cohortOrder: cohortOrder++, guided: cohort.id === 'basic-dsa' && problem.difficulty !== 'Easy' };
        }));
        return json(200, { cohort, problems: selected, topics: cohort.modules.map(module => ({ name: module.title, stage: 'Beginner' })) });
      }
      if (path === '/api/practice/problems' && req.method === 'GET') {
        const section = url.searchParams.get('section');
        if (section && !practiceSections.some(item => item.id === section)) throw new ServiceError(404, 'Practice section not found.');
        const catalogue = content ? await content.problems() : problems;
        return json(200, { problems: section ? catalogue.filter(problem => problem.section === section) : catalogue, topics: dsaTopics });
      }
      if (path.startsWith('/api/practice/')) {
        if (!accounts || !practice) throw new ServiceError(503, 'Bookmarks are temporarily unavailable.');
        const identity = await accounts.authenticate(req);
        if (!identity) throw new ServiceError(401, 'Sign in to save bookmarks.');
        if (path === '/api/practice/bookmarks' && req.method === 'GET') return json(200, await practice.bookmarks(identity.user.id));
        const match = /^\/api\/practice\/bookmarks\/([a-z0-9-]+)$/.exec(path);
        if (match && req.method === 'PUT') {
          accounts.requireCsrf(req, identity);
          return json(200, await practice.save(identity.user.id, match[1], await readJson(req, 1024)));
        }
        if (path === '/api/practice/solved' && req.method === 'GET') return json(200, await practice.solved(identity.user.id));
        const solvedMatch = /^\/api\/practice\/solved\/([a-z0-9-]+)$/.exec(path);
        if (solvedMatch && req.method === 'PUT') {
          accounts.requireCsrf(req, identity);
          return json(200, await practice.markSolved(identity.user.id, solvedMatch[1], await readJson(req, 1024)));
        }
        return json(404, { error: 'Not found' });
      }
      if (path.startsWith('/api/learn/')) {
        if (!accounts || !learning) throw new ServiceError(503, 'Learning progress is temporarily unavailable.');
        const identity = await accounts.authenticate(req);
        if (!identity) throw new ServiceError(401, 'Sign in to save learning progress.');
        if (path === '/api/learn/progress' && req.method === 'GET') return json(200, await learning.progress(identity.user.id));
        const lesson = /^\/api\/learn\/lessons\/([a-z0-9-]+)$/.exec(path);
        if (lesson && req.method === 'PUT') {
          accounts.requireCsrf(req, identity);
          return json(200, await learning.update(identity.user.id, lesson[1], await readJson(req, 1024)));
        }
        return json(404, { error: 'Not found' });
      }
      // Preview gate remains an optional additional spending/access restriction.
      if (env.COMPILER_ACCESS_TOKEN && !equal(req.headers.authorization, `Bearer ${env.COMPILER_ACCESS_TOKEN}`)) throw new ServiceError(401, 'Enter your private preview access token.');
      const identity = accounts ? await accounts.authenticate(req) : null;
      if (accounts && !identity) throw new ServiceError(401, 'Sign in to use the compiler.');
      if (identity && req.method !== 'GET') accounts.requireCsrf(req, identity);
      if (path === '/api/runs' && req.method === 'GET') {
        if (!identity) throw new ServiceError(401, 'Sign in to view your run history.');
        if (!runService) throw new ServiceError(503, 'Persistent run history needs a database connection.');
        return json(200, await runService.list(identity.user.id, url.searchParams));
      }
      if (path === '/api/languages' && req.method === 'GET') return json(200, { languages: await judge.languages() });
      if (path === '/api/runs' && req.method === 'POST') {
        if (++rate.runs > 10) throw new ServiceError(429, 'Run limit reached. Wait one minute.');
        const input = await readJson(req);
        if (!input || !Number.isInteger(input.languageId) || typeof input.source !== 'string' || !input.source.trim() || Buffer.byteLength(input.source) > 50000 || (input.stdin !== undefined && typeof input.stdin !== 'string') || Buffer.byteLength(input.stdin || '') > 16000) throw new ServiceError(400, 'Provide a language, code up to 50 KB, and input up to 16 KB.');
        if (runService) {
          if (!identity) throw new ServiceError(401, 'Sign in to run code.');
          return json(202, await runService.submit(identity.user.id, input, req.headers['idempotency-key']));
        }
        if (jobs.size >= 1000) throw new ServiceError(503, 'Compiler queue is full. Try later.');
        const id = randomBytes(24).toString('hex');
        // Reserve capacity before awaiting the provider.
        jobs.set(id, { expires: now() + 600000, userId: identity?.user.id });
        try { jobs.get(id).token = await judge.submit({ languageId: input.languageId, source: input.source, stdin: input.stdin || '' }); }
        catch (error) { jobs.delete(id); throw error; }
        return json(202, { id });
      }
      if (/^\/api\/runs\/[a-f0-9]{48}$/.test(path) && req.method === 'GET') {
        if (runService) {
          if (!identity) throw new ServiceError(401, 'Sign in to view this run.');
          return json(200, await runService.get(identity.user.id, path.split('/').at(-1)));
        }
        const job = jobs.get(path.split('/').at(-1));
        if (!job?.token || (accounts && job.userId !== identity.user.id)) throw new ServiceError(404, 'Run expired or not found.');
        if (!job.result) {
          if (!job.pending && (!job.checked || now() - job.checked > 800)) {
            job.checked = now(); job.pending = judge.result(job.token).then(result => { job.latest = result; if (result.status.id > 2) job.result = result; }).finally(() => { job.pending = null; });
          }
          if (job.pending) await job.pending;
        }
        return json(200, job.result || job.latest);
      }
      return json(404, { error: 'Not found' });
    } catch (error) { json(error.status || 500, { error: error.status ? error.message : 'Unexpected server error.' }); }
  });
}
