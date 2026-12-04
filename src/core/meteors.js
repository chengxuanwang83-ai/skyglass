const CACHE_TTL_MS = 30 * 60 * 1000;
const DEG_TO_RAD = Math.PI / 180;

const SHOWER_ZH_MAP = {
  QUA: '象限仪座流星雨',
  LYR: '天琴座流星雨',
  ETA: '宝瓶座η流星雨',
  SDA: '宝瓶座δ南流星雨',
  CAP: '摩羯座α流星雨',
  PER: '英仙座流星雨',
  AUR: '御夫座流星雨',
  DRA: '天龙座流星雨',
  ORI: '猎户座流星雨',
  STA: '金牛座南流星雨',
  NTA: '金牛座北流星雨',
  LEO: '狮子座流星雨',
  AMO: '麒麟座α流星雨',
  AND: '仙女座流星雨',
  HYD: '长蛇座σ流星雨',
  MON: '麒麟座流星雨',
  GEM: '双子座流星雨',
  URS: '小熊座流星雨'
};

const SHOWER_JA_MAP = {
  QUA: 'しぶんぎ座流星群',
  LYR: 'こと座流星群',
  ETA: 'みずがめ座η流星群',
  SDA: 'みずがめ座δ南流星群',
  CAP: 'やぎ座α流星群',
  PER: 'ペルセウス座流星群',
  AUR: 'ぎょしゃ座流星群',
  DRA: 'りゅう座流星群',
  ORI: 'オリオン座流星群',
  STA: 'おうし座南流星群',
  NTA: 'おうし座北流星群',
  LEO: 'しし座流星群',
  AMO: 'いっかくじゅう座α流星群',
  AND: 'アンドロメダ座流星群',
  HYD: 'うみへび座σ流星群',
  MON: 'いっかくじゅう座流星群',
  GEM: 'ふたご座流星群',
  URS: 'こぐま座流星群'
};

let cachedMeteors = {
  fetchedAt: 0,
  gmn: {
    source: 'fallback',
    updatedUtc: null,
    solarLonDeg: null,
    activeShowers: []
  },
  latestFireball: null
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLon = (lon2 - lon1) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(a))));
}

function parseGmnFluxHtml(html) {
  const idx = html.indexOf('Currently active');
  const section = idx >= 0 ? html.slice(idx) : html;

  const updMatch = section.match(/(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})\s*UTC/i);
  const solMatch = section.match(/Solar longitude\s+([0-9]+(?:\.[0-9]+)?)\s*deg/i);
  const activeShowers = [];
  const seenCodes = new Set();

  const headerRe = /<h2[^>]*>\s*#?\d*\s*([A-Za-z0-9]+)\s*-\s*([^<]+)<\/h2>/gi;
  let m;
  while ((m = headerRe.exec(section)) !== null) {
    const code = m[1].trim().toUpperCase();
    const rawName = m[2].trim();
    if (seenCodes.has(code)) continue;
    seenCodes.add(code);
    activeShowers.push({
      code,
      nameEn: rawName,
      name: SHOWER_ZH_MAP[code] || rawName
    });
  }

  return {
    source: 'gmn',
    updatedUtc: updMatch ? updMatch[1] : null,
    solarLonDeg: solMatch ? Number(solMatch[1]) : null,
    activeShowers
  };
}

function parseLatestFireball(json) {
  const fields = json?.fields;
  const rows = json?.data;
  if (!Array.isArray(fields) || !Array.isArray(rows) || rows.length === 0) return null;

  const row = rows[0];
  const map = {};
  for (let i = 0; i < fields.length; i++) {
    map[fields[i]] = row[i];
  }

  let lat = map.lat !== null && map.lat !== undefined ? Number(map.lat) : null;
  if (lat !== null && String(map['lat-dir']).toUpperCase() === 'S') lat = -lat;
  let lon = map.lon !== null && map.lon !== undefined ? Number(map.lon) : null;
  if (lon !== null && String(map['lon-dir']).toUpperCase() === 'W') lon = -lon;

  const dateStr = String(map.date || '');
  const dateText = dateStr ? dateStr.slice(0, 10) : '';
  const locationText =
    lat !== null && lon !== null
      ? `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`
      : '未知空域';

  return {
    date: dateStr,
    dateText,
    energy: map.energy !== null ? Number(map.energy) : null,
    impactEnergyKt: map['impact-e'] !== null ? Number(map['impact-e']) : null,
    lat,
    lon,
    altKm: map.alt !== null ? Number(map.alt) : null,
    velKmS: map.vel !== null ? Number(map.vel) : null,
    locationText
  };
}

async function refreshMeteorsData() {
  const now = Date.now();
  if (
    now - cachedMeteors.fetchedAt < CACHE_TTL_MS &&
    (cachedMeteors.gmn.source === 'gmn' || cachedMeteors.latestFireball !== null)
  ) {
    return cachedMeteors;
  }

  let gmn = cachedMeteors.gmn;
  let latestFireball = cachedMeteors.latestFireball;

  const [gmnRes, fbRes] = await Promise.allSettled([
    fetch('https://globalmeteornetwork.org/flux/', {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'SkyGlass/1.0' }
    }),
    fetch('https://ssd-api.jpl.nasa.gov/fireball.api?limit=5&req-loc=true', {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'SkyGlass/1.0' }
    })
  ]);

  if (gmnRes.status === 'fulfilled' && gmnRes.value.ok) {
    try {
      const html = await gmnRes.value.text();
      const parsed = parseGmnFluxHtml(html);
      if (parsed.activeShowers.length > 0 || parsed.solarLonDeg !== null) {
        gmn = parsed;
      }
    } catch {
      // Keep prior GMN snapshot
    }
  }

  if (fbRes.status === 'fulfilled' && fbRes.value.ok) {
    try {
      const json = await fbRes.value.json();
      const parsed = parseLatestFireball(json);
      if (parsed) latestFireball = parsed;
    } catch {
      // Keep prior fireball snapshot
    }
  }

  cachedMeteors = {
    fetchedAt: now,
    gmn,
    latestFireball
  };
  return cachedMeteors;
}

export async function fetchLiveMeteors(lat, lon, lang = 'zh') {
  const l = lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
  const data = await refreshMeteorsData();
  const localizedGmn = {
    ...data.gmn,
    activeShowers: (data.gmn?.activeShowers || []).map((s) => ({
      ...s,
      name: l === 'en' ? (s.nameEn || s.name) : l === 'ja' ? (SHOWER_JA_MAP[s.code] || s.nameEn || s.name) : (SHOWER_ZH_MAP[s.code] || s.name)
    }))
  };
  let fireball = data.latestFireball;
  if (fireball && fireball.locationText === '未知空域') {
    fireball = {
      ...fireball,
      locationText: l === 'en' ? 'Unknown Sky' : l === 'ja' ? '不明な空域' : '未知空域'
    };
  }
  if (
    fireball &&
    Number.isFinite(fireball.lat) &&
    Number.isFinite(fireball.lon) &&
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lon))
  ) {
    fireball = {
      ...fireball,
      distanceKm: haversineKm(Number(lat), Number(lon), fireball.lat, fireball.lon)
    };
  }

  return {
    gmn: localizedGmn,
    latestFireball: fireball,
    fetchedAt: new Date(data.fetchedAt).toISOString()
  };
}
