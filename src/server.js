import { antigravityPanel } from './antigravity-panel.js';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeAstronomy } from './core/astronomy.js';
import { fetchAurora } from './core/aurora.js';
import { fetchLiveMeteors } from './core/meteors.js';
import { fetchWeather, searchCity } from './core/weather.js';
import { renderBackdropSvg, renderHudCardSvg } from './core/backdrop-svg.js';
import {
  DEFAULT_CONFIG,
  loadConfig,
  saveConfig,
  detectLocationByIp,
  reverseGeocode,
  normalizeLang,
  isCoordinateCity,
  distanceKm
} from './core/config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PORT = Number(process.env.PORT || 47890);
const HOST = '127.0.0.1';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

const agentState = {
  status: 'idle',
  label: '待机中',
  quota: 78,
  app: 'SkyGlass',
  updatedAt: new Date().toISOString()
};

let activeConfig = { ...DEFAULT_CONFIG };

async function initLocationConfig() {
  const loaded = await loadConfig(ROOT_DIR);
  if (loaded.exists) {
    activeConfig = loaded.config;
    if (isCoordinateCity(activeConfig.city)) {
      reverseGeocode(activeConfig.lat, activeConfig.lon, activeConfig.lang)
        .then(async (place) => {
          if (place?.resolved && place.city && !isCoordinateCity(place.city)) {
            activeConfig = await saveConfig(ROOT_DIR, {
              ...activeConfig,
              city: place.city
            });
          }
        })
        .catch(() => {});
    }
    return;
  }
  const detected = await detectLocationByIp(DEFAULT_CONFIG.lang);
  if (detected) {
    activeConfig = await saveConfig(ROOT_DIR, {
      ...DEFAULT_CONFIG,
      ...detected
    });
  } else {
    activeConfig = await saveConfig(ROOT_DIR, DEFAULT_CONFIG);
  }
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const handlePanel = antigravityPanel(ROOT_DIR, PORT, sendJson, readJsonBody);

const MANAGED_BY_BRIDGE = process.argv.includes('--managed-by-bridge');
const SERVER_START_MS = Date.now();
const BRIDGE_STALE_MS = 45000;
const DEFAULT_GRACE_MS = 120000;
const activeBridges = new Map();
let lastPanelActivityMs = Date.now();
let shutdownDeadlineMs = null;
let activeInstallCount = 0;

function getShutdownInSec() {
  if (shutdownDeadlineMs === null) return null;
  return Math.max(0, Math.ceil((shutdownDeadlineMs - Date.now()) / 1000));
}

function pruneStaleBridges(now = Date.now()) {
  for (const [id, ts] of activeBridges.entries()) {
    if (now - ts > BRIDGE_STALE_MS) activeBridges.delete(id);
  }
}

if (MANAGED_BY_BRIDGE) {
  const lifecycleTimer = setInterval(() => {
    const now = Date.now();
    pruneStaleBridges(now);

    if (activeBridges.size > 0) {
      shutdownDeadlineMs = null;
      return;
    }

    // If Antigravity terminated abruptly without sending bridge-exit, start delayed shutdown after warm-up
    if (shutdownDeadlineMs === null && now - SERVER_START_MS > 60000) {
      shutdownDeadlineMs = now + DEFAULT_GRACE_MS;
    }

    if (shutdownDeadlineMs !== null && now >= shutdownDeadlineMs) {
      if (activeInstallCount > 0 || now - lastPanelActivityMs < 45000) {
        shutdownDeadlineMs = now + 60000;
        return;
      }
      clearInterval(lifecycleTimer);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 2000).unref();
    }
  }, 5000);
  lifecycleTimer.unref();
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);
  const pathname = url.pathname;

  try {
    if (pathname.startsWith('/api/antigravity/')) {
      const action = pathname.slice('/api/antigravity/'.length);
      lastPanelActivityMs = Date.now();
      if (action === 'install') activeInstallCount++;
      try {
        await handlePanel(req, res, action);
      } finally {
        if (action === 'install') activeInstallCount = Math.max(0, activeInstallCount - 1);
      }
      return;
    }
    if (pathname.startsWith('/api/lifecycle/')) {
      const remoteAddr = req.socket?.remoteAddress || '';
      const isLoopback = remoteAddr === '127.0.0.1' || remoteAddr === '::1' || remoteAddr === '::ffff:127.0.0.1';
      if (!isLoopback) {
        sendJson(res, 403, { error: 'Localhost only' });
        return;
      }
      if (req.method === 'POST' && pathname === '/api/lifecycle/heartbeat') {
        const body = await readJsonBody(req);
        const bridgeId = typeof body.bridgeId === 'string' && body.bridgeId.trim() ? body.bridgeId.trim() : 'default';
        activeBridges.set(bridgeId, Date.now());
        shutdownDeadlineMs = null;
        sendJson(res, 200, {
          ok: true,
          managedByBridge: MANAGED_BY_BRIDGE,
          activeBridges: activeBridges.size,
          shutdownInSec: null
        });
        return;
      }
      if (req.method === 'POST' && pathname === '/api/lifecycle/bridge-exit') {
        const body = await readJsonBody(req);
        const bridgeId = typeof body.bridgeId === 'string' && body.bridgeId.trim() ? body.bridgeId.trim() : 'default';
        activeBridges.delete(bridgeId);
        pruneStaleBridges();
        const graceMs = Math.max(15000, Math.min(600000, Number(body.graceMs) || DEFAULT_GRACE_MS));
        if (MANAGED_BY_BRIDGE && activeBridges.size === 0) {
          shutdownDeadlineMs = Date.now() + graceMs;
        }
        sendJson(res, 200, {
          ok: true,
          managedByBridge: MANAGED_BY_BRIDGE,
          activeBridges: activeBridges.size,
          shutdownInSec: getShutdownInSec()
        });
        return;
      }
      if (req.method === 'GET' && pathname === '/api/lifecycle/status') {
        pruneStaleBridges();
        sendJson(res, 200, {
          managedByBridge: MANAGED_BY_BRIDGE,
          activeBridges: activeBridges.size,
          activeInstallCount,
          shutdownInSec: getShutdownInSec()
        });
        return;
      }
    }
    if (req.method === 'GET' && pathname === '/api/state') {
      lastPanelActivityMs = Date.now();
      const latParam = url.searchParams.get('lat');
      const lonParam = url.searchParams.get('lon');
      const headingParam = url.searchParams.get('heading');
      const constellParam = url.searchParams.get('constellations');
      const langParam = url.searchParams.get('lang');
      const lang = normalizeLang(langParam || activeConfig.lang);
      const lat = latParam !== null ? Number(latParam) : activeConfig.lat;
      const lon = lonParam !== null ? Number(lonParam) : activeConfig.lon;
      const city = url.searchParams.get('city') || activeConfig.city;
      const safeLat = Number.isFinite(lat) ? lat : activeConfig.lat;
      const safeLon = Number.isFinite(lon) ? lon : activeConfig.lon;
      const rawHeading = headingParam !== null ? Number(headingParam) : activeConfig.headingDeg;
      const headingDeg = Number.isFinite(rawHeading) ? rawHeading : activeConfig.headingDeg;
      const showConstellations =
        constellParam !== null ? constellParam === '1' || constellParam === 'true' : Boolean(activeConfig.showConstellations);

      const [weather, aurora, meteors] = await Promise.all([
        fetchWeather(safeLat, safeLon, lang),
        fetchAurora(safeLat, safeLon, lang),
        fetchLiveMeteors(safeLat, safeLon, lang)
      ]);
      const astronomy = computeAstronomy({
        date: new Date(),
        lat: safeLat,
        lon: safeLon,
        tzOffsetMinutes: weather.tzOffsetMinutes,
        headingDeg,
        showConstellations,
        lang
      });

      sendJson(res, 200, {
        city,
        lang,
        headingDeg: astronomy.headingDeg,
        showConstellations: astronomy.showConstellations,
        weather,
        aurora,
        meteors,
        astronomy,
        agent: agentState,
        showQuota: Boolean(activeConfig.showQuota),
        timestamp: new Date().toISOString()
      });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/geocode') {
      const q = url.searchParams.get('q') || '';
      const lang = normalizeLang(url.searchParams.get('lang') || activeConfig.lang);
      try {
        const results = await searchCity(q, lang);
        sendJson(res, 200, { results });
      } catch (err) {
        sendJson(res, 200, { results: [], error: err.message });
      }
      return;
    }

    if (req.method === 'POST' && pathname === '/api/agent') {
      const body = await readJsonBody(req);
      if (typeof body.status === 'string') agentState.status = body.status;
      if (typeof body.label === 'string') agentState.label = body.label;
      if (typeof body.quota === 'number' && Number.isFinite(body.quota)) {
        agentState.quota = Math.max(0, Math.min(100, body.quota));
      }
      if (typeof body.app === 'string') agentState.app = body.app;
      agentState.updatedAt = new Date().toISOString();
      sendJson(res, 200, { ok: true, agent: agentState });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/config') {
      sendJson(res, 200, { ok: true, config: activeConfig });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/config') {
      const body = await readJsonBody(req);
      const next = { ...activeConfig };
      const targetLat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? body.lat : activeConfig.lat;
      const targetLon = typeof body.lon === 'number' && Number.isFinite(body.lon) ? body.lon : activeConfig.lon;
      if (typeof body.city === 'string' && body.city.trim()) {
        const candidateCity = body.city.trim();
        const keepNearbyValidCity =
          isCoordinateCity(candidateCity) &&
          activeConfig.city &&
          !isCoordinateCity(activeConfig.city) &&
          distanceKm(activeConfig.lat, activeConfig.lon, targetLat, targetLon) <= 55;
        if (!keepNearbyValidCity) {
          next.city = candidateCity;
        }
      }
      if (typeof body.lat === 'number' && Number.isFinite(body.lat)) {
        next.lat = body.lat;
      }
      if (typeof body.lon === 'number' && Number.isFinite(body.lon)) {
        next.lon = body.lon;
      }
      if (typeof body.headingDeg === 'number' && Number.isFinite(body.headingDeg)) {
        next.headingDeg = Math.round(((body.headingDeg % 360) + 360) % 360);
      }
      if (typeof body.showConstellations === 'boolean') {
        next.showConstellations = body.showConstellations;
      }
      if (typeof body.showQuota === 'boolean') {
        next.showQuota = body.showQuota;
      }
      if (typeof body.lang === 'string' && body.lang.trim()) {
        next.lang = normalizeLang(body.lang);
      }
      if (typeof body.locationSource === 'string' && body.locationSource.trim()) {
        next.locationSource = body.locationSource.trim();
      }
      activeConfig = await saveConfig(ROOT_DIR, next);
      sendJson(res, 200, { ok: true, config: activeConfig });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/reverse-geocode') {
      const lat = Number(url.searchParams.get('lat'));
      const lon = Number(url.searchParams.get('lon'));
      const lang = normalizeLang(url.searchParams.get('lang') || activeConfig.lang);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        sendJson(res, 400, { error: 'Invalid lat/lon' });
        return;
      }
      const place = await reverseGeocode(lat, lon, lang, activeConfig);
      sendJson(res, 200, place);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/detect-location') {
      const lang = normalizeLang(url.searchParams.get('lang') || activeConfig.lang);
      const detected = await detectLocationByIp(lang);
      if (detected) {
        activeConfig = await saveConfig(ROOT_DIR, {
          ...activeConfig,
          ...detected
        });
      }
      sendJson(res, 200, { ok: Boolean(detected), config: activeConfig });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/backdrop.svg') {
      const latParam = url.searchParams.get('lat');
      const lonParam = url.searchParams.get('lon');
      const headingParam = url.searchParams.get('heading');
      const constellParam = url.searchParams.get('constellations');
      const lat = latParam !== null && Number.isFinite(Number(latParam)) ? Number(latParam) : activeConfig.lat;
      const lon = lonParam !== null && Number.isFinite(Number(lonParam)) ? Number(lonParam) : activeConfig.lon;
      const headingDeg =
        headingParam !== null && Number.isFinite(Number(headingParam)) ? Number(headingParam) : activeConfig.headingDeg;
      const showConstellations =
        constellParam !== null ? constellParam === '1' || constellParam === 'true' : Boolean(activeConfig.showConstellations);

      const [weather, aurora] = await Promise.all([
        fetchWeather(lat, lon),
        fetchAurora(lat, lon)
      ]);
      const overrideWeather = url.searchParams.get('weather');
      if (overrideWeather && ['clear', 'cloudy', 'rain', 'snow', 'fog', 'thunder'].includes(overrideWeather)) {
        weather.category = overrideWeather;
      }
      const astronomy = computeAstronomy({
        date: new Date(),
        lat,
        lon,
        tzOffsetMinutes: weather.tzOffsetMinutes,
        headingDeg,
        showConstellations
      });
      const svg = renderBackdropSvg({ astronomy, weather, aurora });
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(svg);
      return;
    }

    if (req.method === 'GET' && pathname === '/adapters/cherry-studio/theme.css') {
      const lang = normalizeLang(url.searchParams.get('lang') || activeConfig.lang);
      const [weather, aurora] = await Promise.all([
        fetchWeather(activeConfig.lat, activeConfig.lon, lang),
        fetchAurora(activeConfig.lat, activeConfig.lon, lang)
      ]);
      const astronomy = computeAstronomy({
        date: new Date(),
        lat: activeConfig.lat,
        lon: activeConfig.lon,
        tzOffsetMinutes: weather.tzOffsetMinutes,
        headingDeg: activeConfig.headingDeg,
        showConstellations: Boolean(activeConfig.showConstellations),
        lang
      });
      const tplPath = path.join(ROOT_DIR, 'adapters', 'cherry-studio', 'theme.template.css');
      const tpl = await fs.readFile(tplPath, 'utf8');
      const svg = renderBackdropSvg({ astronomy, weather, aurora });
      const backdropDataUri = `data:image/svg+xml;base64,${Buffer.from(svg, 'utf8').toString('base64')}`;
      const showQuota = Boolean(activeConfig.showQuota);
      const hudSvg = renderHudCardSvg({
        city: activeConfig.city,
        lat: activeConfig.lat,
        weather,
        astronomy,
        aurora,
        agent: agentState,
        showQuota,
        lang
      });
      const hudCardDataUri = `data:image/svg+xml;base64,${Buffer.from(hudSvg, 'utf8').toString('base64')}`;
      const hudHeight = showQuota ? 204 : 136;
      const css = tpl
        .replaceAll('{{BACKDROP_DATA_URI}}', backdropDataUri)
        .replaceAll('{{HUD_CARD_DATA_URI}}', hudCardDataUri)
        .replaceAll('{{HUD_HEIGHT}}', String(hudHeight));

      res.writeHead(200, {
        'Content-Type': 'text/css; charset=utf-8',
        'Cache-Control': 'no-store'
      });
      res.end(css);
      return;
    }

    if (req.method === 'GET' && pathname === '/core/astronomy.js') {
      const filePath = path.join(__dirname, 'core', 'astronomy.js');
      const content = await fs.readFile(filePath);
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(content);
      return;
    }

    if (req.method === 'GET') {
      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolved = path.resolve(PUBLIC_DIR, relPath);
      if (!resolved.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      const content = await fs.readFile(resolved);
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(content);
      return;
    }

    res.writeHead(404);
    res.end('Not Found');
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    sendJson(res, 500, { error: err?.message || 'Internal Server Error' });
  }
});

initLocationConfig()
  .catch(() => {})
  .finally(() => {
    server.listen(PORT, HOST, () => {
      console.log(`SkyGlass server listening on http://${HOST}:${PORT} (${activeConfig.city})`);
    });
  });
