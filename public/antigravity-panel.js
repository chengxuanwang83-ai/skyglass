import { getLang, t } from './i18n.js';

const area = document.querySelector('#ag-controls');
const IS_STATIC_DEMO =
  new URLSearchParams(location.search).get('demo') === '1' ||
  (location.hostname !== '127.0.0.1' && location.hostname !== 'localhost');

if (IS_STATIC_DEMO && area) {
  area.style.display = 'none';
}

const button = area?.querySelector('#ag-apply-btn') || area?.querySelector('button');
const shortcutBtn = area?.querySelector('#ag-shortcut-btn');
const preset = area?.querySelector('select');
const output = area?.querySelector('output');
let installation = 'cdp-waiting';
let timer;
let lastStatus = null;
let lastErrorKey = null;

function buttonKeyFor(status) {
  if (status === 'cdp-ready' || status === 'ready') return 'agBtnApply';
  if (status === 'cdp-waiting') return 'agBtnCdpConnect';
  if (status === 'install') return 'agBtnInstall';
  if (status === 'update') return 'agBtnUpdate';
  return 'agBtnApply';
}

function renderStatus() {
  button.textContent = t(buttonKeyFor(installation), null, getLang());
  if (!lastStatus) return;
  if (lastStatus.applied) {
    const suffix = lastStatus.city ? ' · ' + lastStatus.city : ' · ' + t('agAppliedOriginal', null, getLang());
    const modeTag = lastStatus.mode === 'cdp' ? ' · CDP' : '';
    output.textContent = t('agApplied', null, getLang()) + suffix + modeTag;
  } else if (lastStatus.online !== undefined) {
    output.textContent = t(lastStatus.online ? 'agWaiting' : 'agNextOpen', null, getLang());
  }
}

async function api(action, data) {
  let res;
  try {
    res = await fetch('/api/antigravity/' + action, data === undefined ? { cache: 'no-store' } : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-SkyGlass-Panel': '1' },
      body: JSON.stringify(data)
    });
  } catch {
    const labelKey = {
      install: 'agActionInstall',
      apply: 'agActionApply',
      status: 'agActionStatus',
      installation: 'agActionInspection',
      'cdp-sync': 'agActionCdpSync',
      'cdp-shortcut': 'agActionShortcut'
    }[action] || 'agActionApply';
    lastStatus = null;
    lastErrorKey = labelKey;
    throw Error(t('agNoResponse', { action: t(labelKey, null, getLang()) }, getLang()));
  }
  const result = await res.json();
  if (!res.ok) throw Error(result.error || t('agFail', null, getLang()));
  lastErrorKey = null;
  return result;
}

async function inspect() {
  const info = await api('installation');
  installation = info.status;
  renderStatus();
  return info;
}

async function track(revision) {
  clearTimeout(timer);
  const status = await api('status');
  if (status.settings.revision !== revision) return;
  if (status.receipt?.revision === revision) {
    lastStatus = {
      applied: true,
      city: status.receipt.city || '',
      mode: status.cdp?.connected && !status.cdp?.skippedLegacy ? 'cdp' : 'patch'
    };
    renderStatus();
    return;
  }
  lastStatus = { applied: false, online: Boolean(status.online) };
  renderStatus();
  timer = setTimeout(() => track(revision).catch(showError), 2000);
}

function showError(error) {
  lastStatus = null;
  output.textContent = error.message;
}

if (!IS_STATIC_DEMO && area && button && preset && output) {
  window.addEventListener('skyglass:langchange', () => {
    renderStatus();
    if (lastErrorKey) {
      output.textContent = t('agNoResponse', { action: t(lastErrorKey, null, getLang()) }, getLang());
    }
  });

  if (shortcutBtn) {
    shortcutBtn.onclick = async () => {
      shortcutBtn.disabled = true;
      try {
        const res = await api('cdp-shortcut', {});
        lastStatus = null;
        output.textContent = t('agShortcutCreated', { path: res.shortcutPath || res.command || '' }, getLang());
      } catch (e) {
        showError(e);
      } finally {
        shortcutBtn.disabled = false;
      }
    };
  }

  button.onclick = async () => {
    button.disabled = true;
    clearTimeout(timer);
    try {
      const info = await inspect();
      const applyData = { enabled: preset.value !== 'off', palette: preset.value === 'off' ? 'auto' : preset.value };
      if (installation === 'cdp-ready') {
        const next = await api('apply', applyData);
        await api('cdp-sync', {}).catch(() => null);
        await track(next.revision);
        return;
      }
      if (installation === 'cdp-waiting') {
        await api('cdp-sync', {}).catch(() => null);
        const refreshed = await inspect();
        const next = await api('apply', applyData);
        if (refreshed.status === 'cdp-ready') {
          await track(next.revision);
        } else {
          lastStatus = null;
          output.textContent = t('agCdpWaitingHint', { port: refreshed.cdp?.port || 47922 }, getLang());
        }
        return;
      }
      if (installation !== 'ready') {
        if (!confirm(t('agConfirmInstall', null, getLang()))) return;
        lastStatus = null;
        output.textContent = t('agInstalling', null, getLang());
        await api('install', {});
        await inspect();
        if (installation !== 'ready') throw Error(t('agInstallRetry', null, getLang()));
      }
      const next = await api('apply', applyData);
      await track(next.revision);
    } catch (e) {
      showError(e);
    } finally {
      button.disabled = false;
    }
  };

  try {
    const status = await api('status');
    preset.value = status.settings.enabled ? status.settings.palette : 'off';
    const info = await inspect();
    if (status.settings.revision) await track(status.settings.revision);
    else if (info.status === 'cdp-waiting') {
      output.textContent = t('agCdpStandby', { port: info.cdp?.port || 47922 }, getLang());
    }
  } catch (e) {
    showError(e);
  } finally {
    button.disabled = false;
  }
}
