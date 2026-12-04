const CACHE_TTL_MS = 15 * 60 * 1000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

let cachedNoaa = {
  fetchedAt: 0,
  kp: 2.0,
  kpTime: null,
  ovGrid: null,
  ovObservedAt: null,
  source: 'fallback'
};

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Dipole geomagnetic latitude relative to North Magnetic Pole (~80.7 N, -72.7 W).
 */
export function computeMagLat(lat, lon) {
  const latR = clamp(Number(lat) || 0, -89.9, 89.9) * DEG_TO_RAD;
  const lonR = (Number(lon) || 0) * DEG_TO_RAD;
  const poleLatR = 80.7 * DEG_TO_RAD;
  const poleLonR = -72.7 * DEG_TO_RAD;
  const sinMag =
    Math.sin(latR) * Math.sin(poleLatR) +
    Math.cos(latR) * Math.cos(poleLatR) * Math.cos(lonR - poleLonR);
  return Math.asin(clamp(sinMag, -1, 1)) * RAD_TO_DEG;
}

export function getStormLabel(kp, lang = 'zh') {
  const l = lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
  const labels = {
    zh: ['G5 极强地磁暴', 'G4 严重地磁暴', 'G3 强地磁暴', 'G2 中等地磁暴', 'G1 弱地磁暴', '活跃', '平静'],
    en: ['G5 Extreme Storm', 'G4 Severe Storm', 'G3 Strong Storm', 'G2 Moderate Storm', 'G1 Minor Storm', 'Active', 'Quiet'],
    ja: ['G5 極端な磁気嵐', 'G4 激しい磁気嵐', 'G3 強い磁気嵐', 'G2 中程度の磁気嵐', 'G1 弱い磁気嵐', '活発', '静穏']
  }[l];
  if (kp >= 8.6) return labels[0];
  if (kp >= 7.6) return labels[1];
  if (kp >= 6.6) return labels[2];
  if (kp >= 5.6) return labels[3];
  if (kp >= 4.6) return labels[4];
  if (kp >= 3.5) return labels[5];
  return labels[6];
}

export function estimateAuroraProbability(lat, lon, kp = 2.0) {
  const viewMagLat = Math.min(90, Math.abs(computeMagLat(lat, lon)) + 5.0);
  const safeKp = clamp(Number(kp) || 0, 0, 9);
  const ovalEdge = 67.5 - 2.65 * safeKp;
  const delta = viewMagLat - ovalEdge;
  if (delta <= -6.5) return 0;
  if (delta <= 0) {
    return Math.round(((delta + 6.5) / 6.5) * 28);
  }
  const peak = 1 / (1 + Math.exp(-(delta - 2.5) / 2.2));
  const polarCapDrop = delta > 14 ? clamp(1 - (delta - 14) / 18, 0.35, 1) : 1;
  return Math.round(clamp(peak * polarCapDrop * 96, 0, 100));
}

async function refreshNoaaData() {
  const now = Date.now();
  if (now - cachedNoaa.fetchedAt < CACHE_TTL_MS && cachedNoaa.source === 'noaa') {
    return cachedNoaa;
  }

  let kp = cachedNoaa.kp;
  let kpTime = cachedNoaa.kpTime;
  let ovGrid = cachedNoaa.ovGrid;
  let ovObservedAt = cachedNoaa.ovObservedAt;
  let kpOk = false;
  let ovOk = false;

  const [kpRes, ovRes] = await Promise.allSettled([
    fetch('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json', {
      signal: AbortSignal.timeout(6000)
    }),
    fetch('https://services.swpc.noaa.gov/json/ovation_aurora_latest.json', {
      signal: AbortSignal.timeout(7000)
    })
  ]);

  if (kpRes.status === 'fulfilled' && kpRes.value.ok) {
    try {
      const data = await kpRes.value.json();
      if (Array.isArray(data) && data.length > 0) {
        for (let i = data.length - 1; i >= 0; i--) {
          const row = data[i];
          if (row && typeof row === 'object' && !Array.isArray(row)) {
            const val = Number(row.Kp ?? row.kp);
            if (Number.isFinite(val)) {
              kp = val;
              kpTime = row.time_tag || null;
              kpOk = true;
              break;
            }
          } else if (Array.isArray(row) && row.length >= 2) {
            const val = Number(row[1]);
            if (Number.isFinite(val)) {
              kp = val;
              kpTime = row[0] || null;
              kpOk = true;
              break;
            }
          }
        }
      }
    } catch {
      // Keep prior Kp
    }
  }

  if (ovRes.status === 'fulfilled' && ovRes.value.ok) {
    try {
      const ovData = await ovRes.value.json();
      const coords = ovData?.coordinates;
      if (Array.isArray(coords) && coords.length > 1000) {
        const grid = new Uint8Array(360 * 181);
        for (let i = 0; i < coords.length; i++) {
          const entry = coords[i];
          if (!Array.isArray(entry) || entry.length < 3) continue;
          const lonIdx = ((Math.round(entry[0]) % 360) + 360) % 360;
          const latIdx = clamp(Math.round(entry[1]), -90, 90) + 90;
          grid[lonIdx * 181 + latIdx] = clamp(Math.round(entry[2]), 0, 100);
        }
        ovGrid = grid;
        ovObservedAt = ovData['Observation Time'] || ovData['Forecast Time'] || null;
        ovOk = true;
      }
    } catch {
      // Keep prior OVATION grid
    }
  }

  cachedNoaa = {
    fetchedAt: now,
    kp,
    kpTime,
    ovGrid,
    ovObservedAt,
    source: kpOk || ovOk ? 'noaa' : 'fallback'
  };
  return cachedNoaa;
}

function lookupOvationHorizon(grid, lat, lon) {
  if (!grid) return 0;
  const baseLat = clamp(Math.round(lat), -90, 90);
  const sign = baseLat >= 0 ? 1 : -1;
  let maxProb = 0;

  // Aurora curtain at 100-300km height is visible on poleward horizon from 3-4 deg equatorward
  for (let dLat = 0; dLat <= 4; dLat++) {
    const sampleLat = clamp(baseLat + sign * dLat, -90, 90);
    const latIdx = sampleLat + 90;
    for (let dLon = -2; dLon <= 2; dLon++) {
      const lonIdx = ((Math.round(lon) + dLon) % 360 + 360) % 360;
      const p = grid[lonIdx * 181 + latIdx];
      const weighted = dLat === 0 ? p : Math.round(p * (dLat <= 2 ? 0.9 : 0.72));
      if (weighted > maxProb) maxProb = weighted;
    }
  }
  return maxProb;
}

export async function fetchAurora(lat, lon, lang = 'zh') {
  const data = await refreshNoaaData();
  const magLat = computeMagLat(lat, lon);
  const ovProb = lookupOvationHorizon(data.ovGrid, lat, lon);
  const kpProb = estimateAuroraProbability(lat, lon, data.kp);
  const probability = clamp(Math.max(ovProb, Math.round(kpProb * (data.ovGrid ? 0.52 : 0.85))), 0, 100);

  return {
    kp: Number(data.kp.toFixed(2)),
    probability,
    ovationProb: ovProb,
    magLat: Number(magLat.toFixed(1)),
    stormLabel: getStormLabel(data.kp, lang),
    observedAt: data.ovObservedAt || data.kpTime || new Date(data.fetchedAt).toISOString(),
    source: data.source
  };
}
