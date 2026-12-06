import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FALLBACK_COMETS,
  ymdToJd,
  earthHeliocentric,
  cometHeliocentric,
  refreshComets,
  fetchComets,
  resetCometCacheForTest
} from '../src/core/comets.js';

const DEG = Math.PI / 180;
const normDeg = (d) => ((d % 360) + 360) % 360;

test('earthHeliocentric aligns with Standish J2000 Earth within 0.01 deg', () => {
  const jd = ymdToJd(2026, 12, 6.0);
  const d = jd - 2451545.0;
  const ePos = earthHeliocentric(jd);

  const me = normDeg(100.46457166 + 0.98560910 * d - 102.93768193) * DEG;
  const e = 0.01671123;
  let E = me + e * Math.sin(me);
  for (let i = 0; i < 6; i++) {
    E -= (E - e * Math.sin(E) - me) / (1 - e * Math.cos(E));
  }
  const xp = 1.00000261 * (Math.cos(E) - e);
  const yp = 1.00000261 * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = 102.93768193 * DEG;
  const refX = Math.cos(w) * xp - Math.sin(w) * yp;
  const refY = Math.sin(w) * xp + Math.cos(w) * yp;

  const dot = (ePos[0] * refX + ePos[1] * refY) / (Math.hypot(ePos[0], ePos[1]) * Math.hypot(refX, refY));
  const errDeg = Math.acos(Math.min(1, Math.max(-1, dot))) / DEG;
  assert.ok(errDeg < 0.01, `expected < 0.01 deg, got ${errDeg}`);
});

test('near-parabolic Barker solver satisfies s^3 + 3s = 2W accurately', () => {
  const para = { tpJd: 2461000.0, q: 1.0, e: 1.0, w: 0, om: 0, inc: 0 };
  const res = cometHeliocentric(para, 2461030.0);
  const nu = Math.atan2(res.pos[1], res.pos[0]);
  const s = Math.tan(nu / 2);
  const recoveredDt = (Math.SQRT2 * Math.pow(para.q, 1.5) / 0.01720209895) * (s + (s * s * s) / 3);
  assert.ok(Math.abs(recoveredDt - 30) < 1e-6, `expected 30 days, got ${recoveredDt}`);
});

test('FALLBACK_COMETS perihelion dates and C/2026 C1 elements match MPC snapshot', () => {
  const expectedDates = [
    ['2P', ymdToJd(2027, 2, 10.2274), 0.338586],
    ['10P', ymdToJd(2026, 8, 2.0982), 1.417702],
    ['45P', ymdToJd(2027, 8, 31.8010), 0.558383],
    ['C/2026 C1', ymdToJd(2028, 11, 6.8426), 1.152211]
  ];

  expectedDates.forEach(([id, expectedTp, expectedQ], idx) => {
    const c = FALLBACK_COMETS[idx];
    assert.equal(c.id, id);
    assert.ok(Math.abs(c.tpJd - expectedTp) < 1e-4);
    assert.equal(c.q, expectedQ);
  });
});

test('refreshComets enforces failure cooldown without hammering unreachable upstream', async () => {
  const origFetch = globalThis.fetch;
  let calls = 0;
  resetCometCacheForTest();
  globalThis.fetch = async () => {
    calls++;
    throw new Error('offline');
  };

  try {
    const s1 = await refreshComets();
    const s2 = await refreshComets();
    const s3 = await refreshComets();
    assert.equal(calls, 1);
    assert.equal(s1.source, 'fallback');
    assert.equal(s2.source, 'fallback');
    assert.equal(s3.source, 'fallback');

    const c2027 = await fetchComets(30.3, 120.1, { utcMs: Date.UTC(2027, 1, 10, 14, 0, 0) });
    assert.equal(calls, 1);
    assert.equal(c2027.brightest?.id, '2P');
  } finally {
    globalThis.fetch = origFetch;
    resetCometCacheForTest();
  }
});
