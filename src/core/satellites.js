const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FAILURE_COOLDOWN_MS = 10 * 60 * 1000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EARTH_MU = 398600.4418;
const EARTH_RE = 6378.137;
const EARTH_J2 = 1.082629989051944e-3;
const EARTH_FLAT = 1 / 298.257223563;
const SOLAR_AU_KM = 149597870.7;

const STATION_META = [
  {
    noradId: 25544,
    id: 'iss',
    names: { zh: '国际空间站 ISS', en: 'ISS (Zarya)', ja: '国際宇宙ステーション ISS' },
    mag: -2.2
  },
  {
    noradId: 48274,
    id: 'css',
    names: { zh: '中国天宫空间站', en: 'Tiangong (CSS)', ja: '中国宇宙ステーション 天宮' },
    mag: -1.6
  },
  {
    noradId: 20580,
    id: 'hst',
    names: { zh: '哈勃太空望远镜', en: 'Hubble (HST)', ja: 'ハッブル宇宙望遠鏡' },
    mag: 1.4
  }
];

// Built-in recent fallback OMM elements (updated Dec 2026) when offline
const FALLBACK_OMM = {
  25544: {
    EPOCH: '2026-12-05T00:07:04.568736',
    MEAN_MOTION: 15.49722988,
    ECCENTRICITY: 0.000732,
    INCLINATION: 51.639,
    RA_OF_ASC_NODE: 185.2,
    ARG_OF_PERICENTER: 68.4,
    MEAN_ANOMALY: 215.7
  },
  48274: {
    EPOCH: '2026-12-05T02:42:05.545152',
    MEAN_MOTION: 15.60020705,
    ECCENTRICITY: 0.00083,
    INCLINATION: 41.471,
    RA_OF_ASC_NODE: 92.6,
    ARG_OF_PERICENTER: 142.1,
    MEAN_ANOMALY: 48.3
  },
  20580: {
    EPOCH: '2026-12-05T05:59:23.043264',
    MEAN_MOTION: 15.32512561,
    ECCENTRICITY: 0.00018356,
    INCLINATION: 28.4753,
    RA_OF_ASC_NODE: 310.5,
    ARG_OF_PERICENTER: 112.4,
    MEAN_ANOMALY: 194.2
  }
};

let cachedOmm = {
  fetchedAt: 0,
  lastAttemptAt: 0,
  source: 'fallback',
  elements: { ...FALLBACK_OMM }
};
let inflightOmm = null;

export function resetSatelliteCacheForTest() {
  cachedOmm = {
    fetchedAt: 0,
    lastAttemptAt: 0,
    source: 'fallback',
    elements: { ...FALLBACK_OMM }
  };
  inflightOmm = null;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function normDeg(d) {
  return ((d % 360) + 360) % 360;
}

function gmstRad(utcMs) {
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  return normDeg(280.46061837 + 360.98564736629 * d) * DEG_TO_RAD;
}

function sunEciApprox(utcMs) {
  const jd = utcMs / 86400000 + 2440587.5;
  const n = jd - 2451545.0;
  const L = normDeg(280.46 + 0.9856474 * n) * DEG_TO_RAD;
  const g = normDeg(357.528 + 0.9856003 * n) * DEG_TO_RAD;
  const lam = L + (1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * DEG_TO_RAD;
  const eps = 23.439 * DEG_TO_RAD;
  return [
    SOLAR_AU_KM * Math.cos(lam),
    SOLAR_AU_KM * Math.cos(eps) * Math.sin(lam),
    SOLAR_AU_KM * Math.sin(eps) * Math.sin(lam)
  ];
}

function observerEciAndUp(latDeg, lonDeg, utcMs) {
  const latR = clamp(latDeg, -89.9, 89.9) * DEG_TO_RAD;
  const theta = gmstRad(utcMs) + lonDeg * DEG_TO_RAD;
  const sinLat = Math.sin(latR);
  const cosLat = Math.cos(latR);
  const c = 1 / Math.sqrt(1 - EARTH_FLAT * (2 - EARTH_FLAT) * sinLat * sinLat);
  const s = (1 - EARTH_FLAT) ** 2 * c;
  const rObs = EARTH_RE * c;
  const x = rObs * cosLat * Math.cos(theta);
  const y = rObs * cosLat * Math.sin(theta);
  const z = EARTH_RE * s * sinLat;
  const east = [-Math.sin(theta), Math.cos(theta), 0];
  const north = [-sinLat * Math.cos(theta), -sinLat * Math.sin(theta), cosLat];
  const up = [cosLat * Math.cos(theta), cosLat * Math.sin(theta), sinLat];
  return { pos: [x, y, z], east, north, up };
}

function propagateOmmEci(omm, utcMs) {
  const epochStr = String(omm.EPOCH || '');
  const epochMs = Date.parse(epochStr.endsWith('Z') ? epochStr : epochStr + 'Z');
  if (!Number.isFinite(epochMs)) return null;
  const dtSec = (utcMs - epochMs) / 1000;
  const nRadSec = (Number(omm.MEAN_MOTION) * 2 * Math.PI) / 86400;
  if (!Number.isFinite(nRadSec) || nRadSec <= 0) return null;

  const e = clamp(Number(omm.ECCENTRICITY) || 0.0005, 0, 0.25);
  const inc = (Number(omm.INCLINATION) || 45) * DEG_TO_RAD;
  const a = Math.cbrt(EARTH_MU / (nRadSec * nRadSec));
  const p = a * (1 - e * e);
  const factor = -1.5 * EARTH_J2 * ((EARTH_RE / p) ** 2) * nRadSec;
  const raanDot = factor * Math.cos(inc);
  const argpDot = factor * (2.5 * Math.sin(inc) ** 2 - 2);

  const raan = normDeg(Number(omm.RA_OF_ASC_NODE) || 0) * DEG_TO_RAD + raanDot * dtSec;
  const argp = normDeg(Number(omm.ARG_OF_PERICENTER) || 0) * DEG_TO_RAD + argpDot * dtSec;
  const M = ((Number(omm.MEAN_ANOMALY) || 0) * DEG_TO_RAD + nRadSec * dtSec) % (2 * Math.PI);

  let E = M + e * Math.sin(M);
  for (let i = 0; i < 4; i++) {
    E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const r = a * (1 - e * cosE);
  const nu = Math.atan2(Math.sqrt(1 - e * e) * sinE, cosE - e);
  const u = argp + nu;

  const cosO = Math.cos(raan);
  const sinO = Math.sin(raan);
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const cosI = Math.cos(inc);
  const sinI = Math.sin(inc);

  return [
    r * (cosO * cosU - sinO * sinU * cosI),
    r * (sinO * cosU + cosO * sinU * cosI),
    r * (sinU * sinI)
  ];
}

function isSatSunlit(satPos, sunPos) {
  const sMag = Math.hypot(sunPos[0], sunPos[1], sunPos[2]);
  const su = [sunPos[0] / sMag, sunPos[1] / sMag, sunPos[2] / sMag];
  const proj = satPos[0] * su[0] + satPos[1] * su[1] + satPos[2] * su[2];
  if (proj > 0) return true;
  const px = satPos[0] - proj * su[0];
  const py = satPos[1] - proj * su[1];
  const pz = satPos[2] - proj * su[2];
  return Math.hypot(px, py, pz) > EARTH_RE * 0.995;
}

function satHorizontal(satPos, obs, sunPos) {
  const dx = satPos[0] - obs.pos[0];
  const dy = satPos[1] - obs.pos[1];
  const dz = satPos[2] - obs.pos[2];
  const rangeKm = Math.hypot(dx, dy, dz);
  const eComp = dx * obs.east[0] + dy * obs.east[1] + dz * obs.east[2];
  const nComp = dx * obs.north[0] + dy * obs.north[1] + dz * obs.north[2];
  const uComp = dx * obs.up[0] + dy * obs.up[1] + dz * obs.up[2];
  const altDeg = Math.asin(clamp(uComp / rangeKm, -1, 1)) * RAD_TO_DEG;
  const azDeg = normDeg(Math.atan2(eComp, nComp) * RAD_TO_DEG);
  const sunDotObs =
    (obs.up[0] * sunPos[0] + obs.up[1] * sunPos[1] + obs.up[2] * sunPos[2]) /
    Math.hypot(sunPos[0], sunPos[1], sunPos[2]);
  const sunElevDeg = Math.asin(clamp(sunDotObs, -1, 1)) * RAD_TO_DEG;
  return {
    altDeg,
    azDeg,
    rangeKm,
    sunElevDeg,
    sunlit: isSatSunlit(satPos, sunPos)
  };
}

function projectPoint(altDeg, azDeg, headingDeg, pitchDeg) {
  const dAzRad = (((azDeg - headingDeg + 540) % 360) - 180) * DEG_TO_RAD;
  const altRad = altDeg * DEG_TO_RAD;
  const pitchRad = pitchDeg * DEG_TO_RAD;
  const vx = Math.cos(altRad) * Math.sin(dAzRad);
  const vy = Math.sin(altRad);
  const vz = Math.cos(altRad) * Math.cos(dAzRad);
  const cx = vx;
  const cy = vy * Math.cos(pitchRad) - vz * Math.sin(pitchRad);
  const cz = vy * Math.sin(pitchRad) + vz * Math.cos(pitchRad);
  if (cz <= -0.92) return { x: 0.5, y: 2, visible: false };
  const k = 2 / (1 + cz);
  const x = 0.5 + (cx * k) / (2 * 1.22);
  const y = 0.5 - (cy * k) / (2 * 0.84);
  const visible = cz > 0.05 && altDeg > 2 && x >= -0.08 && x <= 1.08 && y >= -0.08 && y <= 0.96;
  return { x, y, visible };
}

async function refreshSatellites() {
  const now = Date.now();
  if (cachedOmm.source === 'celestrak' && now - cachedOmm.fetchedAt < CACHE_TTL_MS) {
    return cachedOmm;
  }
  if (cachedOmm.source !== 'celestrak' && cachedOmm.lastAttemptAt > 0 && now - cachedOmm.lastAttemptAt < FAILURE_COOLDOWN_MS) {
    return cachedOmm;
  }
  if (inflightOmm) {
    return inflightOmm;
  }

  cachedOmm.lastAttemptAt = now;
  inflightOmm = (async () => {
    const next = { ...cachedOmm.elements };
    let anyOk = false;
    const results = await Promise.allSettled(
      STATION_META.map(async (st) => {
        const r = await fetch(`https://celestrak.org/NORAD/elements/gp.php?CATNR=${st.noradId}&FORMAT=JSON`, {
          signal: AbortSignal.timeout(3500),
          headers: { 'User-Agent': 'SkyGlass/0.2' }
        });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const arr = await r.json();
        if (Array.isArray(arr) && arr[0]?.MEAN_MOTION) {
          return { id: st.noradId, data: arr[0] };
        }
        throw new Error('Empty GP');
      })
    );

    for (const res of results) {
      if (res.status === 'fulfilled') {
        next[res.value.id] = res.value.data;
        anyOk = true;
      }
    }

    if (anyOk) {
      cachedOmm = {
        fetchedAt: now,
        lastAttemptAt: now,
        source: 'celestrak',
        elements: next
      };
    } else {
      cachedOmm = {
        ...cachedOmm,
        lastAttemptAt: now
      };
    }
    return cachedOmm;
  })().finally(() => {
    inflightOmm = null;
  });

  return inflightOmm;
}

export async function prefetchSatellites() {
  return refreshSatellites();
}

export async function fetchSatellites(lat = 39.9042, lon = 116.4074, {
  headingDeg = 180,
  pitchDeg = 32,
  tzOffsetMinutes = 480,
  lang = 'zh',
  utcMs = Date.now(),
  ommState = null
} = {}) {
  const l = lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
  const resolvedOmm = ommState || (await refreshSatellites());
  const sunNow = sunEciApprox(utcMs);
  const obsNow = observerEciAndUp(lat, lon, utcMs);
  const obsAhead = observerEciAndUp(lat, lon, utcMs + 10000);
  const sunAhead = sunEciApprox(utcMs + 10000);

  const visible = [];
  for (const st of STATION_META) {
    const omm = resolvedOmm.elements[st.noradId];
    if (!omm) continue;
    const pos = propagateOmmEci(omm, utcMs);
    const posAhead = propagateOmmEci(omm, utcMs + 10000);
    if (!pos || !posAhead) continue;

    const hz = satHorizontal(pos, obsNow, sunNow);
    const hzAhead = satHorizontal(posAhead, obsAhead, sunAhead);
    if (hz.altDeg <= 2 || !hz.sunlit || hz.sunElevDeg >= 0) continue;

    const p0 = projectPoint(hz.altDeg, hz.azDeg, headingDeg, pitchDeg);
    const p1 = projectPoint(hzAhead.altDeg, hzAhead.azDeg, headingDeg, pitchDeg);
    if (!p0.visible) continue;

    visible.push({
      id: st.id,
      noradId: st.noradId,
      name: st.names[l],
      x: Number(p0.x.toFixed(4)),
      y: Number(p0.y.toFixed(4)),
      vx: Number(((p1.x - p0.x) / 10).toFixed(6)),
      vy: Number(((p1.y - p0.y) / 10).toFixed(6)),
      alt: Number(hz.altDeg.toFixed(1)),
      az: Number(hz.azDeg.toFixed(1)),
      rangeKm: Math.round(hz.rangeKm),
      mag: st.mag,
      sunlit: true
    });
  }

  // Search next 24h (2-min step) for earliest bright sunlit pass >= 15 deg alt
  let nextPass = null;
  const priorityStations = STATION_META.slice(0, 2); // ISS & Tiangong
  for (let m = 2; m <= 24 * 60; m += 2) {
    const tMs = utcMs + m * 60000;
    const sunT = sunEciApprox(tMs);
    const obsT = observerEciAndUp(lat, lon, tMs);
    for (const st of priorityStations) {
      const omm = resolvedOmm.elements[st.noradId];
      if (!omm) continue;
      const posT = propagateOmmEci(omm, tMs);
      if (!posT) continue;
      const hz = satHorizontal(posT, obsT, sunT);
      if (hz.sunElevDeg < -4 && hz.sunlit && hz.altDeg >= 15) {
        // Refine peak around +/- 4 minutes
        let peakAlt = hz.altDeg;
        let peakMs = tMs;
        for (let dm = 1; dm <= 5; dm++) {
          const t2 = tMs + dm * 60000;
          const p2 = propagateOmmEci(omm, t2);
          if (!p2) break;
          const hz2 = satHorizontal(p2, observerEciAndUp(lat, lon, t2), sunEciApprox(t2));
          if (hz2.altDeg > peakAlt && hz2.sunlit) {
            peakAlt = hz2.altDeg;
            peakMs = t2;
          } else if (hz2.altDeg < peakAlt) {
            break;
          }
        }
        const localDate = new Date(peakMs + tzOffsetMinutes * 60000);
        const hh = String(localDate.getUTCHours()).padStart(2, '0');
        const mm = String(localDate.getUTCMinutes()).padStart(2, '0');
        nextPass = {
          id: st.id,
          name: st.names[l],
          peakTimeText: `${hh}:${mm}`,
          maxAltDeg: Math.round(peakAlt),
          hoursAway: Number(((peakMs - utcMs) / 3600000).toFixed(1))
        };
        break;
      }
    }
    if (nextPass) break;
  }

  return {
    visible,
    nextPass,
    source: resolvedOmm.source,
    fetchedAt: new Date(resolvedOmm.fetchedAt).toISOString()
  };
}
