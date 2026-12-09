import test from 'node:test';
import assert from 'node:assert/strict';
import {
  prefetchSatellites,
  fetchSatellites,
  resetSatelliteCacheForTest
} from '../src/core/satellites.js';

test('satellites enforce failure cooldown between prefetchSatellites and fetchSatellites', async () => {
  const origFetch = globalThis.fetch;
  let calls = 0;
  resetSatelliteCacheForTest();
  globalThis.fetch = async () => {
    calls++;
    throw new Error('celestrak unreachable');
  };

  try {
    const omm = await prefetchSatellites();
    assert.equal(calls, 3);
    assert.equal(omm.source, 'fallback');

    const res = await fetchSatellites(30.3, 120.1, { lang: 'zh' });
    assert.equal(calls, 3, 'should use failure cooldown without hitting upstream again');
    assert.equal(res.source, 'fallback');
  } finally {
    globalThis.fetch = origFetch;
    resetSatelliteCacheForTest();
  }
});

test('concurrent prefetchSatellites calls deduplicate inflight upstream requests', async () => {
  const origFetch = globalThis.fetch;
  let calls = 0;
  resetSatelliteCacheForTest();
  globalThis.fetch = async () => {
    calls++;
    await new Promise((r) => setTimeout(r, 20));
    throw new Error('celestrak unreachable');
  };

  try {
    const [a, b] = await Promise.all([prefetchSatellites(), prefetchSatellites()]);
    assert.equal(calls, 3, 'concurrent calls must share inflight fetch promise');
    assert.equal(a.source, 'fallback');
    assert.equal(b.source, 'fallback');
  } finally {
    globalThis.fetch = origFetch;
    resetSatelliteCacheForTest();
  }
});
