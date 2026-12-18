import net from 'node:net';
import crypto from 'node:crypto';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

export function isLoopbackHost(hostname) {
  const clean = String(hostname || '').trim().replace(/^\[|\]$/g, '').toLowerCase();
  return clean === '127.0.0.1' || clean === 'localhost' || clean === '::1' || clean === '::ffff:127.0.0.1';
}

export function assertLoopbackUrl(rawUrl, allowedProtocols = ['http:', 'https:', 'ws:']) {
  const parsed = new URL(String(rawUrl || ''));
  if (!allowedProtocols.includes(parsed.protocol)) {
    throw new Error(`Unsupported CDP protocol: ${parsed.protocol}`);
  }
  if (!isLoopbackHost(parsed.hostname)) {
    throw new Error(`Refusing non-loopback CDP host: ${parsed.hostname}`);
  }
  return parsed;
}

export function validatePort(port, fallback = 47922) {
  const n = Number(port);
  return Number.isInteger(n) && n >= 1024 && n <= 65535 ? n : fallback;
}

export async function getCdpVersion(port, timeoutMs = 1500) {
  const p = Number(port);
  if (!Number.isInteger(p) || p < 1 || p > 65535) return null;
  try {
    const res = await fetch(`http://127.0.0.1:${p}/json/version`, {
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

export async function listCdpTargets(port, timeoutMs = 2000) {
  const p = Number(port);
  if (!Number.isInteger(p) || p < 1 || p > 65535) return [];
  try {
    const res = await fetch(`http://127.0.0.1:${p}/json/list`, {
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function isAntigravityVersion(versionObj) {
  if (!versionObj || typeof versionObj !== 'object') return false;
  const ua = String(versionObj['User-Agent'] || versionObj.Browser || '');
  return /antigravity/i.test(ua);
}

export function isHubPageTarget(target, { excludePorts = [47890] } = {}) {
  if (!target || target.type !== 'page' || typeof target.webSocketDebuggerUrl !== 'string') {
    return false;
  }
  const rawUrl = String(target.url || '');
  if (!/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d+\//i.test(rawUrl)) {
    return false;
  }
  if (/skyglass/i.test(String(target.title || ''))) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (Array.isArray(excludePorts) && excludePorts.includes(Number(parsed.port))) {
      return false;
    }
  } catch {
    return false;
  }
  return true;
}

function encodeWsFrame(opcode, payloadBuf) {
  const payload = Buffer.isBuffer(payloadBuf) ? payloadBuf : Buffer.from(payloadBuf || '');
  const len = payload.length;
  const maskKey = crypto.randomBytes(4);
  let header;
  if (len < 126) {
    header = Buffer.allocUnsafe(2);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | len;
  } else if (len <= 65535) {
    header = Buffer.allocUnsafe(4);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.allocUnsafe(10);
    header[0] = 0x80 | (opcode & 0x0f);
    header[1] = 0x80 | 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  const masked = Buffer.allocUnsafe(len);
  for (let i = 0; i < len; i++) {
    masked[i] = payload[i] ^ maskKey[i & 3];
  }
  return Buffer.concat([header, maskKey, masked]);
}

function parseNextWsFrame(buf) {
  if (buf.length < 2) return null;
  const b0 = buf[0];
  const b1 = buf[1];
  const fin = (b0 & 0x80) !== 0;
  const opcode = b0 & 0x0f;
  const masked = (b1 & 0x80) !== 0;
  let len = b1 & 0x7f;
  let offset = 2;

  if (len === 126) {
    if (buf.length < 4) return null;
    len = buf.readUInt16BE(2);
    offset = 4;
  } else if (len === 127) {
    if (buf.length < 10) return null;
    const bigLen = buf.readBigUInt64BE(2);
    if (bigLen > BigInt(32 * 1024 * 1024)) {
      throw new Error('CDP WebSocket frame exceeds 32 MiB');
    }
    len = Number(bigLen);
    offset = 10;
  }

  const maskSize = masked ? 4 : 0;
  if (buf.length < offset + maskSize + len) return null;

  let payload = buf.subarray(offset + maskSize, offset + maskSize + len);
  if (masked) {
    const key = buf.subarray(offset, offset + 4);
    const unmasked = Buffer.allocUnsafe(len);
    for (let i = 0; i < len; i++) {
      unmasked[i] = payload[i] ^ key[i & 3];
    }
    payload = unmasked;
  }

  return {
    fin,
    opcode,
    payload,
    consumed: offset + maskSize + len
  };
}

export function cdpBatch(wsUrl, commands, timeoutMs = 8000) {
  const list = Array.isArray(commands) ? commands : [];
  if (!list.length) return Promise.resolve([]);

  const parsed = assertLoopbackUrl(wsUrl, ['ws:']);
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const port = Number(parsed.port || 80);
  const wsPath = `${parsed.pathname || '/'}${parsed.search || ''}`;

  return new Promise((resolve, reject) => {
    const wsKey = crypto.randomBytes(16).toString('base64');
    const expectedAccept = crypto.createHash('sha1').update(wsKey + WS_GUID).digest('base64');

    let settled = false;
    let upgraded = false;
    let rxBuf = Buffer.alloc(0);
    let fragOpcode = 0;
    let fragChunks = [];

    const results = new Array(list.length);
    let remaining = list.length;

    const timer = setTimeout(() => {
      fail(new Error(`CDP request timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    const socket = net.createConnection({ host, port });

    function finishOk() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        socket.write(encodeWsFrame(0x08, Buffer.alloc(0)));
      } catch {
        // Ignore close write errors
      }
      socket.end();
      resolve(results);
    }

    function fail(err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      socket.destroy();
      reject(err instanceof Error ? err : new Error(String(err)));
    }

    function handleMessageText(text) {
      let msg;
      try {
        msg = JSON.parse(text);
      } catch {
        return;
      }
      if (!msg || typeof msg.id !== 'number') return;
      const idx = msg.id - 1;
      if (idx < 0 || idx >= list.length || results[idx] !== undefined) return;
      if (msg.error) {
        fail(new Error(msg.error.message || `CDP error ${msg.error.code || ''}`.trim()));
        return;
      }
      results[idx] = msg.result ?? {};
      remaining -= 1;
      if (remaining === 0) finishOk();
    }

    function drainFrames() {
      while (!settled) {
        const frame = parseNextWsFrame(rxBuf);
        if (!frame) break;
        rxBuf = rxBuf.subarray(frame.consumed);

        if (frame.opcode === 0x08) {
          if (remaining === 0) finishOk();
          else fail(new Error('CDP WebSocket closed before response'));
          break;
        }
        if (frame.opcode === 0x09) {
          try {
            socket.write(encodeWsFrame(0x0a, frame.payload));
          } catch {
            // Ignore pong write error
          }
          continue;
        }
        if (frame.opcode === 0x0a) continue;

        if (frame.opcode === 0x01 || frame.opcode === 0x02) {
          if (frame.fin) {
            handleMessageText(frame.payload.toString('utf8'));
          } else {
            fragOpcode = frame.opcode;
            fragChunks = [frame.payload];
          }
        } else if (frame.opcode === 0x00 && fragOpcode) {
          fragChunks.push(frame.payload);
          if (frame.fin) {
            const joined = Buffer.concat(fragChunks);
            fragOpcode = 0;
            fragChunks = [];
            handleMessageText(joined.toString('utf8'));
          }
        }
      }
    }

    socket.on('connect', () => {
      const req = [
        `GET ${wsPath} HTTP/1.1`,
        `Host: ${parsed.host}`,
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Key: ${wsKey}`,
        'Sec-WebSocket-Version: 13',
        '',
        ''
      ].join('\r\n');
      socket.write(req);
    });

    socket.on('data', (chunk) => {
      if (settled) return;
      rxBuf = rxBuf.length ? Buffer.concat([rxBuf, chunk]) : chunk;

      if (!upgraded) {
        const hdrEnd = rxBuf.indexOf('\r\n\r\n');
        if (hdrEnd === -1) {
          if (rxBuf.length > 16384) fail(new Error('Oversized CDP handshake response'));
          return;
        }
        const rawHdr = rxBuf.subarray(0, hdrEnd).toString('latin1');
        rxBuf = rxBuf.subarray(hdrEnd + 4);
        const lines = rawHdr.split('\r\n');
        if (!/^HTTP\/1\.1\s+101\b/i.test(lines[0] || '')) {
          fail(new Error(`CDP WebSocket upgrade failed: ${lines[0] || 'unknown'}`));
          return;
        }
        const headers = {};
        for (let i = 1; i < lines.length; i++) {
          const sep = lines[i].indexOf(':');
          if (sep > 0) {
            headers[lines[i].slice(0, sep).trim().toLowerCase()] = lines[i].slice(sep + 1).trim();
          }
        }
        if (headers['sec-websocket-accept'] !== expectedAccept) {
          fail(new Error('Invalid CDP Sec-WebSocket-Accept header'));
          return;
        }
        upgraded = true;
        for (let i = 0; i < list.length; i++) {
          const payload = JSON.stringify({
            id: i + 1,
            method: list[i].method,
            params: list[i].params || {}
          });
          socket.write(encodeWsFrame(0x01, Buffer.from(payload, 'utf8')));
        }
      }

      try {
        drainFrames();
      } catch (err) {
        fail(err);
      }
    });

    socket.on('error', (err) => fail(err));
    socket.on('end', () => {
      if (!settled) fail(new Error('CDP socket ended unexpectedly'));
    });
  });
}

export async function cdpSend(wsUrl, method, params = {}, timeoutMs = 5000) {
  const [result] = await cdpBatch(wsUrl, [{ method, params }], timeoutMs);
  return result;
}
