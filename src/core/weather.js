const CACHE_TTL_MS = 5 * 60 * 1000;
const weatherCache = new Map();

function pickLang(lang) {
  return lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
}

const WMO_LABELS = {
  clear: { zh: '晴朗', en: 'Clear', ja: '快晴' },
  partly: { zh: '少云', en: 'Partly Cloudy', ja: '晴れ' },
  cloudy: { zh: '多云', en: 'Cloudy', ja: 'くもり' },
  fog: { zh: '有雾', en: 'Fog', ja: '霧' },
  sleet: { zh: '雨夹雪', en: 'Sleet', ja: 'みぞれ' },
  heavyRain: { zh: '中大雨', en: 'Rain', ja: '雨' },
  lightRain: { zh: '小雨', en: 'Light Rain', ja: '小雨' },
  snow: { zh: '降雪', en: 'Snow', ja: '雪' },
  thunder: { zh: '雷阵雨', en: 'Thunderstorm', ja: '雷雨' },
  hail: { zh: '雷雨冰雹', en: 'Hail', ja: 'ひょう' },
  heavyHail: { zh: '强冰雹', en: 'Heavy Hail', ja: '強いひょう' },
  overcast: { zh: '阴天', en: 'Overcast', ja: '曇天' }
};

const CLOUD_LABELS = {
  cumulonimbus: { zh: '积雨云', en: 'Cumulonimbus', ja: '積乱雲' },
  nimbostratus: { zh: '雨层云', en: 'Nimbostratus', ja: '乱層雲' },
  few: { zh: '晴空少云', en: 'Clear Sky', ja: '快晴' },
  cirrus: { zh: '卷云', en: 'Cirrus', ja: '巻雲' },
  stratus: { zh: '层云', en: 'Stratus', ja: '層雲' },
  cumulus: { zh: '积云', en: 'Cumulus', ja: '積雲' }
};

export function mapWmoCode(code, lang = 'zh') {
  const l = pickLang(lang);
  if (code === 0) return { category: 'clear', label: WMO_LABELS.clear[l] };
  if (code === 1 || code === 2) return { category: 'cloudy', label: WMO_LABELS.partly[l] };
  if (code === 3) return { category: 'cloudy', label: WMO_LABELS.cloudy[l] };
  if (code === 45 || code === 48) return { category: 'fog', label: WMO_LABELS.fog[l] };
  if (code === 56 || code === 57 || code === 66 || code === 67) {
    return { category: 'sleet', label: WMO_LABELS.sleet[l] };
  }
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    const heavy = code >= 63 || code >= 81;
    return { category: 'rain', label: (heavy ? WMO_LABELS.heavyRain : WMO_LABELS.lightRain)[l] };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { category: 'snow', label: WMO_LABELS.snow[l] };
  }
  if (code === 95) {
    return { category: 'thunder', label: WMO_LABELS.thunder[l] };
  }
  if (code === 96 || code === 99) {
    return { category: 'hail', label: (code === 99 ? WMO_LABELS.heavyHail : WMO_LABELS.hail)[l] };
  }
  return { category: 'cloudy', label: WMO_LABELS.overcast[l] };
}

export function inferCloudType({
  cloudCover = 0,
  cloudCoverLow = 0,
  cloudCoverMid = 0,
  cloudCoverHigh = 0,
  category = 'clear'
} = {}, lang = 'zh') {
  const l = pickLang(lang);
  if (category === 'thunder' || category === 'hail') {
    return { cloudType: 'cumulonimbus', cloudTypeLabel: CLOUD_LABELS.cumulonimbus[l] };
  }
  if (category === 'rain' || category === 'sleet') {
    return { cloudType: 'nimbostratus', cloudTypeLabel: CLOUD_LABELS.nimbostratus[l] };
  }
  if (cloudCover < 15) {
    return { cloudType: 'few', cloudTypeLabel: CLOUD_LABELS.few[l] };
  }
  if (cloudCoverHigh >= cloudCoverMid && cloudCoverHigh >= cloudCoverLow && cloudCoverHigh >= 20) {
    return { cloudType: 'cirrus', cloudTypeLabel: CLOUD_LABELS.cirrus[l] };
  }
  if (cloudCoverLow >= 45 && cloudCoverLow > cloudCoverMid * 1.15) {
    return { cloudType: 'stratus', cloudTypeLabel: CLOUD_LABELS.stratus[l] };
  }
  return { cloudType: 'cumulus', cloudTypeLabel: CLOUD_LABELS.cumulus[l] };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function round1(v) {
  const n = Number(v ?? 0);
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

function localizeWeather(raw, lang = 'zh') {
  const l = pickLang(lang);
  const wmo = mapWmoCode(Number(raw.weatherCode ?? 0), l);
  const isSleetCombo = Number(raw.rain ?? 0) > 0 && Number(raw.snowfall ?? 0) > 0;
  const label = isSleetCombo ? WMO_LABELS.sleet[l] : wmo.label;
  const cloudMeta = inferCloudType(
    {
      cloudCover: raw.cloudCover,
      cloudCoverLow: raw.cloudCoverLow,
      cloudCoverMid: raw.cloudCoverMid,
      cloudCoverHigh: raw.cloudCoverHigh,
      category: raw.category
    },
    l
  );
  return {
    ...raw,
    label,
    cloudType: cloudMeta.cloudType,
    cloudTypeLabel: cloudMeta.cloudTypeLabel
  };
}

function estimateTzOffsetMinutes(lon) {
  const val = Math.max(-720, Math.min(840, Math.round((Number(lon) || 0) / 15) * 60));
  return val === 0 ? 0 : val;
}

function formatUtcZoneLabel(offsetMin) {
  const h = Math.trunc(offsetMin / 60);
  const m = Math.abs(offsetMin % 60);
  const sign = offsetMin >= 0 ? '+' : '-';
  return m ? `UTC${sign}${Math.abs(h)}:${String(m).padStart(2, '0')}` : `UTC${sign}${Math.abs(h)}`;
}

export function resolveTimeZoneOffsetMinutes(timeZone, utcMs = Date.now()) {
  if (!timeZone || typeof timeZone !== 'string') return null;
  const tz = timeZone.trim();
  if (!tz || /^UTC[+-]\d/i.test(tz)) return null;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).formatToParts(new Date(utcMs));
    const map = {};
    for (const p of parts) {
      if (p.type !== 'literal') map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : map.hour;
    const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
    const offsetMin = Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
    if (!Number.isFinite(offsetMin)) return null;
    return offsetMin === 0 ? 0 : offsetMin;
  } catch {
    return null;
  }
}

export function resetWeatherCacheForTest() {
  weatherCache.clear();
}

export async function fetchWeather(lat = 39.9042, lon = 116.4074, lang = 'zh', preferredTimezone = '') {
  const l = pickLang(lang);
  const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return localizeWeather(cached.data, l);
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
    `&longitude=${encodeURIComponent(lon)}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation,rain,showers,snowfall,wind_speed_10m,wind_direction_10m,visibility,is_day` +
    `&daily=temperature_2m_max,temperature_2m_min&forecast_days=1` +
    `&timezone=auto`;

  const aqiUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${encodeURIComponent(lat)}` +
    `&longitude=${encodeURIComponent(lon)}` +
    `&current=pm2_5,dust,european_aqi&timezone=auto`;

  try {
    const [wSettled, aSettled] = await Promise.allSettled([
      fetch(url, { signal: AbortSignal.timeout(5000) }),
      fetch(aqiUrl, { signal: AbortSignal.timeout(4000) })
    ]);
    if (wSettled.status !== 'fulfilled' || !wSettled.value.ok) {
      throw new Error(wSettled.status === 'fulfilled' ? `HTTP ${wSettled.value.status}` : wSettled.reason?.message || 'Weather fetch failed');
    }
    const json = await wSettled.value.json();
    let pm25 = 25;
    let dust = 0;
    let aqi = 30;
    if (aSettled.status === 'fulfilled' && aSettled.value.ok) {
      try {
        const aJson = await aSettled.value.json();
        const aCur = aJson.current || {};
        pm25 = round1(aCur.pm2_5 ?? 25);
        dust = round1(aCur.dust ?? 0);
        aqi = Math.round(Number(aCur.european_aqi ?? 30));
      } catch {
        // Keep AQI defaults
      }
    }

    const cur = json.current || {};
    const daily = json.daily || {};
    const wmo = mapWmoCode(Number(cur.weather_code ?? 0), l);

    const tempNow = Math.round(Number(cur.temperature_2m ?? 18));
    const tempMaxRaw = Array.isArray(daily.temperature_2m_max) ? daily.temperature_2m_max[0] : tempNow + 4;
    const tempMinRaw = Array.isArray(daily.temperature_2m_min) ? daily.temperature_2m_min[0] : tempNow - 4;
    const cloudCover = clamp(Math.round(Number(cur.cloud_cover ?? (wmo.category === 'clear' ? 10 : 65))), 0, 100);
    const cloudCoverLow = clamp(Math.round(Number(cur.cloud_cover_low ?? cloudCover * 0.4)), 0, 100);
    const cloudCoverMid = clamp(Math.round(Number(cur.cloud_cover_mid ?? cloudCover * 0.6)), 0, 100);
    const cloudCoverHigh = clamp(Math.round(Number(cur.cloud_cover_high ?? cloudCover * 0.5)), 0, 100);
    const rainTotal = round1(Number(cur.rain ?? 0) + Number(cur.showers ?? 0));
    const precipTotal = round1(cur.precipitation ?? rainTotal);
    const snowfall = round1(cur.snowfall ?? 0);

    let category = wmo.category;
    let label = wmo.label;
    if (rainTotal > 0 && snowfall > 0) {
      category = 'sleet';
      label = WMO_LABELS.sleet[l];
    }
    const cloudMeta = inferCloudType({
      cloudCover,
      cloudCoverLow,
      cloudCoverMid,
      cloudCoverHigh,
      category
    }, l);

    const data = {
      source: 'open-meteo',
      lat: Number(lat),
      lon: Number(lon),
      timezone: json.timezone || 'UTC',
      tzOffsetMinutes: Math.round((json.utc_offset_seconds ?? 0) / 60),
      temperature: tempNow,
      tempMax: Math.round(Number(tempMaxRaw ?? tempNow + 4)),
      tempMin: Math.round(Number(tempMinRaw ?? tempNow - 4)),
      apparentTemperature: Math.round(Number(cur.apparent_temperature ?? cur.temperature_2m ?? 18)),
      humidity: Math.round(Number(cur.relative_humidity_2m ?? 50)),
      windSpeed: Math.round(Number(cur.wind_speed_10m ?? 8)),
      windDirection: Math.round(((Number(cur.wind_direction_10m ?? 270) % 360) + 360) % 360),
      visibility: Math.round(Number(cur.visibility ?? 15000)),
      pm25,
      dust,
      aqi,
      cloudCover,
      cloudCoverLow,
      cloudCoverMid,
      cloudCoverHigh,
      cloudType: cloudMeta.cloudType,
      cloudTypeLabel: cloudMeta.cloudTypeLabel,
      precipitation: precipTotal,
      rain: rainTotal,
      snowfall,
      weatherCode: Number(cur.weather_code ?? 0),
      category,
      label,
      updatedAt: new Date().toISOString()
    };

    weatherCache.set(key, { fetchedAt: Date.now(), data });
    return data;
  } catch (err) {
    const stale = weatherCache.get(key)?.data;
    const preferredOffset = resolveTimeZoneOffsetMinutes(preferredTimezone);
    const fallbackOffset = Number.isFinite(stale?.tzOffsetMinutes)
      ? stale.tzOffsetMinutes
      : preferredOffset !== null
        ? preferredOffset
        : estimateTzOffsetMinutes(lon);
    const fallbackZone =
      stale?.timezone || (preferredOffset !== null ? preferredTimezone.trim() : formatUtcZoneLabel(fallbackOffset));
    return {
      source: 'fallback',
      error: err.message,
      lat: Number(lat),
      lon: Number(lon),
      timezone: fallbackZone,
      tzOffsetMinutes: fallbackOffset,
      temperature: 14,
      tempMax: 18,
      tempMin: 8,
      apparentTemperature: 13,
      humidity: 42,
      windSpeed: 10,
      windDirection: 270,
      visibility: 15000,
      pm25: 25,
      dust: 0,
      aqi: 30,
      cloudCover: 15,
      cloudCoverLow: 5,
      cloudCoverMid: 8,
      cloudCoverHigh: 12,
      cloudType: 'cumulus',
      cloudTypeLabel: CLOUD_LABELS.cumulus[l],
      precipitation: 0,
      rain: 0,
      snowfall: 0,
      weatherCode: 0,
      category: 'clear',
      label: WMO_LABELS.clear[l],
      updatedAt: new Date().toISOString()
    };
  }
}

const CITY_ALIAS_MAP = {
  东京: 'Tokyo',
  大阪: 'Osaka',
  京都: 'Kyoto',
  札幌: 'Sapporo',
  福冈: 'Fukuoka',
  名古屋: 'Nagoya',
  冲绳: 'Naha',
  横滨: 'Yokohama',
  首尔: 'Seoul',
  釜山: 'Busan',
  济州: 'Jeju',
  纽约: 'New York',
  洛杉矶: 'Los Angeles',
  旧金山: 'San Francisco',
  西雅图: 'Seattle',
  芝加哥: 'Chicago',
  华盛顿: 'Washington',
  波士顿: 'Boston',
  休斯顿: 'Houston',
  迈阿密: 'Miami',
  夏威夷: 'Honolulu',
  檀香山: 'Honolulu',
  多伦多: 'Toronto',
  温哥华: 'Vancouver',
  蒙特利尔: 'Montreal',
  巴黎: 'Paris',
  伦敦: 'London',
  曼彻斯特: 'Manchester',
  爱丁堡: 'Edinburgh',
  柏林: 'Berlin',
  慕尼黑: 'Munich',
  法兰克福: 'Frankfurt',
  罗马: 'Rome',
  米兰: 'Milan',
  威尼斯: 'Venice',
  马德里: 'Madrid',
  巴塞罗那: 'Barcelona',
  阿姆斯特丹: 'Amsterdam',
  苏黎世: 'Zurich',
  日内瓦: 'Geneva',
  维也纳: 'Vienna',
  布拉格: 'Prague',
  布达佩斯: 'Budapest',
  雅典: 'Athens',
  伊斯坦布尔: 'Istanbul',
  莫斯科: 'Moscow',
  圣彼得堡: 'Saint Petersburg',
  雷克雅未克: 'Reykjavik',
  特罗姆瑟: 'Tromso',
  罗瓦涅米: 'Rovaniemi',
  费尔班克斯: 'Fairbanks',
  黄刀镇: 'Yellowknife',
  奥斯陆: 'Oslo',
  斯德哥尔摩: 'Stockholm',
  赫尔辛基: 'Helsinki',
  哥本哈根: 'Copenhagen',
  悉尼: 'Sydney',
  墨尔本: 'Melbourne',
  布里斯班: 'Brisbane',
  奥克兰: 'Auckland',
  皇后镇: 'Queenstown',
  新加坡: 'Singapore',
  曼谷: 'Bangkok',
  清迈: 'Chiang Mai',
  吉隆坡: 'Kuala Lumpur',
  雅加达: 'Jakarta',
  马尼拉: 'Manila',
  河内: 'Hanoi',
  胡志明市: 'Ho Chi Minh City',
  新德里: 'New Delhi',
  孟买: 'Mumbai',
  迪拜: 'Dubai',
  多哈: 'Doha',
  开罗: 'Cairo',
  开普敦: 'Cape Town',
  里约热内卢: 'Rio de Janeiro',
  圣保罗: 'Sao Paulo',
  布宜诺斯艾利斯: 'Buenos Aires',
  墨西哥城: 'Mexico City',
  台北: 'Taipei',
  高雄: 'Kaohsiung',
  香港: 'Hong Kong',
  澳门: 'Macau',
  漠河: 'Mohe',
  拉萨: 'Lhasa',
  乌鲁木齐: 'Urumqi',
  那霸: 'Naha',
  東京: 'Tokyo',
  大阪: 'Osaka',
  京都: 'Kyoto',
  札幌: 'Sapporo',
  福岡: 'Fukuoka',
  名古屋: 'Nagoya',
  横浜: 'Yokohama',
  那覇: 'Naha',
  ニューヨーク: 'New York',
  ロンドン: 'London',
  パリ: 'Paris',
  ソウル: 'Seoul',
  シンガポール: 'Singapore',
  レイキャビク: 'Reykjavik',
  シドニー: 'Sydney',
  ロサンゼルス: 'Los Angeles',
  サンフランシスコ: 'San Francisco'
};

async function fetchGeocodeQuery(name, lang = 'zh') {
  const l = pickLang(lang);
  const url =
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}` +
    `&count=8&language=${encodeURIComponent(l)}&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Geocoding HTTP ${res.status}`);
  const json = await res.json();
  return Array.isArray(json.results) ? json.results : [];
}

export async function searchCity(query, lang = 'zh') {
  const q = String(query || '').trim();
  if (!q) return [];
  const l = pickLang(lang);

  const alias = CITY_ALIAS_MAP[q] || CITY_ALIAS_MAP[q.replace(/市$/, '')];
  const queries = alias && alias.toLowerCase() !== q.toLowerCase() ? [alias, q] : [q];

  const settled = await Promise.allSettled(queries.map((name) => fetchGeocodeQuery(name, l)));
  const merged = [];
  for (const r of settled) {
    if (r.status === 'fulfilled') merged.push(...r.value);
  }
  if (!merged.length) {
    const firstErr = settled.find((r) => r.status === 'rejected');
    if (firstErr) throw firstErr.reason;
  }

  const deduped = [];
  for (const item of merged) {
    const dup = deduped.some(
      (d) =>
        Math.abs(d.latitude - item.latitude) < 0.15 &&
        Math.abs(d.longitude - item.longitude) < 0.15
    );
    if (!dup) deduped.push(item);
  }

  deduped.sort((a, b) => (Number(b.population) || 0) - (Number(a.population) || 0));

  return deduped.slice(0, 6).map((item) => ({
    name: item.name,
    country: item.country || '',
    admin1: item.admin1 || '',
    lat: item.latitude,
    lon: item.longitude,
    population: Number(item.population) || 0,
    timezone: item.timezone || ''
  }));
}
