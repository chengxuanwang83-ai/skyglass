import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CANDIDATE_PATHS = [
  process.env.SKYGLASS_SERVER_PATH,
  path.resolve(__dirname, '..', '..', '..', 'src', 'server.js')
].filter(Boolean);

const SERVER_SCRIPT = CANDIDATE_PATHS.find((p) => fs.existsSync(p));
const BASE_URL = 'http://127.0.0.1:47890';
const BRIDGE_ID = randomUUID();
const GRACE_MS = 120000;

let heartbeatTimer = null;
let exiting = false;

async function isServerAlive() {
  try {
    const res = await fetch(`${BASE_URL}/api/config`, {
      signal: AbortSignal.timeout(1500)
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function sendHeartbeat() {
  try {
    await fetch(`${BASE_URL}/api/lifecycle/heartbeat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bridgeId: BRIDGE_ID }),
      signal: AbortSignal.timeout(2000)
    });
  } catch {
    // Ignore transient heartbeat errors
  }
}

async function sendBridgeExit() {
  try {
    await fetch(`${BASE_URL}/api/lifecycle/bridge-exit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bridgeId: BRIDGE_ID, graceMs: GRACE_MS }),
      signal: AbortSignal.timeout(600)
    });
  } catch {
    // Ignore shutdown notification errors
  }
}

function spawnDetachedWmiWindows(serverScript, cwd) {
  return new Promise((resolve) => {
    const psScript =
      "$cmd = '\"' + $env:SG_NODE + '\" \"' + $env:SG_SERVER + '\" --managed-by-bridge';" +
      '$res = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $cmd; CurrentDirectory = $env:SG_CWD };' +
      'if ($res.ReturnValue -ne 0) { exit 1 }';

    const ps = spawn('powershell.exe', ['-NoProfile', '-Command', psScript], {
      windowsHide: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        SG_NODE: process.execPath,
        SG_SERVER: serverScript,
        SG_CWD: cwd
      }
    });

    const timer = setTimeout(() => resolve(false), 4000);
    ps.on('exit', (code) => {
      clearTimeout(timer);
      resolve(code === 0);
    });
    ps.on('error', () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}

function spawnDetachedFallback(serverScript, cwd) {
  try {
    const child = spawn(process.execPath, [serverScript, '--managed-by-bridge'], {
      cwd,
      detached: true,
      windowsHide: true,
      stdio: 'ignore'
    });
    child.unref();
    return true;
  } catch (err) {
    console.error('Failed to spawn SkyGlass server:', err.message);
    return false;
  }
}

async function ensureServerRunning() {
  if (!SERVER_SCRIPT) return;
  const cwd = path.resolve(path.dirname(SERVER_SCRIPT), '..');

  if (!(await isServerAlive())) {
    const okWmi = process.platform === 'win32'
      ? await spawnDetachedWmiWindows(SERVER_SCRIPT, cwd)
      : false;
    if (!okWmi) {
      spawnDetachedFallback(SERVER_SCRIPT, cwd);
    }

    for (let i = 0; i < 16; i++) {
      if (await isServerAlive()) break;
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  await sendHeartbeat();
  heartbeatTimer = setInterval(sendHeartbeat, 15000);
  heartbeatTimer.unref();
}

async function handleShutdown() {
  if (exiting) return;
  exiting = true;
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  await sendBridgeExit();
  process.exit(0);
}

process.on('SIGINT', () => {
  handleShutdown();
});
process.on('SIGTERM', () => {
  handleShutdown();
});

function sendRpc(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function handleMessage(msg) {
  const { id, method } = msg || {};
  if (!method || id === undefined || id === null) return;

  if (method === 'initialize') {
    sendRpc({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {}, resources: {} },
        serverInfo: { name: 'skyglass-autostart', version: '0.2.0' }
      }
    });
    return;
  }

  if (method === 'ping') {
    sendRpc({ jsonrpc: '2.0', id, result: {} });
    return;
  }

  if (method === 'tools/list') {
    sendRpc({ jsonrpc: '2.0', id, result: { tools: [] } });
    return;
  }

  if (method === 'resources/list') {
    sendRpc({ jsonrpc: '2.0', id, result: { resources: [] } });
    return;
  }

  sendRpc({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` }
  });
}

ensureServerRunning();

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  const lines = buffer.split(/\r?\n/);
  buffer = lines.pop() ?? '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      handleMessage(JSON.parse(trimmed));
    } catch {
      // Ignore malformed line
    }
  }
});
process.stdin.on('end', () => {
  handleShutdown();
});
process.stdin.on('close', () => {
  handleShutdown();
});
