import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchWeather, resetWeatherCacheForTest } from '../src/core/weather.js';
import { computeMeteorActivity } from '../src/core/astronomy.js';
import { SkyEngine } from '../public/sky-engine.js';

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

test('Urumqi and New Delhi preserve IANA timezone offline and across DST shifts', async () => {
  const origFetch = globalThis.fetch;
  resetWeatherCacheForTest();
  globalThis.fetch = async () => {
    throw new Error('open-meteo unreachable');
  };

  try {
    const urumqiFallback = await fetchWeather(43.8256, 87.6168, 'zh', 'Asia/Shanghai');
    assert.equal(urumqiFallback.source, 'fallback');
    assert.equal(urumqiFallback.tzOffsetMinutes, 480);
    assert.equal(urumqiFallback.timezone, 'Asia/Shanghai');

    const delhiFallback = await fetchWeather(28.6139, 77.209, 'en', 'Asia/Kolkata');
    assert.equal(delhiFallback.source, 'fallback');
    assert.equal(delhiFallback.tzOffsetMinutes, 330);
    assert.equal(delhiFallback.timezone, 'Asia/Kolkata');

    const html = await fs.readFile(INDEX_HTML_PATH, 'utf8');
    const fnSource = extractGetActiveDate(html);

    const urumqiState = {
      mode: 'sim',
      effectOverride: '',
      timezone: 'Asia/Shanghai',
      tzOffsetMinutes: 480,
      simExactIso: null,
      simYear: 2026,
      simMonth: 12,
      simDay: 14,
      simHour: 23.0
    };
    assert.equal(makeGetActiveDate(fnSource, urumqiState)().toISOString(), '2026-12-14T15:00:00.000Z');

    const delhiState = {
      mode: 'sim',
      effectOverride: '',
      timezone: 'Asia/Kolkata',
      tzOffsetMinutes: 330,
      simExactIso: null,
      simYear: 2026,
      simMonth: 12,
      simDay: 14,
      simHour: 23.0
    };
    assert.equal(makeGetActiveDate(fnSource, delhiState)().toISOString(), '2026-12-14T17:30:00.000Z');

    const nyWinterState = {
      mode: 'sim',
      effectOverride: '',
      timezone: 'America/New_York',
      tzOffsetMinutes: -300,
      simExactIso: null,
      simYear: 2026,
      simMonth: 12,
      simDay: 14,
      simHour: 23.0
    };
    assert.equal(makeGetActiveDate(fnSource, nyWinterState)().toISOString(), '2026-12-15T04:00:00.000Z');

    const nySummerState = {
      ...nyWinterState,
      simMonth: 7,
      simDay: 14
    };
    assert.equal(makeGetActiveDate(fnSource, nySummerState)().toISOString(), '2026-07-15T03:00:00.000Z');
  } finally {
    globalThis.fetch = origFetch;
    resetWeatherCacheForTest();
  }
});

test('SkyEngine hardens 2D canvas DPI transform against GPU/browser resets', async () => {
  const skyEnginePath = path.resolve(__dirname, '..', 'public', 'sky-engine.js');
  const src = await fs.readFile(skyEnginePath, 'utf8');
  assert.ok(src.includes("canvas.addEventListener('contextrestored'"));

  const origWindow = globalThis.window;
  globalThis.window = { devicePixelRatio: 1.5, innerWidth: 1024, innerHeight: 666 };
  try {
    const calls = [];
    const mockSelf = {
      dpr: 1,
      cw: 1024,
      ch: 666,
      canvas: {
        width: 1024,
        height: 666,
        getBoundingClientRect: () => ({ width: 1024, height: 666 })
      },
      ctx: {
        setTransform: (...args) => calls.push(args)
      }
    };
    SkyEngine.prototype.resize.call(mockSelf);
    assert.equal(mockSelf.dpr, 1.5);
    assert.equal(mockSelf.canvas.width, 1536);
    assert.equal(mockSelf.canvas.height, 999);
    assert.deepEqual(calls.at(-1), [1.5, 0, 0, 1.5, 0, 0]);

    const renderMatch = src.match(/render\(now\)\s*\{[\s\S]*?const dt =/);
    assert.ok(renderMatch, 'expected render(now) preamble in public/sky-engine.js');
    assert.ok(renderMatch[0].includes('this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)'));
    assert.ok(renderMatch[0].includes('liveDpr !== this.dpr'));
  } finally {
    globalThis.window = origWindow;
  }
});

test('Quadrantids meteor jump uses exact peakIso consistently from live Dec 18 and sim Dec 21', async () => {
  const fromDec18 = computeMeteorActivity({
    utcMs: Date.UTC(2026, 11, 18, 7, 0, 0),
    lang: 'zh'
  });
  const fromDec21 = computeMeteorActivity({
    utcMs: Date.UTC(2026, 11, 21, 15, 0, 0),
    lang: 'zh'
  });

  assert.equal(fromDec18.nextMajor?.code, 'QUA');
  assert.equal(fromDec21.nextMajor?.code, 'QUA');
  assert.ok(fromDec18.nextMajor?.peakIso, 'expected nextMajor.peakIso');
  assert.equal(fromDec18.nextMajor.peakIso, fromDec21.nextMajor.peakIso);

  const peakMs = Date.parse(fromDec18.nextMajor.peakIso);
  // Model Quadrantids peak solar longitude (283.2 J2000) falls on 2027-01-04 daytime CST (~04:41Z)
  const expectedUtc = Date.UTC(2027, 0, 4, 4, 41, 0);
  assert.ok(
    Math.abs(peakMs - expectedUtc) <= 5 * 60 * 1000,
    `expected QUA peak near 2027-01-04T04:41Z, got ${fromDec18.nextMajor.peakIso}`
  );

  // Verify the click handler in public/index.html jumps using target.peakIso instead of Date.now() + daysAway
  const html = await fs.readFile(INDEX_HTML_PATH, 'utf8');
  const meteorClickMatch = html.match(/document\.getElementById\('card-meteor-info'\)\.addEventListener\('click'[\s\S]*?\n\s{4}\}\);/);
  assert.ok(meteorClickMatch, 'expected card-meteor-info click listener');
  assert.ok(meteorClickMatch[0].includes('target?.peakIso'));
  assert.equal(meteorClickMatch[0].includes('Date.now()'), false, 'must not add daysAway to Date.now()');
  assert.ok(meteorClickMatch[0].includes('state.meteorNightPreview = true'));

  // Simulate executing the local date logic with Beijing UTC+8 for both Dec 18 and Dec 21
  const localPeak = new Date(peakMs + 480 * 60000);
  assert.equal(localPeak.getUTCFullYear(), 2027);
  assert.equal(localPeak.getUTCMonth() + 1, 1);
  assert.equal(localPeak.getUTCDate(), 4);
});
