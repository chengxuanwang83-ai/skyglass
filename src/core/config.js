import fs from 'node:fs/promises';
import path from 'node:path';

const CONFIG_FILENAME = 'skyglass.config.json';
const REVERSE_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const reverseCache = new Map();

export function normalizeLang(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'en' || s.startsWith('en-')) return 'en';
  if (s === 'ja' || s.startsWith('ja-') || s === 'jp') return 'ja';
  return 'zh';
}

export function isCoordinateCity(str) {
  return /^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(String(str || ''));
}

export function normalizeTimeZone(val) {
  const s = String(val || '').trim();
  if (!s || /^UTC[+-]\d/i.test(s)) return '';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: s });
    return s;
  } catch {
    return '';
  }
}

export const DEFAULT_CONFIG = {
  city: '北京',
  lat: 39.9042,
  lon: 116.4074,
  timezone: 'Asia/Shanghai',
  headingDeg: 180,
  pitchDeg: 32,
  bortle: 'auto',
  population: 0,
  glassWeatherFx: true,
  glassOpacity: 100,
  glassBlur: 18,
  ecoMode: false,
  showConstellations: false,
  showQuota: false,
  lang: 'zh',
  locationSource: 'default'
};

const KNOWN_CITIES = [
  { lat: 39.9042, lon: 116.4074, names: { zh: '北京', en: 'Beijing', ja: '北京' } },
  { lat: 31.2304, lon: 121.4737, names: { zh: '上海', en: 'Shanghai', ja: '上海' } },
  { lat: 30.2741, lon: 120.1551, names: { zh: '杭州', en: 'Hangzhou', ja: '杭州' } },
  { lat: 23.1291, lon: 113.2644, names: { zh: '广州', en: 'Guangzhou', ja: '広州' } },
  { lat: 22.5431, lon: 114.0579, names: { zh: '深圳', en: 'Shenzhen', ja: '深セン' } },
  { lat: 32.0603, lon: 118.7969, names: { zh: '南京', en: 'Nanjing', ja: '南京' } },
  { lat: 31.2990, lon: 120.5853, names: { zh: '苏州', en: 'Suzhou', ja: '蘇州' } },
  { lat: 29.8683, lon: 121.5440, names: { zh: '宁波', en: 'Ningbo', ja: '寧波' } },
  { lat: 30.5728, lon: 104.0668, names: { zh: '成都', en: 'Chengdu', ja: '成都' } },
  { lat: 29.5630, lon: 106.5516, names: { zh: '重庆', en: 'Chongqing', ja: '重慶' } },
  { lat: 30.5928, lon: 114.3055, names: { zh: '武汉', en: 'Wuhan', ja: '武漢' } },
  { lat: 34.3416, lon: 108.9398, names: { zh: '西安', en: "Xi'an", ja: '西安' } },
  { lat: 39.0842, lon: 117.2010, names: { zh: '天津', en: 'Tianjin', ja: '天津' } },
  { lat: 36.0671, lon: 120.3826, names: { zh: '青岛', en: 'Qingdao', ja: '青島' } },
  { lat: 38.9140, lon: 121.6147, names: { zh: '大连', en: 'Dalian', ja: '大連' } },
  { lat: 45.8038, lon: 126.5349, names: { zh: '哈尔滨', en: 'Harbin', ja: 'ハルビン' } },
  { lat: 52.9720, lon: 122.5363, names: { zh: '漠河', en: 'Mohe', ja: '漠河' } },
  { lat: 41.8057, lon: 123.4315, names: { zh: '沈阳', en: 'Shenyang', ja: '瀋陽' } },
  { lat: 28.2282, lon: 112.9388, names: { zh: '长沙', en: 'Changsha', ja: '長沙' } },
  { lat: 34.7466, lon: 113.6254, names: { zh: '郑州', en: 'Zhengzhou', ja: '鄭州' } },
  { lat: 36.6512, lon: 117.1201, names: { zh: '济南', en: 'Jinan', ja: '済南' } },
  { lat: 24.4798, lon: 118.0894, names: { zh: '厦门', en: 'Xiamen', ja: 'アモイ' } },
  { lat: 26.0745, lon: 119.2965, names: { zh: '福州', en: 'Fuzhou', ja: '福州' } },
  { lat: 31.8206, lon: 117.2272, names: { zh: '合肥', en: 'Hefei', ja: '合肥' } },
  { lat: 25.0389, lon: 102.7183, names: { zh: '昆明', en: 'Kunming', ja: '昆明' } },
  { lat: 20.0440, lon: 110.1999, names: { zh: '海口', en: 'Haikou', ja: '海口' } },
  { lat: 18.2528, lon: 109.5119, names: { zh: '三亚', en: 'Sanya', ja: '三亜' } },
  { lat: 29.6525, lon: 91.1721, names: { zh: '拉萨', en: 'Lhasa', ja: 'ラサ' } },
  { lat: 43.8256, lon: 87.6168, names: { zh: '乌鲁木齐', en: 'Urumqi', ja: 'ウルムチ' } },
  { lat: 25.0330, lon: 121.5654, names: { zh: '台北', en: 'Taipei', ja: '台北' } },
  { lat: 22.3193, lon: 114.1694, names: { zh: '香港', en: 'Hong Kong', ja: '香港' } },
  { lat: 22.1987, lon: 113.5439, names: { zh: '澳门', en: 'Macau', ja: 'マカオ' } },
  { lat: 35.6762, lon: 139.6503, names: { zh: '东京', en: 'Tokyo', ja: '東京' } },
  { lat: 34.6937, lon: 135.5023, names: { zh: '大阪', en: 'Osaka', ja: '大阪' } },
  { lat: 35.0116, lon: 135.7681, names: { zh: '京都', en: 'Kyoto', ja: '京都' } },
  { lat: 43.0618, lon: 141.3545, names: { zh: '札幌', en: 'Sapporo', ja: '札幌' } },
  { lat: 33.5902, lon: 130.4017, names: { zh: '福冈', en: 'Fukuoka', ja: '福岡' } },
  { lat: 35.1815, lon: 136.9066, names: { zh: '名古屋', en: 'Nagoya', ja: '名古屋' } },
  { lat: 26.2124, lon: 127.6809, names: { zh: '那霸', en: 'Naha', ja: '那覇' } },
  { lat: 37.5665, lon: 126.9780, names: { zh: '首尔', en: 'Seoul', ja: 'ソウル' } },
  { lat: 35.1796, lon: 129.0756, names: { zh: '釜山', en: 'Busan', ja: '釜山' } },
  { lat: 1.3521, lon: 103.8198, names: { zh: '新加坡', en: 'Singapore', ja: 'シンガポール' } },
  { lat: 13.7563, lon: 100.5018, names: { zh: '曼谷', en: 'Bangkok', ja: 'バンコク' } },
  { lat: 3.1390, lon: 101.6869, names: { zh: '吉隆坡', en: 'Kuala Lumpur', ja: 'クアラルンプール' } },
  { lat: -33.8688, lon: 151.2093, names: { zh: '悉尼', en: 'Sydney', ja: 'シドニー' } },
  { lat: -37.8136, lon: 144.9631, names: { zh: '墨尔本', en: 'Melbourne', ja: 'メルボルン' } },
  { lat: -36.8485, lon: 174.7633, names: { zh: '奥克兰', en: 'Auckland', ja: 'オークランド' } },
  { lat: 51.5072, lon: -0.1276, names: { zh: '伦敦', en: 'London', ja: 'ロンドン' } },
  { lat: 48.8566, lon: 2.3522, names: { zh: '巴黎', en: 'Paris', ja: 'パリ' } },
  { lat: 52.5200, lon: 13.4050, names: { zh: '柏林', en: 'Berlin', ja: 'ベルリン' } },
  { lat: 41.9028, lon: 12.4964, names: { zh: '罗马', en: 'Rome', ja: 'ローマ' } },
  { lat: 40.4168, lon: -3.7038, names: { zh: '马德里', en: 'Madrid', ja: 'マドリード' } },
  { lat: 52.3676, lon: 4.9041, names: { zh: '阿姆斯特丹', en: 'Amsterdam', ja: 'アムステルダム' } },
  { lat: 64.1466, lon: -21.9426, names: { zh: '雷克雅未克', en: 'Reykjavik', ja: 'レイキャビク' } },
  { lat: 69.6492, lon: 18.9553, names: { zh: '特罗姆瑟', en: 'Tromso', ja: 'トロムソ' } },
  { lat: 55.7558, lon: 37.6173, names: { zh: '莫斯科', en: 'Moscow', ja: 'モスクワ' } },
  { lat: 40.7128, lon: -74.0060, names: { zh: '纽约', en: 'New York', ja: 'ニューヨーク' } },
  { lat: 34.0522, lon: -118.2437, names: { zh: '洛杉矶', en: 'Los Angeles', ja: 'ロサンゼルス' } },
  { lat: 37.7749, lon: -122.4194, names: { zh: '旧金山', en: 'San Francisco', ja: 'サンフランシスコ' } },
  { lat: 47.6062, lon: -122.3321, names: { zh: '西雅图', en: 'Seattle', ja: 'シアトル' } },
  { lat: 41.8781, lon: -87.6298, names: { zh: '芝加哥', en: 'Chicago', ja: 'シカゴ' } },
  { lat: 43.6532, lon: -79.3832, names: { zh: '多伦多', en: 'Toronto', ja: 'トロント' } },
  { lat: 49.2827, lon: -123.1207, names: { zh: '温哥华', en: 'Vancouver', ja: 'バンクーバー' } },
  { lat: 25.2048, lon: 55.2708, names: { zh: '迪拜', en: 'Dubai', ja: 'ドバイ' } }
];

export function distanceKm(lat1, lon1, lat2, lon2) {
  const a1 = Number(lat1);
  const o1 = Number(lon1);
  const a2 = Number(lat2);
  const o2 = Number(lon2);
  if (![a1, o1, a2, o2].every(Number.isFinite)) return Infinity;
  const r = Math.PI / 180;
  const dLat = (a2 - a1) * r;
  const dLon = (o2 - o1) * r;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function findNearestKnownCity(lat, lon, lang = 'zh', maxKm = 65) {
  const safeLang = normalizeLang(lang);
  let best = null;
  for (const item of KNOWN_CITIES) {
    const d = distanceKm(lat, lon, item.lat, item.lon);
    if (d <= maxKm && (!best || d < best.distanceKm)) {
      best = {
        city: item.names[safeLang] || item.names.zh,
        distanceKm: d
      };
    }
  }
  return best;
}

function normalizeHeadingDeg(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_CONFIG.headingDeg;
  return Math.round(((n % 360) + 360) % 360);
}

export function normalizePitchDeg(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_CONFIG.pitchDeg;
  return Math.max(5, Math.min(85, Math.round(n)));
}

export function normalizeBortle(val) {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'city' || s === 'suburb' || s === 'dark' || s === 'auto') return s;
  return 'auto';
}

export function normalizeGlassOpacity(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_CONFIG.glassOpacity;
  return Math.max(55, Math.min(140, Math.round(n)));
}

export function normalizeGlassBlur(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return DEFAULT_CONFIG.glassBlur;
  return Math.max(6, Math.min(32, Math.round(n)));
}

export async function loadConfig(rootDir) {
  const filePath = path.join(rootDir, CONFIG_FILENAME);
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      exists: true,
      config: {
        ...DEFAULT_CONFIG,
        ...parsed,
        timezone:
          parsed.timezone === undefined
            ? parsed.city === undefined && parsed.lat === undefined
              ? DEFAULT_CONFIG.timezone
              : ''
            : normalizeTimeZone(parsed.timezone),
        headingDeg: normalizeHeadingDeg(parsed.headingDeg),
        pitchDeg: normalizePitchDeg(parsed.pitchDeg),
        bortle: normalizeBortle(parsed.bortle),
        population: Math.max(0, Math.round(Number(parsed.population) || 0)),
        glassWeatherFx: parsed.glassWeatherFx !== false,
        glassOpacity: normalizeGlassOpacity(parsed.glassOpacity),
        glassBlur: normalizeGlassBlur(parsed.glassBlur),
        ecoMode: Boolean(parsed.ecoMode),
        showConstellations: Boolean(parsed.showConstellations),
        showQuota: Boolean(parsed.showQuota),
        lang: normalizeLang(parsed.lang)
      }
    };
  } catch {
    return { exists: false, config: { ...DEFAULT_CONFIG } };
  }
}

export async function saveConfig(rootDir, config) {
  const filePath = path.join(rootDir, CONFIG_FILENAME);
  const clean = {
    city: String(config.city || DEFAULT_CONFIG.city),
    lat: Number(config.lat ?? DEFAULT_CONFIG.lat),
    lon: Number(config.lon ?? DEFAULT_CONFIG.lon),
    timezone: normalizeTimeZone(config.timezone),
    headingDeg: normalizeHeadingDeg(config.headingDeg),
    pitchDeg: normalizePitchDeg(config.pitchDeg),
    bortle: normalizeBortle(config.bortle),
    population: Math.max(0, Math.round(Number(config.population) || 0)),
    glassWeatherFx: config.glassWeatherFx !== false,
    glassOpacity: normalizeGlassOpacity(config.glassOpacity),
    glassBlur: normalizeGlassBlur(config.glassBlur),
    ecoMode: Boolean(config.ecoMode),
    showConstellations: Boolean(config.showConstellations),
    showQuota: Boolean(config.showQuota),
    lang: normalizeLang(config.lang),
    locationSource: String(config.locationSource || 'manual')
  };
  await fs.writeFile(filePath, JSON.stringify(clean, null, 2), 'utf8');
  return clean;
}

function fallbackLocationLabel(lang) {
  if (lang === 'en') return 'Current Location';
  if (lang === 'ja') return '現在地';
  return '当前位置';
}

export async function detectLocationByIp(lang = 'zh') {
  const safeLang = normalizeLang(lang);
  const ipWhoLang = safeLang === 'zh' ? 'zh-CN' : safeLang;
  const ipApiLang = safeLang === 'zh' ? 'zh-CN' : safeLang;

  try {
    const res = await fetch(`https://ipwho.is/?lang=${encodeURIComponent(ipWhoLang)}`, {
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.success !== false && Number.isFinite(Number(data.latitude)) && Number.isFinite(Number(data.longitude))) {
        return {
          city: data.city || data.region || data.country || fallbackLocationLabel(safeLang),
          lat: Number(data.latitude),
          lon: Number(data.longitude),
          timezone: normalizeTimeZone(data.timezone?.id || data.timezone),
          locationSource: 'ip'
        };
      }
    }
  } catch {
    // Fallback to ip-api
  }

  try {
    const res = await fetch(`http://ip-api.com/json/?lang=${encodeURIComponent(ipApiLang)}`, {
      signal: AbortSignal.timeout(4000)
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.status === 'success' && Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lon))) {
        return {
          city: data.city || data.regionName || data.country || fallbackLocationLabel(safeLang),
          lat: Number(data.lat),
          lon: Number(data.lon),
          timezone: normalizeTimeZone(data.timezone),
          locationSource: 'ip'
        };
      }
    }
  } catch {
    // Ignore IP detection error
  }

  return null;
}

function pickValidCity(candidates) {
  for (const raw of candidates) {
    const s = String(raw || '').trim();
    if (s && !isCoordinateCity(s)) return s;
  }
  return '';
}

async function queryPhotonReverse(lat, lon, safeLang) {
  const langQuery = safeLang === 'en' ? '&lang=en' : '';
  const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}${langQuery}`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(6500),
    headers: { 'User-Agent': 'SkyGlass/1.0' }
  });
  if (!res.ok) throw new Error(`Photon HTTP ${res.status}`);
  const data = await res.json();
  const props = data?.features?.[0]?.properties || {};
  const city = pickValidCity([props.city, props.county, props.state, props.name, props.country]);
  if (!city) throw new Error('Photon empty');
  return { city, source: 'photon' };
}

async function queryBdcReverse(baseUrl, source, lat, lon, safeLang) {
  const url =
    `${baseUrl}?latitude=${encodeURIComponent(lat)}` +
    `&longitude=${encodeURIComponent(lon)}&localityLanguage=${encodeURIComponent(safeLang)}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(6500) });
  if (!res.ok) throw new Error(`${source} HTTP ${res.status}`);
  const data = await res.json();
  const city = pickValidCity([data?.city, data?.locality, data?.principalSubdivision, data?.countryName]);
  if (!city) throw new Error(`${source} empty`);
  return { city, source };
}

export async function reverseGeocode(lat, lon, lang = 'zh', fallbackPlace = null) {
  const safeLat = Number(lat);
  const safeLon = Number(lon);
  const safeLang = normalizeLang(lang);
  const cacheKey = `${safeLat.toFixed(2)},${safeLon.toFixed(2)},${safeLang}`;
  const cached = reverseCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < REVERSE_CACHE_TTL_MS) {
    return { ...cached.data, lat: safeLat, lon: safeLon };
  }

  try {
    const hit = await Promise.any([
      queryPhotonReverse(safeLat, safeLon, safeLang),
      queryBdcReverse('https://api-bdc.net/data/reverse-geocode-client', 'bdc-free', safeLat, safeLon, safeLang),
      queryBdcReverse('https://api.bigdatacloud.net/data/reverse-geocode-client', 'bigdatacloud', safeLat, safeLon, safeLang)
    ]);
    const result = {
      city: hit.city,
      lat: safeLat,
      lon: safeLon,
      resolved: true,
      source: hit.source
    };
    reverseCache.set(cacheKey, { fetchedAt: Date.now(), data: result });
    return result;
  } catch {
    // Fallback chain when all online reverse geocoders fail or time out
  }

  if (
    fallbackPlace &&
    fallbackPlace.city &&
    !isCoordinateCity(fallbackPlace.city) &&
    distanceKm(safeLat, safeLon, fallbackPlace.lat, fallbackPlace.lon) <= 55
  ) {
    return {
      city: fallbackPlace.city,
      lat: safeLat,
      lon: safeLon,
      resolved: true,
      source: 'cached-nearby'
    };
  }

  const nearbyKnown = findNearestKnownCity(safeLat, safeLon, safeLang, 65);
  if (nearbyKnown) {
    return {
      city: nearbyKnown.city,
      lat: safeLat,
      lon: safeLon,
      resolved: true,
      source: 'builtin-nearby'
    };
  }

  const ipPlace = await detectLocationByIp(safeLang);
  if (
    ipPlace &&
    ipPlace.city &&
    !isCoordinateCity(ipPlace.city) &&
    distanceKm(safeLat, safeLon, ipPlace.lat, ipPlace.lon) <= 80
  ) {
    return {
      city: ipPlace.city,
      lat: safeLat,
      lon: safeLon,
      resolved: true,
      source: 'ip-nearby'
    };
  }

  return {
    city: `${safeLat.toFixed(2)}, ${safeLon.toFixed(2)}`,
    lat: safeLat,
    lon: safeLon,
    resolved: false,
    source: 'coords'
  };
}
