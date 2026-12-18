import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_CDP_PORT,
  createAntigravityCdpManager,
  createCdpShortcut,
  launchAntigravityWithCdp
} from '../../src/core/antigravity-cdp.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..', '..');

const cmd = (process.argv[2] || 'status').toLowerCase();
const portArg = process.argv.find((a) => a.startsWith('--port='));
const port = portArg ? Number(portArg.slice('--port='.length)) : DEFAULT_CDP_PORT;

const manager = createAntigravityCdpManager({ rootDir: ROOT_DIR, port });

async function main() {
  if (cmd === 'status') {
    const status = await manager.syncNow();
    console.log(JSON.stringify(status, null, 2));
    return;
  }

  if (cmd === 'inject') {
    const status = await manager.syncNow();
    console.log(JSON.stringify(status, null, 2));
    if (!status.connected) process.exitCode = 1;
    return;
  }

  if (cmd === 'shortcut') {
    const res = await createCdpShortcut({ port: manager.port, rootDir: ROOT_DIR });
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
    return;
  }

  if (cmd === 'launch') {
    const res = await launchAntigravityWithCdp({ port: manager.port });
    if (!res.ok) {
      console.error(JSON.stringify(res, null, 2));
      process.exitCode = 1;
      return;
    }
    let finalStatus = await manager.syncNow();
    for (let i = 0; i < 20 && !finalStatus.targets; i++) {
      await new Promise((r) => setTimeout(r, 400));
      finalStatus = await manager.syncNow();
    }
    console.log(JSON.stringify({ launch: res, cdp: finalStatus }, null, 2));
    return;
  }

  if (cmd === 'watch') {
    console.log(`Watching Antigravity CDP on 127.0.0.1:${manager.port} (press Ctrl+C to stop)...`);
    manager.start();
    await new Promise(() => {});
  }

  console.error('Usage: node adapters/antigravity-cdp/cli.mjs <status|inject|shortcut|launch|watch> [--port=47922]');
  process.exitCode = 2;
}

main().catch((err) => {
  console.error(err?.message || err);
  process.exitCode = 1;
});
