import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createApp } from '../server/app.js';

function httpGet(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET', headers }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        text: () => Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.on('error', reject);
    req.end();
  });
}

async function startServer(t, handler) {
  const server = http.createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('Vercel host verification enforces allowlisted Vercel or custom origins', async t => {
  const app = createApp({
    env: {
      VERCEL: '1',
      VERCEL_URL: 'algoprix-preview.vercel.app',
      VERCEL_PROJECT_PRODUCTION_URL: 'algoprix.vercel.app',
      APP_ORIGIN: 'https://custom.algoprix.test'
    }
  });
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { app.close(resolve); app.closeAllConnections(); }));
  const url = `http://127.0.0.1:${app.address().port}`;

  const allowedPreview = await httpGet(`${url}/api/health`, { Host: 'algoprix-preview.vercel.app' });
  assert.equal(allowedPreview.status, 200);

  const allowedProd = await httpGet(`${url}/api/health`, { Host: 'algoprix.vercel.app' });
  assert.equal(allowedProd.status, 200);

  const allowedCustom = await httpGet(`${url}/api/health`, { Host: 'custom.algoprix.test', Origin: 'https://custom.algoprix.test' });
  assert.equal(allowedCustom.status, 200);

  const badOrigin = await httpGet(`${url}/api/practice/sections`, { Host: 'algoprix.vercel.app', Origin: 'https://evil.example' });
  assert.equal(badOrigin.status, 403);

  const badHost = await httpGet(`${url}/api/health`, { Host: 'evil.example' });
  assert.equal(badHost.status, 403);
});

test('Vercel serverless entrypoint serves dashboard at / and playground at /playground', async t => {
  const saved = {
    VERCEL: process.env.VERCEL,
    VERCEL_URL: process.env.VERCEL_URL,
    MONGO_URI: process.env.MONGO_URI
  };
  process.env.VERCEL = '1';
  process.env.VERCEL_URL = 'algoprix-unit.vercel.app';
  delete process.env.MONGO_URI;
  t.after(() => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  });

  const { default: handler } = await import('../api/index.js');
  const url = await startServer(t, handler);

  const home = await httpGet(`${url}/`, { Host: 'algoprix-unit.vercel.app' });
  assert.equal(home.status, 200);
  assert.match(home.headers['content-security-policy'] || '', /default-src 'self'/);
  assert.match(home.text(), /dashboard\.js/);
  assert.match(home.text(), /<link rel="preload" as="image" href="\/robot-realistic\.webp"/);
  assert.match(home.text(), /<img class="robot robot-render" src="\/robot-realistic\.webp"/);
  assert.doesNotMatch(home.text(), /<svg class="robot"/);

  const robotImg = await httpGet(`${url}/robot-realistic.webp`, { Host: 'algoprix-unit.vercel.app' });
  assert.equal(robotImg.status, 200);
  assert.match(robotImg.headers['content-type'] || '', /image\/webp/);

  const playground = await httpGet(`${url}/playground`, { Host: 'algoprix-unit.vercel.app' });
  assert.equal(playground.status, 200);
  assert.match(playground.text(), /app\.js/);

  const learn = await httpGet(`${url}/learn`, { Host: 'algoprix-unit.vercel.app' });
  assert.equal(learn.status, 200);

  const health = await httpGet(`${url}/api/health`, { Host: 'algoprix-unit.vercel.app' });
  assert.equal(health.status, 200);
  const info = JSON.parse(health.text());
  assert.equal(info.ok, true);
  assert.equal(info.accountsConfigured, false);
});

test('vercel.json routes requests to serverless entrypoint with public bundle included', async () => {
  const cfg = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.equal(cfg.outputDirectory, '.vercel-static');
  assert.equal(cfg.functions['api/index.js']?.includeFiles, 'public/**');
  assert.deepEqual(cfg.rewrites, [{ source: '/(.*)', destination: '/api/index.js' }]);
});
