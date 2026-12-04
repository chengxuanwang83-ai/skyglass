// Runs in the desktop hub preload's isolated world.
if (window !== window.top || !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) return;

const key = "skyglass.antigravity.";
const read = name => {
  try { return JSON.parse(localStorage.getItem(key + name)); } catch { return null; }
};
const save = (name, value) => {
  try { localStorage.setItem(key + name, JSON.stringify(value)); } catch {}
};
const I18N = {
  zh: {
    on: "☾ 天景",
    off: "☼ 原版",
    title: "切换 SkyGlass 天景",
    defaultCity: "北京 · 默认地点",
    noWeather: "暂无天气",
    high: "最高",
    low: "最低",
    sunrise: "日出",
    sunset: "日落",
    moonAge: "月龄",
    dayUnit: "天",
    now: "当前"
  },
  en: {
    on: "☾ SkyGlass",
    off: "☼ Native",
    title: "Toggle SkyGlass Theme",
    defaultCity: "Beijing · Default",
    noWeather: "No weather",
    high: "H",
    low: "L",
    sunrise: "Sunrise",
    sunset: "Sunset",
    moonAge: "Moon",
    dayUnit: "d",
    now: "Now"
  },
  ja: {
    on: "☾ 天景",
    off: "☼ 標準",
    title: "SkyGlass 天景を切替",
    defaultCity: "北京 · 標準地点",
    noWeather: "天気情報なし",
    high: "最高",
    low: "最低",
    sunrise: "日の出",
    sunset: "日の入",
    moonAge: "月齢",
    dayUnit: "日",
    now: "現在"
  }
};
const pickLang = v => (v === "en" ? "en" : v === "ja" ? "ja" : "zh");
function mount() {
  if (!document.body || document.getElementById("sg-switch")) return;
  const root = document.documentElement;
  const syncCaption = () => {
    if (typeof skyGlassRefreshCaption === "function") skyGlassRefreshCaption().catch(() => {});
  };
  let activeLang = pickLang(read("lang"));
  const dict = () => I18N[activeLang] || I18N.zh;
  const button = document.createElement("button");
  button.id = "sg-switch";
  button.type = "button";
  button.title = dict().title;
  const switchStyle = document.createElement("style");
  switchStyle.textContent = "#sg-switch{position:fixed;right:145px;top:6px;z-index:9999;-webkit-app-region:no-drag;font:12px system-ui;color:CanvasText;background:rgba(255,255,255,.10);border:1px solid rgba(160,195,235,.28);backdrop-filter:blur(12px);border-radius:20px;padding:3px 10px;cursor:pointer}";
  document.head.append(switchStyle);
  document.body.append(button);
  let teardown;
  let refresh;
  let palette = read("palette") || "auto";
  const updateButtonLabel = on => {
    const d = dict();
    button.textContent = on ? d.on : d.off;
    button.title = d.title;
  };
  function toggle(on) {
    teardown?.();
    teardown = null;
    refresh = null;
    updateButtonLabel(on);
    button.setAttribute("aria-pressed", String(on));
    if (!on) return;
    const style = document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    root.dataset.sgSky = "";
    root.dataset.sgPalette = palette;
    const canvas = document.createElement("canvas");
    canvas.id = "sg-sky";
    canvas.setAttribute("aria-hidden", "true");
    document.body.prepend(canvas);
    const engine = new SkyEngine(canvas);
    const card = document.createElement("details");
    card.id = "sg-weather";
    const summary = document.createElement("summary");
    const details = document.createElement("div");
    card.append(summary, details);
    const setRole = (el, role) => {
      if (el && el.dataset.sgRole !== role) el.dataset.sgRole = role;
    };
    const newChatRe = /^(?:\+\s*)?(new conversation|新建对话|新对话)\b/i;
    const navRe = /^(automations|plugins|settings|自动化|插件|设置)$/i;
    const disclosureRe = /^(show\s+(\d+\s+)?(more|less|all)|hide|显示全部|展开全部|展开更多|查看更多|收起)$/i;
    const tagChrome = () => {
      const sidebar = document.querySelector(".agy-shell .bg-sidebar");
      if (sidebar) {
        for (const el of sidebar.querySelectorAll('button, a, [role="button"]')) {
          if (el.querySelector('button, a, [role="button"]')) continue;
          const text = ((el.textContent || "").replace(/\s+/g, " ").trim()) || (el.getAttribute("aria-label") || "").trim();
          if (!text) continue;
          if (text.length <= 40 && newChatRe.test(text)) {
            setRole(el, "new-chat");
            const wrap = el.parentElement;
            if (wrap && !wrap.matches(".bg-sidebar") && wrap.childElementCount === 1) {
              const bg = getComputedStyle(wrap).backgroundColor;
              if (bg && bg !== "transparent" && bg !== "rgba(0, 0, 0, 0)") setRole(wrap, "new-chat-wrap");
            }
          } else if (text.length <= 32 && navRe.test(text)) {
            setRole(el, "sidebar-nav");
          } else if (text.length <= 32 && disclosureRe.test(text)) {
            setRole(el, "disclosure");
          }
        }
      }
      const settings = document.querySelector(".settings-modal-container");
      if (settings) {
        for (const el of settings.querySelectorAll('button, a, [role="button"]')) {
          if (el.querySelector('button, a, [role="button"]')) continue;
          const text = ((el.textContent || "").replace(/\s+/g, " ").trim()) || (el.getAttribute("aria-label") || "").trim();
          if (text && text.length <= 32 && disclosureRe.test(text)) setRole(el, "disclosure");
        }
      }
    };
    const dockCard = () => {
      const sidebar = document.querySelector(".bg-sidebar.flex-col:has(> .overflow-y-auto)");
      const host = sidebar?.clientWidth > 150 ? sidebar : document.body;
      if (card.parentNode !== host) {
        if (host === sidebar) host.insertBefore(card, host.lastElementChild);
        else host.append(card);
      }
    };
    dockCard();
    tagChrome();
    let layoutFrame = 0;
    const scheduleDock = () => {
      if (!layoutFrame) layoutFrame = requestAnimationFrame(() => { layoutFrame = 0; dockCard(); tagChrome(); });
    };
    const layoutObserver = new MutationObserver(scheduleDock);
    layoutObserver.observe(document.body, {childList:true, subtree:true});
    window.addEventListener("resize", scheduleDock);
    const wide = matchMedia("(min-width: 920px)");
    const resizeCard = () => { card.open = wide.matches; };
    wide.addEventListener("change", resizeCard);
    resizeCard();
    let cached = read("location");
    let observation = read("weather");
    let cachedAurora = read("aurora");
    let lastLive = false;
    let pending;
    let disposed = false;
    const stamp = time => new Date(time).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
    function display(astro, live) {
      lastLive = Boolean(live);
      const d = dict();
      const place = cached || {city:d.defaultCity, lat:39.9042, lon:116.4074, tzOffsetMinutes:480, headingDeg:180, showConstellations:false, lang:activeLang};
      const displayLang = pickLang(place.lang || activeLang);
      astro ||= computeAstronomy({
        date: new Date(),
        lat: place.lat,
        lon: place.lon,
        tzOffsetMinutes: place.tzOffsetMinutes,
        headingDeg: place.headingDeg ?? 180,
        showConstellations: Boolean(place.showConstellations),
        lang: displayLang
      });
      const w = observation?.city === place.city ? observation : null;
      engine.setState({astronomy:astro, weatherCategory:w?.category || "clear", weather:w, aurora:cachedAurora});
      const lum = typeof engine.getLuminance === "function" ? engine.getLuminance() : (astro.sunElevDeg < 3 ? 0.2 : 0.8);
      root.dataset.sgSky = lum >= 0.52 ? "day" : "dusk";
      syncCaption();
      updateButtonLabel(true);
      const ld = I18N[displayLang] || d;
      summary.textContent = place.city + "  " + (w ? w.temperature + "° · " + w.label : ld.noWeather);
      details.textContent = [
        w ? ld.high + " " + w.tempMax + "°   " + ld.low + " " + w.tempMin + "°" : ld.high + " —   " + ld.low + " —",
        ld.sunrise + " " + astro.sunriseText + "   " + ld.sunset + " " + astro.sunsetText,
        ld.moonAge + " " + astro.lunarAge.toFixed(1) + ld.dayUnit + " · " + astro.moonPhaseLabel,
        ld.now + " " + stamp(Date.now())
      ].join("\n");
    }
    let flight;
    function sync() {
      if (!flight) flight = fetchState().finally(() => { flight = null; });
      return flight;
    }
    async function fetchState() {
      if (disposed) return;
      pending = new AbortController();
      const timeout = setTimeout(() => pending.abort(), 10000);
      try {
        const res = await fetch("http://127.0.0.1:47890/api/state", {
          signal:pending.signal, credentials:"omit", cache:"no-store", redirect:"error"
        });
        if (!res.ok) throw Error("state unavailable");
        const {city, lang, weather:w, astronomy:a, aurora:au} = await res.json();
        if (disposed) return;
        if (!city || ![w.lat, w.lon, w.tzOffsetMinutes, a.lunarAge].every(Number.isFinite)) throw Error("invalid state");
        activeLang = pickLang(lang || activeLang);
        save("lang", activeLang);
        const live = w.source === "open-meteo";
        const same = cached?.lat === w.lat && cached?.lon === w.lon;
        cached = {
          city,
          lang:activeLang,
          lat:w.lat,
          lon:w.lon,
          tzOffsetMinutes:!live && same ? cached.tzOffsetMinutes : w.tzOffsetMinutes,
          headingDeg:a.headingDeg ?? 180,
          showConstellations:Boolean(a.showConstellations)
        };
        save("location", cached);
        if (au) {
          cachedAurora = au;
          save("aurora", au);
        }
        if (live) {
          observation = { ...w, city };
          save("weather", observation);
        } else if (!same) {
          observation = null;
          save("weather", null);
        }
        display(live ? a : null, live);
        return city;
      } catch {
        if (!disposed) display(null, false);
      } finally {
        clearTimeout(timeout);
        pending = null;
      }
    }
    display(null, false);
    refresh = sync;
    sync();
    const themeObserver = new MutationObserver(syncCaption);
    themeObserver.observe(document.body, {attributes:true, attributeFilter:["class"]});
    const timer = setInterval(sync, 60000);
    const clockTimer = setInterval(() => {
      if (!disposed) display(null, lastLive);
    }, 15000);
    teardown = () => {
      disposed = true;
      clearInterval(timer);
      clearInterval(clockTimer);
      pending?.abort();
      layoutObserver.disconnect();
      window.removeEventListener("resize", scheduleDock);
      cancelAnimationFrame(layoutFrame);
      engine.destroy();
      wide.removeEventListener("change", resizeCard);
      themeObserver.disconnect();
      delete root.dataset.sgSky;
      delete root.dataset.sgPalette;
      syncCaption();
      for (const node of document.querySelectorAll("[data-sg-role]")) delete node.dataset.sgRole;
      for (const node of [style, canvas, card]) node.remove();
    };
  }
  button.onclick = () => {
    const on = !teardown;
    save("enabled", on);
    toggle(on);
  };
  toggle(read("enabled") !== false);
  const endpoint = "http://127.0.0.1:47890/api/antigravity/";
  let listening = true;
  let handled = read("revision");
  let timeout;
  async function listen() {
    try {
      const response = await fetch(endpoint + "command", {cache:"no-store", signal:AbortSignal.timeout(5000)});
      if (!response.ok || !listening) return;
      const next = await response.json();
      if (!next.revision || next.revision === handled) return;
      palette = next.palette;
      save("palette", palette);
      save("enabled", next.enabled);
      if (next.enabled !== Boolean(teardown)) toggle(next.enabled);
      let city = "";
      if (next.enabled) {
        root.dataset.sgPalette = palette;
        syncCaption();
        city = await refresh();
        if (!city || !listening) return;
      }
      const receipt = await fetch(endpoint + "receipt", {
        method:"POST", body:JSON.stringify({revision:next.revision, city}),
        signal:AbortSignal.timeout(5000)
      });
      if (receipt.ok) {
        handled = next.revision;
        save("revision",handled);
      }
    } catch {
      // Continue using the local sky while the control panel is offline.
    } finally {
      if (listening) timeout = setTimeout(listen,2000);
    }
  }
  listen();
  window.addEventListener("pagehide", () => {
    listening = false;
    clearTimeout(timeout);
    teardown?.();
  }, {once:true});
}
if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", mount, {once:true});
else mount();



