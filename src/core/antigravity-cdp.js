import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import {
  cdpSend,
  getCdpVersion,
  isAntigravityVersion,
  isHubPageTarget,
  listCdpTargets,
  validatePort
} from './cdp-client.js';

const execFileAsync = promisify(execFile);

export const DEFAULT_CDP_PORT = validatePort(process.env.SKYGLASS_CDP_PORT, 47922);

const BUNDLE_FILES = [
  'public/sky-engine.js',
  'src/core/astronomy.js',
  'public/glass.css',
  'adapters/antigravity-patch/theme.css',
  'adapters/antigravity-patch/renderer.js'
];

const bundleCache = new Map();

function stripModuleExports(source) {
  return source.replace(/export function /g, 'function ').replace(/export class /g, 'class ');
}

export async function buildCdpBundle(rootDir) {
  const absRoot = path.resolve(rootDir);
  const stats = await Promise.all(
    BUNDLE_FILES.map((rel) => fs.stat(path.join(absRoot, rel)))
  );
  const sig = stats.map((st) => `${st.size}:${Math.trunc(st.mtimeMs)}`).join('|');
  const cached = bundleCache.get(absRoot);
  if (cached && cached.sig === sig) {
    return { code: cached.code, hash: cached.hash };
  }

  const [skyEngineSrc, astronomySrc, glassCss, themeCss, rendererSrc] = await Promise.all(
    BUNDLE_FILES.map((rel) => fs.readFile(path.join(absRoot, rel), 'utf8'))
  );

  const css = `${glassCss}\n${themeCss}`;
  const js =
    `const SkyEngine = (() => {\n${stripModuleExports(skyEngineSrc)}\nreturn SkyEngine;\n})();\n` +
    `const computeAstronomy = (() => {\n${stripModuleExports(astronomySrc)}\nreturn computeAstronomy;\n})();\n` +
    `const css = ${JSON.stringify(css)};\n${rendererSrc}`;

  const hash = crypto.createHash('sha256').update(js, 'utf8').digest('hex').slice(0, 16);
  const code =
    `\n;/* SkyGlass Antigravity CDP adapter */\n` +
    `(() => {\n` +
    `if (globalThis.__SKYGLASS_ASAR_PATCHED__) return "legacy-patched";\n` +
    `if (globalThis.__SKYGLASS_BUNDLE_HASH__ === "${hash}" && document.getElementById("sg-switch")) return "already";\n` +
    `globalThis.__SKYGLASS_BUNDLE_HASH__ = "${hash}";\n` +
    `${js}\n` +
    `return "injected";\n` +
    `})();\n`;

  bundleCache.set(absRoot, { sig, code, hash });
  return { code, hash };
}

export function findAntigravityExecutable(platform = process.platform, env = process.env) {
  const candidates = [];
  if (env.SKYGLASS_ANTIGRAVITY_EXE) {
    candidates.push(env.SKYGLASS_ANTIGRAVITY_EXE);
  }
  if (platform === 'win32') {
    const localApp = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    const progFiles = env.ProgramFiles || 'C:\\Program Files';
    candidates.push(
      path.join(localApp, 'Programs', 'Antigravity', 'Antigravity.exe'),
      path.join(localApp, 'Programs', 'antigravity', 'Antigravity.exe'),
      path.join(progFiles, 'Antigravity', 'Antigravity.exe')
    );
  } else if (platform === 'darwin') {
    candidates.push(
      '/Applications/Antigravity.app/Contents/MacOS/Antigravity',
      path.join(os.homedir(), 'Applications', 'Antigravity.app', 'Contents', 'MacOS', 'Antigravity')
    );
  } else {
    candidates.push(
      '/usr/bin/antigravity',
      '/opt/Antigravity/antigravity',
      path.join(os.homedir(), '.local', 'bin', 'antigravity')
    );
  }

  for (const candidate of candidates) {
    try {
      if (candidate && fsSync.existsSync(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore permission or stat error
    }
  }
  return null;
}

export async function isAntigravityRunning(platform = process.platform) {
  try {
    if (platform === 'win32') {
      const { stdout } = await execFileAsync(
        'tasklist',
        ['/FI', 'IMAGENAME eq Antigravity.exe', '/NH'],
        { windowsHide: true, timeout: 3000 }
      );
      return /Antigravity\.exe/i.test(stdout);
    }
    const { stdout } = await execFileAsync('pgrep', ['-x', 'Antigravity'], { timeout: 3000 });
    return stdout.trim().length > 0;
  } catch {
    return false;
  }
}

export async function createCdpShortcut({
  port = DEFAULT_CDP_PORT,
  rootDir,
  platform = process.platform,
  env = process.env
} = {}) {
  const safePort = validatePort(port, DEFAULT_CDP_PORT);
  const exePath = findAntigravityExecutable(platform, env);
  const flags = `--remote-debugging-port=${safePort} --remote-debugging-address=127.0.0.1`;

  if (platform === 'win32') {
    if (!exePath) {
      return { ok: false, error: 'Antigravity executable not found' };
    }
    const desktopDir = path.join(os.homedir(), 'Desktop');
    const shortcutPath = path.join(desktopDir, 'Antigravity (SkyGlass).lnk');
    const psScript = `
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($env:SG_SHORTCUT_PATH)
$sc.TargetPath = $env:SG_TARGET_EXE
$sc.Arguments = $env:SG_TARGET_ARGS
$sc.WorkingDirectory = $env:SG_TARGET_DIR
$sc.Description = 'Launch Antigravity with SkyGlass CDP styling'
$sc.Save()
`;
    await execFileAsync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-Command', psScript],
      {
        windowsHide: true,
        timeout: 8000,
        env: {
          ...process.env,
          SG_SHORTCUT_PATH: shortcutPath,
          SG_TARGET_EXE: exePath,
          SG_TARGET_ARGS: flags,
          SG_TARGET_DIR: path.dirname(exePath)
        }
      }
    );
    return {
      ok: true,
      platform,
      shortcutPath,
      exePath,
      command: `"${exePath}" ${flags}`
    };
  }

  const launcherPath = path.join(path.resolve(rootDir || '.'), 'adapters/antigravity-cdp/launch-antigravity.sh');
  try {
    await fs.chmod(launcherPath, 0o755);
  } catch {
    // Ignore chmod error if script does not exist in test environments
  }
  const command = exePath ? `"${exePath}" ${flags}` : `open -a Antigravity --args ${flags}`;
  return {
    ok: true,
    platform,
    shortcutPath: launcherPath,
    exePath,
    command
  };
}

export async function launchAntigravityWithCdp({
  port = DEFAULT_CDP_PORT,
  platform = process.platform,
  env = process.env
} = {}) {
  const safePort = validatePort(port, DEFAULT_CDP_PORT);
  const ver = await getCdpVersion(safePort, 1000);
  if (isAntigravityVersion(ver)) {
    return { ok: true, alreadyConnected: true, port: safePort };
  }

  if (await isAntigravityRunning(platform)) {
    return {
      ok: false,
      runningWithoutCdp: true,
      port: safePort,
      error: 'Antigravity is already running without CDP debugging port'
    };
  }

  const exePath = findAntigravityExecutable(platform, env);
  if (!exePath) {
    return { ok: false, port: safePort, error: 'Antigravity executable not found' };
  }

  const args = [`--remote-debugging-port=${safePort}`, '--remote-debugging-address=127.0.0.1'];
  const child = spawn(exePath, args, {
    cwd: path.dirname(exePath),
    detached: true,
    stdio: 'ignore',
    windowsHide: false
  });
  child.unref();
  return { ok: true, launched: true, port: safePort, exePath };
}

export function createAntigravityCdpManager({
  rootDir,
  port = DEFAULT_CDP_PORT,
  ports,
  serverPort = Number(process.env.PORT || 47890),
  pollMs = 3500
} = {}) {
  const primaryPort = validatePort(port, DEFAULT_CDP_PORT);
  const candidatePorts = Array.isArray(ports) && ports.length
    ? [...new Set(ports.map((p) => validatePort(p, primaryPort)))]
    : [...new Set([primaryPort, 9222])];

  let timer = null;
  let syncing = false;
  let snapshot = {
    port: primaryPort,
    activePort: null,
    connected: false,
    browser: null,
    targets: 0,
    injected: 0,
    skippedLegacy: false,
    lastSyncAt: null,
    lastError: null
  };

  async function probeActivePort() {
    for (const candidate of candidatePorts) {
      const version = await getCdpVersion(candidate, 900);
      if (isAntigravityVersion(version)) {
        return { port: candidate, version };
      }
    }
    return null;
  }

  async function syncNow() {
    if (syncing) return getStatus();
    syncing = true;
    try {
      const hit = await probeActivePort();
      if (!hit) {
        snapshot = {
          port: primaryPort,
          activePort: null,
          connected: false,
          browser: null,
          targets: 0,
          injected: 0,
          skippedLegacy: false,
          lastSyncAt: Date.now(),
          lastError: null
        };
        return getStatus();
      }

      const candidates = (await listCdpTargets(hit.port, 1500)).filter((t) =>
        isHubPageTarget(t, { excludePorts: [serverPort] })
      );
      let hubTargets = 0;
      let injected = 0;
      let skippedLegacy = false;
      let bundle = null;

      for (const target of candidates) {
        const probeRes = await cdpSend(
          target.webSocketDebuggerUrl,
          'Runtime.evaluate',
          {
            expression:
              '({hasSwitch:Boolean(document.getElementById("sg-switch")),hash:globalThis.__SKYGLASS_BUNDLE_HASH__||null,legacy:Boolean(globalThis.__SKYGLASS_ASAR_PATCHED__),isHubDom:Boolean(document.querySelector(".agy-shell, .agy-inset-shell, [data-main-content-body], [data-agy-theme]"))&&!document.getElementById("sky-canvas")})',
            returnByValue: true
          },
          3500
        );
        const info = probeRes?.result?.value || {};
        if (!info.isHubDom) {
          continue;
        }
        hubTargets += 1;
        if (info.legacy) {
          skippedLegacy = true;
          continue;
        }
        if (!bundle) {
          bundle = await buildCdpBundle(rootDir);
        }
        if (!info.hasSwitch || info.hash !== bundle.hash) {
          await cdpSend(
            target.webSocketDebuggerUrl,
            'Runtime.evaluate',
            {
              expression: bundle.code,
              returnByValue: true
            },
            7000
          );
          injected += 1;
        }
      }

      snapshot = {
        port: primaryPort,
        activePort: hit.port,
        connected: true,
        browser: hit.version['User-Agent'] || hit.version.Browser || 'Antigravity',
        targets: hubTargets,
        injected,
        skippedLegacy,
        lastSyncAt: Date.now(),
        lastError: null
      };
      return getStatus();
    } catch (err) {
      snapshot = {
        ...snapshot,
        lastSyncAt: Date.now(),
        lastError: err?.message || 'CDP sync failed'
      };
      return getStatus();
    } finally {
      syncing = false;
    }
  }

  function getStatus() {
    const exePath = findAntigravityExecutable();
    return {
      ...snapshot,
      exePath,
      exeFound: Boolean(exePath)
    };
  }

  function start() {
    if (timer) return;
    syncNow().catch(() => {});
    timer = setInterval(() => {
      syncNow().catch(() => {});
    }, pollMs);
    if (typeof timer.unref === 'function') timer.unref();
  }

  function stop() {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
  }

  return {
    port: primaryPort,
    syncNow,
    getStatus,
    start,
    stop
  };
}
