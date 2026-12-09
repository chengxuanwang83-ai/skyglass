import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWeather, resetWeatherCacheForTest } from '../src/core/weather.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const INDEX_HTML_PATH = path.resolve(__dirname, '..', 'public', 'index.html');

function extractGetActiveDate(html) {
  const match = html.match(/function getActiveDate\(\)\s*\{[\s\S]*?\n\s{4}\}/);
  assert.ok(match, 'expected getActiveDate() function in public/index.html');
  return match[0];
}

function makeGetActiveDate(fnSource, state) {
  const factory = new Function('state', `${fnSource}; return getActiveDate;`);
  return factory(state);
}

test('getActiveDate treats simDay=null as unset instead of day 0 (Nov 30)', async () => {
  const html = await fs.readFile(INDEX_HTML_PATH, 'utf8');
  const fnSource = extractGetActiveDate(html);
  assert.ok(fnSource.includes('state.simDay !== null'));

  const meteorState = {
    mode: 'sim',
    effectOverride: 'meteor_shower',
    tzOffsetMinutes: 480,
    simExactIso: null,
    simYear: null,
    simMonth: 12,
    simDay: null,
    simHour: 23.0
  };
  const getActiveDate = makeGetActiveDate(fnSource, meteorState);
  const dt = getActiveDate();
  const local = new Date(dt.getTime() + 480 * 60000);
  assert.equal(local.getUTCMonth() + 1, 12);
  assert.equal(local.getUTCDate(), 14);
  assert.equal(local.getUTCHours(), 23);

  meteorState.effectOverride = '';
  const dtDefault = getActiveDate();
  const localDefault = new Date(dtDefault.getTime() + 480 * 60000);
  assert.equal(localDefault.getUTCMonth() + 1, 12);
  assert.equal(localDefault.getUTCDate(), 21);
});

test('time-slider preserves simYear/simDay across jumps and exact ISO targets', async () => {
  const html = await fs.readFile(INDEX_HTML_PATH, 'utf8');
  const timeMatch = html.match(/document\.getElementById\('time-slider'\)\.addEventListener\('input'[\s\S]*?\}\);/);
  assert.ok(timeMatch, 'expected time-slider listener in public/index.html');
  assert.equal(timeMatch[0].includes('state.simDay = null'), false, 'time-slider must not wipe simDay');
  assert.ok(timeMatch[0].includes('state.simYear = prevLocal.getUTCFullYear()'));

  const fnSource = extractGetActiveDate(html);
  const jumpedState = {
    mode: 'sim',
    effectOverride: '',
    tzOffsetMinutes: 480,
    simExactIso: null,
    simYear: 2026,
    simMonth: 12,
    simDay: 14,
    simHour: 22.0
  };
  const getActiveDate = makeGetActiveDate(fnSource, jumpedState);
  const local = new Date(getActiveDate().getTime() + 480 * 60000);
  assert.equal(local.getUTCFullYear(), 2026);
  assert.equal(local.getUTCMonth() + 1, 12);
  assert.equal(local.getUTCDate(), 14);
  assert.equal(local.getUTCHours(), 22);
});

test('weather failure preserves Tokyo timezone instead of falling back to UTC+8', async () => {
  const origFetch = globalThis.fetch;
  resetWeatherCacheForTest();
  globalThis.fetch = async () => {
    throw new Error('open-meteo unreachable');
  };

  try {
    const tokyoFallback = await fetchWeather(35.6762, 139.6503, 'zh');
    assert.equal(tokyoFallback.source, 'fallback');
    assert.equal(tokyoFallback.tzOffsetMinutes, 540);

    const londonFallback = await fetchWeather(51.5072, -0.1276, 'en');
    assert.equal(londonFallback.source, 'fallback');
    assert.equal(londonFallback.tzOffsetMinutes, 0);

    const html = await fs.readFile(INDEX_HTML_PATH, 'utf8');
    const refreshMatch = html.match(/async function refreshLiveState\(\)\s*\{[\s\S]*?\n\s{4}\}/);
    assert.ok(refreshMatch, 'expected refreshLiveState in public/index.html');
    assert.ok(refreshMatch[0].includes("weather.source === 'open-meteo'"));
    assert.ok(refreshMatch[0].includes("data.weather.source === 'open-meteo'"));

    const fnSource = extractGetActiveDate(html);
    const tokyoState = {
      mode: 'sim',
      effectOverride: 'meteor_shower',
      tzOffsetMinutes: 540,
      simExactIso: null,
      simYear: 2026,
      simMonth: 12,
      simDay: 14,
      simHour: 23.0
    };
    const getActiveDate = makeGetActiveDate(fnSource, tokyoState);
    if (tokyoFallback.source === 'open-meteo' && typeof tokyoFallback.tzOffsetMinutes === 'number') {
      tokyoState.tzOffsetMinutes = tokyoFallback.tzOffsetMinutes;
    }
    assert.equal(getActiveDate().toISOString(), '2026-12-14T14:00:00.000Z');
  } finally {
    globalThis.fetch = origFetch;
    resetWeatherCacheForTest();
  }
});
