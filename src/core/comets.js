const CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const FAILURE_COOLDOWN_MS = 10 * 60 * 1000;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const GAUSS_K = 0.01720209895;

// Verified bright / notable periodic & upcoming 2026-2028 comets fallback (MPC elements 2026-12-05)
export const FALLBACK_COMETS = [
  { id: '2P', name: '2P/Encke', names: { zh: '2P/恩克彗星', en: '2P/Encke', ja: '2P/エンケ彗星' }, tpJd: 2461446.7274, q: 0.338586, e: 0.847330, w: 187.2884, om: 334.0197, inc: 11.3479, H: 11.5, G: 4.0 },
  { id: '10P', name: '10P/Tempel 2', names: { zh: '10P/坦普尔2号彗星', en: '10P/Tempel 2', ja: '10P/テンペル第2彗星' }, tpJd: 2461254.5982, q: 1.417702, e: 0.537428, w: 195.4560, om: 117.7967, inc: 12.0271, H: 13.1, G: 4.0 },
  { id: '45P', name: '45P/Honda-Mrkos-Pajdusakova', names: { zh: '45P/本田彗星', en: '45P/Honda-Mrkos-P.', ja: '45P/本田・ムルコス・パイドゥシャーコヴァー彗星' }, tpJd: 2461649.3010, q: 0.558383, e: 0.817341, w: 327.9638, om: 87.6667, inc: 4.3236, H: 13.5, G: 8.0 },
  { id: 'C/2026 C1', name: 'C/2026 C1 (Tsuchinshan)', names: { zh: 'C/2026 C1 紫金山彗星', en: 'C/2026 C1 (Tsuchinshan)', ja: 'C/2026 C1 紫金山彗星' }, tpJd: 2462082.3426, q: 1.152211, e: 1.000021, w: 310.7164, om: 3.6218, inc: 99.5725, H: 4.4, G: 4.0 }
];

let cachedComets = {
  fetchedAt: 0,
  lastAttemptAt: 0,
  source: 'fallback',
  items: FALLBACK_COMETS
};

export function resetCometCacheForTest() {
  cachedComets = {
    fetchedAt: 0,
    lastAttemptAt: 0,
    source: 'fallback',
    items: FALLBACK_COMETS
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function normDeg(d) {
  return ((d % 360) + 360) % 360;
}

export function ymdToJd(year, month, dayFloat) {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + dayFloat + b - 1524.5;
}

function parseMpcComets(text) {
  const out = [];
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (line.length < 102) continue;
    const yr = Number(line.slice(14, 18).trim());
    const mo = Number(line.slice(19, 21).trim());
    const dy = Number(line.slice(22, 29).trim());
    const q = Number(line.slice(30, 39).trim());
    const e = Number(line.slice(41, 49).trim());
    const w = Number(line.slice(51, 59).trim());
    const om = Number(line.slice(61, 69).trim());
    const inc = Number(line.slice(71, 79).trim());
    const H = Number(line.slice(91, 95).trim());
    const G = Number(line.slice(96, 100).trim());
    const name = line.slice(102).replace(/\s{2,}.*$/, '').trim();
    if (!name || ![yr, mo, dy, q, e, w, om, inc, H].every(Number.isFinite)) continue;
    if (H > 12.5 && !/^(2P|10P|45P|C\/202[4-9]|P\/202[4-9])/.test(name)) continue;
    out.push({
      id: name.split(' ')[0],
      name,
      names: { zh: name, en: name, ja: name },
      tpJd: ymdToJd(yr, mo, dy),
      q,
      e,
      w,
      om,
      inc,
      H,
      G: Number.isFinite(G) ? G : 4.0
    });
  }
  return out;
}

export async function refreshComets() {
  const now = Date.now();
  if (typeof window !== 'undefined') {
    return cachedComets;
  }
  if (cachedComets.source === 'mpc' && now - cachedComets.fetchedAt < CACHE_TTL_MS) {
    return cachedComets;
  }
  if (cachedComets.source !== 'mpc' && cachedComets.lastAttemptAt > 0 && now - cachedComets.lastAttemptAt < FAILURE_COOLDOWN_MS) {
    return cachedComets;
  }
  cachedComets.lastAttemptAt = now;

  try {
    const res = await fetch('https://astro.vanbuitenen.nl/cometelements?format=mpc', {
      signal: AbortSignal.timeout(6500),
      headers: { 'User-Agent': 'SkyGlass/0.2' }
    });
    if (res.ok) {
      const text = await res.text();
      const parsed = parseMpcComets(text);
      if (parsed.length > 0) {
        cachedComets = { fetchedAt: now, lastAttemptAt: now, source: 'mpc', items: parsed };
        return cachedComets;
      }
    }
  } catch {
    // Keep fallback with failure cooldown
  }

  return cachedComets;
}

export function earthHeliocentric(jd) {
  const d = jd - 2451545.0;
  const M = normDeg(357.529 + 0.98560028 * d) * DEG_TO_RAD;
  const L = normDeg(280.466 + 0.98564736 * d) * DEG_TO_RAD;
  const lam = L + (1.915 * Math.sin(M) + 0.02 * Math.sin(2 * M)) * DEG_TO_RAD;
  // Convert geocentric Sun longitude of date to heliocentric J2000 Earth vector
  const lamJ2000 = lam - 0.0139697 * (d / 365.25) * DEG_TO_RAD;
  const r = 1.00014 - 0.01671 * Math.cos(M) - 0.00014 * Math.cos(2 * M);
  return [-r * Math.cos(lamJ2000), -r * Math.sin(lamJ2000), 0];
}

export function cometHeliocentric(c, jd) {
  const dt = jd - c.tpJd;
  const q = Math.max(0.05, c.q);
  const e = c.e;
  let r;
  let nu;

  if (e < 0.995) {
    const a = q / (1 - e);
    const n = GAUSS_K / Math.pow(a, 1.5);
    const M = n * dt;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 6; i++) {
      E -= (E - e * Math.sin(E) - M) / Math.max(0.05, 1 - e * Math.cos(E));
    }
    r = a * (1 - e * Math.cos(E));
    nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  } else {
    // Barker / near-parabolic solver: s^3 + 3s = 2W
    const W = (3 * GAUSS_K * dt) / (2 * Math.SQRT2 * Math.pow(q, 1.5));
    const Y = Math.cbrt(W + Math.sqrt(W * W + 1));
    const s = Y - 1 / Y;
    r = q * (1 + s * s);
    nu = 2 * Math.atan(s);
  }

  const wRad = c.w * DEG_TO_RAD;
  const omRad = c.om * DEG_TO_RAD;
  const iRad = c.inc * DEG_TO_RAD;
  const u = wRad + nu;
  const cosO = Math.cos(omRad);
  const sinO = Math.sin(omRad);
  const cosU = Math.cos(u);
  const sinU = Math.sin(u);
  const cosI = Math.cos(iRad);
  const sinI = Math.sin(iRad);

  return {
    r,
    pos: [
      r * (cosO * cosU - sinO * sinU * cosI),
      r * (sinO * cosU + cosO * sinU * cosI),
      r * (sinU * sinI)
    ]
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
  return {
    x,
    y,
    visible: cz > 0.05 && altDeg > 2 && x >= -0.06 && x <= 1.06 && y >= -0.06 && y <= 0.92
  };
}

export async function fetchComets(lat = 39.9042, lon = 116.4074, {
  headingDeg = 180,
  pitchDeg = 32,
  lang = 'zh',
  utcMs = Date.now(),
  sunX = 0.5,
  sunY = 1.2
} = {}) {
  const l = lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
  const state = await refreshComets();
  const jd = utcMs / 86400000 + 2440587.5;
  const d = jd - 2451545.0;
  const gmstDeg = normDeg(280.46061837 + 360.98564736629 * d);
  const lstHours = normDeg(gmstDeg + lon) / 15;
  const eps = 23.43928 * DEG_TO_RAD;
  const earthPos = earthHeliocentric(jd);
  const latR = clamp(lat, -89.9, 89.9) * DEG_TO_RAD;

  const visible = [];
  let brightest = null;

  for (const c of state.items) {
    const ch = cometHeliocentric(c, jd);
    const gx = ch.pos[0] - earthPos[0];
    const gy = ch.pos[1] - earthPos[1];
    const gz = ch.pos[2] - earthPos[2];
    const delta = Math.hypot(gx, gy, gz);
    if (!Number.isFinite(delta) || delta < 0.01) continue;

    const mag = c.H + 5 * Math.log10(delta) + 2.5 * c.G * Math.log10(Math.max(0.05, ch.r));
    if (mag <= 12.5 && (!brightest || mag < brightest.mag)) {
      brightest = {
        id: c.id,
        name: c.names?.[l] || c.name,
        mag: Number(mag.toFixed(1)),
        rAu: Number(ch.r.toFixed(2))
      };
    }

    if (mag > 11.5) continue;
    const xeq = gx;
    const yeq = gy * Math.cos(eps) - gz * Math.sin(eps);
    const zeq = gy * Math.sin(eps) + gz * Math.cos(eps);
    const raHours = normDeg(Math.atan2(yeq, xeq) * RAD_TO_DEG) / 15;
    const decDeg = Math.asin(clamp(zeq / delta, -1, 1)) * RAD_TO_DEG;

    const ha = (lstHours - raHours) * 15 * DEG_TO_RAD;
    const decR = decDeg * DEG_TO_RAD;
    const sinAlt = Math.sin(latR) * Math.sin(decR) + Math.cos(latR) * Math.cos(decR) * Math.cos(ha);
    const altDeg = Math.asin(clamp(sinAlt, -1, 1)) * RAD_TO_DEG;
    if (altDeg <= 2) continue;

    const east = -Math.cos(decR) * Math.sin(ha);
    const north = Math.sin(decR) * Math.cos(latR) - Math.cos(decR) * Math.sin(latR) * Math.cos(ha);
    const azDeg = normDeg(Math.atan2(east, north) * RAD_TO_DEG);
    const proj = projectPoint(altDeg, azDeg, headingDeg, pitchDeg);
    if (!proj.visible) continue;

    const dx = proj.x - sunX;
    const dy = proj.y - sunY;
    const len = Math.hypot(dx, dy) || 1;
    visible.push({
      id: c.id,
      name: c.names?.[l] || c.name,
      mag: Number(mag.toFixed(1)),
      x: Number(proj.x.toFixed(4)),
      y: Number(proj.y.toFixed(4)),
      alt: Number(altDeg.toFixed(1)),
      az: Number(azDeg.toFixed(1)),
      tailDx: Number((dx / len).toFixed(4)),
      tailDy: Number((dy / len).toFixed(4)),
      rAu: Number(ch.r.toFixed(2))
    });
  }

  visible.sort((a, b) => a.mag - b.mag);
  return {
    visible: visible.slice(0, 3),
    brightest,
    source: state.source,
    fetchedAt: new Date(state.fetchedAt).toISOString()
  };
}
