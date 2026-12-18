import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  createAntigravityCdpManager,
  createCdpShortcut,
  launchAntigravityWithCdp
} from './core/antigravity-cdp.js';

const exec = promisify(execFile);

export function antigravityPanel(root, port, send, read, cdpManager) {
  const script = path.join(root, 'adapters/antigravity-patch/patch.py');
  const file = path.join(root, 'skyglass.antigravity.json');
  const cdp = cdpManager || createAntigravityCdpManager({ rootDir: root });
  let lastSeen = 0;
  let receipt = null;
  let busy = false;
  let settings;
  async function current() {
    if (!settings) {
      try { settings = JSON.parse(await fs.readFile(file, 'utf8'));
        try {
          const saved = JSON.parse(await fs.readFile(file + '.receipt','utf8'));
          if (saved.revision === settings.revision) receipt = saved;
        } catch {} }
      catch (e) {
        if (e.code !== 'ENOENT') throw e;
        settings = { revision:null, enabled:true, palette:'auto' };
      }
    }
    return settings;
  }
  async function patch(mode) {
    for (const [name, args] of [['python', []], ['py', ['-3']]]) {
      try {
        const {stdout} = await exec(name, [...args, '-B', script, mode], {
          windowsHide:true, timeout:90000, env:{...process.env,PYTHONIOENCODING:'utf-8'}
        });
        return stdout.trim();
      } catch (e) {
        if (e.code !== 'ENOENT') throw new Error(e.stderr?.trim() || e.message);
      }
    }
    throw new Error('请安装 Python 3 后再试。');
  }
  async function inspectLegacyPatch() {
    if (process.platform !== 'win32') {
      return { status: 'unsupported', installed: false };
    }
    try {
      const parsed = JSON.parse(await patch('panel-status'));
      return {
        ...parsed,
        installed: parsed.status === 'ready'
      };
    } catch {
      return { status: 'unavailable', installed: false };
    }
  }
  return async (req,res,action) => {
    const host = req.headers.host;
    const origin = req.headers.origin || '';
    const local = host === '127.0.0.1:' + port || host === 'localhost:' + port;
    const client = /^https?:\/\/(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(origin);
    const panel = origin === 'http://' + host;
    const get = req.method === 'GET';
    res.removeHeader('Access-Control-Allow-Origin');
    if (!local) return send(res,403,{error:'仅接受本机请求'});
    if (action === 'command' || action === 'receipt') {
      if (!client) return send(res,403,{error:'需要桌面客户端'});
      res.setHeader('Access-Control-Allow-Origin',origin);
      if (action === 'command' && get) {
        lastSeen = Date.now();
        return send(res,200,await current());
      }
      if (action === 'receipt' && req.method === 'POST') {
        const reply = await read(req);
        if (reply.revision && reply.revision === (await current()).revision) {
          receipt = {revision:reply.revision, city:String(reply.city || '').slice(0,100)};
          await fs.writeFile(file + '.receipt',JSON.stringify(receipt));
        }
        return send(res,200,{ok:true});
      }
    }
    const allowedActions = ['status','installation','install','apply','cdp-sync','cdp-shortcut','cdp-launch'];
    if (!allowedActions.includes(action) ||
        (get ? (origin && !panel) : (!panel || req.method !== 'POST' || req.headers['x-skyglass-panel'] !== '1'))) {
      return send(res,403,{error:'请从本机控制面板操作'});
    }
    if (get && action === 'installation') {
      const [cdpStatus, legacyPatch] = await Promise.all([
        cdp.syncNow(),
        inspectLegacyPatch()
      ]);
      if (cdpStatus.connected && !cdpStatus.skippedLegacy) {
        return send(res, 200, { status: 'cdp-ready', mode: 'cdp', cdp: cdpStatus, legacyPatch });
      }
      if (cdpStatus.skippedLegacy || legacyPatch.installed) {
        return send(res, 200, {
          status: legacyPatch.installed ? legacyPatch.status : 'ready',
          mode: 'patch',
          cdp: cdpStatus,
          legacyPatch
        });
      }
      return send(res, 200, { status: 'cdp-waiting', mode: 'cdp', cdp: cdpStatus, legacyPatch });
    }
    if (get && action === 'status') {
      return send(res,200,{settings:await current(),online:Date.now()-lastSeen<8000,receipt,cdp:cdp.getStatus()});
    }
    if (!get && action === 'cdp-sync') {
      const cdpStatus = await cdp.syncNow();
      return send(res,200,{ok:true,cdp:cdpStatus});
    }
    if (!get && action === 'cdp-shortcut') {
      const result = await createCdpShortcut({ port: cdp.port, rootDir: root });
      return send(res, result.ok ? 200 : 500, result);
    }
    if (!get && action === 'cdp-launch') {
      const result = await launchAntigravityWithCdp({ port: cdp.port });
      if (!result.ok) {
        return send(res, result.runningWithoutCdp ? 409 : 500, result);
      }
      let cdpStatus = await cdp.syncNow();
      for (let i = 0; i < 12 && !cdpStatus.targets; i++) {
        await new Promise((r) => setTimeout(r, 350));
        cdpStatus = await cdp.syncNow();
      }
      return send(res, 200, { ...result, cdp: cdpStatus });
    }
    if (!get && ['install','apply'].includes(action)) {
      if (busy) return send(res,409,{error:'正在处理另一项操作'});
      busy = true;
      try {
        if (action === 'install') {
          await patch('panel-install');
          return send(res,200,{ok:true});
        }
        const data = await read(req);
        if (typeof data.enabled !== 'boolean' || !['auto','dark','light'].includes(data.palette)) {
          return send(res,400,{error:'无效的外观选项'});
        }
        const next = {revision:randomUUID(),enabled:data.enabled,palette:data.palette};
        const temp = file + '.tmp';
        await fs.writeFile(temp,JSON.stringify(next));
        await fs.rename(temp,file);
        settings=next;
        receipt=null;
        cdp.syncNow().catch(() => {});
        return send(res,200,next);
      } finally { busy = false; }
    }
    send(res,405,{error:'不支持的操作'});
  };
}
