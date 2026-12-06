import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createSkyGlassServer,
  isAllowedLocalHost,
  isAllowedLocalOrigin,
  resolvePublicPath
} from '../src/server.js';
import { resetCometCacheForTest } from '../src/core/comets.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

function rawRequest(port, { method = 'GET', reqPath = '/', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: '127.0.0.1',
        port,
        path: reqPath,
        method,
        headers
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );
    req.on('error', reject);
    if (body !== null) req.write(body);
    req.end();
  });
}

test('resolvePublicPath rejects parent traversal and sibling-prefix paths', () => {
  assert.equal(resolvePublicPath(PUBLIC_DIR, '/'), path.join(PUBLIC_DIR, 'index.html'));
  assert.equal(resolvePublicPath(PUBLIC_DIR, '/sky-engine.js'), path.join(PUBLIC_DIR, 'sky-engine.js'));
  assert.equal(resolvePublicPath(PUBLIC_DIR, '/../package.json'), null);
  assert.equal(resolvePublicPath(PUBLIC_DIR, '/../public-secret/secret.txt'), null);
  assert.equal(resolvePublicPath(PUBLIC_DIR, '/%2e%2e/package.json'), null);
});

test('isAllowedLocalHost and isAllowedLocalOrigin enforce strict local allowlist', () => {
  assert.equal(isAllowedLocalHost('127.0.0.1:47890', 47890), true);
  assert.equal(isAllowedLocalHost('localhost:47890', 47890), true);
  assert.equal(isAllowedLocalHost('evil.example:47890', 47890), false);
  assert.equal(isAllowedLocalHost('127.0.0.1:9999', 47890), false);

  assert.equal(isAllowedLocalOrigin('http://127.0.0.1:47890'), true);
  assert.equal(isAllowedLocalOrigin('https://127.0.0.1:54321'), true);
  assert.equal(isAllowedLocalOrigin('https://localhost:51234'), true);
  assert.equal(isAllowedLocalOrigin('https://evil.example'), false);
  assert.equal(isAllowedLocalOrigin('null'), false);
  assert.equal(isAllowedLocalOrigin(''), false);
});

test('HTTP server security gates, CORS, and /api/comets route work correctly', async (t) => {
  const origFetch = globalThis.fetch;
  resetCometCacheForTest();
  globalThis.fetch = async () => {
    throw new Error('offline in test');
  };

  const server = createSkyGlassServer({ port: 0, host: '127.0.0.1' });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  t.after(async () => {
    globalThis.fetch = origFetch;
    resetCometCacheForTest();
    await new Promise((resolve) => server.close(resolve));
  });

  const home = await rawRequest(port, {
    method: 'GET',
    reqPath: '/',
    headers: { Host: `127.0.0.1:${port}` }
  });
  assert.equal(home.status, 200);
  assert.equal(home.headers['access-control-allow-origin'], undefined);

  const badHost = await rawRequest(port, {
    method: 'GET',
    reqPath: '/api/config',
    headers: { Host: 'evil.example' }
  });
  assert.equal(badHost.status, 403);

  const evilOriginPost = await rawRequest(port, {
    method: 'POST',
    reqPath: '/api/config',
    headers: {
      Host: `127.0.0.1:${port}`,
      Origin: 'https://evil.example',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ city: 'Evil' })
  });
  assert.equal(evilOriginPost.status, 403);

  const nullOriginPost = await rawRequest(port, {
    method: 'POST',
    reqPath: '/api/config',
    headers: {
      Host: `127.0.0.1:${port}`,
      Origin: 'null',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ city: 'NullOrigin' })
  });
  assert.equal(nullOriginPost.status, 403);

  const desktopPreflight = await rawRequest(port, {
    method: 'OPTIONS',
    reqPath: '/api/config',
    headers: {
      Host: `127.0.0.1:${port}`,
      Origin: 'https://127.0.0.1:54321'
    }
  });
  assert.equal(desktopPreflight.status, 204);
  assert.equal(desktopPreflight.headers['access-control-allow-origin'], 'https://127.0.0.1:54321');
  assert.match(String(desktopPreflight.headers.vary || ''), /Origin/);

  const evilPreflight = await rawRequest(port, {
    method: 'OPTIONS',
    reqPath: '/api/config',
    headers: {
      Host: `127.0.0.1:${port}`,
      Origin: 'https://evil.example'
    }
  });
  assert.equal(evilPreflight.status, 403);

  const localAgentPost = await rawRequest(port, {
    method: 'POST',
    reqPath: '/api/agent',
    headers: {
      Host: `127.0.0.1:${port}`,
      Origin: `http://127.0.0.1:${port}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ quota: 90 })
  });
  assert.equal(localAgentPost.status, 200);
  assert.equal(localAgentPost.headers['access-control-allow-origin'], `http://127.0.0.1:${port}`);

  const cometsRes = await rawRequest(port, {
    method: 'GET',
    reqPath: `/api/comets?utcMs=${Date.UTC(2027, 1, 10, 14, 0, 0)}`,
    headers: { Host: `127.0.0.1:${port}` }
  });
  assert.equal(cometsRes.status, 200);
  const cometsJson = JSON.parse(cometsRes.body);
  assert.equal(cometsJson.source, 'fallback');
  assert.equal(cometsJson.brightest?.id, '2P');
});
