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

function rgb(c, a = 1) {
  return `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${a})`;
}

// Sky gradient keyframes indexed by solar elevation angle (deg)
const ELEV_KEYFRAMES_EVENING = [
  {
    elev: -18,
    stops: [[8, 12, 30], [14, 24, 54], [22, 38, 76], [30, 52, 96], [40, 64, 112]],
    mtFar: [18, 26, 52], mtNear: [10, 15, 32],
    horizonGlow: 0, glowColor: [255, 160, 90], starVis: 1, lum: 0.1
  },
  {
    elev: -7,
    stops: [[18, 20, 56], [42, 34, 92], [86, 42, 102], [122, 62, 108], [156, 86, 98]],
    mtFar: [32, 24, 58], mtNear: [18, 14, 38],
    horizonGlow: 0.35, glowColor: [232, 118, 86], starVis: 0.65, lum: 0.18
  },
  {
    elev: -1.5, // Dramatic Sunset Afterglow
    stops: [[31, 27, 77], [81, 45, 168], [194, 24, 91], [244, 143, 177], [255, 180, 62]],
    mtFar: [48, 28, 72], mtNear: [26, 16, 47],
    horizonGlow: 0.92, glowColor: [255, 178, 56], starVis: 0.2, lum: 0.36
  },
  {
    elev: 8,
    stops: [[38, 92, 174], [74, 130, 202], [134, 166, 214], [198, 184, 196], [242, 198, 158]],
    mtFar: [80, 96, 136], mtNear: [48, 62, 94],
    horizonGlow: 0.25, glowColor: [255, 210, 150], starVis: 0, lum: 0.72
  },
  {
    elev: 28,
    stops: [[32, 102, 196], [66, 148, 224], [116, 186, 238], [164, 212, 246], [208, 234, 252]],
    mtFar: [86, 132, 178], mtNear: [52, 92, 134],
    horizonGlow: 0.06, glowColor: [255, 248, 220], starVis: 0, lum: 0.88
  },
  {
    elev: 85,
    stops: [[24, 92, 192], [54, 140, 220], [104, 182, 238], [160, 212, 248], [212, 236, 252]],
    mtFar: [84, 134, 180], mtNear: [50, 94, 138],
    horizonGlow: 0.04, glowColor: [255, 250, 226], starVis: 0, lum: 0.92
  }
];

const ELEV_KEYFRAMES_MORNING = [
  ELEV_KEYFRAMES_EVENING[0],
  {
    elev: -7,
    stops: [[22, 28, 66], [46, 52, 102], [92, 74, 118], [148, 102, 124], [202, 134, 120]],
    mtFar: [42, 42, 74], mtNear: [24, 24, 48],
    horizonGlow: 0.38, glowColor: [255, 166, 116], starVis: 0.5, lum: 0.24
  },
  {
    elev: -1.5, // Fresh Dawn
    stops: [[46, 86, 154], [96, 128, 178], [186, 134, 154], [242, 172, 146], [255, 212, 158]],
    mtFar: [82, 78, 112], mtNear: [48, 46, 74],
    horizonGlow: 0.72, glowColor: [255, 204, 136], starVis: 0.08, lum: 0.62
  },
  ELEV_KEYFRAMES_EVENING[3],
  ELEV_KEYFRAMES_EVENING[4],
  ELEV_KEYFRAMES_EVENING[5]
];

const BV_PALETTE_PREFIX = [
  'rgba(176,208,255,',
  'rgba(220,236,255,',
  'rgba(252,250,246,',
  'rgba(255,242,214,',
  'rgba(255,218,168,',
  'rgba(255,186,134,'
];

export class SkyEngine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cw = 0;
    this.ch = 0;
    this.dpr = 1;

    this.state = {
      weatherCategory: 'clear',
      weather: null,
      aurora: null,
      satellites: null,
      satUpdatedAt: performance.now(),
      comets: null,
      glassWeatherFx: true,
      ecoMode: false,
      astronomy: {
        sunElevDeg: -1.5,
        dayProgress: 0.98,
        sunVisible: true,
        sunX: 0.84,
        sunY: 0.84,
        moonVisible: false,
        moonX: 0.2,
        moonY: 0.72,
        moonPhi: 2.2,
        pitchDeg: 32,
        limitingMag: 5.25
      }
    };

    this.lastMoonPhi = null;
    this.moonCanvas = document.createElement('canvas');
    this.moonCanvas.width = 96;
    this.moonCanvas.height = 96;
    this.moonCtx = this.moonCanvas.getContext('2d');
    this.renderMoonSprite(this.state.astronomy.moonPhi);

    this.snowSprites = this.buildSnowSprites();
    this.cloudSprites = this.buildCloudSprites();
    this.milkyWayCanvas = this.buildMilkyWaySprite();
    this.auroraCanvas = document.createElement('canvas');
    this.auroraCanvas.width = 360;
    this.auroraCanvas.height = 200;
    this.auroraCtx = this.auroraCanvas.getContext('2d');
    this.splashTargets = [];
    this.splashes = [];
    this.splashCrowns = [];
    this.snowDrifts = [];
    this.snowPuffs = [];
    this.hitCache = [];
    this.initParticles();

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.onResize = () => this.resize();
    this.onContextRestored = () => {
      this.resize();
      this.renderMoonSprite(this.lastMoonPhi);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this.onResize);
    }
    if (typeof canvas?.addEventListener === 'function') {
      canvas.addEventListener('contextrestored', this.onContextRestored);
    }
    this.resize();

    this.hidden = typeof document !== 'undefined' ? Boolean(document.hidden) : false;
    this.unfocused = typeof document !== 'undefined' && typeof document.hasFocus === 'function' ? !document.hasFocus() : false;
    this.onVisChange = () => {
      this.hidden = Boolean(document.hidden);
      if (!this.hidden) {
        this.lastFrame = performance.now();
        if (!this.rafId) this.rafId = requestAnimationFrame((now) => this.render(now));
      }
    };
    this.onBlur = () => { this.unfocused = true; };
    this.onFocus = () => { this.unfocused = false; };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisChange);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', this.onBlur);
      window.addEventListener('focus', this.onFocus);
    }

    this.lastFrame = performance.now();
    this.lastDraw = 0;
    this.rafId = requestAnimationFrame((now) => this.render(now));
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.ro.disconnect();
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.onResize);
    }
    if (typeof this.canvas?.removeEventListener === 'function') {
      this.canvas.removeEventListener('contextrestored', this.onContextRestored);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisChange);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('blur', this.onBlur);
      window.removeEventListener('focus', this.onFocus);
    }
  }

  setSplashTargets(rects) {
    const clean = Array.isArray(rects) ? rects.filter((r) => r && r.right > r.left && r.top > 0) : [];
    this.splashTargets = clean.map((r) => ({
      left: Number(r.left),
      right: Number(r.right),
      top: Number(r.top),
      bottom: Number.isFinite(Number(r.bottom)) ? Number(r.bottom) : Number(r.top) + 48
    }));
    const prev = this.snowDrifts || [];
    const BINS = 56;
    this.snowDrifts = this.splashTargets.map((t, idx) => {
      const old = prev[idx];
      const bins = old && old.bins && old.bins.length === BINS ? old.bins : new Float32Array(BINS);
      return { ...t, bins };
    });
  }

  shedSnow(strength = 0.45) {
    const keep = clamp(1 - strength, 0.1, 0.95);
    for (const drift of this.snowDrifts) {
      const span = drift.right - drift.left;
      if (span <= 0) continue;
      for (let i = 0; i < drift.bins.length; i++) {
        const h = drift.bins[i];
        if (h > 1.2 && Math.random() < 0.28 && this.snowPuffs.length < 36) {
          this.snowPuffs.push({
            x: drift.left + ((i + 0.5) / drift.bins.length) * span,
            y: drift.top - h * 0.55,
            vx: (Math.random() - 0.5) * 44,
            vy: -(16 + Math.random() * 24),
            r: 1.5 + Math.random() * 1.8,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.35
          });
        }
        drift.bins[i] = h * keep;
      }
    }
  }

  setState({ astronomy, weatherCategory, weather, aurora, satellites, comets, glassWeatherFx, ecoMode }) {
    if (astronomy) {
      this.state.astronomy = { ...this.state.astronomy, ...astronomy };
      if (
        this.lastMoonPhi === null ||
        Math.abs(this.state.astronomy.moonPhi - this.lastMoonPhi) > 0.012
      ) {
        this.renderMoonSprite(this.state.astronomy.moonPhi);
      }
    }
    if (weatherCategory) {
      this.state.weatherCategory = weatherCategory;
    }
    if (weather !== undefined) {
      this.state.weather = weather;
    }
    if (aurora !== undefined) {
      this.state.aurora = aurora;
    }
    if (satellites !== undefined) {
      this.state.satellites = satellites;
      this.state.satUpdatedAt = performance.now();
    }
    if (comets !== undefined) {
      this.state.comets = comets;
    }
    if (typeof glassWeatherFx === 'boolean') {
      this.state.glassWeatherFx = glassWeatherFx;
    }
    if (typeof ecoMode === 'boolean') {
      this.state.ecoMode = ecoMode;
    }
  }

  getAtmosphere() {
    const cat = this.state.weatherCategory;
    const w = this.state.weather;

    const defaultsByCat = {
      clear: { total: 0.14, high: 0.14, mid: 0.1, low: 0.03 },
      cloudy: { total: 0.65, high: 0.45, mid: 0.65, low: 0.35 },
      rain: { total: 0.88, high: 0.45, mid: 0.8, low: 0.85 },
      sleet: { total: 0.9, high: 0.45, mid: 0.8, low: 0.85 },
      thunder: { total: 0.95, high: 0.5, mid: 0.9, low: 0.95 },
      hail: { total: 0.96, high: 0.5, mid: 0.92, low: 0.96 },
      snow: { total: 0.8, high: 0.4, mid: 0.72, low: 0.7 },
      fog: { total: 0.6, high: 0.3, mid: 0.4, low: 0.65 }
    };
    const fb = defaultsByCat[cat] || defaultsByCat.clear;

    const hasCloud = w && Number.isFinite(Number(w.cloudCover));
    const cloudTotal = hasCloud ? clamp(Number(w.cloudCover) / 100, 0, 1) : fb.total;
    const cloudHigh =
      w && Number.isFinite(Number(w.cloudCoverHigh))
        ? clamp(Number(w.cloudCoverHigh) / 100, 0, 1)
        : hasCloud
          ? clamp(cloudTotal * 0.65, 0, 1)
          : fb.high;
    const cloudMid =
      w && Number.isFinite(Number(w.cloudCoverMid))
        ? clamp(Number(w.cloudCoverMid) / 100, 0, 1)
        : hasCloud
          ? clamp(cloudTotal * 0.8, 0, 1)
          : fb.mid;
    const cloudLow =
      w && Number.isFinite(Number(w.cloudCoverLow))
        ? clamp(Number(w.cloudCoverLow) / 100, 0, 1)
        : hasCloud
          ? clamp(cloudTotal * 0.65, 0, 1)
          : fb.low;

    const hasRainCat = cat === 'rain' || cat === 'sleet' || cat === 'thunder' || cat === 'hail';
    const rainMm = w ? Math.max(Number(w.rain ?? 0), hasRainCat ? Number(w.precipitation ?? 0) : 0) : 0;
    const snowCm = w ? Number(w.snowfall ?? 0) : 0;

    let rainIntensity = 0;
    if (hasRainCat || rainMm > 0) {
      if (rainMm > 0) {
        rainIntensity = clamp(Math.log1p(rainMm * 1.4) / Math.log1p(18 * 1.4), 0.16, 1);
      } else if (cat === 'thunder') {
        rainIntensity = 0.85;
      } else if (cat === 'hail') {
        rainIntensity = 0.62;
      } else if (cat === 'sleet') {
        rainIntensity = 0.42;
      } else if (cat === 'rain') {
        rainIntensity = 0.5;
      }
    }

    let snowIntensity = 0;
    if (cat === 'snow' || cat === 'sleet' || snowCm > 0) {
      if (snowCm > 0) {
        snowIntensity = clamp(Math.log1p(snowCm * 2.2) / Math.log1p(6 * 2.2), 0.2, 1);
      } else if (cat === 'sleet') {
        snowIntensity = 0.45;
      } else if (cat === 'snow') {
        snowIntensity = 0.55;
      }
    }

    let hailIntensity = 0;
    if (cat === 'hail') {
      hailIntensity = rainMm > 0 ? clamp(Math.log1p(rainMm * 1.3) / Math.log1p(16 * 1.3), 0.45, 1) : 0.72;
    }

    const thunderActive = cat === 'thunder' || cat === 'hail';

    const windSpeed = w && Number.isFinite(Number(w.windSpeed)) ? clamp(Number(w.windSpeed), 0, 100) : 10;
    const windDirection = w && Number.isFinite(Number(w.windDirection)) ? Number(w.windDirection) : 270;
    // Meteorological windDirection is where wind blows FROM; negate sin for blowing-toward X
    const rawDirX = -Math.sin(windDirection * (Math.PI / 180));
    const windDirX = Math.abs(rawDirX) < 0.22 ? (rawDirX >= 0 ? 0.22 : -0.22) : rawDirX;
    const windFactor = 0.45 + windSpeed / 22;
    const rainSlant = windDirX * clamp(0.06 + windSpeed * 0.011, 0.06, 0.65);

    const elev = Number(this.state.astronomy.sunElevDeg ?? 0);
    const illum = Number(this.state.astronomy.illumination ?? 0.5);
    const temp = w && Number.isFinite(Number(w.temperature)) ? Number(w.temperature) : 14;
    const humidity = w && Number.isFinite(Number(w.humidity)) ? Number(w.humidity) : 50;
    const visibility = w && Number.isFinite(Number(w.visibility)) ? Number(w.visibility) : 15000;
    const dust = w && Number.isFinite(Number(w.dust)) ? Number(w.dust) : 0;
    const pm25 = w && Number.isFinite(Number(w.pm25)) ? Number(w.pm25) : 25;
    const fx = w?.effectOverride || '';

    const rainbowIntensity =
      fx === 'rainbow'
        ? 0.9
        : ((rainMm > 0 && rainMm <= 6) || cat === 'rain') && elev > 0 && elev < 42 && cloudTotal < 0.88
          ? clamp((1 - Math.abs(elev - 18) / 24) * 0.85, 0.3, 0.85)
          : 0;

    const fogIntensity =
      fx === 'fog' || cat === 'fog'
        ? 0.85
        : visibility < 3500
          ? clamp((3500 - visibility) / 3000, 0.2, 0.85)
          : 0;

    const dustIntensity =
      fx === 'dust'
        ? 0.78
        : dust >= 50 || pm25 >= 110
          ? clamp(Math.max(dust / 220, pm25 / 260), 0.22, 0.85)
          : 0;

    const sunbeamIntensity =
      fx === 'sunbeams'
        ? 0.85
        : elev > 6 && elev < 62 && cloudTotal >= 0.12 && cloudTotal <= 0.72 && rainIntensity < 0.1
          ? clamp(Math.sin(clamp((cloudTotal - 0.1) / 0.65, 0, 1) * Math.PI) * 0.85, 0.2, 0.85)
          : 0;

    const frostIntensity =
      fx === 'frost'
        ? 0.95
        : temp <= 1
          ? clamp((1 - temp) / 13 + (cat === 'snow' || humidity >= 75 ? 0.1 : 0), 0.12, 1)
          : 0;

    const deepFreezeIntensity =
      fx === 'frost'
        ? 0.95
        : temp <= 0.5
          ? clamp((0.5 - temp) / 12.5, 0.08, 1)
          : 0;

    const mistIntensity =
      temp > 0.5 && (humidity >= 72 || cat === 'fog' || cat === 'rain' || cat === 'thunder')
        ? clamp(
            Math.max(0, (humidity - 70) / 30) * 0.78 +
              (cat === 'fog' ? 0.38 : (cat === 'rain' || cat === 'thunder') ? 0.24 : 0),
            0,
            1
          )
        : 0;

    const milkyWayIntensity =
      fx === 'milkyway'
        ? 0.95
        : elev < -10 && cloudTotal < 0.25 && illum < 0.4
          ? clamp((1 - cloudTotal / 0.25) * (1 - illum / 0.4), 0.25, 0.95)
          : 0;

    const simKp = w && Number.isFinite(Number(w.simKp)) ? clamp(Number(w.simKp), 0, 9) : null;
    const activeKp = simKp !== null ? simKp : Number(this.state.aurora?.kp ?? 2.0);
    let auroraProb = Number(this.state.aurora?.probability ?? 0);
    if (simKp !== null) {
      const viewMagLat = Math.min(90, Math.abs(Number(this.state.astronomy.magLat ?? this.state.astronomy.lat ?? 30)) + 5.0);
      const ovalEdge = 67.5 - 2.65 * activeKp;
      const delta = viewMagLat - ovalEdge;
      auroraProb =
        delta <= -6.5
          ? 0
          : delta <= 0
            ? ((delta + 6.5) / 6.5) * 28
            : 95 / (1 + Math.exp(-(delta - 2.5) / 2.2));
    }

    const auroraIntensity =
      fx === 'aurora'
        ? 0.95
        : elev < -5 && cloudTotal < 0.72 && auroraProb >= 12
          ? clamp((auroraProb / 80) * (1 - cloudTotal * 0.72) * clamp((-elev - 5) / 7, 0.25, 1), 0.14, 0.95)
          : 0;

    const astroEcl = this.state.astronomy.eclipse;
    const solarEclipseCoverage =
      fx === 'solar_eclipse'
        ? 0.98
        : astroEcl?.active && astroEcl.kind === 'solar'
          ? Number(astroEcl.coverage || 0)
          : 0;
    const lunarEclipseCoverage =
      fx === 'lunar_eclipse'
        ? 0.95
        : astroEcl?.active && astroEcl.kind === 'lunar'
          ? Number(astroEcl.coverage || 0)
          : 0;

    return {
      cat,
      cloudTotal,
      cloudHigh,
      cloudMid,
      cloudLow,
      rainIntensity,
      snowIntensity,
      hailIntensity,
      thunderActive,
      windSpeed,
      windDirection,
      windDirX,
      windFactor,
      rainSlant,
      rainbowIntensity,
      fogIntensity,
      dustIntensity,
      sunbeamIntensity,
      frostIntensity,
      deepFreezeIntensity,
      mistIntensity,
      milkyWayIntensity,
      auroraIntensity,
      auroraProb,
      activeKp,
      solarEclipseCoverage,
      lunarEclipseCoverage,
      effectOverride: fx
    };
  }

  getSkySample(atm = this.getAtmosphere()) {
    const astro = this.state.astronomy;
    const elev = astro.sunElevDeg;
    const isMorning = astro.dayProgress < 0.5;
    const frames = isMorning ? ELEV_KEYFRAMES_MORNING : ELEV_KEYFRAMES_EVENING;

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
    let lum = a.lum + (b.lum - a.lum) * t;

    const isNight = elev < -5;
    const cat = atm.cat;

    // Continuous overcast desaturation driven by cloud cover
    if (atm.cloudTotal > 0.18) {
      const cloudWeight = clamp((atm.cloudTotal - 0.18) / 0.82, 0, 1);
      const grey = isNight ? [24, 34, 58] : [126, 142, 164];
      const blend = cloudWeight * (isNight ? 0.36 : 0.48);
      stops = stops.map((s) => mixColor(s, grey, blend));
      horizonGlow *= 1 - cloudWeight * 0.58;
      starVis *= 1 - cloudWeight * 0.65;
      if (atm.cloudTotal > 0.65 && !isNight) {
        lum *= 1 - (atm.cloudTotal - 0.65) * 0.45;
      }
    }

    if (atm.rainIntensity > 0 || atm.thunderActive || cat === 'rain') {
      const slate = isNight ? [16, 22, 38] : [54, 70, 92];
      const amt = clamp(0.42 + Math.max(atm.rainIntensity, atm.hailIntensity) * 0.4, 0, 0.85);
      stops = stops.map((s) => mixColor(s, slate, amt));
      mtFar = mixColor(mtFar, slate, 0.45);
      mtNear = mixColor(mtNear, slate, 0.35);
      horizonGlow *= 0.12;
      starVis *= 0.08;
      lum *= 1 - amt * 0.72;
    } else if (atm.snowIntensity > 0 || cat === 'snow') {
      const frost = isNight ? [34, 48, 78] : [164, 182, 204];
      const snowAmt = clamp(0.35 + atm.snowIntensity * 0.3, 0, 0.65);
      stops = stops.map((s, idx) =>
        mixColor(s, idx >= 3 && !isNight ? [216, 228, 242] : frost, snowAmt)
      );
      horizonGlow *= 0.25;
      starVis *= 0.25;
    } else if (cat === 'fog') {
      const mist = isNight ? [40, 50, 72] : [182, 194, 206];
      stops = stops.map((s, idx) => mixColor(s, mist, idx >= 2 ? 0.68 : 0.42));
      horizonGlow *= 0.25;
      starVis *= 0.1;
    }

    if (atm.solarEclipseCoverage > 0.2) {
      const eclDark = clamp((atm.solarEclipseCoverage - 0.2) / 0.78, 0, 1);
      const totalityStops = [[10, 16, 40], [16, 26, 58], [26, 38, 76], [42, 52, 88], [86, 72, 92]];
      stops = stops.map((s, idx) => mixColor(s, totalityStops[idx], eclDark * 0.88));
      mtFar = mixColor(mtFar, [20, 26, 52], eclDark * 0.8);
      mtNear = mixColor(mtNear, [12, 16, 34], eclDark * 0.85);
      horizonGlow = horizonGlow * (1 - eclDark * 0.4) + eclDark * 0.35;
      starVis = Math.max(starVis, eclDark * 0.78);
      lum *= 1 - eclDark * 0.65;
    }

    return { stops, mtFar, mtNear, horizonGlow, glowColor, starVis, lum, isNight };
  }

  getLuminance() {
    return this.getSkySample().lum;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    const cw = Math.max(1, rect.width || (typeof window !== 'undefined' && window.innerWidth) || 1);
    const ch = Math.max(1, rect.height || (typeof window !== 'undefined' && window.innerHeight) || 1);
    const targetW = Math.max(1, Math.floor(cw * dpr));
    const targetH = Math.max(1, Math.floor(ch * dpr));
    this.dpr = dpr;
    this.cw = cw;
    this.ch = ch;
    if (this.canvas.width !== targetW) this.canvas.width = targetW;
    if (this.canvas.height !== targetH) this.canvas.height = targetH;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  renderMoonSprite(phi) {
    this.lastMoonPhi = phi;
    const w = 96;
    const h = 96;
    const cx = 48;
    const cy = 48;
    const R = 36;
    const img = this.moonCtx.createImageData(w, h);
    const data = img.data;

    const lx = Math.sin(phi);
    const ly = -0.14;
    const lz = Math.cos(phi);
    const lLen = Math.hypot(lx, ly, lz);
    const ux = lx / lLen;
    const uy = ly / lLen;
    const uz = lz / lLen;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const r = Math.hypot(dx, dy);
        if (r > R + 1) continue;

        const edgeAlpha = clamp(R + 0.5 - r, 0, 1);
        const nx = dx / R;
        const ny = dy / R;
        const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));

        const dot = nx * ux + ny * uy + nz * uz;
        const term = clamp((dot + 0.06) / 0.16, 0, 1);
        const maria =
          0.88 +
          0.12 *
            Math.sin(nx * 4.2 + ny * 2.1) *
            Math.cos(ny * 3.7 - nx * 1.9);
        const limb = 0.84 + 0.16 * nz;
        const lit = term * maria * limb;

        const alpha = edgeAlpha * clamp(term * 0.96 + 0.06, 0.06, 1);
        const idx = (y * w + x) * 4;
        data[idx] = Math.round(238 * (0.35 + 0.65 * lit));
        data[idx + 1] = Math.round(244 * (0.38 + 0.62 * lit));
        data[idx + 2] = Math.round(255 * (0.45 + 0.55 * lit));
        data[idx + 3] = Math.round(alpha * 255);
      }
    }
    this.moonCtx.putImageData(img, 0, 0);
  }

  buildSnowSprites() {
    return [0, 1, 2].map((variant) => {
      const c = document.createElement('canvas');
      c.width = 48;
      c.height = 48;
      const g = c.getContext('2d');
      g.translate(24, 24);
      g.strokeStyle = 'rgba(242, 248, 255, 0.95)';
      g.lineCap = 'round';
      g.lineJoin = 'round';

      const armLen = variant === 0 ? 18 : variant === 1 ? 16 : 19;
      for (let i = 0; i < 6; i++) {
        g.save();
        g.rotate((i * Math.PI) / 3);
        g.lineWidth = variant === 1 ? 1.5 : 1.25;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -armLen);
        g.stroke();

        const branches =
          variant === 0 ? [0.42, 0.72] : variant === 1 ? [0.38, 0.66, 0.85] : [0.5, 0.78];
        for (const frac of branches) {
          const by = -armLen * frac;
          const bLen = armLen * (1 - frac * 0.55) * (variant === 1 ? 0.44 : 0.52);
          g.lineWidth = 1.05;
          g.beginPath();
          g.moveTo(0, by);
          g.lineTo(-bLen * 0.82, by - bLen * 0.56);
          g.moveTo(0, by);
          g.lineTo(bLen * 0.82, by - bLen * 0.56);
          g.stroke();
        }
        g.restore();
      }

      g.lineWidth = 1.0;
      g.beginPath();
      for (let i = 0; i <= 6; i++) {
        const ang = (i * Math.PI) / 3;
        const hx = Math.cos(ang) * 4.2;
        const hy = Math.sin(ang) * 4.2;
        if (i === 0) g.moveTo(hx, hy);
        else g.lineTo(hx, hy);
      }
      g.stroke();
      return c;
    });
  }

  initParticles() {
    const tints = [[255, 255, 255], [206, 228, 255], [255, 240, 214]];
    this.fineStars = Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.72,
      r: 0.6 + Math.random() * 1.1,
      tint: tints[Math.floor(Math.random() * tints.length)],
      phase: Math.random() * Math.PI * 2,
      speed: 0.9 + Math.random() * 1.6
    }));

    this.heroStars = Array.from({ length: 16 }, () => ({
      x: 0.05 + Math.random() * 0.9,
      y: 0.05 + Math.random() * 0.55,
      size: 5 + Math.random() * 4.5,
      tint: tints[Math.floor(Math.random() * tints.length)],
      phase: Math.random() * Math.PI * 2,
      speed: 1.1 + Math.random() * 1.2
    }));

    this.meteors = [];
    this.nextMeteorIn = 1.6;
    this.lightningAlpha = 0;
    this.lightningBolt = null;
    this.nextLightningIn = 3.5;

    this.highClouds = Array.from({ length: 8 }, (_, i) => ({
      x: i / 8 + Math.random() * 0.08,
      y: 0.06 + (i % 3) * 0.07 + Math.random() * 0.025,
      scale: 0.9 + Math.random() * 0.45,
      speed: 0.0028 + Math.random() * 0.003,
      spriteIdx: i % 3
    }));

    this.midClouds = Array.from({ length: 8 }, (_, i) => ({
      x: i / 8 + Math.random() * 0.08,
      y: 0.16 + (i % 3) * 0.1 + Math.random() * 0.04,
      scale: 0.8 + Math.random() * 0.48,
      speed: 0.0045 + Math.random() * 0.0055,
      spriteIdx: i % 4
    }));

    this.lowClouds = Array.from({ length: 7 }, (_, i) => ({
      x: i / 7 + Math.random() * 0.1,
      y: 0.32 + (i % 3) * 0.08 + Math.random() * 0.03,
      scale: 0.95 + Math.random() * 0.45,
      speed: 0.0065 + Math.random() * 0.0065,
      spriteIdx: i % 3
    }));

    this.raindrops = Array.from({ length: 240 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 12 + Math.random() * 18,
      speed: 0.9 + Math.random() * 0.6,
      alpha: 0.15 + Math.random() * 0.3
    }));

    this.hailPellets = Array.from({ length: 75 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 2.6 + Math.random() * 2.2,
      speed: 1.55 + Math.random() * 0.7,
      rot: Math.random() * Math.PI * 2,
      alpha: 0.65 + Math.random() * 0.3
    }));

    this.dustMotes = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: 0.15 + Math.random() * 0.8,
      r: 0.8 + Math.random() * 1.4,
      speed: 0.03 + Math.random() * 0.04,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.18 + Math.random() * 0.28
    }));

    this.valleyFog = Array.from({ length: 4 }, (_, i) => ({
      x: i * 0.28,
      y: 0.74 + i * 0.045,
      w: 0.42 + (i % 2) * 0.14,
      speed: 0.008 + i * 0.003
    }));

    this.crystalFlakes = Array.from({ length: 85 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      sprite: i % 3,
      size: 7 + Math.random() * 9,
      speedY: 0.065 + Math.random() * 0.075,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 1.1,
      driftPhase: Math.random() * Math.PI * 2,
      alpha: 0.5 + Math.random() * 0.42
    }));

    this.bokehFlakes = Array.from({ length: 55 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 2.5 + Math.random() * 5,
      speedY: 0.04 + Math.random() * 0.055,
      driftPhase: Math.random() * Math.PI * 2,
      alpha: 0.12 + Math.random() * 0.18
    }));

    this.milkyStipple = Array.from({ length: 72 }, (_, i) => ({
      seg: i % 72,
      along: ((i * 37) % 100) / 100 - 0.5,
      perp: (((i * 73) % 100) / 100 - 0.5) * 2,
      r: 0.5 + (i % 3) * 0.25,
      warm: i % 5 === 0
    }));
  }

  drawFourPointStar(x, y, size, color, alpha) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);

    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.4);
    glow.addColorStop(0, rgb(color, alpha * 0.8));
    glow.addColorStop(0.35, rgb(color, alpha * 0.25));
    glow.addColorStop(1, rgb(color, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.4, 0, Math.PI * 2);
    ctx.fill();

    const arm = size * 1.15;
    const waist = Math.max(0.5, size * 0.11);
    ctx.fillStyle = rgb(color, alpha);
    ctx.beginPath();
    ctx.moveTo(0, -arm);
    ctx.quadraticCurveTo(waist * 0.4, -waist * 0.4, arm, 0);
    ctx.quadraticCurveTo(waist * 0.4, waist * 0.4, 0, arm);
    ctx.quadraticCurveTo(-waist * 0.4, waist * 0.4, -arm, 0);
    ctx.quadraticCurveTo(-waist * 0.4, -waist * 0.4, 0, -arm);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawMountainLayer(baseY, peaks, color, alpha = 1, panNorm = 0) {
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    const n = peaks.length;
    const wrapShift = ((panNorm % 1) + 1) % 1;
    const step = cw / n;
    ctx.beginPath();
    ctx.moveTo(-cw, ch);
    for (let i = -n; i <= n * 2; i++) {
      const idx0 = ((i % n) + n) % n;
      const idx1 = (((i + 1) % n) + n) % n;
      const x0 = i * step + wrapShift * cw;
      const y0 = ch * (baseY - peaks[idx0]);
      const x1 = (i + 1) * step + wrapShift * cw;
      const y1 = ch * (baseY - peaks[idx1]);
      if (i === -n) ctx.lineTo(x0, y0);
      ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    }
    ctx.lineTo(cw * 2, ch);
    ctx.closePath();
    ctx.fillStyle = rgb(color, alpha);
    ctx.fill();
  }

  buildMilkyWaySprite() {
    const w = 640;
    const h = 360;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');

    g.save();
    g.translate(w * 0.5, h * 0.48);
    g.rotate(-0.48);
    // Soft diagonal galactic core glow
    const band = g.createLinearGradient(0, -85, 0, 85);
    band.addColorStop(0, 'rgba(130, 165, 225, 0)');
    band.addColorStop(0.32, 'rgba(150, 182, 235, 0.22)');
    band.addColorStop(0.5, 'rgba(215, 205, 245, 0.38)');
    band.addColorStop(0.68, 'rgba(150, 182, 235, 0.22)');
    band.addColorStop(1, 'rgba(130, 165, 225, 0)');
    g.fillStyle = band;
    g.fillRect(-450, -90, 900, 180);

    // Subtle cosmic dust rift
    g.globalCompositeOperation = 'destination-out';
    const rift = g.createLinearGradient(0, -24, 0, 24);
    rift.addColorStop(0, 'rgba(0,0,0,0)');
    rift.addColorStop(0.5, 'rgba(0,0,0,0.42)');
    rift.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rift;
    g.fillRect(-450, -24, 900, 48);

    // Dense micro star clusters along the band
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 360; i++) {
      const sx = (Math.random() - 0.5) * 820;
      const spread = (Math.random() + Math.random() - 1) * 58;
      const r = 0.4 + Math.random() * 0.9;
      g.fillStyle = i % 5 === 0 ? 'rgba(255, 238, 210, 0.65)' : 'rgba(225, 240, 255, 0.6)';
      g.beginPath();
      g.arc(sx, spread, r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    return c;
  }

  drawRainbow(astro, intensity, effectOverride = '') {
    if (intensity <= 0.02) return;
    if (effectOverride !== 'rainbow' && astro.antisolarInView === false) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    const targetX =
      effectOverride === 'rainbow'
        ? clamp(astro.antisolarX ?? clamp(1 - (astro.sunX ?? 0.72), 0.24, 0.76), 0.28, 0.72)
        : clamp(astro.antisolarX ?? clamp(1 - (astro.sunX ?? 0.72), 0.24, 0.76), 0.16, 0.84);
    const rx = cw * targetX;
    const ry = ch * 0.94;
    const R = Math.min(cw, ch) * 0.62;
    const bandW = Math.max(24, R * 0.085);
    const maxA = 0.22 * intensity;

    ctx.save();
    const grad = ctx.createRadialGradient(rx, ry, R - bandW, rx, ry, R);
    grad.addColorStop(0, 'rgba(138, 92, 246, 0)');
    grad.addColorStop(0.16, `rgba(138, 92, 246, ${maxA * 0.7})`);
    grad.addColorStop(0.32, `rgba(59, 130, 246, ${maxA * 0.82})`);
    grad.addColorStop(0.48, `rgba(34, 197, 94, ${maxA * 0.9})`);
    grad.addColorStop(0.64, `rgba(250, 204, 21, ${maxA})`);
    grad.addColorStop(0.8, `rgba(249, 115, 22, ${maxA * 0.9})`);
    grad.addColorStop(0.92, `rgba(239, 68, 68, ${maxA * 0.75})`);
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(rx, ry, R, Math.PI, Math.PI * 2);
    ctx.lineTo(rx + R - bandW, ry);
    ctx.arc(rx, ry, R - bandW, Math.PI * 2, Math.PI, true);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawSunbeams(sx, sy, intensity, tSec) {
    if (intensity <= 0.02) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    ctx.save();
    const rays = [-0.42, -0.22, -0.04, 0.16, 0.34];
    for (let i = 0; i < rays.length; i++) {
      const angle = Math.PI / 2 + rays[i] - (sx / cw - 0.5) * 0.55;
      const spread = 0.065 + (i % 2) * 0.025;
      const len = Math.hypot(cw, ch) * 0.95;
      const pulse = 0.78 + 0.22 * Math.sin(tSec * 0.45 + i * 1.3);
      const alpha = 0.095 * intensity * pulse;

      const x1 = sx + Math.cos(angle - spread) * len;
      const y1 = sy + Math.sin(angle - spread) * len;
      const x2 = sx + Math.cos(angle + spread) * len;
      const y2 = sy + Math.sin(angle + spread) * len;

      const rGrad = ctx.createRadialGradient(sx, sy, 18, sx, sy, len * 0.82);
      rGrad.addColorStop(0, `rgba(255, 244, 210, ${alpha})`);
      rGrad.addColorStop(0.45, `rgba(255, 240, 200, ${alpha * 0.45})`);
      rGrad.addColorStop(1, 'rgba(255, 240, 200, 0)');

      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  buildCloudSprites() {
    const palettes = {
      day: { top: [255, 255, 255], mid: [228, 238, 252], base: [164, 184, 212], rim: [255, 255, 255] },
      twilight: { top: [255, 214, 174], mid: [198, 134, 168], base: [92, 74, 128], rim: [255, 192, 108] },
      night: { top: [152, 176, 216], mid: [96, 118, 158], base: [44, 58, 92], rim: [176, 202, 240] },
      storm: { top: [122, 136, 158], mid: [78, 92, 114], base: [42, 52, 72], rim: [138, 154, 178] }
    };

    const cumulusShapes = [
      [
        [75, 118, 30], [115, 112, 34], [160, 108, 38], [210, 114, 34], [252, 118, 28],
        [95, 90, 30], [142, 74, 38], [186, 78, 36], [230, 94, 28], [162, 52, 32]
      ],
      [
        [68, 120, 28], [112, 114, 34], [166, 112, 38], [220, 116, 32], [264, 120, 26],
        [108, 86, 32], [154, 62, 36], [202, 72, 34], [238, 96, 26], [176, 48, 26]
      ],
      [
        [82, 118, 28], [128, 112, 36], [182, 114, 36], [232, 118, 30],
        [118, 82, 34], [166, 68, 38], [212, 86, 30], [148, 52, 26]
      ],
      [
        [62, 120, 26], [104, 114, 32], [152, 110, 36], [202, 114, 34], [248, 118, 28],
        [130, 82, 34], [176, 66, 36], [220, 88, 28], [170, 44, 26]
      ]
    ];

    const stratusShapes = [
      [
        [64, 124, 32], [118, 120, 38], [180, 118, 42], [242, 120, 40], [302, 122, 36], [358, 126, 30],
        [110, 96, 34], [174, 86, 42], [238, 88, 40], [296, 98, 32], [206, 64, 34]
      ],
      [
        [58, 126, 30], [116, 120, 36], [176, 118, 40], [236, 116, 42], [298, 120, 38], [356, 124, 30],
        [142, 92, 38], [208, 82, 42], [272, 92, 36], [230, 58, 32]
      ],
      [
        [72, 124, 30], [134, 118, 38], [202, 118, 42], [272, 120, 38], [336, 124, 32],
        [156, 90, 36], [218, 76, 42], [282, 90, 34]
      ]
    ];

    const makeCumulusOrStratus = (blobs, w, h, pal, isStratus) => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');

      // 1. Crisp volumetric silhouette with flat bottom
      g.save();
      g.filter = 'blur(1.6px)';
      g.fillStyle = '#ffffff';
      g.beginPath();
      for (const [bx, by, br] of blobs) {
        g.moveTo(bx + br, by);
        g.arc(bx, by, br, 0, Math.PI * 2);
      }
      g.fill();
      // Flatten underside subtly
      g.globalCompositeOperation = 'destination-out';
      const cutGrad = g.createLinearGradient(0, h * 0.72, 0, h * 0.96);
      cutGrad.addColorStop(0, 'rgba(0,0,0,0)');
      cutGrad.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = cutGrad;
      g.fillRect(0, h * 0.72, w, h * 0.28);
      g.restore();

      // 2. Volumetric internal lighting via source-atop
      g.save();
      g.globalCompositeOperation = 'source-atop';
      const bodyGrad = g.createLinearGradient(0, h * 0.16, 0, h * 0.86);
      bodyGrad.addColorStop(0, rgb(pal.top));
      bodyGrad.addColorStop(0.55, rgb(pal.mid));
      bodyGrad.addColorStop(1, rgb(pal.base));
      g.fillStyle = bodyGrad;
      g.fillRect(0, 0, w, h);

      // Sunlit upper dome highlights
      for (const [bx, by, br] of blobs) {
        if (by > h * 0.68) continue;
        const hl = g.createRadialGradient(bx - br * 0.15, by - br * 0.35, br * 0.08, bx, by, br * 0.95);
        hl.addColorStop(0, rgb(pal.rim, isStratus ? 0.38 : 0.65));
        hl.addColorStop(1, rgb(pal.rim, 0));
        g.fillStyle = hl;
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
      }

      // Shaded lower belly pockets for 3D depth
      const bellyGrad = g.createLinearGradient(0, h * 0.56, 0, h * 0.86);
      bellyGrad.addColorStop(0, rgb(pal.base, 0));
      bellyGrad.addColorStop(1, rgb(pal.base, isStratus ? 0.78 : 0.6));
      g.fillStyle = bellyGrad;
      g.fillRect(0, h * 0.56, w, h * 0.32);
      g.restore();

      return c;
    };

    const makeCirrus = (variant, pal) => {
      const w = 380;
      const h = 90;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d');
      g.save();
      g.filter = 'blur(1px)';
      g.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const y0 = 24 + (i % 5) * 8 + variant * 2;
        const x0 = 24 + (i * 19) % 130;
        const len = 110 + ((i * 37) % 120);
        const curve = -10 - (i % 4) * 5;
        const grad = g.createLinearGradient(x0, y0, x0 + len, y0 + curve);
        grad.addColorStop(0, rgb(pal.top, 0));
        grad.addColorStop(0.35, rgb(pal.rim, 0.42));
        grad.addColorStop(0.75, rgb(pal.mid, 0.28));
        grad.addColorStop(1, rgb(pal.top, 0));
        g.strokeStyle = grad;
        g.lineWidth = 1.6 + (i % 3) * 0.9;
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo(x0 + len * 0.55, y0 + curve * 0.4, x0 + len, y0 + curve);
        g.stroke();
      }
      g.restore();
      return c;
    };

    const sprites = {};
    for (const [mood, pal] of Object.entries(palettes)) {
      sprites[mood] = {
        cirrus: [0, 1, 2].map((v) => makeCirrus(v, pal)),
        cumulus: cumulusShapes.map((blobs) => makeCumulusOrStratus(blobs, 330, 160, pal, false)),
        stratus: stratusShapes.map((blobs) => makeCumulusOrStratus(blobs, 420, 160, pal, true))
      };
    }
    return sprites;
  }

  buildLightningBolt(x0, y0, x1, y1) {
    const subdivide = (ax, ay, bx, by, disp, depth) => {
      if (depth === 0) return [[ax, ay], [bx, by]];
      const mx = (ax + bx) / 2 + (Math.random() - 0.5) * disp;
      const my = (ay + by) / 2 + (Math.random() - 0.5) * disp * 0.25;
      const left = subdivide(ax, ay, mx, my, disp * 0.52, depth - 1);
      const right = subdivide(mx, my, bx, by, disp * 0.52, depth - 1);
      return left.slice(0, -1).concat(right);
    };

    const main = subdivide(x0, y0, x1, y1, 56, 5);
    const branches = [];
    for (let i = 0; i < 3; i++) {
      const idx = Math.floor(main.length * (0.25 + i * 0.22));
      const [sx, sy] = main[idx];
      const dir = Math.random() < 0.5 ? -1 : 1;
      const ex = sx + dir * (35 + Math.random() * 55);
      const ey = sy + (60 + Math.random() * 80);
      branches.push(subdivide(sx, sy, ex, ey, 28, 3));
    }
    return { originX: x0, originY: y0, main, branches };
  }

  drawLightning(bolt, alpha) {
    const ctx = this.ctx;
    if (!bolt || alpha <= 0.01) return;

    // Localized cloud-underside illumination around origin
    const cGlow = ctx.createRadialGradient(bolt.originX, bolt.originY, 4, bolt.originX, bolt.originY, 170);
    cGlow.addColorStop(0, `rgba(205, 224, 255, ${alpha * 0.52})`);
    cGlow.addColorStop(0.5, `rgba(145, 178, 255, ${alpha * 0.18})`);
    cGlow.addColorStop(1, 'rgba(145, 178, 255, 0)');
    ctx.fillStyle = cGlow;
    ctx.fillRect(0, 0, this.cw, this.ch);

    const strokePath = (pts, width, color) => {
      if (pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.stroke();
    };

    strokePath(bolt.main, 4.5, `rgba(145, 185, 255, ${alpha * 0.6})`);
    strokePath(bolt.main, 1.7, `rgba(255, 255, 255, ${alpha})`);
    for (const br of bolt.branches) {
      strokePath(br, 2.5, `rgba(145, 185, 255, ${alpha * 0.45})`);
      strokePath(br, 1.0, `rgba(255, 255, 255, ${alpha * 0.85})`);
    }
  }

  drawVolumetricCloud(c, layerAlpha, layerKind, atm, yShiftPx = 0, xOverride = null) {
    const ctx = this.ctx;
    const elev = this.state.astronomy.sunElevDeg;
    const spriteType = layerKind === 'high' ? 'cirrus' : layerKind === 'low' ? 'stratus' : 'cumulus';
    const stormMix = clamp(Math.max(atm.rainIntensity, atm.hailIntensity) * 1.4, 0, 1);

    let moodA = 'day';
    let moodB = 'day';
    let blend = 0;

    if (stormMix > 0.7) {
      moodA = moodB = 'storm';
    } else if (elev >= 8) {
      moodA = 'day';
      moodB = 'storm';
      blend = stormMix;
    } else if (elev >= -3) {
      moodA = 'twilight';
      moodB = elev > 2 ? 'day' : 'storm';
      blend = elev > 2 ? (elev - 2) / 6 : stormMix * 0.6;
    } else if (elev >= -8) {
      moodA = 'twilight';
      moodB = 'night';
      blend = (-3 - elev) / 5;
    } else {
      moodA = 'night';
      moodB = 'storm';
      blend = stormMix * 0.8;
    }

    const spriteA = this.cloudSprites[moodA][spriteType][c.spriteIdx];
    const spriteB = this.cloudSprites[moodB][spriteType][c.spriteIdx];
    const drawW = spriteA.width * c.scale * (this.cw / 1280);
    const drawH = spriteA.height * c.scale * (this.cw / 1280);
    const cxNorm = xOverride !== null ? xOverride : c.x;
    const x = cxNorm * this.cw - drawW / 2;
    const y = c.y * this.ch + yShiftPx - drawH / 2;

    ctx.save();
    if (blend < 0.05 || moodA === moodB) {
      ctx.globalAlpha = layerAlpha;
      ctx.drawImage(spriteA, x, y, drawW, drawH);
    } else {
      ctx.globalAlpha = layerAlpha * (1 - blend);
      ctx.drawImage(spriteA, x, y, drawW, drawH);
      ctx.globalAlpha = layerAlpha * blend;
      ctx.drawImage(spriteB, x, y, drawW, drawH);
    }
    ctx.restore();
  }

  drawProjectedMilkyWay(points, intensity) {
    if (!Array.isArray(points) || points.length < 2 || intensity <= 0.03) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    const bandRadius = Math.min(cw, ch) * 0.13;

    ctx.save();
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!p.visible || p.alt <= 0) continue;
      const ext = clamp((p.alt - 1) / 14, 0.1, 1);
      const px = p.x * cw;
      const py = p.y * ch;
      const r = bandRadius * (0.85 + p.brightness * 0.45);
      const a = intensity * p.brightness * ext * 0.13;

      const puff = ctx.createRadialGradient(px, py, 0, px, py, r);
      puff.addColorStop(0, `rgba(205, 212, 248, ${a})`);
      puff.addColorStop(0.45, `rgba(150, 182, 236, ${a * 0.52})`);
      puff.addColorStop(1, 'rgba(130, 165, 225, 0)');
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();

      const next = points[(i + 1) % points.length];
      if (next && next.visible && Math.hypot(next.x - p.x, next.y - p.y) < 0.35) {
        const dx = (next.x - p.x) * cw;
        const dy = (next.y - p.y) * ch;
        const len = Math.max(1, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        for (let k = 0; k < 2; k++) {
          const st = this.milkyStipple[(i * 2 + k) % this.milkyStipple.length];
          const sx = px + dx * (0.5 + st.along) + nx * st.perp * r * 0.46;
          const sy = py + dy * (0.5 + st.along) + ny * st.perp * r * 0.46;
          if (sy > ch * 0.87) continue;
          ctx.beginPath();
          ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
          ctx.fillStyle = st.warm
            ? `rgba(255, 238, 210, ${a * 1.9})`
            : `rgba(220, 236, 255, ${a * 1.75})`;
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  drawAurora(intensity, astro, atm, tSec) {
    if (intensity <= 0.03 || !this.auroraCanvas) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;

    const poleAz = Number(astro.lat ?? 39.9) >= 0 ? 0 : 180;
    const dAz = Math.abs((((poleAz - (astro.headingDeg ?? 180)) + 540) % 360) - 180);
    const dirFactor =
      atm.effectOverride === 'aurora'
        ? (dAz <= 90 ? 1 : 0.85)
        : (dAz <= 60 ? 1 : dAz <= 115 ? clamp(1 - (dAz - 60) / 80, 0.35, 1) : 0.2);

    const strength = clamp(intensity * dirFactor, 0, 1);
    if (strength <= 0.03) return;

    const w = this.auroraCanvas.width;
    const h = this.auroraCanvas.height;
    const g = this.auroraCtx;
    g.clearRect(0, 0, w, h);

    // Layer 1: Soft ambient northern sky glow
    const skyWash = g.createRadialGradient(w * 0.52, h * 0.42, 4, w * 0.52, h * 0.42, w * 0.55);
    skyWash.addColorStop(0, `rgba(36, 214, 152, ${0.14 * strength})`);
    skyWash.addColorStop(0.6, `rgba(30, 148, 172, ${0.06 * strength})`);
    skyWash.addColorStop(1, 'rgba(30, 148, 172, 0)');
    g.fillStyle = skyWash;
    g.fillRect(0, 0, w, h);

    // Layer 2: 3 overlapping continuous sweeping S-curve aurora draperies
    const ribbons = [
      {
        x0: 0.02, x1: 0.98, yStart: 0.62, yEnd: 0.24,
        waveAmp: 0.075, freq1: 4.1, freq2: 7.3, speed: 0.14, swayAmp: 12,
        heightBase: 0.36, heightVar: 0.12, shift: 0.4, alpha: 0.52
      },
      {
        x0: 0.04, x1: 0.96, yStart: 0.56, yEnd: 0.32,
        waveAmp: 0.085, freq1: 5.2, freq2: 9.1, speed: 0.19, swayAmp: 14,
        heightBase: 0.31, heightVar: 0.11, shift: 2.1, alpha: 0.82
      },
      {
        x0: 0.18, x1: 0.88, yStart: 0.66, yEnd: 0.46,
        waveAmp: 0.065, freq1: 4.8, freq2: 8.4, speed: 0.23, swayAmp: 10,
        heightBase: 0.25, heightVar: 0.09, shift: 4.3, alpha: 0.68
      }
    ];

    const N = 52;
    for (const r of ribbons) {
      const bx = new Float32Array(N);
      const by = new Float32Array(N);
      const tx = new Float32Array(N);
      const ty = new Float32Array(N);
      let minTop = h;
      let maxBot = 0;

      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const wave =
          Math.sin(u * r.freq1 + tSec * r.speed + r.shift) * 0.68 +
          Math.sin(u * r.freq2 - tSec * r.speed * 1.35 + r.shift * 1.4) * 0.32;
        const dx = Math.sin(u * 4.5 + tSec * 0.18 + r.shift) * r.swayAmp;
        const baseX = (r.x0 + (r.x1 - r.x0) * u) * w + dx;
        const baseY = (r.yStart + (r.yEnd - r.yStart) * u + wave * r.waveAmp) * h;

        const env = Math.sin(u * Math.PI);
        const rayH =
          h *
          (r.heightBase +
            r.heightVar * Math.sin(u * 6.4 - tSec * 0.24 + r.shift)) *
          (0.45 + 0.55 * env);
        // Perspective tilt toward magnetic zenith near upper center
        const tiltX = (0.5 - u) * h * 0.14;

        bx[i] = baseX;
        by[i] = baseY;
        tx[i] = baseX + tiltX;
        ty[i] = Math.max(2, baseY - rayH);

        if (ty[i] < minTop) minTop = ty[i];
        if (by[i] > maxBot) maxBot = by[i];
      }

      const rAlpha = strength * r.alpha;

      // 2a. Continuous silky body polygon (vertical oxygen/nitrogen emission gradient)
      g.save();
      g.filter = 'blur(8px)';
      g.globalCompositeOperation = 'source-over';
      g.beginPath();
      g.moveTo(bx[0], by[0]);
      for (let i = 1; i < N; i++) {
        const mx = (bx[i - 1] + bx[i]) * 0.5;
        const my = (by[i - 1] + by[i]) * 0.5;
        g.quadraticCurveTo(bx[i - 1], by[i - 1], mx, my);
      }
      g.lineTo(bx[N - 1], by[N - 1]);
      for (let i = N - 1; i >= 0; i--) {
        g.lineTo(tx[i], ty[i]);
      }
      g.closePath();

      const bodyGrad = g.createLinearGradient(0, minTop, 0, Math.max(minTop + 8, maxBot));
      bodyGrad.addColorStop(0.0, 'rgba(182, 78, 255, 0)');
      bodyGrad.addColorStop(0.22, `rgba(168, 82, 248, ${(0.24 * rAlpha).toFixed(3)})`);
      bodyGrad.addColorStop(0.52, `rgba(42, 212, 192, ${(0.44 * rAlpha).toFixed(3)})`);
      bodyGrad.addColorStop(0.82, `rgba(66, 245, 162, ${(0.68 * rAlpha).toFixed(3)})`);
      bodyGrad.addColorStop(0.94, `rgba(128, 255, 192, ${(0.52 * rAlpha).toFixed(3)})`);
      bodyGrad.addColorStop(1.0, 'rgba(66, 245, 162, 0)');
      g.fillStyle = bodyGrad;
      g.fill();
      g.restore();

      // 2b. Soft field-aligned silk pleats (irregularly spaced, heavily feathered strokes)
      g.save();
      g.filter = 'blur(4.5px)';
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      const pleatCount = 22;
      for (let p = 0; p < pleatCount; p++) {
        const jitter = ((Math.sin((p + 1) * 7.13 + r.shift) * 0.5 + 0.5) - 0.5) * 0.025;
        const u = clamp(0.06 + (p / (pleatCount - 1)) * 0.88 + jitter, 0.04, 0.96);
        const fIdx = u * (N - 1);
        const i0 = Math.min(N - 2, Math.floor(fIdx));
        const frac = fIdx - i0;

        const px0 = bx[i0] + (bx[i0 + 1] - bx[i0]) * frac;
        const py0 = by[i0] + (by[i0 + 1] - by[i0]) * frac;
        const px1 = tx[i0] + (tx[i0 + 1] - tx[i0]) * frac;
        const py1 = ty[i0] + (ty[i0 + 1] - ty[i0]) * frac;

        const shimmer = 0.5 + 0.5 * Math.sin(u * 11.4 + tSec * 0.65 + r.shift * 2.1);
        const env = Math.sin(u * Math.PI);
        const pAlpha = rAlpha * env * shimmer * 0.24;
        if (pAlpha <= 0.008) continue;

        const pGrad = g.createLinearGradient(px1, py1, px0, py0);
        pGrad.addColorStop(0.0, 'rgba(168, 82, 248, 0)');
        pGrad.addColorStop(0.32, `rgba(92, 188, 224, ${(pAlpha * 0.55).toFixed(3)})`);
        pGrad.addColorStop(0.76, `rgba(88, 248, 178, ${pAlpha.toFixed(3)})`);
        pGrad.addColorStop(1.0, 'rgba(88, 248, 178, 0)');

        g.strokeStyle = pGrad;
        g.lineWidth = 6 + (p % 4) * 2.4;
        g.beginPath();
        g.moveTo(px0, py0);
        g.lineTo(px1, py1);
        g.stroke();
      }
      g.restore();

      // 2c. Iconic luminous mint-emerald lower border edge
      g.save();
      g.filter = 'blur(3.5px)';
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      g.lineWidth = 3.2;
      const edgeGrad = g.createLinearGradient(bx[0], 0, bx[N - 1], 0);
      edgeGrad.addColorStop(0.0, 'rgba(125, 255, 188, 0)');
      edgeGrad.addColorStop(0.22, `rgba(125, 255, 188, ${(0.42 * rAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(0.55, `rgba(148, 255, 202, ${(0.58 * rAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(0.82, `rgba(110, 248, 184, ${(0.36 * rAlpha).toFixed(3)})`);
      edgeGrad.addColorStop(1.0, 'rgba(125, 255, 188, 0)');
      g.strokeStyle = edgeGrad;
      g.beginPath();
      g.moveTo(bx[0], by[0]);
      for (let i = 1; i < N; i++) {
        const mx = (bx[i - 1] + bx[i]) * 0.5;
        const my = (by[i - 1] + by[i]) * 0.5;
        g.quadraticCurveTo(bx[i - 1], by[i - 1], mx, my);
      }
      g.lineTo(bx[N - 1], by[N - 1]);
      g.stroke();
      g.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = clamp(0.88 * strength, 0, 0.92);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.auroraCanvas, 0, 0, cw, ch);
    ctx.restore();
  }

  drawPlanets(planets, visAlpha, showLabels) {
    if (!Array.isArray(planets) || !planets.length || visAlpha <= 0.04) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;

    for (const p of planets) {
      const px = p.x * cw;
      const py = p.y * ch;
      if (py > ch * 0.87) continue;
      const ext = clamp((p.alt - 0.5) / 10, 0.15, 1);
      const a = Math.min(0.96, visAlpha * ext * (p.mag < 0 ? 1.15 : 0.92));
      const r = clamp(2.5 - p.mag * 0.35, 1.8, 3.6);

      const glow = ctx.createRadialGradient(px, py, 0, px, py, r * 3.2);
      glow.addColorStop(0, rgb(p.color, a * 0.48));
      glow.addColorStop(1, rgb(p.color, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(px, py, r * 3.2, 0, Math.PI * 2);
      ctx.fill();

      if (p.hasRings) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.36);
        ctx.strokeStyle = rgb(p.color, a * 0.75);
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 2.4, r * 0.82, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = rgb(p.color, a);
      ctx.fill();

      if (showLabels && ext > 0.22) {
        ctx.save();
        ctx.font = '10px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = `rgba(255, 232, 182, ${Math.min(0.75, a * 0.68)})`;
        ctx.fillText(p.name, px + 8, py - 5);
        ctx.restore();
      }
    }
  }

  drawRealStarField(skyField, starVis, showConstellations, tSec, horizonY = 0.88, limitingMag = 5.5) {
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    const yCap = Math.min(0.98, Math.max(0.72, horizonY));

    if (Array.isArray(skyField.deepStars) && skyField.deepStars.length) {
      const ds = skyField.deepStars;
      const maxFade = Math.max(2.6, limitingMag);
      for (let i = 0; i < ds.length; i++) {
        const st = ds[i];
        const sx = st[0] * cw;
        const sy = st[1] * ch;
        if (sy > ch * yCap) continue;
        const mag = st[2];
        if (mag > maxFade) continue;
        const margin = clamp((maxFade - mag) * 0.9 + 0.18, 0.12, 1);
        let twMul = 1;
        if (i % 7 === 0 && mag < 4.9) {
          const w1 = 0.5 + 0.5 * Math.sin(tSec * (0.38 + (i % 11) * 0.07) + i * 2.13);
          const pulse = Math.pow(w1, 8);
          const altBoost = clamp((sy / (ch * yCap) - 0.35) * 1.4, 0.25, 1.0);
          twMul = 0.92 + pulse * 0.45 * altBoost;
        }
        const a = clamp(starVis * margin * (mag < 4.2 ? 0.84 : 0.62) * twMul, 0.04, 0.94);
        const sz = mag < 3.6 ? 1.85 : mag < 4.7 ? 1.4 : 1.05;
        ctx.fillStyle = `${BV_PALETTE_PREFIX[st[3] ?? 2]}${a.toFixed(2)})`;
        ctx.fillRect(sx - sz * 0.5, sy - sz * 0.5, sz, sz);
      }
    }

    if (showConstellations && Array.isArray(skyField.lines) && skyField.lines.length && starVis > 0.14) {
      ctx.save();
      ctx.strokeStyle = `rgba(176, 210, 255, ${Math.min(0.2, starVis * 0.17)})`;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of skyField.lines) {
        if (y1 > yCap && y2 > yCap) continue;
        ctx.moveTo(x1 * cw, y1 * ch);
        ctx.lineTo(x2 * cw, y2 * ch);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const s of skyField.stars) {
      const sx = s.x * cw;
      const sy = s.y * ch;
      if (sy > ch * (yCap + 0.01)) continue;

      const ext = clamp((s.alt - 0.5) / 12, 0.1, 1);
      const gate = Math.pow(0.5 + 0.5 * Math.sin(tSec * (0.28 + (s.phase % 0.35)) + s.phase), 6);
      const shimmer = gate * Math.sin(tSec * 2.6 + s.phase * 1.9) * (0.14 + (1 - ext) * 0.26);
      const tw = clamp(0.94 + shimmer, 0.52, 1.12);
      const alpha = starVis * ext * tw;
      if (alpha <= 0.02) continue;

      if (s.mag <= 0.9) {
        const size = clamp(6.6 - s.mag * 1.35, 4.3, 8.6);
        this.drawFourPointStar(sx, sy, size * (0.9 + 0.14 * tw), s.color, Math.min(0.95, alpha));
      } else if (s.mag <= 2.3) {
        const r = clamp(2.15 - (s.mag - 0.9) * 0.5, 1.3, 2.2);
        const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 2.8);
        halo.addColorStop(0, rgb(s.color, Math.min(0.92, alpha) * 0.34));
        halo.addColorStop(1, rgb(s.color, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sx, sy, r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = rgb(s.color, Math.min(0.94, alpha));
        ctx.fill();
      } else {
        const r = clamp(1.3 - (s.mag - 2.3) * 0.28, 0.55, 1.3);
        const dim = clamp(0.92 - (s.mag - 2.3) * 0.22, 0.28, 0.88);
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fillStyle = rgb(s.color, alpha * dim);
        ctx.fill();
      }

      if (showConstellations && s.name && (s.mag <= 1.25 || s.id === 'umi_polaris') && ext > 0.25) {
        ctx.save();
        ctx.font = '10px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = `rgba(218, 234, 255, ${starVis * ext * 0.52})`;
        ctx.fillText(s.name, sx + 8, sy - 5);
        ctx.restore();
      }
    }
  }

  getActiveSatellites(astro, atm, tSec) {
    const lang = astro.lang === 'en' ? 'en' : astro.lang === 'ja' ? 'ja' : 'zh';
    if (atm.effectOverride === 'space_station') {
      const p1 = (tSec * 0.022) % 1;
      const p2 = ((tSec * 0.017) + 0.52) % 1;
      const arc = (p, x0, x1, y0, y1, lift) => {
        const x = x0 + (x1 - x0) * p;
        const y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * lift;
        const fade = Math.sin(p * Math.PI);
        return { x, y, fade };
      };
      const a1 = arc(p1, 0.14, 0.86, 0.52, 0.18, 0.12);
      const a2 = arc(p2, 0.78, 0.22, 0.62, 0.26, 0.08);
      return [
        {
          id: 'css',
          name: lang === 'en' ? 'Tiangong (CSS)' : lang === 'ja' ? '中国宇宙ステーション 天宮' : '中国天宫空间站',
          x: a1.x, y: a1.y, vx: 0.022 * 0.72, vy: -0.022 * 0.34,
          alt: 46, mag: -1.6, alpha: a1.fade
        },
        {
          id: 'iss',
          name: lang === 'en' ? 'ISS (Zarya)' : lang === 'ja' ? '国際宇宙ステーション ISS' : '国际空间站 ISS',
          x: a2.x, y: a2.y, vx: -0.017 * 0.56, vy: -0.017 * 0.36,
          alt: 34, mag: -2.2, alpha: a2.fade
        }
      ];
    }

    const list = this.state.satellites?.visible;
    if (!Array.isArray(list) || !list.length) return [];
    const elapsed = clamp((performance.now() - (this.state.satUpdatedAt || performance.now())) / 1000, 0, 90);
    return list.map((s) => ({
      ...s,
      x: s.x + (s.vx || 0) * elapsed,
      y: s.y + (s.vy || 0) * elapsed,
      alpha: 0.95
    })).filter((s) => s.x >= -0.04 && s.x <= 1.04 && s.y >= -0.04 && s.y <= 0.88);
  }

  drawSatellites(sats, starVis, tSec = 0) {
    if (!sats.length || starVis <= 0.18) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    for (const s of sats) {
      const sx = s.x * cw;
      const sy = s.y * ch;
      const a = clamp(starVis * (s.alpha ?? 1) * 0.95, 0, 0.98);
      if (a <= 0.04) continue;
      const vxPx = (s.vx || 0) * cw;
      const vyPx = (s.vy || 0) * ch;
      const vLen = Math.hypot(vxPx, vyPx) || 1;
      const ux = vxPx / vLen;
      const uy = vyPx / vLen;
      const angle = Math.atan2(uy, ux);
      const glint = 0.84 + 0.16 * Math.sin(tSec * 2.4 + sx * 0.02);
      const tx = sx - ux * 36;
      const ty = sy - uy * 36;

      // Subtle orbital light trail
      const tGrad = ctx.createLinearGradient(tx, ty, sx, sy);
      tGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
      tGrad.addColorStop(1, `rgba(216, 242, 255, ${(a * 0.34).toFixed(3)})`);
      ctx.strokeStyle = tGrad;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(sx, sy);
      ctx.stroke();

      // Sunlit station halo
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, 13);
      glow.addColorStop(0, `rgba(255, 252, 232, ${(a * 0.55 * glint).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(176, 224, 255, ${(a * 0.22 * glint).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(176, 224, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, 13, 0, Math.PI * 2);
      ctx.fill();

      // Miniature sunlit spacecraft silhouette rotated along orbit vector
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(angle);
      const panelCol = `rgba(176, 218, 255, ${(a * 0.9).toFixed(3)})`;
      const wingHighlight = `rgba(255, 236, 188, ${(a * 0.72 * glint).toFixed(3)})`;
      const coreCol = `rgba(255, 254, 248, ${a.toFixed(3)})`;

      if (s.id === 'iss') {
        // Integrated truss + 4 paired double-wing solar arrays + central hub
        ctx.strokeStyle = coreCol;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();

        ctx.fillStyle = panelCol;
        ctx.strokeStyle = wingHighlight;
        ctx.lineWidth = 0.65;
        for (const px of [-8.2, -5.0, 5.0, 8.2]) {
          ctx.fillRect(px - 1.05, -6.5, 2.1, 4.8);
          ctx.strokeRect(px - 1.05, -6.5, 2.1, 4.8);
          ctx.fillRect(px - 1.05, 1.7, 2.1, 4.8);
          ctx.strokeRect(px - 1.05, 1.7, 2.1, 4.8);
        }
        ctx.fillStyle = coreCol;
        ctx.fillRect(-1.8, -2.6, 3.6, 5.2);
      } else if (s.id === 'css') {
        // Tiangong (CSS) T-shaped core + Wentian/Mengtian modules + twin solar wing pairs
        ctx.fillStyle = coreCol;
        ctx.fillRect(-5.2, -1.0, 10.4, 2.0);
        ctx.fillRect(-1.2, -5.0, 2.4, 10.0);

        ctx.fillStyle = panelCol;
        ctx.strokeStyle = wingHighlight;
        ctx.lineWidth = 0.65;
        for (const py of [-4.6, 2.6]) {
          ctx.fillRect(-7.2, py, 3.4, 2.0);
          ctx.strokeRect(-7.2, py, 3.4, 2.0);
          ctx.fillRect(3.8, py, 3.4, 2.0);
          ctx.strokeRect(3.8, py, 3.4, 2.0);
        }
        ctx.fillStyle = panelCol;
        ctx.fillRect(4.8, -4.4, 2.2, 8.8);
      } else {
        // Hubble / generic spacecraft: cylindrical body + twin opposing solar wings
        ctx.fillStyle = panelCol;
        ctx.strokeStyle = wingHighlight;
        ctx.lineWidth = 0.6;
        ctx.fillRect(-1.2, -6.2, 2.4, 4.4);
        ctx.fillRect(-1.2, 1.8, 2.4, 4.4);
        ctx.fillStyle = coreCol;
        ctx.fillRect(-4.0, -1.3, 8.0, 2.6);
      }
      ctx.restore();

      if (this.state.astronomy.showConstellations || this.getAtmosphere().effectOverride === 'space_station') {
        ctx.save();
        ctx.font = '10px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = `rgba(186, 230, 253, ${(a * 0.78).toFixed(3)})`;
        ctx.fillText(s.name, sx + 12, sy - 7);
        ctx.restore();
      }
    }
  }

  getActiveComets(astro, atm, tSec = 0) {
    const lang = astro.lang === 'en' ? 'en' : astro.lang === 'ja' ? 'ja' : 'zh';
    if (atm.effectOverride === 'comet') {
      // Positioned in open upper-middle stage with slow orbital drift & sweeping anti-solar tail
      const cx = 0.74 - Math.sin(tSec * 0.035) * 0.015;
      const cy = 0.50 + Math.cos(tSec * 0.035) * 0.008;
      const dx = -0.82;
      const dy = -0.57;
      const len = Math.hypot(dx, dy) || 1;
      return [{
        id: 'sim_comet',
        name: lang === 'en' ? 'Great Comet' : lang === 'ja' ? '大彗星' : '大彗星',
        mag: -0.6,
        x: cx,
        y: cy,
        alt: 44,
        tailDx: dx / len,
        tailDy: dy / len,
        sim: true
      }];
    }
    const list = this.state.comets?.visible;
    if (!Array.isArray(list)) return [];
    return list.filter((c) => Number(c.mag) <= 8.5);
  }

  drawComets(comets, starVis, tSec = 0) {
    if (!comets.length || starVis <= 0.16) return;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;
    const scaleBase = Math.min(cw, ch);

    for (const c of comets) {
      const cx = c.x * cw;
      const cy = c.y * ch;
      const alpha = clamp(starVis * (c.sim ? 0.96 : clamp(1.15 - c.mag * 0.1, 0.22, 0.92)), 0, 0.98);
      const tailLen = scaleBase * (c.sim ? 0.34 : clamp(0.26 - c.mag * 0.02, 0.08, 0.24));
      const ux = c.tailDx;
      const uy = c.tailDy;
      const px = -uy;
      const py = ux;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // 1. Broad curved champagne-gold Dust Tail (syndyne multi-ribbon fan)
      const curveSign = ux >= 0 ? -1 : 1;
      for (let r = 0; r < 5; r++) {
        const f = r / 4;
        const spread = 0.12 + f * 0.28;
        const rLen = tailLen * (0.94 - f * 0.12);
        const ex = cx + (ux * (1 - spread * 0.22) + px * curveSign * spread) * rLen;
        const ey = cy + (uy * (1 - spread * 0.22) + py * curveSign * spread) * rLen;
        const mx = (cx + ex) * 0.5 + px * curveSign * (tailLen * (0.04 + f * 0.05));
        const my = (cy + ey) * 0.5 + py * curveSign * (tailLen * (0.04 + f * 0.05));
        const dGrad = ctx.createLinearGradient(cx, cy, ex, ey);
        const ribAlpha = alpha * (0.20 - f * 0.028);
        dGrad.addColorStop(0, `rgba(255, 246, 224, ${ribAlpha.toFixed(3)})`);
        dGrad.addColorStop(0.45, `rgba(255, 226, 178, ${(ribAlpha * 0.48).toFixed(3)})`);
        dGrad.addColorStop(1, 'rgba(255, 212, 152, 0)');
        ctx.fillStyle = dGrad;
        const halfEnd = 10 + f * 18;
        ctx.beginPath();
        ctx.moveTo(cx + px * 3, cy + py * 3);
        ctx.quadraticCurveTo(mx + px * (halfEnd * 0.55), my + py * (halfEnd * 0.55), ex + px * halfEnd, ey + py * halfEnd);
        ctx.lineTo(ex - px * (halfEnd * 0.45), ey - py * (halfEnd * 0.45));
        ctx.quadraticCurveTo(mx - px * 4, my - py * 4, cx - px * 3, cy - py * 3);
        ctx.closePath();
        ctx.fill();
      }

      // 2. Electric-blue multi-filament Ion Tail with living solar-wind plasma ripples
      const ionEx = cx + ux * (tailLen * 1.08);
      const ionEy = cy + uy * (tailLen * 1.08);
      for (let s = 0; s < 4; s++) {
        const latOff = (s - 1.5) * 3.2;
        const iGrad = ctx.createLinearGradient(cx, cy, ionEx, ionEy);
        const sAlpha = alpha * (0.42 - Math.abs(s - 1.5) * 0.08);
        iGrad.addColorStop(0, `rgba(155, 232, 255, ${sAlpha.toFixed(3)})`);
        iGrad.addColorStop(0.5, `rgba(105, 195, 255, ${(sAlpha * 0.45).toFixed(3)})`);
        iGrad.addColorStop(1, 'rgba(95, 175, 255, 0)');
        ctx.strokeStyle = iGrad;
        ctx.lineWidth = s === 1 || s === 2 ? 2.4 : 1.4;
        ctx.beginPath();
        const segs = 10;
        for (let k = 0; k <= segs; k++) {
          const p = k / segs;
          const wave = Math.sin(tSec * 2.5 - p * 6.5 + s * 1.4) * p * 5.2;
          const sx = cx + ux * (tailLen * 1.08 * p) + px * (latOff * (0.5 + p * 1.6) + wave);
          const sy = cy + uy * (tailLen * 1.08 * p) + py * (latOff * (0.5 + p * 1.6) + wave);
          if (k === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      // 3. Subtle sunward anti-tail spike
      const antiLen = tailLen * 0.14;
      const aGrad = ctx.createLinearGradient(cx, cy, cx - ux * antiLen, cy - uy * antiLen);
      aGrad.addColorStop(0, `rgba(255, 244, 218, ${(alpha * 0.45).toFixed(3)})`);
      aGrad.addColorStop(1, 'rgba(255, 244, 218, 0)');
      ctx.strokeStyle = aGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - ux * antiLen, cy - uy * antiLen);
      ctx.stroke();

      // 4. Multi-layer emerald-cyan C2 Coma + bright nucleus & diffraction spike
      const comaOuter = ctx.createRadialGradient(cx, cy, 0, cx, cy, 28);
      comaOuter.addColorStop(0, `rgba(255, 255, 248, ${(alpha * 0.98).toFixed(3)})`);
      comaOuter.addColorStop(0.2, `rgba(175, 252, 232, ${(alpha * 0.65).toFixed(3)})`);
      comaOuter.addColorStop(0.55, `rgba(72, 206, 204, ${(alpha * 0.22).toFixed(3)})`);
      comaOuter.addColorStop(1, 'rgba(72, 206, 204, 0)');
      ctx.fillStyle = comaOuter;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      this.drawFourPointStar(cx, cy, 5.2, [255, 252, 238], alpha * 0.92);
    }
  }

  hitTestSky(normX, normY) {
    const thresh = 0.028;
    let best = null;
    let bestD = thresh;
    for (const item of this.hitCache) {
      const d = Math.hypot(item.x - normX, item.y - normY);
      if (d < bestD) {
        bestD = d;
        best = item;
      }
    }
    return best;
  }

  spawnMeteor(astro, atm) {
    const ms = astro.meteorShower;
    const isShowerSim = atm.effectOverride === 'meteor_shower';
    const isFireball = Math.random() < (isShowerSim ? 0.16 : 0.06);
    const hasRadiant =
      ms &&
      (ms.active || isShowerSim) &&
      ms.radiantInFront &&
      Number(ms.radiantAlt) > -6 &&
      Math.random() < 0.82;

    if (hasRadiant) {
      const rx = clamp(Number(ms.radiantX ?? 0.5), -0.15, 1.15);
      const ry = clamp(Number(ms.radiantY ?? 0.25), -0.15, 0.78);
      // Prefer angles fanning upward/sideways/downward inside sky region
      let theta = Math.random() * Math.PI * 2;
      if (Math.sin(theta) > 0.65 && ry > 0.48) {
        theta = -Math.abs(theta);
      }
      const dist = 0.08 + Math.random() * 0.28;
      const x = rx + Math.cos(theta) * dist;
      const y = ry + Math.sin(theta) * dist * 0.85;
      const speedMul = clamp(0.42 + dist * 1.4, 0.45, 1.05) * (isFireball ? 1.18 : 1);
      const speedK = clamp(Number(ms.speedKmS ?? 45) / 50, 0.7, 1.35);
      const color = isFireball
        ? (Math.random() < 0.5 ? [140, 255, 195] : [255, 224, 150])
        : (Array.isArray(ms.color) ? ms.color : [235, 245, 255]);

      return {
        x,
        y,
        vx: Math.cos(theta) * 0.52 * speedMul * speedK,
        vy: Math.sin(theta) * 0.42 * speedMul * speedK,
        life: 0,
        maxLife: isFireball ? 0.92 : 0.5 + Math.random() * 0.28,
        isFireball,
        color
      };
    }

    const dirX = (Math.random() < 0.5 ? 1 : -1) * (0.38 + Math.random() * 0.28);
    return {
      x: 0.15 + Math.random() * 0.7,
      y: 0.05 + Math.random() * 0.25,
      vx: dirX,
      vy: 0.18 + Math.random() * 0.16,
      life: 0,
      maxLife: isFireball ? 0.9 : 0.55 + Math.random() * 0.25,
      isFireball,
      color: isFireball ? [168, 255, 206] : [235, 245, 255]
    };
  }

  render(now) {
    if (this.hidden) {
      this.rafId = 0;
      return;
    }
    const minInterval = this.state.ecoMode ? 50 : this.unfocused ? 66 : 0;
    if (minInterval && now - this.lastDraw < minInterval) {
      this.rafId = requestAnimationFrame((ts) => this.render(ts));
      return;
    }
    this.lastDraw = now;

    const liveDpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
    const expectedW = Math.max(1, Math.floor(this.cw * liveDpr));
    const expectedH = Math.max(1, Math.floor(this.ch * liveDpr));
    if (liveDpr !== this.dpr || this.canvas.width !== expectedW || this.canvas.height !== expectedH) {
      this.resize();
    }
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const dt = Math.min(0.06, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const tSec = now / 1000;
    const ctx = this.ctx;
    const cw = this.cw;
    const ch = this.ch;

    const atm = this.getAtmosphere();
    const sky = this.getSkySample(atm);
    const astro = this.state.astronomy;
    const cat = atm.cat;
    const pitchShift = ((Number(astro.pitchDeg) || 32) - 32) / 53;
    const headingFrac = ((((Number(astro.headingDeg ?? 180) - 180) % 360) + 360) % 360) / 360;
    const horizonBaseShift = pitchShift * 0.36;
    const horizonCap = clamp(0.88 + horizonBaseShift * 0.85, 0.72, 0.98);
    const cloudYShiftPx = pitchShift * 0.2 * ch;
    const lang = astro.lang === 'en' ? 'en' : astro.lang === 'ja' ? 'ja' : 'zh';
    this.hitCache = [];

    // 1. 5-stop atmospheric gradient
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, rgb(sky.stops[0]));
    grad.addColorStop(0.28, rgb(sky.stops[1]));
    grad.addColorStop(0.56, rgb(sky.stops[2]));
    grad.addColorStop(0.8, rgb(sky.stops[3]));
    grad.addColorStop(1, rgb(sky.stops[4]));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Horizon glow band
    if (sky.horizonGlow > 0.03) {
      const gx = cw * clamp(astro.sunHorizonX ?? astro.sunX ?? 0.65, 0.04, 0.96);
      const glowScale = astro.horizonGlowScale ?? 1;
      const hg = ctx.createRadialGradient(gx, ch * 0.88, 12, gx, ch * 0.88, cw * 0.65);
      hg.addColorStop(0, rgb(sky.glowColor, sky.horizonGlow * 0.55 * glowScale));
      hg.addColorStop(0.5, rgb(sky.glowColor, sky.horizonGlow * 0.2 * glowScale));
      hg.addColorStop(1, rgb(sky.glowColor, 0));
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 1b. Subtle Moonless Clear-Night Milky Way (spherical projection or offscreen fallback)
    if (atm.milkyWayIntensity > 0.03) {
      if (astro.skyField?.milkyWay?.length > 1) {
        this.drawProjectedMilkyWay(astro.skyField.milkyWay, atm.milkyWayIntensity);
      } else if (this.milkyWayCanvas) {
        ctx.save();
        ctx.globalAlpha = atm.milkyWayIntensity * 0.36;
        ctx.drawImage(this.milkyWayCanvas, 0, 0, cw, ch);
        ctx.restore();
      }
    }

    // 1c. NOAA / simulated Polar Aurora curtains
    if (atm.auroraIntensity > 0.03) {
      this.drawAurora(atm.auroraIntensity, astro, atm, tSec);
    }

    // Forked lightning trigger (restrained ambient lift <= 0.08)
    if (atm.thunderActive) {
      this.nextLightningIn -= dt;
      if (this.nextLightningIn <= 0) {
        const ox = (0.18 + Math.random() * 0.64) * cw;
        const oy = (0.24 + Math.random() * 0.16) * ch;
        const tx = ox + (Math.random() - 0.5) * cw * 0.14;
        const ty = (0.8 + Math.random() * 0.08) * ch;
        this.lightningBolt = this.buildLightningBolt(ox, oy, tx, ty);
        this.lightningAlpha = 0.88;
        this.nextLightningIn = 3.5 + Math.random() * 4.5;
      }
      if (this.lightningAlpha > 0.01) {
        ctx.fillStyle = `rgba(210, 226, 255, ${Math.min(0.08, this.lightningAlpha * 0.09)})`;
        ctx.fillRect(0, 0, cw, ch);
        this.lightningAlpha *= Math.pow(0.012, dt);
      } else {
        this.lightningBolt = null;
      }
    } else {
      this.lightningAlpha = 0;
      this.lightningBolt = null;
    }

    // 2. Stars, Satellites, Comets & occasional shooting star
    const activeSats = this.getActiveSatellites(astro, atm, tSec);
    const activeComets = this.getActiveComets(astro, atm, tSec);
    if (sky.starVis > 0.03) {
      if (astro.skyField?.stars?.length) {
        this.drawRealStarField(
          astro.skyField,
          sky.starVis,
          Boolean(astro.showConstellations),
          tSec,
          horizonCap,
          Number(astro.limitingMag ?? 5.25)
        );
        for (const s of astro.skyField.stars) {
          if (s.name && s.y <= horizonCap) {
            this.hitCache.push({
              kind: 'star',
              name: s.name,
              subtitle: s.con || '',
              mag: s.mag,
              alt: Math.round(s.alt),
              x: s.x,
              y: s.y
            });
          }
        }
      } else {
        for (const s of this.fineStars) {
          const tw = 0.45 + 0.55 * Math.sin(tSec * s.speed + s.phase);
          ctx.beginPath();
          ctx.arc(s.x * cw, s.y * ch, s.r, 0, Math.PI * 2);
          ctx.fillStyle = rgb(s.tint, sky.starVis * tw * 0.85);
          ctx.fill();
        }
        for (const hs of this.heroStars) {
          const tw = 0.55 + 0.45 * Math.sin(tSec * hs.speed + hs.phase);
          this.drawFourPointStar(
            hs.x * cw,
            hs.y * ch,
            hs.size * (0.85 + 0.2 * tw),
            hs.tint,
            sky.starVis * tw * 0.92
          );
        }
      }

      if (activeSats.length) {
        this.drawSatellites(activeSats, sky.starVis, tSec);
        for (const st of activeSats) {
          this.hitCache.unshift({
            kind: 'sat',
            name: st.name,
            subtitle: '',
            mag: st.mag,
            alt: Math.round(st.alt),
            x: st.x,
            y: st.y
          });
        }
      }

      if (activeComets.length) {
        this.drawComets(activeComets, sky.starVis, tSec);
        for (const cm of activeComets) {
          this.hitCache.unshift({
            kind: 'comet',
            name: cm.name,
            subtitle: '',
            mag: cm.mag,
            alt: Math.round(cm.alt),
            x: cm.x,
            y: cm.y
          });
        }
      }

      const ms = astro.meteorShower;
      const isShowerSim = atm.effectOverride === 'meteor_shower';
      const meteorRateMul = isShowerSim
        ? 6.5
        : atm.effectOverride === 'milkyway'
          ? 3.4
          : Math.max(1, Number(ms?.rateMultiplier || 1));

      if ((cat === 'clear' || atm.effectOverride === 'milkyway' || isShowerSim) && sky.starVis > 0.42) {
        this.nextMeteorIn -= dt;
        if (this.nextMeteorIn <= 0 && this.meteors.length < 5) {
          this.meteors.push(this.spawnMeteor(astro, atm));
          this.nextMeteorIn = (4.2 + Math.random() * 5.2) / meteorRateMul;
        }
      }

      if (this.meteors.length) {
        const nextPool = [];
        for (const m of this.meteors) {
          m.life += dt;
          const p = m.life / m.maxLife;
          if (p >= 1) continue;
          nextPool.push(m);

          const mx = (m.x + m.vx * m.life) * cw;
          const my = (m.y + m.vy * m.life) * ch;
          const tailSec = m.isFireball ? 0.15 : 0.11;
          const tailX = mx - m.vx * cw * tailSec;
          const tailY = my - m.vy * ch * tailSec;
          const mAlpha = Math.sin(p * Math.PI) * sky.starVis * (m.isFireball ? 0.96 : 0.85);
          const mGrad = ctx.createLinearGradient(tailX, tailY, mx, my);
          mGrad.addColorStop(0, 'rgba(255,255,255,0)');
          mGrad.addColorStop(0.65, rgb(m.color, mAlpha * 0.45));
          mGrad.addColorStop(1, rgb(m.color, mAlpha));
          ctx.strokeStyle = mGrad;
          ctx.lineWidth = m.isFireball ? 2.6 : 1.55;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailX, tailY);
          ctx.lineTo(mx, my);
          ctx.stroke();

          if (m.isFireball) {
            const hGlow = ctx.createRadialGradient(mx, my, 0, mx, my, 10);
            hGlow.addColorStop(0, `rgba(255,255,255,${mAlpha * 0.95})`);
            hGlow.addColorStop(0.4, rgb(m.color, mAlpha * 0.45));
            hGlow.addColorStop(1, rgb(m.color, 0));
            ctx.fillStyle = hGlow;
            ctx.beginPath();
            ctx.arc(mx, my, 10, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        this.meteors = nextPool;
      }

      if (
        astro.showConstellations &&
        ms &&
        (ms.active || isShowerSim) &&
        ms.radiantInFront &&
        ms.radiantAlt > 2 &&
        ms.radiantX >= 0.02 &&
        ms.radiantX <= 0.98 &&
        ms.radiantY >= 0.02 &&
        ms.radiantY <= 0.82
      ) {
        const rx = ms.radiantX * cw;
        const ry = ms.radiantY * ch;
        const rA = sky.starVis * 0.45;
        ctx.save();
        ctx.strokeStyle = `rgba(186, 230, 253, ${rA})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(rx - 6, ry);
        ctx.lineTo(rx - 2, ry);
        ctx.moveTo(rx + 2, ry);
        ctx.lineTo(rx + 6, ry);
        ctx.moveTo(rx, ry - 6);
        ctx.lineTo(rx, ry - 2);
        ctx.moveTo(rx, ry + 2);
        ctx.lineTo(rx, ry + 6);
        ctx.stroke();
        ctx.font = '10px -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillStyle = `rgba(186, 230, 253, ${rA * 1.1})`;
        const cleanShowerName = String(ms.name || '').replace(/流星雨|流星群/, '').trim();
        const radiantText =
          lang === 'en' ? `${cleanShowerName} Radiant`
            : lang === 'ja' ? `${cleanShowerName}放射点`
              : `${cleanShowerName}辐射点`;
        ctx.fillText(radiantText, rx + 9, ry - 5);
        ctx.restore();
      }
    }

    // 2b. Bright naked-eye planets (visible slightly earlier in twilight than stars)
    const planetVis = Math.max(
      sky.starVis,
      astro.sunElevDeg < -1.5 && atm.cloudTotal < 0.72 ? clamp((-astro.sunElevDeg - 1.5) / 4.5, 0, 0.55) : 0,
      atm.solarEclipseCoverage > 0.65 ? 0.68 : 0
    );
    if (planetVis > 0.05 && astro.skyField?.planets?.length) {
      this.drawPlanets(astro.skyField.planets, planetVis, Boolean(astro.showConstellations));
      for (const pl of astro.skyField.planets) {
        if (pl.y <= horizonCap) {
          this.hitCache.unshift({
            kind: 'planet',
            name: pl.name,
            subtitle: '',
            mag: pl.mag,
            alt: Math.round(pl.alt),
            x: pl.x,
            y: pl.y
          });
        }
      }
    }

    // 3. Sun along seasonal/latitude spherical projection (+ Solar Eclipse corona & lunar transit)
    if (astro.sunVisible) {
      const sx = astro.sunX * cw;
      const sy = astro.sunY * ch;
      const elevFactor = clamp(astro.sunElevDeg / 65, 0, 1);
      const weatherDim = clamp(1 - atm.cloudTotal * 0.72 - atm.rainIntensity * 0.35, 0.08, 1);
      const eclCov = atm.solarEclipseCoverage;
      const lightDim = weatherDim * (1 - eclCov * 0.72);
      const sunCoreColor = mixColor([255, 168, 76], [255, 250, 224], elevFactor);
      const haloR = Math.min(cw, ch) * (0.28 + (1 - elevFactor) * 0.12);

      const sGrad = ctx.createRadialGradient(sx, sy, 2, sx, sy, haloR);
      sGrad.addColorStop(0, rgb(sunCoreColor, 0.92 * lightDim));
      sGrad.addColorStop(0.18, rgb(sunCoreColor, 0.45 * lightDim));
      sGrad.addColorStop(1, rgb(sunCoreColor, 0));
      ctx.fillStyle = sGrad;
      ctx.fillRect(0, 0, cw, ch);

      const sunR = 12 + (1 - elevFactor) * 3 + (eclCov > 0.1 ? 3 : 0);

      if (eclCov > 0.65) {
        const coronaA = clamp((eclCov - 0.65) / 0.33, 0, 1) * weatherDim;
        const cGrad = ctx.createRadialGradient(sx, sy, sunR * 0.85, sx, sy, sunR * 4.4);
        cGrad.addColorStop(0, `rgba(230, 242, 255, ${0.62 * coronaA})`);
        cGrad.addColorStop(0.32, `rgba(185, 215, 255, ${0.26 * coronaA})`);
        cGrad.addColorStop(1, 'rgba(185, 215, 255, 0)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, sunR * 4.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (weatherDim > 0.15) {
        ctx.beginPath();
        ctx.arc(sx, sy, sunR, 0, Math.PI * 2);
        ctx.fillStyle = rgb(sunCoreColor, 0.95 * weatherDim);
        ctx.fill();
      }

      if (eclCov > 0.05) {
        const offset = (1 - eclCov) * sunR * 2.1;
        const mx = sx - offset * 0.88;
        const my = sy + offset * 0.36;
        ctx.beginPath();
        ctx.arc(mx, my, sunR * 1.03, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(12, 16, 36, ${clamp(0.88 + eclCov * 0.1, 0, 0.98)})`;
        ctx.fill();

        if (eclCov >= 0.85) {
          const beadX = sx + sunR * 0.95;
          const beadY = sy - sunR * 0.32;
          const bead = ctx.createRadialGradient(beadX, beadY, 0, beadX, beadY, sunR * 0.65);
          bead.addColorStop(0, 'rgba(255, 252, 240, 0.92)');
          bead.addColorStop(1, 'rgba(255, 252, 240, 0)');
          ctx.fillStyle = bead;
          ctx.beginPath();
          ctx.arc(beadX, beadY, sunR * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (atm.sunbeamIntensity > 0.02 && eclCov < 0.4) {
        this.drawSunbeams(sx, sy, atm.sunbeamIntensity, tSec);
      }
    } else if (atm.sunbeamIntensity > 0.02) {
      this.drawSunbeams(cw * (astro.sunHorizonX ?? 0.72), ch * 0.22, atm.sunbeamIntensity, tSec);
    }

    // Sun-after-rain Rainbow opposite the sun
    if (atm.rainbowIntensity > 0.02) {
      this.drawRainbow(astro, atm.rainbowIntensity, atm.effectOverride);
    }

    // 4. Moon along spherical horizontal arc (+ Lunar Eclipse / Blood Moon)
    if (astro.moonVisible) {
      const mx = astro.moonX * cw;
      const my = astro.moonY * ch;
      const dayMoonFade = astro.sunElevDeg > 4 ? clamp(1 - (astro.sunElevDeg - 4) / 30, 0.2, 1) : 1;
      const moonVis = clamp(1 - atm.cloudTotal * 0.58 - atm.rainIntensity * 0.4, 0.1, 1) * dayMoonFade;
      const lunCov = atm.lunarEclipseCoverage;

      if (moonVis > 0.05) {
        const haloStrength = astro.sunElevDeg > 4 ? 0.1 : 1;
        if (haloStrength > 0.1) {
          const mGlow = ctx.createRadialGradient(mx, my, 8, mx, my, 80);
          if (lunCov > 0.15) {
            mGlow.addColorStop(0, `rgba(195, 62, 34, ${0.42 * moonVis * lunCov})`);
            mGlow.addColorStop(0.5, `rgba(155, 42, 24, ${0.16 * moonVis * lunCov})`);
            mGlow.addColorStop(1, 'rgba(155, 42, 24, 0)');
          } else {
            mGlow.addColorStop(0, `rgba(216, 232, 255, ${0.32 * moonVis * haloStrength})`);
            mGlow.addColorStop(0.5, `rgba(180, 208, 255, ${0.1 * moonVis * haloStrength})`);
            mGlow.addColorStop(1, 'rgba(180, 208, 255, 0)');
          }
          ctx.fillStyle = mGlow;
          ctx.fillRect(0, 0, cw, ch);
        }

        const mSize = 54;
        ctx.save();
        ctx.globalAlpha = moonVis;
        ctx.drawImage(this.moonCanvas, mx - mSize / 2, my - mSize / 2, mSize, mSize);
        if (lunCov > 0.05) {
          const moonR = mSize * 0.375;
          const umbra = ctx.createRadialGradient(mx - 4, my - 3, moonR * 0.15, mx, my, moonR);
          umbra.addColorStop(0, `rgba(176, 46, 22, ${0.78 * lunCov})`);
          umbra.addColorStop(0.75, `rgba(128, 26, 16, ${0.72 * lunCov})`);
          umbra.addColorStop(1, `rgba(82, 16, 12, ${0.42 * lunCov})`);
          ctx.fillStyle = umbra;
          ctx.beginPath();
          ctx.arc(mx, my, moonR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // 5. Drifting 3-layer volumetric clouds with seamless 360° heading parallax
    const renderCloudLayer = (pool, coverage, maxAlpha, kind, layerScale, panPeriods) => {
      if (coverage <= 0.03) return;
      const activeCount = Math.max(1, Math.round(pool.length * clamp(coverage * 1.15, 0.15, 1)));
      const alpha = maxAlpha * clamp(0.32 + coverage * 0.68, 0, 1);
      const wrapSpan = 1.44;
      const panShift = -headingFrac * wrapSpan * panPeriods;
      for (let i = 0; i < activeCount; i++) {
        const c = pool[i];
        c.x += c.speed * atm.windDirX * atm.windFactor * dt;
        if (c.x - 0.22 > 1.15) c.x = -0.22;
        if (c.x + 0.22 < -0.15) c.x = 1.22;
        const wrappedX = ((((c.x + panShift + 0.22) % wrapSpan) + wrapSpan) % wrapSpan) - 0.22;
        this.drawVolumetricCloud(c, alpha, kind, atm, cloudYShiftPx * layerScale, wrappedX);
      }
    };
    renderCloudLayer(this.highClouds, atm.cloudHigh, 0.72, 'high', 0.55, 2);
    renderCloudLayer(this.midClouds, atm.cloudMid, 0.92, 'mid', 0.85, 2);
    renderCloudLayer(this.lowClouds, atm.cloudLow, 0.94, 'low', 1.1, 2);

    // Forked lightning bolt emerging from storm clouds
    if (this.lightningBolt && this.lightningAlpha > 0.01) {
      this.drawLightning(this.lightningBolt, this.lightningAlpha);
    }

    // 6. Seamless Distant Mountain Silhouettes (pan & tilt coherently with camera)
    if (0.86 + horizonBaseShift < 1.15) {
      this.drawMountainLayer(0.86 + horizonBaseShift, [0.02, 0.08, 0.04, 0.11, 0.05, 0.09, 0.03], sky.mtFar, 0.88, -headingFrac * 1);
    }
    if (0.93 + horizonBaseShift < 1.15) {
      this.drawMountainLayer(0.93 + horizonBaseShift, [0.04, 0.02, 0.07, 0.03, 0.08, 0.04, 0.06], sky.mtNear, 0.96, -headingFrac * 2);
    }

    // 7. Valley Advection Fog, Dust/PM2.5 Haze, or Heavy-Rain Mist
    if (atm.fogIntensity > 0.03 || atm.rainIntensity > 0.45) {
      const mistAmt = atm.fogIntensity > 0.03
        ? clamp(0.18 + atm.fogIntensity * 0.36, 0, 0.54)
        : (atm.rainIntensity - 0.4) * 0.45;
      const fogGrad = ctx.createLinearGradient(0, ch * 0.54, 0, ch);
      fogGrad.addColorStop(0, 'rgba(220, 228, 238, 0)');
      fogGrad.addColorStop(0.6, `rgba(220, 228, 238, ${mistAmt * 0.55})`);
      fogGrad.addColorStop(1, `rgba(220, 228, 238, ${mistAmt})`);
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, cw, ch);

      if (atm.fogIntensity > 0.15) {
        for (const f of this.valleyFog) {
          f.x += f.speed * atm.windDirX * atm.windFactor * dt;
          if (f.x - f.w > 1.1) f.x = -f.w;
          if (f.x + f.w < -0.1) f.x = 1.1;
          const fSpan = 1.6;
          const fxNorm = ((((f.x - headingFrac * fSpan * 2 + 0.3) % fSpan) + fSpan) % fSpan) - 0.3;
          const fx = fxNorm * cw;
          const fy = f.y * ch;
          const rx = f.w * cw;
          const ry = ch * 0.09;
          const vGrad = ctx.createRadialGradient(fx, fy, ry * 0.1, fx, fy, rx);
          vGrad.addColorStop(0, `rgba(232, 238, 246, ${0.26 * atm.fogIntensity})`);
          vGrad.addColorStop(1, 'rgba(232, 238, 246, 0)');
          ctx.save();
          ctx.translate(fx, fy);
          ctx.scale(1, ry / rx);
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fillStyle = vGrad;
          ctx.fill();
          ctx.restore();
        }
      }
    }

    if (atm.dustIntensity > 0.03) {
      ctx.fillStyle = `rgba(218, 178, 118, ${atm.dustIntensity * 0.24})`;
      ctx.fillRect(0, 0, cw, ch);
      const activeDust = Math.round(this.dustMotes.length * atm.dustIntensity);
      for (let i = 0; i < activeDust; i++) {
        const d = this.dustMotes[i];
        d.x += d.speed * atm.windDirX * atm.windFactor * dt;
        d.y += Math.sin(tSec * 1.1 + d.phase) * 0.008 * dt;
        if (d.x > 1.05) d.x = -0.05;
        if (d.x < -0.05) d.x = 1.05;
        ctx.beginPath();
        ctx.arc(d.x * cw, d.y * ch, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 212, 152, ${d.alpha * atm.dustIntensity})`;
        ctx.fill();
      }
    }

    // Subtle sub-zero edge frost shimmer
    if (atm.frostIntensity > 0.05) {
      const fAlpha = atm.frostIntensity * 0.22;
      const edgeGrad = ctx.createRadialGradient(cw * 0.5, ch * 0.5, Math.min(cw, ch) * 0.35, cw * 0.5, ch * 0.5, Math.max(cw, ch) * 0.72);
      edgeGrad.addColorStop(0, 'rgba(205, 235, 255, 0)');
      edgeGrad.addColorStop(1, `rgba(205, 235, 255, ${fAlpha})`);
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(0, 0, cw, ch);
    }

    // 8. Independent Precipitation (Rain + Snow can run simultaneously for Sleet, plus Hail)
    if (atm.rainIntensity > 0.02) {
      const activeDrops = Math.max(18, Math.round(this.raindrops.length * atm.rainIntensity));
      const speedScale = 0.72 + atm.rainIntensity * 0.75;
      const canSplash = this.state.glassWeatherFx && this.splashTargets.length > 0;
      ctx.lineWidth = 0.9 + atm.rainIntensity * 0.8;
      ctx.lineCap = 'round';
      for (let i = 0; i < activeDrops; i++) {
        const r = this.raindrops[i];
        const vy = r.speed * speedScale;
        const prevPy = r.y * ch;
        r.y += vy * dt;
        r.x += vy * atm.rainSlant * dt;
        if (r.y > 1.05) {
          r.y = -0.05;
          r.x = Math.random();
        }
        if (r.x < -0.08) r.x = 1.08;
        if (r.x > 1.08) r.x = -0.08;
        const px = r.x * cw;
        const py = r.y * ch;
        const dropLen = r.len * (0.8 + atm.rainIntensity * 0.55);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + dropLen * atm.rainSlant, py + dropLen);
        ctx.strokeStyle = `rgba(220, 236, 255, ${r.alpha * (0.7 + atm.rainIntensity * 0.4)})`;
        ctx.stroke();

        if (canSplash && this.splashes.length < 72 && Math.random() < 0.45) {
          for (const tgt of this.splashTargets) {
            if (px >= tgt.left + 10 && px <= tgt.right - 10 && prevPy <= tgt.top && py + dropLen >= tgt.top) {
              if (this.splashCrowns.length < 28) {
                this.splashCrowns.push({
                  x: px,
                  y: tgt.top,
                  life: 0,
                  maxLife: 0.24 + Math.random() * 0.12,
                  maxR: 8 + atm.rainIntensity * 9,
                  h: 6 + atm.rainIntensity * 7
                });
              }
              const drops = 3 + (atm.rainIntensity > 0.55 ? 1 : 0);
              for (let k = 0; k < drops; k++) {
                const dir = k === 0 ? -1 : k === 1 ? 1 : Math.random() < 0.5 ? -0.55 : 0.55;
                this.splashes.push({
                  x: px,
                  y: tgt.top,
                  prevX: px,
                  prevY: tgt.top,
                  vx: dir * (26 + Math.random() * 68),
                  vy: -(52 + Math.random() * 66),
                  life: 0,
                  maxLife: 0.26 + Math.random() * 0.16
                });
              }
              break;
            }
          }
        }
      }

      if (this.splashCrowns.length) {
        const nextCrowns = [];
        for (const c of this.splashCrowns) {
          c.life += dt;
          if (c.life >= c.maxLife) continue;
          nextCrowns.push(c);
          const p = c.life / c.maxLife;
          const ca = Math.sin((1 - p) * Math.PI * 0.85) * 0.72;
          const rx = 2.5 + p * c.maxR;
          const ry = 1.2 + p * (c.maxR * 0.24);
          const chCrown = Math.sin(p * Math.PI) * c.h;

          // Contact ripple ring + upward splash crown jets
          ctx.beginPath();
          ctx.ellipse(c.x, c.y + 0.5, rx, ry, 0, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(215, 240, 255, ${(ca * 0.55).toFixed(3)})`;
          ctx.lineWidth = 1.05;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(c.x - rx * 0.45, c.y);
          ctx.quadraticCurveTo(c.x - rx * 0.75, c.y - chCrown * 0.75, c.x - rx * 1.08, c.y - chCrown);
          ctx.moveTo(c.x + rx * 0.45, c.y);
          ctx.quadraticCurveTo(c.x + rx * 0.75, c.y - chCrown * 0.75, c.x + rx * 1.08, c.y - chCrown);
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(c.x + (Math.random() - 0.5) * 1.2, c.y - chCrown * 1.15);
          ctx.strokeStyle = `rgba(232, 246, 255, ${(ca * 0.82).toFixed(3)})`;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
        this.splashCrowns = nextCrowns;
      }

      if (this.splashes.length) {
        const nextSplashes = [];
        for (const sp of this.splashes) {
          sp.life += dt;
          if (sp.life >= sp.maxLife) continue;
          sp.prevX = sp.x;
          sp.prevY = sp.y;
          sp.x += sp.vx * dt;
          sp.vy += 340 * dt;
          sp.y += sp.vy * dt;
          nextSplashes.push(sp);
          const sa = Math.sin((1 - sp.life / sp.maxLife) * Math.PI * 0.85) * 0.84;
          ctx.beginPath();
          ctx.moveTo(sp.prevX, sp.prevY);
          ctx.lineTo(sp.x, sp.y);
          ctx.strokeStyle = `rgba(218, 242, 255, ${(sa * 0.75).toFixed(3)})`;
          ctx.lineWidth = 1.35;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 1.15, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(242, 250, 255, ${sa.toFixed(3)})`;
          ctx.fill();
        }
        this.splashes = nextSplashes;
      }
    } else if (this.splashes.length || this.splashCrowns.length) {
      this.splashes = [];
      this.splashCrowns = [];
    }

    const depositSnowAt = (fx, prevPy, py, power) => {
      if (!this.state.glassWeatherFx || !this.snowDrifts.length) return false;
      for (const drift of this.snowDrifts) {
        if (fx >= drift.left + 12 && fx <= drift.right - 12 && prevPy <= drift.top && py >= drift.top) {
          const n = drift.bins.length;
          const u = (fx - drift.left) / (drift.right - drift.left);
          const idx = Math.floor(u * n);
          const edgeDist = Math.min(u, 1 - u);
          const taper = clamp(edgeDist / 0.08, 0, 1);
          const weights = [0.14, 0.24, 0.38, 0.24, 0.14];
          for (let k = -2; k <= 2; k++) {
            const bi = idx + k;
            if (bi < 0 || bi >= n) continue;
            const bEdge = Math.min((bi + 0.5) / n, 1 - (bi + 0.5) / n);
            const bTaper = clamp(bEdge / 0.08, 0, 1);
            const maxH = 12 * bTaper;
            drift.bins[bi] = Math.min(maxH, drift.bins[bi] + weights[k + 2] * power * taper);
          }
          return true;
        }
      }
      return false;
    };

    if (atm.snowIntensity > 0.02) {
      const activeBokeh = Math.max(8, Math.round(this.bokehFlakes.length * atm.snowIntensity));
      const activeFlakes = Math.max(12, Math.round(this.crystalFlakes.length * atm.snowIntensity));
      const windPush = atm.windDirX * clamp(atm.windSpeed * 0.0022, 0.005, 0.08);
      for (let i = 0; i < activeBokeh; i++) {
        const b = this.bokehFlakes[i];
        const prevBy = b.y * ch;
        b.y += b.speedY * (0.8 + atm.snowIntensity * 0.45) * dt;
        b.x += (windPush + Math.sin(tSec * 0.9 + b.driftPhase) * 0.012) * dt;
        const bx = b.x * cw;
        const by = b.y * ch;
        if (depositSnowAt(bx, prevBy, by, 1.05)) {
          b.y = -0.04;
          b.x = Math.random();
          continue;
        }
        if (b.y > 1.05) {
          b.y = -0.04;
          b.x = Math.random();
        }
        if (b.x > 1.05) b.x = -0.05;
        if (b.x < -0.05) b.x = 1.05;
        const bg = ctx.createRadialGradient(b.x * cw, b.y * ch, 0, b.x * cw, b.y * ch, b.r);
        bg.addColorStop(0, `rgba(255, 255, 255, ${b.alpha})`);
        bg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(b.x * cw, b.y * ch, b.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < activeFlakes; i++) {
        const f = this.crystalFlakes[i];
        const prevFy = f.y * ch;
        f.y += f.speedY * (0.8 + atm.snowIntensity * 0.5) * dt;
        f.x += (windPush * 1.15 + Math.sin(tSec * 1.25 + f.driftPhase) * 0.016) * dt;
        f.rot += f.rotSpeed * dt;
        const fx = f.x * cw;
        const fy = f.y * ch;
        if (depositSnowAt(fx, prevFy, fy, 1.65)) {
          f.y = -0.05;
          f.x = Math.random();
          continue;
        }
        if (f.y > 1.05) {
          f.y = -0.05;
          f.x = Math.random();
        }
        if (f.x > 1.05) f.x = -0.05;
        if (f.x < -0.05) f.x = 1.05;
        ctx.save();
        ctx.translate(f.x * cw, f.y * ch);
        ctx.rotate(f.rot);
        ctx.globalAlpha = f.alpha;
        ctx.drawImage(this.snowSprites[f.sprite], -f.size / 2, -f.size / 2, f.size, f.size);
        ctx.restore();
      }
    }

    // Gentle snowdrift avalanche smoothing, melting & rendering on target top edges
    if (this.snowDrifts.length) {
      const melting = atm.snowIntensity <= 0.02 || Number(this.state.weather?.temperature ?? 0) > 2;
      for (const drift of this.snowDrifts) {
        const bins = drift.bins;
        const n = bins.length;
        let maxVal = 0;
        for (let i = 0; i < n; i++) {
          if (melting) bins[i] = Math.max(0, bins[i] - dt * 0.65);
          if (i < n - 1) {
            const diff = bins[i] - bins[i + 1];
            if (Math.abs(diff) > 0.75) {
              const shift = diff * 0.14;
              bins[i] -= shift;
              bins[i + 1] += shift;
            }
          }
          if (bins[i] > maxVal) maxVal = bins[i];
        }
        if (!this.state.glassWeatherFx || maxVal <= 0.15) continue;

        const span = drift.right - drift.left;
        const stepX = span / (n - 1);
        const sGrad = ctx.createLinearGradient(0, drift.top - maxVal, 0, drift.top + 2);
        sGrad.addColorStop(0, 'rgba(250, 253, 255, 0.96)');
        sGrad.addColorStop(0.65, 'rgba(226, 240, 254, 0.90)');
        sGrad.addColorStop(1, 'rgba(195, 222, 248, 0.82)');

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(drift.left + 8, drift.top + 1);
        for (let i = 0; i < n - 1; i++) {
          const x0 = drift.left + i * stepX;
          const y0 = drift.top - bins[i];
          const x1 = drift.left + (i + 1) * stepX;
          const y1 = drift.top - bins[i + 1];
          const mx = (x0 + x1) * 0.5;
          const my = (y0 + y1) * 0.5;
          if (i === 0) ctx.lineTo(x0, y0);
          ctx.quadraticCurveTo(x0, y0, mx, my);
        }
        ctx.lineTo(drift.right - 8, drift.top + 1);
        ctx.closePath();
        ctx.fillStyle = sGrad;
        ctx.fill();

        // Crisp sunlit snow-crest highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }
    }

    if (this.snowPuffs.length) {
      const nextPuffs = [];
      for (const pf of this.snowPuffs) {
        pf.life += dt;
        if (pf.life >= pf.maxLife) continue;
        pf.x += pf.vx * dt;
        pf.vy += 42 * dt;
        pf.y += pf.vy * dt;
        nextPuffs.push(pf);
        const pa = Math.sin((1 - pf.life / pf.maxLife) * Math.PI) * 0.75;
        ctx.beginPath();
        ctx.arc(pf.x, pf.y, pf.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 250, 255, ${pa.toFixed(3)})`;
        ctx.fill();
      }
      this.snowPuffs = nextPuffs;
    }

    if (atm.hailIntensity > 0.02) {
      const activeHail = Math.max(18, Math.round(this.hailPellets.length * atm.hailIntensity));
      const hailSlant = atm.rainSlant * 0.6;
      for (let i = 0; i < activeHail; i++) {
        const h = this.hailPellets[i];
        h.y += h.speed * dt;
        h.x += h.speed * hailSlant * dt;
        h.rot += 5 * dt;
        if (h.y > 1.04) {
          h.y = -0.04;
          h.x = Math.random();
        }
        if (h.x < -0.05) h.x = 1.05;
        if (h.x > 1.05) h.x = -0.05;
        const hx = h.x * cw;
        const hy = h.y * ch;

        // Short crisp streak
        ctx.beginPath();
        ctx.moveTo(hx - 14 * hailSlant, hy - 14);
        ctx.lineTo(hx, hy);
        ctx.strokeStyle = `rgba(210, 235, 255, ${h.alpha * 0.35})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Faceted ice pellet
        ctx.save();
        ctx.translate(hx, hy);
        ctx.rotate(h.rot);
        ctx.fillStyle = `rgba(232, 246, 255, ${h.alpha})`;
        ctx.strokeStyle = `rgba(255, 255, 255, ${h.alpha})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -h.size);
        ctx.lineTo(h.size * 0.8, 0);
        ctx.lineTo(0, h.size);
        ctx.lineTo(-h.size * 0.75, h.size * 0.25);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    this.rafId = requestAnimationFrame((ts) => this.render(ts));
  }
}
