import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAstronomy,
  computeMeteorActivity,
  computeSolarLongitudeJ2000Deg
} from '../src/core/astronomy.js';

test('Geminids 2026 meteor activity peaks near J2000 solar longitude 262.2 (22:00 CST)', () => {
  const early = computeMeteorActivity({
    utcMs: Date.UTC(2026, 11, 14, 5, 0, 0),
    lat: 30.3
  });
  const peak = computeMeteorActivity({
    utcMs: Date.UTC(2026, 11, 14, 14, 0, 0),
    lat: 30.3
  });

  assert.equal(peak.code, 'GEM');
  assert.ok(Math.abs(peak.solarLonDeg - 262.2) < 0.05, `expected ~262.2, got ${peak.solarLonDeg}`);
  assert.equal(peak.zhr, 120);
  assert.ok(peak.zhr >= early.zhr, `peak ZHR ${peak.zhr} should be >= early ZHR ${early.zhr}`);

  const solDeg = computeSolarLongitudeJ2000Deg(Date.UTC(2026, 11, 14, 14, 0, 0));
  assert.ok(Math.abs(solDeg - 262.206) < 0.02);
});

test('computeAstronomy produces deep stars, planets, moon phase, and trilingual star names', () => {
  const date = new Date(Date.UTC(2026, 11, 6, 14, 0, 0));
  const common = {
    date,
    lat: 30.3,
    lon: 120.1,
    tzOffsetMinutes: 480,
    headingDeg: 180,
    pitchDeg: 32,
    bortle: 'dark',
    includeDeepStars: true,
    showConstellations: true
  };

  const zh = computeAstronomy({ ...common, lang: 'zh' });
  const en = computeAstronomy({ ...common, lang: 'en' });
  const ja = computeAstronomy({ ...common, lang: 'ja' });

  assert.ok(Array.isArray(zh.skyField?.stars) && zh.skyField.stars.length > 0, 'expected bright stars in FOV');
  assert.ok(Array.isArray(zh.skyField?.deepStars) && zh.skyField.deepStars.length > 300, 'expected packed BSC5 deep stars in FOV');
  assert.equal(zh.deepStarCount, zh.skyField.stars.length + zh.skyField.deepStars.length);
  assert.ok(Array.isArray(zh.skyField?.planets) && zh.skyField.planets.length >= 1, 'expected visible planets array');
  assert.ok(zh.illumination >= 0 && zh.illumination <= 1);
  assert.ok(zh.limitingMag > 5.0);

  const findNamed = (astro, id) => astro.skyField.stars.find((s) => s.id === id);
  const betelZh = findNamed(zh, 'ori_betelgeuse');
  const betelEn = findNamed(en, 'ori_betelgeuse');
  const betelJa = findNamed(ja, 'ori_betelgeuse');

  assert.ok(betelZh && betelEn && betelJa, 'expected Betelgeuse in winter southern sky');
  assert.notEqual(betelZh.name, betelEn.name);
  assert.notEqual(betelEn.name, betelJa.name);
  assert.notEqual(betelZh.con, betelEn.con);
});
