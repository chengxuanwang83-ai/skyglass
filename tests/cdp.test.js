import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import {
  assertLoopbackUrl,
  cdpBatch,
  cdpSend,
  isAntigravityVersion,
  isHubPageTarget
} from '../src/core/cdp-client.js';
import {
  buildCdpBundle,
  createAntigravityCdpManager
} from '../src/core/antigravity-cdp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function encodeServerFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf || '', 'utf8');
  const len = payload.length;
  let hdr;
  if (len < 126) {
    hdr = Buffer.from([0x80 | (opcode & 0x0f), len]);
  } else if (len <= 65535) {
    hdr = Buffer.allocUnsafe(4);
    hdr[0] = 0x80 | (opcode & 0x0f);
    hdr[1] = 126;
    hdr.writeUInt16BE(len, 2);
  } else {
    hdr = Buffer.allocUnsafe(10);
    hdr[0] = 0x80 | (opcode & 0x0f);
    hdr[1] = 127;
    hdr.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([hdr, payload]);
}

function readClientFrame(buf) {
  if (buf.length < 2) return null;
  const opcode = buf[0] & 0x0f;
  const masked = (buf[1] & 0x80) !== 0;
  let len = buf[1] & 0x7f;
  let offset = 2;
  if (len === 126) {
    if (buf.length < 4) return null;
    len = buf.readUInt16BE(2);
    offset = 4;
  } else if (len === 127) {
    if (buf.length < 10) return null;
    len = Number(buf.readBigUInt64BE(2));
    offset = 10;
  }
  const maskSize = masked ? 4 : 0;
  if (buf.length < offset + maskSize + len) return null;
  let payload = buf.subarray(offset + maskSize, offset + maskSize + len);
  if (masked) {
    const key = buf.subarray(offset, offset + 4);
    const out = Buffer.allocUnsafe(len);
    for (let i = 0; i < len; i++) out[i] = payload[i] ^ key[i & 3];
    payload = out;
  }
  return { opcode, payload, consumed: offset + maskSize + len };
}

async function startMockCdpServer(state) {
  const server = http.createServer((req, res) => {
    const port = server.address().port;
    if (req.url === '/json/version') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(state.version));
      return;
    }
    if (req.url === '/json/list') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify([
          {
            id: 'hub-1',
            type: 'page',
            title: 'Antigravity',
            url: 'http://127.0.0.1:51234/',
            webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/page/hub-1`
          },
          {
            id: 'devtools-1',
            type: 'page',
            title: 'DevTools',
            url: 'devtools://devtools/bundled/inspector.html',
            webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/page/devtools-1`
          }
        ])
      );
      return;
    }
    res.writeHead(404);
    res.end();
  });

  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    const accept = crypto
      .createHash('sha1')
      .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
      .digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        ''
      ].join('\r\n')
    );

    let rx = Buffer.alloc(0);
    socket.on('data', (chunk) => {
      rx = Buffer.concat([rx, chunk]);
      while (true) {
        const frame = readClientFrame(rx);
        if (!frame) break;
        rx = rx.subarray(frame.consumed);
        if (frame.opcode === 0x08) {
          socket.end(encodeServerFrame(0x08, Buffer.alloc(0)));
          return;
        }
        if (frame.opcode === 0x01) {
          const msg = JSON.parse(frame.payload.toString('utf8'));
          const result = state.onCommand(msg);
          socket.write(encodeServerFrame(0x01, JSON.stringify({ id: msg.id, result })));
        }
      }
    });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

test('CDP host allowlist, Antigravity version check, and Hub target filtering', () => {
  assert.doesNotThrow(() => assertLoopbackUrl('ws://127.0.0.1:47922/devtools/page/1', ['ws:']));
  assert.doesNotThrow(() => assertLoopbackUrl('ws://localhost:9222/devtools/page/1', ['ws:']));
  assert.throws(() => assertLoopbackUrl('ws://evil.example:47922/devtools/page/1', ['ws:']));
  assert.throws(() => assertLoopbackUrl('wss://127.0.0.1:47922/devtools/page/1', ['ws:']));

  assert.equal(
    isAntigravityVersion({
      Browser: 'Chrome/152.0.7977.167',
      'User-Agent': 'Mozilla/5.0 Antigravity/2.41.1 Electron/44.9.1 Safari/537.36'
    }),
    true
  );
  assert.equal(
    isAntigravityVersion({
      Browser: 'Chrome/132.0.0.0',
      'User-Agent': 'Mozilla/5.0 Chrome/132.0.0.0 Safari/537.36'
    }),
    false
  );

  assert.equal(
    isHubPageTarget({
      type: 'page',
      url: 'https://127.0.0.1:54321/',
      webSocketDebuggerUrl: 'ws://127.0.0.1:47922/devtools/page/1'
    }),
    true
  );
  assert.equal(
    isHubPageTarget({
      type: 'page',
      url: 'devtools://devtools/bundled/inspector.html',
      webSocketDebuggerUrl: 'ws://127.0.0.1:47922/devtools/page/2'
    }),
    false
  );
  assert.equal(
    isHubPageTarget({
      type: 'page',
      url: 'https://example.com/',
      webSocketDebuggerUrl: 'ws://127.0.0.1:47922/devtools/page/3'
    }),
    false
  );
  assert.equal(
    isHubPageTarget({
      type: 'page',
      title: 'SkyGlass Preview',
      url: 'http://127.0.0.1:47890/',
      webSocketDebuggerUrl: 'ws://127.0.0.1:47922/devtools/page/4'
    }),
    false
  );
  assert.equal(
    isHubPageTarget({
      type: 'page',
      title: 'SkyGlass Control Panel',
      url: 'http://127.0.0.1:51234/',
      webSocketDebuggerUrl: 'ws://127.0.0.1:47922/devtools/page/5'
    }),
    false
  );
});

test('buildCdpBundle builds valid self-contained V8 bundle with hash guard', async () => {
  const bundle = await buildCdpBundle(ROOT_DIR);
  assert.equal(bundle.hash.length, 16);
  assert.ok(bundle.code.includes('SkyEngine'));
  assert.ok(bundle.code.includes('computeAstronomy'));
  assert.ok(bundle.code.includes('__SKYGLASS_BUNDLE_HASH__'));
  new vm.Script(bundle.code);
});

test('AntigravityCdpManager injects large bundle cleanly, is idempotent, hot-reloads on hash change, and skips legacy patch', async (t) => {
  const pageState = { hasSwitch: false, hash: null, legacy: false, isHubDom: true };
  const evalLog = [];

  const mockState = {
    version: {
      Browser: 'Chrome/152.0.7977.167',
      'User-Agent': 'Mozilla/5.0 Antigravity/2.41.1 Chrome/152.0.7977.167 Electron/44.9.1'
    },
    onCommand(msg) {
      if (msg.method === 'Runtime.evaluate') {
        const expr = String(msg.params?.expression || '');
        evalLog.push(expr.length);
        if (expr.includes('__SKYGLASS_ASAR_PATCHED__') && expr.includes('hasSwitch')) {
          return { result: { value: { ...pageState } } };
        }
        const m = expr.match(/globalThis\.__SKYGLASS_BUNDLE_HASH__\s*=\s*"([0-9a-f]+)"/);
        if (m) {
          pageState.hasSwitch = true;
          pageState.hash = m[1];
          return { result: { value: 'injected' } };
        }
      }
      return { result: { value: null } };
    }
  };

  const server = await startMockCdpServer(mockState);
  const { port } = server.address();
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  // 1. Direct batch large-frame (>120 KB) roundtrip check
  const bigEcho = await cdpBatch(`ws://127.0.0.1:${port}/devtools/page/hub-1`, [
    { method: 'Custom.echo', params: { pad: 'x'.repeat(100000) } }
  ]);
  assert.equal(bigEcho.length, 1);

  const manager = createAntigravityCdpManager({ rootDir: ROOT_DIR, port, ports: [port] });

  // 2. First sync injects the ~270 KB SkyGlass bundle once
  const first = await manager.syncNow();
  assert.equal(first.connected, true);
  assert.equal(first.activePort, port);
  assert.equal(first.targets, 1);
  assert.equal(first.injected, 1);
  assert.equal(first.skippedLegacy, false);
  assert.ok(evalLog.some((len) => len > 200000));

  // 3. Second sync sees matching hash and avoids duplicate injection
  const second = await manager.syncNow();
  assert.equal(second.connected, true);
  assert.equal(second.injected, 0);

  // 4. Stale hash triggers clean hot-reload injection
  pageState.hash = 'stalehash0000000';
  const reloaded = await manager.syncNow();
  assert.equal(reloaded.injected, 1);

  // 5. Legacy app.asar patched client skips CDP injection safely
  pageState.legacy = true;
  pageState.hasSwitch = false;
  const legacyRes = await manager.syncNow();
  assert.equal(legacyRes.connected, true);
  assert.equal(legacyRes.injected, 0);
  assert.equal(legacyRes.skippedLegacy, true);

  // 5b. Non-Hub localhost tab (e.g. local dev server) is skipped without injection
  pageState.legacy = false;
  pageState.isHubDom = false;
  const nonHubRes = await manager.syncNow();
  assert.equal(nonHubRes.connected, true);
  assert.equal(nonHubRes.targets, 0);
  assert.equal(nonHubRes.injected, 0);

  // 6. Non-Antigravity browser on the port is ignored
  mockState.version = {
    Browser: 'Chrome/132.0.0.0',
    'User-Agent': 'Mozilla/5.0 Chrome/132.0.0.0 Safari/537.36'
  };
  const chromeRes = await manager.syncNow();
  assert.equal(chromeRes.connected, false);
});

test('cdpSend supports simple ping/command call', async (t) => {
  const server = await startMockCdpServer({
    version: { 'User-Agent': 'Antigravity/2.41.1' },
    onCommand: (msg) => ({ ok: msg.method })
  });
  const { port } = server.address();
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });
  const res = await cdpSend(`ws://127.0.0.1:${port}/devtools/page/hub-1`, 'Runtime.enable');
  assert.deepEqual(res, { ok: 'Runtime.enable' });
});
