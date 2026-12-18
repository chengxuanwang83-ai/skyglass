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
    now: "当前",
    camFmt: "朝向 {dir} {deg}° · 仰角 {pitch}°",
    reset: "回正",
    star: "恒星",
    planet: "行星",
    sat: "空间站",
    comet: "彗星",
    magUnit: "等"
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
    now: "Now",
    camFmt: "View {dir} {deg}° · Pitch {pitch}°",
    reset: "Reset",
    star: "Star",
    planet: "Planet",
    sat: "Station",
    comet: "Comet",
    magUnit: "mag"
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
    now: "現在",
    camFmt: "方角 {dir} {deg}° · 仰角 {pitch}°",
    reset: "リセット",
    star: "恒星",
    planet: "惑星",
    sat: "宇宙ステーション",
    comet: "彗星",
    magUnit: "等"
  }
};
const pickLang = v => (v === "en" ? "en" : v === "ja" ? "ja" : "zh");
function mount() {
  if (!document.body) return;
  if (typeof globalThis.__skyGlassCleanup === "function") {
    try { globalThis.__skyGlassCleanup(); } catch {}
  }
  if (document.getElementById("sg-switch")) return;
  const root = document.documentElement;
  if (typeof skyGlassRefreshCaption === "function") globalThis.__SKYGLASS_ASAR_PATCHED__ = true;
  const syncCaption = () => {
    if (typeof skyGlassRefreshCaption === "function") {
      skyGlassRefreshCaption().catch(() => {});
    } else if (typeof window.electronNativeAPI?.setTitleBarOverlay === "function" && root.hasAttribute("data-sg-sky")) {
      const cs = getComputedStyle(root);
      const color = cs.getPropertyValue("--sg-caption").trim();
      const symbolColor = cs.getPropertyValue("--sg-ink").trim();
      if (color && symbolColor) {
        window.electronNativeAPI.setTitleBarOverlay({ color, symbolColor }).catch(() => {});
      }
    }
  };
  let activeLang = pickLang(read("lang"));
  const dict = () => I18N[activeLang] || I18N.zh;
  const button = document.createElement("button");
  button.id = "sg-switch";
  button.type = "button";
  button.title = dict().title;
  const switchStyle = document.createElement("style");
  switchStyle.textContent = "#sg-switch{position:fixed;right:196px;top:6px;z-index:9999;-webkit-app-region:no-drag;font:12px system-ui;color:CanvasText;background:rgba(255,255,255,.10);border:1px solid rgba(160,195,235,.28);backdrop-filter:blur(12px);border-radius:20px;padding:3px 10px;cursor:pointer}";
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
    const newChatRe = /^(?:\+\s*)?(new conversation|新建对话|新对话)(?:\b|(?=[A-Z0-9⌘⌃⌥⇧])|$)/i;
    const navRe = /^(automations|plugins|settings|自动化|插件|设置)$/i;
    const disclosureRe = /^(show\s+(\d+\s+)?(more|less|all)|hide|显示全部|展开全部|展开更多|查看更多|收起)$/i;
    const selectionRe = /\b(quote|side question)\b|(引用|侧边提问)/i;
    let snowTimer = 0;
    let mistTimer = 0;
    let lastSnowShedAt = 0;
    const bumpMistClear = () => {
      root.style.setProperty("--sg-mist-clear", "0.22");
      clearTimeout(mistTimer);
      mistTimer = setTimeout(() => root.style.removeProperty("--sg-mist-clear"), 4000);
    };
    const bumpSnowShed = () => {
      const nowMs = Date.now();
      if (nowMs - lastSnowShedAt >= 900) {
        lastSnowShedAt = nowMs;
        if (typeof engine.shedSnow === "function") engine.shedSnow(0.45);
      }
      root.style.setProperty("--sg-snow-depth", "0.35");
      clearTimeout(snowTimer);
      snowTimer = setTimeout(() => root.style.removeProperty("--sg-snow-depth"), 3500);
      bumpMistClear();
    };
    const updateSplashBoxes = () => {
      if (typeof engine.setSplashTargets !== "function") return;
      if (root.dataset.sgWeatherFx !== "1") {
        engine.setSplashTargets([]);
        return;
      }
      const rects = [];
      const composer = document.querySelector(".surface-composer");
      if (composer) {
        const r = composer.getBoundingClientRect();
        if (r.width > 60 && r.top > 0) rects.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
      }
      engine.setSplashTargets(rects);
    };
    const stopSelAncestorRe = "body, #root, #app, main, .agy-shell, .agy-inset-shell, [data-message-id], [data-main-content-body]";
    const selLabelRe = /^\s*(quote|side question|引用|侧边提问)(\s+(ctrl|cmd|⌘)\+[a-z])?\s*$/i;
    const submitBtnRe = /^(submit|提交)(\s|↵|$)/i;
    const skipBtnRe = /^(skip|跳过)$/i;
    const pagerLabelRe = /\b\d+\s*\/\s*\d+\b/;
    const isLightBg = cs => {
      const m = String(cs?.backgroundColor || "").match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?/i);
      if (!m) return false;
      const a = m[4] === undefined ? 1 : Number(m[4]);
      return a > 0.35 && Number(m[1]) > 205 && Number(m[2]) > 205 && Number(m[3]) > 205;
    };
    const tagQuestionCards = () => {
      if (!document.body) return;
      const visited = new Set();
      for (const btn of document.body.querySelectorAll('button, [role="button"]')) {
        if (btn.closest('.bg-sidebar, #sg-weather, .settings-modal-container, [data-testid="pane-titlebar-toolbar"]')) continue;
        const txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
        if (!txt || (!submitBtnRe.test(txt) && !skipBtnRe.test(txt))) continue;
        let cardEl = null;
        let cur = btn.parentElement;
        for (let d = 0; cur && d < 7; d++, cur = cur.parentElement) {
          if (cur.matches(stopSelAncestorRe)) break;
          const r = cur.getBoundingClientRect();
          if (r.width < 220 || r.width > 1280 || r.height < 80 || r.height > 720) continue;
          const cardText = (cur.textContent || "").replace(/\s+/g, " ");
          const btns = cur.querySelectorAll('button, [role="button"]');
          let hasSubmit = false;
          let hasSkip = false;
          for (const b of btns) {
            const bt = (b.textContent || "").replace(/\s+/g, " ").trim();
            if (submitBtnRe.test(bt)) hasSubmit = true;
            else if (skipBtnRe.test(bt)) hasSkip = true;
          }
          const hasSignal = (hasSubmit && hasSkip) || (hasSubmit && (pagerLabelRe.test(cardText) || /Other \(write your answer\)|其他（请填写|自定义回复/.test(cardText)));
          if (!hasSignal) continue;
          const cs = getComputedStyle(cur);
          const hasSurface = (cs.backgroundColor && cs.backgroundColor !== "transparent" && cs.backgroundColor !== "rgba(0, 0, 0, 0)") ||
            cs.boxShadow !== "none" ||
            cur.matches('.surface-opaque, .surface-composer, .rounded-xl, .rounded-2xl, .rounded-lg, [role="dialog"]');
          if (hasSurface) cardEl = cur;
        }
        if (!cardEl || visited.has(cardEl)) continue;
        visited.add(cardEl);
        setRole(cardEl, "question-card");
        for (const b of cardEl.querySelectorAll('button, [role="button"]')) {
          const bt = (b.textContent || "").replace(/\s+/g, " ").trim();
          if (submitBtnRe.test(bt)) setRole(b, "question-submit");
          else if (skipBtnRe.test(bt)) setRole(b, "question-skip");
        }
        for (const el of cardEl.querySelectorAll("*")) {
          if (el.closest('[data-sg-role="question-submit"]')) continue;
          if (el.dataset.sgRole) continue;
          if (isLightBg(getComputedStyle(el))) setRole(el, "question-surface");
        }
      }
    };
    const tagSelectionPopovers = () => {
      if (!document.body) return;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const raw = (node.nodeValue || "").replace(/\s+/g, " ").trim();
        if (!raw || raw.length > 36 || !selLabelRe.test(raw)) continue;
        const parentEl = node.parentElement;
        if (!parentEl) continue;
        if (parentEl.closest('[data-markdown-root], .agy-user-bubble, .bg-sidebar, [data-testid="pane-titlebar-toolbar"]')) continue;
        let cur = parentEl;
        for (let d = 0; cur && d < 6; d++, cur = cur.parentElement) {
          if (cur.matches(stopSelAncestorRe)) break;
          if (cur.matches('button, a, [role="button"], [role="menuitem"]')) {
            setRole(cur, "selection-btn");
          }
          const r = cur.getBoundingClientRect();
          if (r.width <= 24 || r.width >= 560 || r.height <= 14 || r.height >= 120) continue;
          const cs = getComputedStyle(cur);
          if (d <= 1 || (cs.backgroundColor && cs.backgroundColor !== "transparent" && cs.backgroundColor !== "rgba(0, 0, 0, 0)") || cs.boxShadow !== "none" || cur.matches('[role="toolbar"], .rounded-full, .rounded-lg, .surface-opaque')) {
            setRole(cur, "selection-bar");
          }
        }
      }
    };
    const winCtrlMinRe = /(^|[-_\s])(minimize|最小化)($|[-_\s])/i;
    const winCtrlMaxRe = /(^|[-_\s])(maximize|unmaximize|restore|最大化|还原|恢复|元に戻す)($|[-_\s])/i;
    const winCtrlCloseRe = /(^|[-_\s])(close|关闭|閉じる)($|[-_\s])/i;
    const tagWindowControls = () => {
      if (!document.body) return;
      for (const btn of document.body.querySelectorAll('button, a, [role="button"]')) {
        if (btn.closest('#sg-switch, .bg-sidebar, [role="menu"], [role="dialog"], [role="tooltip"], [data-hover-card-popup]')) continue;
        const r = btn.getBoundingClientRect();
        if (r.width <= 0 || r.width > 96 || r.height <= 0 || r.height > 64 || r.top > 16 || r.bottom > 68 || r.right < window.innerWidth - 240) continue;
        const label = [btn.getAttribute("aria-label"), btn.getAttribute("title"), btn.getAttribute("data-testid")].filter(Boolean).join(" ").trim();
        if (!label) continue;
        const isClose = winCtrlCloseRe.test(label);
        if (!isClose && !winCtrlMinRe.test(label) && !winCtrlMaxRe.test(label)) continue;
        setRole(btn, isClose ? "window-control-close" : "window-control");
        let cur = btn.parentElement;
        for (let d = 0; cur && d < 4; d++, cur = cur.parentElement) {
          if (cur.matches("body, #root, #app, main, .agy-shell, .agy-inset-shell")) break;
          const pr = cur.getBoundingClientRect();
          if (pr.top <= 16 && pr.bottom <= 68 && pr.right >= window.innerWidth - 24 && pr.width <= 280) {
            if (!cur.dataset.sgRole) setRole(cur, "window-controls-wrap");
          } else {
            break;
          }
        }
      }
      for (const el of document.body.querySelectorAll('header, header *, [data-testid*="window"], [class*="window-control"], [class*="titlebar"], body > div, #root > div, .agy-shell > div')) {
        if (el.dataset.sgRole || el.closest('#sg-switch, .bg-sidebar, [role="menu"], [role="dialog"], [role="tooltip"], [data-hover-card-popup]')) continue;
        const r = el.getBoundingClientRect();
        if (r.top <= 8 && r.bottom <= 64 && r.right >= window.innerWidth - 16 && r.width >= 48 && r.width <= 240 && r.height >= 16 && r.height <= 64 && isLightBg(getComputedStyle(el))) {
          setRole(el, "window-controls-wrap");
        }
      }
    };
    const placeSwitch = () => {
      let minLeft = Infinity;
      for (const el of document.querySelectorAll('[data-testid="toggle-aux-sidebar"], [data-testid="toggle-maximize-pane"], [data-testid="pane-titlebar-toolbar"] button, [data-sg-role="window-control"], [data-sg-role="window-control-close"], [data-sg-role="window-controls-wrap"]')) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && r.top <= 52 && r.bottom >= 4 && r.right >= window.innerWidth - 360 && r.left >= window.innerWidth - 380) {
          if (r.left < minLeft) minLeft = r.left;
        }
      }
      if (Number.isFinite(minLeft)) {
        button.style.right = Math.min(360, Math.max(145, Math.ceil(window.innerWidth - minLeft) + 10)) + "px";
      }
    };
    const tagChrome = () => {
      const sidebar = document.querySelector(".agy-shell .bg-sidebar");
      if (sidebar) {
        for (const el of sidebar.querySelectorAll('button, a, [role="button"]')) {
          if (el.querySelector('button, a, [role="button"]')) continue;
          const rawText = (el.textContent || "").replace(/\s+/g, " ").trim();
          const kbdText = el.querySelector("kbd")?.textContent?.trim();
          const cleanText = kbdText && rawText.endsWith(kbdText) ? rawText.slice(0, -kbdText.length).trim() : rawText;
          const text = cleanText || (el.getAttribute("aria-label") || "").trim();
          if (!text && !el.classList.contains("agy-sidebar-raised")) continue;
          if (el.classList.contains("agy-sidebar-raised") || (text.length <= 40 && newChatRe.test(text))) {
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
      tagSelectionPopovers();
      tagQuestionCards();
      tagWindowControls();
      placeSwitch();
      const settings = document.querySelector(".settings-modal-container");
      if (settings) {
        for (const el of settings.querySelectorAll('button, a, [role="button"]')) {
          if (el.querySelector('button, a, [role="button"]')) continue;
          const text = ((el.textContent || "").replace(/\s+/g, " ").trim()) || (el.getAttribute("aria-label") || "").trim();
          if (text && text.length <= 32 && disclosureRe.test(text)) setRole(el, "disclosure");
        }
      }
      updateSplashBoxes();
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
    layoutObserver.observe(document.documentElement, {childList:true, subtree:true});
    window.addEventListener("resize", scheduleDock);
    const selTimers = [];
    const scheduleSelectionTag = () => {
      scheduleDock();
      while (selTimers.length) clearTimeout(selTimers.pop());
      for (const ms of [40, 140, 320]) selTimers.push(setTimeout(tagSelectionPopovers, ms));
    };
    document.addEventListener("mouseup", scheduleSelectionTag);
    document.addEventListener("keyup", scheduleSelectionTag);
    document.addEventListener("selectionchange", scheduleSelectionTag);
    let camHudTimer = 0;
    const camHud = document.createElement("div");
    camHud.id = "sg-cam-hud";
    const camText = document.createElement("span");
    const camReset = document.createElement("button");
    camReset.id = "sg-cam-reset";
    camReset.type = "button";
    camHud.append(camText, camReset);
    document.body.append(camHud);
    const showCamHud = () => {
      const ld = dict();
      const deg = Math.round(cached?.headingDeg ?? 180);
      const pitch = Math.round(cached?.pitchDeg ?? 32);
      const dirs = { zh: ["正北", "东北", "正东", "东南", "正南", "西南", "正西", "西北"], en: ["N", "NE", "E", "SE", "S", "SW", "W", "NW"], ja: ["北", "北東", "東", "南東", "南", "南西", "西", "北西"] }[activeLang];
      const dir = dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
      camText.textContent = ld.camFmt.replace("{dir}", dir).replace("{deg}", String(deg)).replace("{pitch}", String(pitch));
      camReset.textContent = ld.reset;
      camHud.classList.add("visible");
      clearTimeout(camHudTimer);
      camHudTimer = setTimeout(() => camHud.classList.remove("visible"), 2200);
    };
    const saveCameraToPanel = () => {
      if (!cached) return;
      save("location", cached);
      fetch("http://127.0.0.1:47890/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ headingDeg: Math.round(cached.headingDeg ?? 180), pitchDeg: Math.round(cached.pitchDeg ?? 32) }),
        signal: AbortSignal.timeout(4000)
      }).then(() => sync()).catch(() => {});
    };
    camReset.onclick = () => {
      if (!cached) cached = { city: dict().defaultCity, lat: 39.9042, lon: 116.4074, tzOffsetMinutes: 480, headingDeg: 180, pitchDeg: 32 };
      cached.headingDeg = 180;
      cached.pitchDeg = 32;
      display(null, lastLive);
      showCamHud();
      saveCameraToPanel();
    };
    let skyDrag = null;
    let suppressCtxUntil = 0;
    let dragRaf = 0;
    const onCamMouseDown = ev => {
      if (ev.button !== 2) return;
      if (ev.target?.closest?.("input, textarea, [contenteditable='true'], .monaco-editor, .xterm, #sg-cam-hud")) return;
      skyDrag = {
        startX: ev.clientX,
        startY: ev.clientY,
        startHeading: Number(cached?.headingDeg ?? 180),
        startPitch: Number(cached?.pitchDeg ?? 32),
        moved: false
      };
    };
    const onCamMouseMove = ev => {
      if (!skyDrag) return;
      const dx = ev.clientX - skyDrag.startX;
      const dy = ev.clientY - skyDrag.startY;
      if (!skyDrag.moved && Math.hypot(dx, dy) <= 8) return;
      skyDrag.moved = true;
      if (!cached) cached = { city: dict().defaultCity, lat: 39.9042, lon: 116.4074, tzOffsetMinutes: 480 };
      cached.headingDeg = ((skyDrag.startHeading - dx * 0.25) % 360 + 360) % 360;
      cached.pitchDeg = Math.max(5, Math.min(85, skyDrag.startPitch + dy * 0.18));
      showCamHud();
      if (!dragRaf) dragRaf = requestAnimationFrame(() => { dragRaf = 0; if (!disposed) display(null, lastLive); });
    };
    const onCamMouseUp = () => {
      if (!skyDrag) return;
      const didMove = skyDrag.moved;
      skyDrag = null;
      if (didMove) {
        suppressCtxUntil = Date.now() + 400;
        saveCameraToPanel();
      }
    };
    const onCamContextMenu = ev => {
      if (Date.now() < suppressCtxUntil) {
        ev.preventDefault();
        ev.stopPropagation();
        suppressCtxUntil = 0;
      }
    };
    document.addEventListener("mousedown", onCamMouseDown, true);
    window.addEventListener("mousemove", onCamMouseMove);
    window.addEventListener("mouseup", onCamMouseUp);
    document.addEventListener("contextmenu", onCamContextMenu, true);

    // Non-intrusive hover star inspector over blank background sky (260ms dwell)
    const skyTip = document.createElement("div");
    skyTip.id = "sg-sky-tip";
    document.body.append(skyTip);
    const uiSkipSel = "[data-markdown-root], .agy-user-bubble, .surface-composer, .bg-sidebar, [data-testid='pane-titlebar-toolbar'], [data-side-panel-body], #sg-weather, #sg-cam-hud, #sg-switch, button, a, input, textarea, [role='dialog'], [role='menu']";
    let tipDwellTimer = 0;
    const hideSkyTip = () => {
      clearTimeout(tipDwellTimer);
      tipDwellTimer = 0;
      if (skyTip.style.display !== "none") skyTip.style.display = "none";
    };
    const showSkyTipAt = (cx, cy) => {
      if (typeof engine.hitTestSky !== "function" || !window.innerWidth || !window.innerHeight) return;
      const hit = engine.hitTestSky(cx / window.innerWidth, cy / window.innerHeight);
      if (!hit) {
        skyTip.style.display = "none";
        return;
      }
      const ld = dict();
      const kindMap = { star: ld.star, planet: ld.planet, sat: ld.sat, comet: ld.comet };
      const subText = hit.subtitle ? " · " + hit.subtitle : "";
      const magText = Number.isFinite(Number(hit.mag)) ? " · " + Number(hit.mag).toFixed(1) + ld.magUnit : "";
      skyTip.textContent = (kindMap[hit.kind] || ld.star) + " " + hit.name + subText + magText + " · " + hit.alt + "°";
      skyTip.style.left = Math.min(window.innerWidth - 220, cx + 14) + "px";
      skyTip.style.top = Math.max(12, cy - 28) + "px";
      skyTip.style.display = "block";
    };
    const onTipMouseMove = ev => {
      if (skyDrag) { hideSkyTip(); return; }
      if (ev.target?.closest?.(uiSkipSel)) { hideSkyTip(); return; }
      const x = ev.clientX;
      const y = ev.clientY;
      if (skyTip.style.display === "block") {
        showSkyTipAt(x, y);
        return;
      }
      clearTimeout(tipDwellTimer);
      tipDwellTimer = setTimeout(() => { if (!disposed) showSkyTipAt(x, y); }, 260);
    };
    window.addEventListener("mousemove", onTipMouseMove);
    window.addEventListener("wheel", hideSkyTip, { passive: true });
    document.addEventListener("mousedown", hideSkyTip, true);
      const wide = matchMedia("(min-width: 920px)");
    const resizeCard = () => { card.open = wide.matches; };
    wide.addEventListener("change", resizeCard);
    resizeCard();
    let cached = read("location");
    let observation = read("weather");
    let cachedAurora = read("aurora");
    let cachedSats = read("satellites");
    let cachedComets = read("comets");
    let lastLive = false;
    let pending;
    let disposed = false;
    const onComposerType = ev => {
      if (ev.target && ev.target.closest && ev.target.closest(".surface-composer")) bumpSnowShed();
    };
    const onComposerHover = ev => {
      if (ev.target && ev.target.closest && ev.target.closest(".surface-composer")) bumpMistClear();
    };
    document.addEventListener("focusin", onComposerType);
    document.addEventListener("input", onComposerType);
    document.addEventListener("mouseover", onComposerHover);
    const stamp = time => new Date(time).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"});
    function applyLivingGlassFx(w, weatherFx, blurPx, opacityPct, atm) {
      root.dataset.sgWeatherFx = weatherFx ? "1" : "0";
      if (Number.isFinite(blurPx)) root.style.setProperty("--sg-blur", `blur(${blurPx}px) saturate(145%)`);
      if (Number.isFinite(opacityPct)) {
        const sc = Math.max(0.55, Math.min(1.4, opacityPct / 100));
        const isDayLight = (root.dataset.sgSky === "day" && root.dataset.sgPalette !== "dark") || root.dataset.sgPalette === "light";
        const basePanelAlpha = isDayLight ? 0.30 : 0.36;
        root.style.setProperty("--sg-panel", isDayLight ? `rgb(225 243 255 / ${(basePanelAlpha * sc).toFixed(2)})` : `rgb(14 24 46 / ${(basePanelAlpha * sc).toFixed(2)})`);
      }
      if (!weatherFx) {
        delete root.dataset.sgSnow;
        delete root.dataset.sgGlassFx;
        root.style.setProperty("--sg-frost-strength", "0");
        root.style.setProperty("--sg-mist-strength", "0");
        updateSplashBoxes();
        return;
      }
      const cat = w?.category || "clear";
      const temp = Number(w?.temperature ?? 14);
      const frostStrength = Number(atm?.deepFreezeIntensity ?? 0);
      const mistStrength = Number(atm?.mistIntensity ?? 0);
      const isSnow = cat === "snow" || cat === "sleet" || Number(w?.snowfall ?? 0) > 0;
      if (isSnow) root.dataset.sgSnow = "1";
      else delete root.dataset.sgSnow;
      root.style.setProperty("--sg-frost-strength", frostStrength.toFixed(2));
      root.style.setProperty("--sg-mist-strength", mistStrength.toFixed(2));
      if (frostStrength > 0.05) root.dataset.sgGlassFx = "deep-freeze";
      else if (mistStrength > 0.08) root.dataset.sgGlassFx = "dew";
      else if (temp >= 28 && cat === "clear") root.dataset.sgGlassFx = "warm";
      else delete root.dataset.sgGlassFx;
      updateSplashBoxes();
    }
    function display(astro, live) {
      lastLive = Boolean(live);
      const d = dict();
      const place = cached || {city:d.defaultCity, lat:39.9042, lon:116.4074, tzOffsetMinutes:480, headingDeg:180, pitchDeg:32, bortle:"auto", population:0, glassWeatherFx:true, glassOpacity:100, glassBlur:18, ecoMode:false, showConstellations:false, lang:activeLang};
      const displayLang = pickLang(place.lang || activeLang);
      const w = observation?.city === place.city ? observation : null;
      astro ||= computeAstronomy({
        date: new Date(),
        lat: place.lat,
        lon: place.lon,
        tzOffsetMinutes: place.tzOffsetMinutes,
        headingDeg: place.headingDeg ?? 180,
        pitchDeg: place.pitchDeg ?? 32,
        bortle: place.bortle || "auto",
        population: Number(place.population) || 0,
        pm25: w?.pm25 ?? 25,
        cloudCover: w?.cloudCover ?? 15,
        includeDeepStars: true,
        showConstellations: Boolean(place.showConstellations),
        lang: displayLang
      });
      engine.setState({
        astronomy:astro,
        weatherCategory:w?.category || "clear",
        weather:w,
        aurora:cachedAurora,
        satellites:cachedSats,
        comets:cachedComets,
        glassWeatherFx:place.glassWeatherFx !== false,
        ecoMode:Boolean(place.ecoMode)
      });
      const lum = typeof engine.getLuminance === "function" ? engine.getLuminance() : (astro.sunElevDeg < 3 ? 0.2 : 0.8);
      root.dataset.sgSky = lum >= 0.52 ? "day" : "dusk";
      const atmSnap = typeof engine.getAtmosphere === "function" ? engine.getAtmosphere() : null;
      applyLivingGlassFx(w, place.glassWeatherFx !== false, place.glassBlur, place.glassOpacity, atmSnap);
      syncCaption();
      updateButtonLabel(true);
      const ld = I18N[displayLang] || d;
      summary.textContent = place.city + "  " + (w ? w.temperature + "° · " + w.label : ld.noWeather);
      details.textContent = [
        w ? ld.high + " " + w.tempMax + "°   " + ld.low + " " + w.tempMin + "°" : ld.high + " —   " + ld.low + " —",
        ld.sunrise + " " + astro.sunriseText + "   " + ld.sunset + " " + astro.sunsetText,
        ld.moonAge + " " + astro.lunarAge.toFixed(1) + ld.dayUnit + " · " + astro.moonPhaseLabel,
        ld.now + " " + (astro.localTimeText || stamp(Date.now()))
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
        const {city, lang, pitchDeg, bortle, population, glassWeatherFx, glassOpacity, glassBlur, ecoMode, weather:w, astronomy:a, aurora:au, satellites:sats, comets:cmt} = await res.json();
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
          pitchDeg:pitchDeg ?? a.pitchDeg ?? 32,
          bortle:bortle || a.bortle || "auto",
          population:Number(population) || 0,
          glassWeatherFx:glassWeatherFx !== false,
          glassOpacity:glassOpacity ?? 100,
          glassBlur:glassBlur ?? 18,
          ecoMode:Boolean(ecoMode),
          showConstellations:Boolean(a.showConstellations)
        };
        save("location", cached);
        if (au) {
          cachedAurora = au;
          save("aurora", au);
        }
        if (sats) {
          cachedSats = sats;
          save("satellites", sats);
        }
        if (cmt) {
          cachedComets = cmt;
          save("comets", cmt);
        }
        if (live) {
          observation = { ...w, city };
          save("weather", observation);
        } else if (!same) {
          observation = null;
          save("weather", null);
        }
        display(null, live);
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
      clearTimeout(snowTimer);
      clearTimeout(mistTimer);
      clearTimeout(tipDwellTimer);
      while (selTimers.length) clearTimeout(selTimers.pop());
      clearTimeout(camHudTimer);
      pending?.abort();
      layoutObserver.disconnect();
      document.removeEventListener("focusin", onComposerType);
      document.removeEventListener("input", onComposerType);
      document.removeEventListener("mouseover", onComposerHover);
      document.removeEventListener("mouseup", scheduleSelectionTag);
      document.removeEventListener("keyup", scheduleSelectionTag);
      document.removeEventListener("selectionchange", scheduleSelectionTag);
      document.removeEventListener("mousedown", onCamMouseDown, true);
      window.removeEventListener("mousemove", onCamMouseMove);
      window.removeEventListener("mouseup", onCamMouseUp);
      document.removeEventListener("contextmenu", onCamContextMenu, true);
      window.removeEventListener("mousemove", onTipMouseMove);
      window.removeEventListener("wheel", hideSkyTip);
      document.removeEventListener("mousedown", hideSkyTip, true);
      window.removeEventListener("resize", scheduleDock);
      cancelAnimationFrame(layoutFrame);
      cancelAnimationFrame(dragRaf);
      engine.destroy();
      wide.removeEventListener("change", resizeCard);
      themeObserver.disconnect();
      delete root.dataset.sgSky;
      delete root.dataset.sgPalette;
      delete root.dataset.sgWeatherFx;
      delete root.dataset.sgSnow;
      delete root.dataset.sgGlassFx;
      root.style.removeProperty("--sg-blur");
      root.style.removeProperty("--sg-panel");
      root.style.removeProperty("--sg-snow-depth");
      root.style.removeProperty("--sg-frost-strength");
      root.style.removeProperty("--sg-mist-strength");
      root.style.removeProperty("--sg-mist-clear");
      syncCaption();
      button.style.right = "";
      for (const node of document.querySelectorAll("[data-sg-role]")) delete node.dataset.sgRole;
      for (const node of [style, canvas, card, camHud, skyTip]) node.remove();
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
  const cleanupMount = () => {
    listening = false;
    clearTimeout(timeout);
    teardown?.();
    button.remove();
    switchStyle.remove();
    if (globalThis.__skyGlassCleanup === cleanupMount) delete globalThis.__skyGlassCleanup;
  };
  globalThis.__skyGlassCleanup = cleanupMount;
  window.addEventListener("pagehide", cleanupMount, {once:true});
}
if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", mount, {once:true});
else mount();



