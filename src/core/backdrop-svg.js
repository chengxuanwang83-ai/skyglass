function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function mixColor(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t
  ];
}

function rgbStr(c, a = 1) {
  const r = Math.round(c[0]);
  const g = Math.round(c[1]);
  const b = Math.round(c[2]);
  return a >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

const ELEV_KEYFRAMES_EVENING = [
  {
    elev: -18,
    stops: [[8, 12, 30], [14, 24, 54], [22, 38, 76], [30, 52, 96], [40, 64, 112]],
    mtFar: [18, 26, 52], mtNear: [10, 15, 32],
    horizonGlow: 0, glowColor: [255, 160, 90], starVis: 1
  },
  {
    elev: -7,
    stops: [[18, 20, 56], [42, 34, 92], [86, 42, 102], [122, 62, 108], [156, 86, 98]],
    mtFar: [32, 24, 58], mtNear: [18, 14, 38],
    horizonGlow: 0.35, glowColor: [232, 118, 86], starVis: 0.65
  },
  {
    elev: -1.5,
    stops: [[31, 27, 77], [81, 45, 168], [194, 24, 91], [244, 143, 177], [255, 180, 62]],
    mtFar: [48, 28, 72], mtNear: [26, 16, 47],
    horizonGlow: 0.92, glowColor: [255, 178, 56], starVis: 0.2
  },
  {
    elev: 8,
    stops: [[38, 92, 174], [74, 130, 202], [134, 166, 214], [198, 184, 196], [242, 198, 158]],
    mtFar: [80, 96, 136], mtNear: [48, 62, 94],
    horizonGlow: 0.25, glowColor: [255, 210, 150], starVis: 0
  },
  {
    elev: 28,
    stops: [[32, 102, 196], [66, 148, 224], [116, 186, 238], [164, 212, 246], [208, 234, 252]],
    mtFar: [86, 132, 178], mtNear: [52, 92, 134],
    horizonGlow: 0.06, glowColor: [255, 248, 220], starVis: 0
  },
  {
    elev: 85,
    stops: [[24, 92, 192], [54, 140, 220], [104, 182, 238], [160, 212, 248], [212, 236, 252]],
    mtFar: [84, 134, 180], mtNear: [50, 94, 138],
    horizonGlow: 0.04, glowColor: [255, 250, 226], starVis: 0
  }
];

const ELEV_KEYFRAMES_MORNING = [
  ELEV_KEYFRAMES_EVENING[0],
  {
    elev: -7,
    stops: [[22, 28, 66], [46, 52, 102], [92, 74, 118], [148, 102, 124], [202, 134, 120]],
    mtFar: [42, 42, 74], mtNear: [24, 24, 48],
    horizonGlow: 0.38, glowColor: [255, 166, 116], starVis: 0.5
  },
  {
    elev: -1.5,
    stops: [[46, 86, 154], [96, 128, 178], [186, 134, 154], [242, 172, 146], [255, 212, 158]],
    mtFar: [82, 78, 112], mtNear: [48, 46, 74],
    horizonGlow: 0.72, glowColor: [255, 204, 136], starVis: 0.08
  },
  ELEV_KEYFRAMES_EVENING[3],
  ELEV_KEYFRAMES_EVENING[4],
  ELEV_KEYFRAMES_EVENING[5]
];

function samplePalette(astronomy, weatherCategory) {
  const elev = astronomy.sunElevDeg;
  const frames = astronomy.dayProgress < 0.5 ? ELEV_KEYFRAMES_MORNING : ELEV_KEYFRAMES_EVENING;

  let a = frames[0];
  let b = frames[frames.length - 1];
  if (elev <= frames[0].elev) {
    a = b = frames[0];
  } else if (elev >= frames[frames.length - 1].elev) {
    a = b = frames[frames.length - 1];
  } else {
    for (let i = 0; i < frames.length - 1; i++) {
      if (elev >= frames[i].elev && elev <= frames[i + 1].elev) {
        a = frames[i];
        b = frames[i + 1];
        break;
      }
    }
  }

  const span = Math.max(0.0001, b.elev - a.elev);
  const t = a === b ? 0 : (elev - a.elev) / span;

  let stops = a.stops.map((s, idx) => mixColor(s, b.stops[idx], t));
  let mtFar = mixColor(a.mtFar, b.mtFar, t);
  let mtNear = mixColor(a.mtNear, b.mtNear, t);
  let glowColor = mixColor(a.glowColor, b.glowColor, t);
  let horizonGlow = a.horizonGlow + (b.horizonGlow - a.horizonGlow) * t;
  let starVis = a.starVis + (b.starVis - a.starVis) * t;
  const isNight = elev < -5;

  if (weatherCategory === 'cloudy') {
    const grey = isNight ? [24, 34, 58] : [126, 142, 164];
    stops = stops.map((s) => mixColor(s, grey, isNight ? 0.34 : 0.48));
    horizonGlow *= 0.35;
    starVis *= 0.48;
  } else if (weatherCategory === 'rain' || weatherCategory === 'thunder') {
    const slate = isNight ? [16, 22, 38] : [54, 70, 92];
    stops = stops.map((s) => mixColor(s, slate, weatherCategory === 'thunder' ? 0.8 : 0.72));
    mtFar = mixColor(mtFar, slate, 0.45);
    mtNear = mixColor(mtNear, slate, 0.35);
    horizonGlow *= 0.08;
    starVis = 0;
  } else if (weatherCategory === 'snow') {
    const frost = isNight ? [34, 48, 78] : [164, 182, 204];
    stops = stops.map((s, idx) =>
      mixColor(s, idx >= 3 && !isNight ? [216, 228, 242] : frost, 0.56)
    );
    horizonGlow *= 0.2;
    starVis *= 0.22;
  } else if (weatherCategory === 'fog') {
    const mist = isNight ? [40, 50, 72] : [182, 194, 206];
    stops = stops.map((s, idx) => mixColor(s, mist, idx >= 2 ? 0.68 : 0.42));
    horizonGlow *= 0.25;
    starVis *= 0.1;
  }

  return { stops, mtFar, mtNear, horizonGlow, glowColor, starVis, isNight };
}

function buildMoonPhasePath(cx, cy, r, phaseFraction) {
  const cosP = Math.cos(phaseFraction * 2 * Math.PI);
  const rx = Math.max(0.01, Math.abs(cosP) * r);
  const topY = (cy - r).toFixed(2);
  const botY = (cy + r).toFixed(2);
  const xStr = cx.toFixed(2);

  if (phaseFraction <= 0.5) {
    const termSweep = cosP >= 0 ? 0 : 1;
    return `M ${xStr} ${topY} A ${r} ${r} 0 0 1 ${xStr} ${botY} A ${rx.toFixed(2)} ${r} 0 0 ${termSweep} ${xStr} ${topY} Z`;
  }
  const termSweep = cosP < 0 ? 0 : 1;
  return `M ${xStr} ${topY} A ${r} ${r} 0 0 0 ${xStr} ${botY} A ${rx.toFixed(2)} ${r} 0 0 ${termSweep} ${xStr} ${topY} Z`;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates the frosted-glass Weather & Astronomy HUD SVG (and optional Quota card)
 * matching the SkyGlass preview sidebar cards (224 x 128 or 224 x 196).
 */
export function renderHudCardSvg({
  city = '北京',
  lat = 39.9042,
  weather = {},
  astronomy = {},
  aurora = null,
  agent = {},
  showQuota = false,
  lang = 'zh'
}) {
  const l = lang === 'en' ? 'en' : lang === 'ja' ? 'ja' : 'zh';
  const hud = {
    zh: {
      cloud: '云量',
      humidity: '湿度',
      snow: '降雪',
      rain: '降水',
      wind: '风速',
      sunrise: '日出',
      sunset: '日落',
      aurora: '极光',
      moonAge: '月龄',
      dayUnit: '天',
      quota: '今日额度',
      clear: '晴朗',
      moonFallback: '残月',
      eclipseActive: (label) => ` · ${label}中`
    },
    en: {
      cloud: 'Cloud',
      humidity: 'Humidity',
      snow: 'Snow',
      rain: 'Precip',
      wind: 'Wind',
      sunrise: 'Sunrise',
      sunset: 'Sunset',
      aurora: 'Aurora',
      moonAge: 'Moon Age',
      dayUnit: 'd',
      quota: 'Quota',
      clear: 'Clear',
      moonFallback: 'Waning Crescent',
      eclipseActive: (label) => ` · ${label}`
    },
    ja: {
      cloud: '雲量',
      humidity: '湿度',
      snow: '降雪',
      rain: '降水',
      wind: '風速',
      sunrise: '日の出',
      sunset: '日の入',
      aurora: 'オーロラ',
      moonAge: '月齢',
      dayUnit: '日',
      quota: '本日の上限',
      clear: '快晴',
      moonFallback: '有明月',
      eclipseActive: (label) => ` · ${label}`
    }
  }[l];

  const safeCity = escapeXml(city);
  const latNum = Number(lat);
  const latBase = Number.isFinite(latNum) ? `${latNum.toFixed(1)}°` : '39.9°';
  const headingTag = astronomy.headingLabel ? `${latBase} · ${escapeXml(astronomy.headingLabel)}` : latBase;
  const tempStr = `${weather.temperature ?? 14}°`;
  const cloudPct = Number.isFinite(Number(weather.cloudCover)) ? Number(weather.cloudCover) : 15;
  const cloudTag =
    cloudPct >= 10 && weather.cloudTypeLabel
      ? `${weather.cloudTypeLabel} ${cloudPct}%`
      : `${hud.cloud} ${cloudPct}%`;
  const descStr = escapeXml(
    `${weather.label || hud.clear} · ${cloudTag} · ${hud.humidity} ${weather.humidity ?? 42}%`
  );
  const precipNote =
    Number(weather.snowfall ?? 0) > 0
      ? ` · ${hud.snow} ${weather.snowfall}cm/h`
      : Number(weather.rain ?? weather.precipitation ?? 0) > 0
        ? ` · ${hud.rain} ${weather.rain ?? weather.precipitation}mm/h`
        : '';
  const highLowStr =
    typeof weather.tempMax === 'number' && typeof weather.tempMin === 'number'
      ? `${hud.wind} ${weather.windSpeed ?? 10}km/h · ${weather.tempMin}°/${weather.tempMax}°${precipNote}`
      : `${hud.wind} ${weather.windSpeed ?? 10} km/h${precipNote}`;
  const sunStr = escapeXml(
    `${hud.sunrise} ${astronomy.sunriseText || '07:19'} · ${hud.sunset} ${astronomy.sunsetText || '16:50'}`
  );
  const illumPct = Math.round((astronomy.illumination ?? 0.34) * 100);
  const lunarAgeStr = Number.isFinite(astronomy.lunarAge) ? astronomy.lunarAge.toFixed(1) : '23.7';
  let astroNote = '';
  if (astronomy.eclipse?.active && (astronomy.eclipse.label || astronomy.eclipse.labelZh)) {
    astroNote = hud.eclipseActive(astronomy.eclipse.label || astronomy.eclipse.labelZh);
  } else if (Number(aurora?.probability ?? 0) >= 15) {
    astroNote = ` · ${hud.aurora} ${Math.round(aurora.probability)}%`;
  }
  const moonStr = escapeXml(
    `${hud.moonAge} ${lunarAgeStr}${hud.dayUnit} · ${astronomy.moonPhaseLabel || hud.moonFallback} (${illumPct}%)${astroNote}`
  );

  const cardH = 136;
  const totalH = showQuota ? 204 : cardH;
  const quota = Math.max(0, Math.min(100, Number(agent.quota ?? 78)));
  const fillWidth = Math.max(6, Math.round((quota / 100) * 196));
  const barColor = quota <= 20 ? '#f59e0b' : '#38bdf8';

  const quotaCard = showQuota
    ? `
  <!-- Card 2: Optional Agent Quota -->
  <rect x="0.5" y="145.5" width="223" height="58" rx="12" fill="rgba(16, 22, 42, 0.72)" stroke="rgba(255, 255, 255, 0.22)" stroke-width="1"/>
  <text x="14" y="167" class="t" font-size="12" fill="rgba(255, 255, 255, 0.82)">${escapeXml(hud.quota)}</text>
  <text x="210" y="167" class="mono" font-size="12.5" font-weight="700" fill="#ffffff" text-anchor="end">${quota}%</text>
  <rect x="14" y="180" width="196" height="6.5" rx="3.25" fill="rgba(0, 0, 0, 0.35)"/>
  <rect x="14" y="180" width="${fillWidth}" height="6.5" rx="3.25" fill="${barColor}"/>`
    : '';

  const frostCard =
    Number(weather.temperature ?? 14) <= 0 &&
    (Number(weather.humidity ?? 50) >= 70 || weather.category === 'sleet' || weather.category === 'snow');
  const cardStroke = frostCard ? 'rgba(210, 240, 255, 0.65)' : 'rgba(255, 255, 255, 0.22)';

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 ${totalH}" width="224" height="${totalH}">
  <defs>
    <style>
      .t { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
      .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "PingFang SC", "Microsoft YaHei", sans-serif; }
    </style>
  </defs>

  <!-- Card 1: Weather & Astronomy -->
  <rect x="0.5" y="0.5" width="223" height="${cardH - 1}" rx="12" fill="rgba(16, 22, 42, 0.72)" stroke="${cardStroke}" stroke-width="${frostCard ? '1.5' : '1'}"/>
  <text x="14" y="25" class="t" font-size="13" font-weight="600" fill="#ffffff">${safeCity} (${headingTag})</text>
  <text x="210" y="29" class="mono" font-size="20" font-weight="700" fill="#ffffff" text-anchor="end">${tempStr}</text>
  <text x="14" y="45" class="t" font-size="11" fill="rgba(255, 255, 255, 0.86)">${descStr}</text>
  <text x="14" y="61" class="mono" font-size="10.8" fill="rgba(255, 255, 255, 0.76)">${escapeXml(highLowStr)}</text>
  <line x1="14" y1="72" x2="210" y2="72" stroke="rgba(255, 255, 255, 0.16)" stroke-width="1"/>
  <text x="14" y="92" class="mono" font-size="11.5" fill="rgba(255, 255, 255, 0.88)">${sunStr}</text>
  <text x="14" y="113" class="mono" font-size="11.5" fill="rgba(255, 255, 255, 0.88)">${moonStr}</text>${quotaCard}
</svg>`;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates a self-contained animated SVG backdrop (no scripts, CSS keyframes only)
 * suitable for CSS background-image: url(...) in desktop wrappers like Cherry Studio.
 */
export function renderBackdropSvg({ astronomy, weather, aurora = null, width = 1920, height = 1080 }) {
  const cat = weather?.category || 'clear';
  let pal = samplePalette(astronomy, cat);
  const rand = seededRandom(42);
  const elev = astronomy.sunElevDeg;
  const isTwilight = elev >= -6 && elev <= 7;

  const ecl = astronomy.eclipse;
  const solarEclCov = ecl?.active && ecl.kind === 'solar' ? Number(ecl.coverage || 0) : 0;
  const lunarEclCov = ecl?.active && ecl.kind === 'lunar' ? Number(ecl.coverage || 0) : 0;
  if (solarEclCov > 0.2) {
    const eclDark = clamp((solarEclCov - 0.2) / 0.78, 0, 1);
    const totalityStops = [[10, 16, 40], [16, 26, 58], [26, 38, 76], [42, 52, 88], [86, 72, 92]];
    pal = {
      ...pal,
      stops: pal.stops.map((s, idx) => mixColor(s, totalityStops[idx], eclDark * 0.88)),
      mtFar: mixColor(pal.mtFar, [20, 26, 52], eclDark * 0.8),
      mtNear: mixColor(pal.mtNear, [12, 16, 34], eclDark * 0.85),
      starVis: Math.max(pal.starVis, eclDark * 0.78)
    };
  }

  // Stars (real spherical projection with seeded fallback)
  let starsSvg = '';
  if (pal.starVis > 0.04) {
    if (Array.isArray(astronomy.skyField?.stars) && astronomy.skyField.stars.length) {
      const parts = [];
      if (astronomy.showConstellations && Array.isArray(astronomy.skyField.lines) && pal.starVis > 0.14) {
        const lineOpacity = Math.min(0.2, pal.starVis * 0.17).toFixed(2);
        for (const [x1, y1, x2, y2] of astronomy.skyField.lines) {
          if (y1 > 0.87 && y2 > 0.87) continue;
          parts.push(
            `<line x1="${Math.round(x1 * width)}" y1="${Math.round(y1 * height)}" x2="${Math.round(x2 * width)}" y2="${Math.round(y2 * height)}" stroke="rgba(176,210,255,${lineOpacity})" stroke-width="1"/>`
          );
        }
      }
      for (const s of astronomy.skyField.stars) {
        if (s.y > 0.88) continue;
        const x = Math.round(s.x * width);
        const y = Math.round(s.y * height);
        const ext = clamp((s.alt - 0.5) / 12, 0.12, 1);
        const op = clamp(pal.starVis * ext * (s.mag <= 2.3 ? 0.94 : 0.72), 0.12, 0.95).toFixed(2);
        const fill = rgbStr(s.color || [255, 255, 255]);
        const dur = (2.6 + (s.phase % 3)).toFixed(1);
        const delay = (-(s.phase % 4)).toFixed(1);
        if (s.mag <= 0.9) {
          const sz = clamp(9.5 - s.mag * 1.8, 6.2, 12.2);
          const w = Math.max(0.8, sz * 0.14);
          const d = `M ${x} ${y - sz} Q ${x + w} ${y - w} ${x + sz} ${y} Q ${x + w} ${y + w} ${x} ${y + sz} Q ${x - w} ${y + w} ${x - sz} ${y} Q ${x - w} ${y - w} ${x} ${y - sz} Z`;
          parts.push(
            `<path d="${d}" fill="${fill}" opacity="${op}" style="animation: twinkle ${dur}s ease-in-out ${delay}s infinite"/>`
          );
        } else {
          const r = s.mag <= 2.3 ? clamp(2.6 - (s.mag - 0.9) * 0.6, 1.5, 2.6) : clamp(1.5 - (s.mag - 2.3) * 0.3, 0.7, 1.5);
          parts.push(
            `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${fill}" opacity="${op}" style="animation: twinkle ${dur}s ease-in-out ${delay}s infinite"/>`
          );
        }
      }
      if (Array.isArray(astronomy.skyField.planets)) {
        for (const p of astronomy.skyField.planets) {
          if (p.y > 0.87) continue;
          const x = Math.round(p.x * width);
          const y = Math.round(p.y * height);
          const ext = clamp((p.alt - 0.5) / 10, 0.2, 1);
          const r = clamp(3.6 - p.mag * 0.45, 2.5, 5.2);
          parts.push(
            `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}" fill="${rgbStr(p.color || [255, 244, 214])}" opacity="${(pal.starVis * ext).toFixed(2)}"/>`
          );
        }
      }
      starsSvg = `<g>${parts.join('')}</g>`;
    } else {
      const fine = [];
      for (let i = 0; i < 60; i++) {
        const x = Math.round(rand() * width);
        const y = Math.round(rand() * height * 0.68);
        const r = (0.9 + rand() * 1.4).toFixed(1);
        const dur = (2.6 + rand() * 3.0).toFixed(1);
        const delay = (-rand() * 4).toFixed(1);
        fine.push(
          `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="${(pal.starVis * 0.8).toFixed(2)}" style="animation: twinkle ${dur}s ease-in-out ${delay}s infinite"/>`
        );
      }
      const hero = [];
      for (let i = 0; i < 12; i++) {
        const x = Math.round((0.06 + rand() * 0.88) * width);
        const y = Math.round((0.06 + rand() * 0.5) * height);
        const sz = 6 + rand() * 6;
        const w = Math.max(0.8, sz * 0.14);
        const dur = (3.2 + rand() * 2.5).toFixed(1);
        const delay = (-rand() * 4).toFixed(1);
        const d = `M ${x} ${y - sz} Q ${x + w} ${y - w} ${x + sz} ${y} Q ${x + w} ${y + w} ${x} ${y + sz} Q ${x - w} ${y + w} ${x - sz} ${y} Q ${x - w} ${y - w} ${x} ${y - sz} Z`;
        hero.push(
          `<path d="${d}" fill="#eef6ff" opacity="${(pal.starVis * 0.92).toFixed(2)}" style="animation: twinkle ${dur}s ease-in-out ${delay}s infinite"/>`
        );
      }
      starsSvg = `<g>${fine.join('')}${hero.join('')}</g>`;
    }
  }

  // Sun (+ Solar Eclipse corona & lunar transit)
  let sunSvg = '';
  if (astronomy.sunVisible) {
    const sx = Math.round(astronomy.sunX * width);
    const sy = Math.round(astronomy.sunY * height);
    const elevFactor = clamp(elev / 65, 0, 1);
    const sunColor = mixColor([255, 168, 76], [255, 250, 224], elevFactor);
    const dim = cat === 'clear' ? 1 : cat === 'cloudy' ? 0.38 : 0.14;
    const coronaSvg = solarEclCov > 0.65
      ? `<circle cx="${sx}" cy="${sy}" r="88" fill="rgba(215,235,255,${((solarEclCov - 0.6) * 0.55).toFixed(2)})"/>`
      : '';
    const transitOffset = Math.round((1 - solarEclCov) * 44);
    const eclipseMask = solarEclCov > 0.05
      ? `<circle cx="${sx - transitOffset}" cy="${sy + Math.round(transitOffset * 0.35)}" r="23" fill="rgba(12,16,36,0.96)"/>`
      : '';
    sunSvg = `
      <g opacity="${dim}">
        <circle cx="${sx}" cy="${sy}" r="360" fill="url(#sun-halo)" opacity="${(1 - solarEclCov * 0.7).toFixed(2)}" />
        ${coronaSvg}
        ${cat === 'clear' || cat === 'cloudy' ? `<circle cx="${sx}" cy="${sy}" r="22" fill="${rgbStr(sunColor, 0.95)}" />` : ''}
        ${eclipseMask}
      </g>
    `;
  }

  // Moon (+ Lunar Eclipse blood tint)
  let moonSvg = '';
  if (astronomy.moonVisible) {
    const mx = Math.round(astronomy.moonX * width);
    const my = Math.round(astronomy.moonY * height);
    const moonVis = cat === 'clear' ? 1 : cat === 'cloudy' ? 0.72 : 0.16;
    const moonPath = buildMoonPhasePath(mx, my, 30, astronomy.phaseFraction);
    const moonFill = lunarEclCov > 0.25 ? '#b83b24' : '#eef5ff';
    const haloFill = lunarEclCov > 0.25 ? 'rgba(185, 52, 28, 0.34)' : 'url(#moon-halo)';
    moonSvg = `
      <g opacity="${moonVis}">
        <circle cx="${mx}" cy="${my}" r="130" fill="${haloFill}" />
        <circle cx="${mx}" cy="${my}" r="30" fill="rgba(220,235,255,0.08)" />
        <path d="${moonPath}" fill="${moonFill}" />
      </g>
    `;
  }

  // Drifting volumetric multi-layer clouds driven by cloud cover and wind speed
  const cloudTotal = Number.isFinite(Number(weather?.cloudCover))
    ? clamp(Number(weather.cloudCover) / 100, 0, 1)
    : cat === 'clear' ? 0.15 : cat === 'cloudy' ? 0.65 : 0.85;
  const cloudHigh = Number.isFinite(Number(weather?.cloudCoverHigh))
    ? clamp(Number(weather.cloudCoverHigh) / 100, 0, 1)
    : cloudTotal * 0.6;
  const windSpeed = Number.isFinite(Number(weather?.windSpeed)) ? Number(weather.windSpeed) : 10;
  const windDir = Number.isFinite(Number(weather?.windDirection)) ? Number(weather.windDirection) : 270;
  const windSign = -Math.sin(windDir * (Math.PI / 180)) >= 0 ? 1 : -1;
  const windSpeedMul = Math.max(0.45, Math.min(2.6, 0.55 + windSpeed / 18));

  const isStorm = cat === 'rain' || cat === 'sleet' || cat === 'thunder' || cat === 'hail';
  const cloudAlpha = clamp(0.28 + cloudTotal * 0.58, 0.25, 0.88);
  let topCloud = pal.isNight ? [146, 170, 212] : isTwilight ? [255, 206, 166] : [255, 255, 255];
  let midCloud = pal.isNight ? [90, 112, 152] : isTwilight ? [196, 130, 164] : [224, 236, 250];
  let baseCloud = pal.isNight ? [42, 56, 88] : isTwilight ? [92, 74, 126] : [164, 184, 212];
  if (isStorm) {
    topCloud = pal.isNight ? [74, 88, 118] : [126, 140, 162];
    midCloud = pal.isNight ? [48, 60, 86] : [86, 100, 122];
    baseCloud = pal.isNight ? [28, 36, 54] : [48, 58, 76];
  }

  const cloudGroups = [];
  const activeMidClouds = Math.max(1, Math.round(7 * clamp(cloudTotal * 1.15, 0.15, 1)));
  for (let i = 0; i < activeMidClouds; i++) {
    const cx = Math.round((i / 7) * width + rand() * 140);
    const cy = Math.round((0.15 + (i % 3) * 0.13) * height);
    const dur = Math.round((56 + i * 10) / windSpeedMul);
    const delay = -i * 11;
    cloudGroups.push(`
      <g filter="url(#cloud-blur)" opacity="${cloudAlpha.toFixed(2)}" style="animation: cloudDrift${windSign < 0 ? 'Rev' : ''} ${dur}s linear ${delay}s infinite">
        <!-- Shaded flat cloud belly -->
        <g fill="${rgbStr(baseCloud)}">
          <ellipse cx="${cx - 66}" cy="${cy + 16}" rx="68" ry="20"/>
          <ellipse cx="${cx + 10}" cy="${cy + 16}" rx="92" ry="24"/>
          <ellipse cx="${cx + 88}" cy="${cy + 16}" rx="64" ry="18"/>
        </g>
        <!-- Mid volumetric body -->
        <g fill="${rgbStr(midCloud)}">
          <circle cx="${cx - 56}" cy="${cy + 4}" r="36"/>
          <circle cx="${cx - 10}" cy="${cy - 12}" r="48"/>
          <circle cx="${cx + 42}" cy="${cy - 6}" r="42"/>
          <circle cx="${cx + 84}" cy="${cy + 6}" r="30"/>
        </g>
        <!-- Sunlit upper domes -->
        <g fill="${rgbStr(topCloud)}">
          <circle cx="${cx - 54}" cy="${cy - 2}" r="28"/>
          <circle cx="${cx - 10}" cy="${cy - 22}" r="38"/>
          <circle cx="${cx + 40}" cy="${cy - 14}" r="32"/>
          <circle cx="${cx + 80}" cy="${cy}" r="22"/>
        </g>
      </g>
    `);
  }

  if (cloudHigh > 0.15) {
    const highCount = Math.max(1, Math.round(4 * cloudHigh));
    const highColor = isTwilight ? [255, 194, 178] : [230, 240, 255];
    for (let i = 0; i < highCount; i++) {
      const cx = Math.round((i / 4 + 0.1) * width);
      const cy = Math.round((0.08 + (i % 2) * 0.08) * height);
      const dur = Math.round((80 + i * 12) / windSpeedMul);
      cloudGroups.push(`
        <g filter="url(#cloud-blur)" opacity="${clamp(cloudHigh * 0.45, 0.12, 0.42).toFixed(2)}" style="animation: cloudDrift${windSign < 0 ? 'Rev' : ''} ${dur}s linear -${i * 14}s infinite">
          <path d="M ${cx - 160} ${cy + 6} Q ${cx - 40} ${cy - 12} ${cx + 120} ${cy - 4} Q ${cx + 20} ${cy + 4} ${cx - 160} ${cy + 6} Z" fill="${rgbStr(highColor)}"/>
          <path d="M ${cx - 110} ${cy + 14} Q ${cx + 10} ${cy - 2} ${cx + 150} ${cy + 4} Q ${cx + 30} ${cy + 12} ${cx - 110} ${cy + 14} Z" fill="${rgbStr(highColor)}"/>
        </g>
      `);
    }
  }

  // Forked SVG lightning for thunder / hail
  let lightningSvg = '';
  if (cat === 'thunder' || cat === 'hail') {
    const lx = Math.round(width * 0.62);
    const ly = Math.round(height * 0.3);
    lightningSvg = `
      <g style="animation: boltFlash 5.5s linear infinite">
        <path d="M ${lx} ${ly} L ${lx - 26} ${ly + 115} L ${lx + 12} ${ly + 205} L ${lx - 34} ${ly + 340} L ${lx - 8} ${ly + 480}" stroke="rgba(165,200,255,0.65)" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M ${lx} ${ly} L ${lx - 26} ${ly + 115} L ${lx + 12} ${ly + 205} L ${lx - 34} ${ly + 340} L ${lx - 8} ${ly + 480}" stroke="#ffffff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M ${lx - 26} ${ly + 115} L ${lx - 72} ${ly + 195} L ${lx - 58} ${ly + 255}" stroke="rgba(225,240,255,0.8)" stroke-width="1.5" fill="none" stroke-linecap="round"/>
        <path d="M ${lx + 12} ${ly + 205} L ${lx + 68} ${ly + 285} L ${lx + 52} ${ly + 340}" stroke="rgba(225,240,255,0.8)" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      </g>
    `;
  }

  // Independent Precipitation (Rain + Snow for sleet, plus Hail)
  const rainMm = Number(weather?.rain ?? weather?.precipitation ?? 0);
  const snowCm = Number(weather?.snowfall ?? 0);
  const rainSlantPx = Math.round(windSign * clamp(8 + windSpeed * 0.45, 6, 26));
  const precipParts = [];

  if (cat === 'rain' || cat === 'sleet' || cat === 'thunder' || cat === 'hail' || rainMm > 0) {
    const rainStrength = rainMm > 0
      ? clamp(Math.log1p(rainMm * 1.4) / Math.log1p(18 * 1.4), 0.22, 1)
      : cat === 'sleet' ? 0.38 : 0.58;
    const dropCount = Math.round(28 + 85 * rainStrength);
    for (let i = 0; i < dropCount; i++) {
      const rx = Math.round(rand() * width);
      const ry = Math.round(rand() * height);
      const dur = Math.max(0.35, (0.95 - rainStrength * 0.38) + rand() * 0.35).toFixed(2);
      const delay = (-rand() * 1.2).toFixed(2);
      precipParts.push(
        `<line x1="${rx}" y1="${ry}" x2="${rx + rainSlantPx}" y2="${ry + 36}" stroke="rgba(220,236,255,${(0.22 + rainStrength * 0.18).toFixed(2)})" stroke-width="${(1.2 + rainStrength * 0.9).toFixed(1)}" stroke-linecap="round" style="animation: rainFall ${dur}s linear ${delay}s infinite"/>`
      );
    }
  }

  if (cat === 'snow' || cat === 'sleet' || snowCm > 0) {
    const snowStrength = snowCm > 0
      ? clamp(Math.log1p(snowCm * 2.2) / Math.log1p(6 * 2.2), 0.25, 1)
      : cat === 'sleet' ? 0.42 : 0.55;
    const flakeCount = Math.round(16 + 38 * snowStrength);
    for (let i = 0; i < flakeCount; i++) {
      const fx = Math.round(rand() * width);
      const fy = Math.round(-40 + rand() * height * 0.4);
      const scale = (0.55 + rand() * 0.65).toFixed(2);
      const dur = (7 + rand() * 6).toFixed(1);
      const delay = (-rand() * 10).toFixed(1);
      precipParts.push(
        `<use href="#sg-flake" x="${fx}" y="${fy}" transform="scale(${scale})" opacity="${(0.5 + rand() * 0.4).toFixed(2)}" style="animation: snowFall ${dur}s linear ${delay}s infinite"/>`
      );
    }
  }

  if (cat === 'hail') {
    for (let i = 0; i < 32; i++) {
      const hx = Math.round(rand() * width);
      const hy = Math.round(rand() * height * 0.5);
      const dur = (0.45 + rand() * 0.3).toFixed(2);
      const delay = (-rand() * 0.8).toFixed(2);
      precipParts.push(
        `<polygon points="${hx},${hy - 5} ${hx + 4},${hy} ${hx},${hy + 5} ${hx - 4},${hy}" fill="rgba(235,248,255,0.85)" style="animation: rainFall ${dur}s linear ${delay}s infinite"/>`
      );
    }
  }
  const weatherSvg = precipParts.length ? `<g>${precipParts.join('')}</g>` : '';

  // Subtle Milky Way band on clear moonless nights (projected or fallback)
  const milkyActive =
    elev < -10 && cloudTotal < 0.25 && Number(astronomy.illumination ?? 0.5) < 0.4;
  let milkySvg = '';
  if (milkyActive) {
    const mwPts = astronomy.skyField?.milkyWay;
    if (Array.isArray(mwPts) && mwPts.length > 1) {
      const puffs = [];
      for (const pt of mwPts) {
        if (!pt.visible || pt.alt <= 0) continue;
        const ext = clamp((pt.alt - 1) / 14, 0.1, 1);
        const r = Math.round(115 + pt.brightness * 55);
        const op = (0.14 * pt.brightness * ext).toFixed(3);
        puffs.push(
          `<circle cx="${Math.round(pt.x * width)}" cy="${Math.round(pt.y * height)}" r="${r}" fill="rgba(188,204,244,${op})"/>`
        );
      }
      milkySvg = puffs.length ? `<g filter="url(#cloud-blur)">${puffs.join('')}</g>` : '';
    } else {
      milkySvg = `<g opacity="0.26" transform="translate(${Math.round(width * 0.5)},${Math.round(height * 0.46)}) rotate(-26)">
         <rect x="-1100" y="-130" width="2200" height="260" fill="url(#milky-grad)"/>
       </g>`;
    }
  }

  // Sunbeams (Tyndall) on partly cloudy daytime skies
  let beamsSvg = '';
  if (elev > 6 && elev < 62 && cloudTotal >= 0.12 && cloudTotal <= 0.72 && !isStorm) {
    const sx = Math.round((astronomy.sunX ?? 0.7) * width);
    const sy = Math.round((astronomy.sunY ?? 0.22) * height);
    beamsSvg = `<g opacity="0.09" fill="url(#sun-halo)">
      <polygon points="${sx},${sy} ${sx - 460},${height} ${sx - 280},${height}"/>
      <polygon points="${sx},${sy} ${sx - 120},${height} ${sx + 60},${height}"/>
      <polygon points="${sx},${sy} ${sx + 210},${height} ${sx + 410},${height}"/>
    </g>`;
  }

  // Sun-after-rain Rainbow opposite the sun
  let rainbowSvg = '';
  if (((rainMm > 0 && rainMm <= 6) || cat === 'rain') && elev > 0 && elev < 42 && cloudTotal < 0.88) {
    const rx = Math.round(width * clamp(1 - (astronomy.sunX ?? 0.72), 0.24, 0.76));
    const ry = Math.round(height * 0.94);
    const r = Math.round(Math.min(width, height) * 0.62);
    rainbowSvg = `<path d="M ${rx - r} ${ry} A ${r} ${r} 0 0 1 ${rx + r} ${ry}" fill="none" stroke="url(#rainbow-grad)" stroke-width="26" opacity="0.22"/>`;
  }

  // Polar Aurora sweeping silk drapery when NOAA probability is active on clear nights
  const auroraProb = Number(aurora?.probability ?? 0);
  const auroraActive = elev < -5 && cloudTotal < 0.72 && auroraProb >= 12;
  const auroraSvg = auroraActive
    ? `<g opacity="${clamp(auroraProb / 95, 0.3, 0.72).toFixed(2)}" filter="url(#aurora-blur)">
         <path d="M ${Math.round(width * 0.04)} ${Math.round(height * 0.56)} C ${Math.round(width * 0.28)} ${Math.round(height * 0.38)} ${Math.round(width * 0.58)} ${Math.round(height * 0.52)} ${Math.round(width * 0.96)} ${Math.round(height * 0.26)} L ${Math.round(width * 0.96)} ${Math.round(height * 0.48)} C ${Math.round(width * 0.62)} ${Math.round(height * 0.68)} ${Math.round(width * 0.32)} ${Math.round(height * 0.52)} ${Math.round(width * 0.04)} ${Math.round(height * 0.66)} Z" fill="url(#aurora-grad)"/>
         <path d="M ${Math.round(width * 0.16)} ${Math.round(height * 0.62)} C ${Math.round(width * 0.38)} ${Math.round(height * 0.44)} ${Math.round(width * 0.66)} ${Math.round(height * 0.58)} ${Math.round(width * 0.90)} ${Math.round(height * 0.40)}" fill="none" stroke="rgba(128,255,192,0.75)" stroke-width="18" stroke-linecap="round"/>
       </g>`
    : '';

  // Valley fog & dust haze
  const visibility = Number(weather?.visibility ?? 15000);
  const fogSvg =
    cat === 'fog' || visibility < 3500
      ? `<rect y="${Math.round(height * 0.54)}" width="${width}" height="${Math.round(height * 0.46)}" fill="url(#fog-grad)"/>`
      : '';
  const dustSvg =
    Number(weather?.dust ?? 0) >= 50 || Number(weather?.pm25 ?? 0) >= 110
      ? `<rect width="${width}" height="${height}" fill="rgba(218, 178, 118, 0.2)"/>`
      : '';

  const elevFactor = clamp(elev / 65, 0, 1);
  const sunHaloColor = mixColor([255, 168, 76], [255, 250, 224], elevFactor);
  const gx = Math.round(width * clamp(astronomy.sunHorizonX ?? astronomy.sunX ?? 0.65, 0.04, 0.96));
  const glowScale = Number(astronomy.horizonGlowScale ?? 1);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="sky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="${rgbStr(pal.stops[0])}"/>
      <stop offset="28%" stop-color="${rgbStr(pal.stops[1])}"/>
      <stop offset="56%" stop-color="${rgbStr(pal.stops[2])}"/>
      <stop offset="80%" stop-color="${rgbStr(pal.stops[3])}"/>
      <stop offset="100%" stop-color="${rgbStr(pal.stops[4])}"/>
    </linearGradient>
    <radialGradient id="horizon-glow" cx="${Math.round((gx / width) * 100)}%" cy="88%" r="60%">
      <stop offset="0%" stop-color="${rgbStr(pal.glowColor, pal.horizonGlow * 0.55 * glowScale)}"/>
      <stop offset="55%" stop-color="${rgbStr(pal.glowColor, pal.horizonGlow * 0.18 * glowScale)}"/>
      <stop offset="100%" stop-color="${rgbStr(pal.glowColor, 0)}"/>
    </radialGradient>
    <radialGradient id="sun-halo">
      <stop offset="0%" stop-color="${rgbStr(sunHaloColor, 0.92)}"/>
      <stop offset="22%" stop-color="${rgbStr(sunHaloColor, 0.42)}"/>
      <stop offset="100%" stop-color="${rgbStr(sunHaloColor, 0)}"/>
    </radialGradient>
    <radialGradient id="moon-halo">
      <stop offset="0%" stop-color="rgba(216,232,255,0.34)"/>
      <stop offset="50%" stop-color="rgba(180,208,255,0.1)"/>
      <stop offset="100%" stop-color="rgba(180,208,255,0)"/>
    </radialGradient>
    <linearGradient id="milky-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="rgba(150,185,240,0)"/>
      <stop offset="50%" stop-color="rgba(215,205,245,0.65)"/>
      <stop offset="100%" stop-color="rgba(150,185,240,0)"/>
    </linearGradient>
    <linearGradient id="aurora-grad" x1="0%" y1="100%" x2="0%" y2="0%">
      <stop offset="0%" stop-color="rgba(62,238,168,0.85)"/>
      <stop offset="55%" stop-color="rgba(45,212,191,0.55)"/>
      <stop offset="100%" stop-color="rgba(168,85,247,0)"/>
    </linearGradient>
    <linearGradient id="fog-grad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="rgba(220,228,238,0)"/>
      <stop offset="100%" stop-color="rgba(220,228,238,0.44)"/>
    </linearGradient>
    <linearGradient id="rainbow-grad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#ef4444"/>
      <stop offset="25%" stop-color="#facc15"/>
      <stop offset="55%" stop-color="#22c55e"/>
      <stop offset="80%" stop-color="#3b82f6"/>
      <stop offset="100%" stop-color="#8b5cf6"/>
    </linearGradient>
    <filter id="cloud-blur" x="-20%" y="-40%" width="140%" height="180%">
      <feGaussianBlur stdDeviation="3"/>
    </filter>
    <filter id="aurora-blur" x="-15%" y="-25%" width="130%" height="150%">
      <feGaussianBlur stdDeviation="22"/>
    </filter>
    <g id="sg-flake" stroke="rgba(242,248,255,0.92)" stroke-width="1.3" stroke-linecap="round">
      <line x1="0" y1="-12" x2="0" y2="12"/>
      <line x1="-10.4" y1="-6" x2="10.4" y2="6"/>
      <line x1="-10.4" y1="6" x2="10.4" y2="-6"/>
      <polyline points="-3,-7 0,-4 3,-7" fill="none"/>
      <polyline points="-3,7 0,4 3,7" fill="none"/>
    </g>
    <style>
      @keyframes twinkle {
        0%, 100% { opacity: 0.95; }
        50% { opacity: 0.32; }
      }
      @keyframes cloudDrift {
        0% { transform: translateX(-120px); }
        100% { transform: translateX(260px); }
      }
      @keyframes cloudDriftRev {
        0% { transform: translateX(220px); }
        100% { transform: translateX(-160px); }
      }
      @keyframes rainFall {
        0% { transform: translate(0, -40px); }
        100% { transform: translate(-45px, 320px); }
      }
      @keyframes snowFall {
        0% { transform: translateY(-30px) rotate(0deg); }
        100% { transform: translateY(720px) rotate(180deg); }
      }
      @keyframes boltFlash {
        0%, 88%, 92%, 100% { opacity: 0; }
        89% { opacity: 0.92; }
        90% { opacity: 0.25; }
        91% { opacity: 0.78; }
      }
    </style>
  </defs>

  <rect width="${width}" height="${height}" fill="url(#sky-grad)"/>
  ${pal.horizonGlow > 0.03 ? `<rect width="${width}" height="${height}" fill="url(#horizon-glow)"/>` : ''}
  ${milkySvg}
  ${auroraSvg}
  ${starsSvg}
  ${sunSvg}
  ${beamsSvg}
  ${rainbowSvg}
  ${moonSvg}
  ${cloudGroups.join('')}
  ${lightningSvg}

  <!-- Distant two-layer mountain silhouettes -->
  <path d="M 0 ${height * 0.85} Q ${width * 0.18} ${height * 0.76} ${width * 0.36} ${height * 0.83} T ${width * 0.72} ${height * 0.79} T ${width} ${height * 0.84} L ${width} ${height} L 0 ${height} Z" fill="${rgbStr(pal.mtFar, 0.88)}"/>
  <path d="M 0 ${height * 0.92} Q ${width * 0.22} ${height * 0.86} ${width * 0.45} ${height * 0.91} T ${width * 0.82} ${height * 0.87} T ${width} ${height * 0.91} L ${width} ${height} L 0 ${height} Z" fill="${rgbStr(pal.mtNear, 0.96)}"/>

  ${fogSvg}
  ${dustSvg}
  ${weatherSvg}
</svg>`;
}
