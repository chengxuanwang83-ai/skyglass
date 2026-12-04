// The host supplies the overlay height and its original title-bar palette.
// Keep the latest request so disabling the theme restores both immediately.
var skyGlassHostCaption;
function skyGlassSetCaption(options) {
  skyGlassHostCaption = options;
  return skyGlassRefreshCaption();
}
function skyGlassRefreshCaption() {
  if (!skyGlassHostCaption) return Promise.resolve();
  const options = {...skyGlassHostCaption};
  if (document.documentElement?.hasAttribute("data-sg-sky")) {
    const css = getComputedStyle(document.documentElement);
    const background = css.getPropertyValue("--sg-caption").trim();
    const foreground = css.getPropertyValue("--sg-ink").trim();
    if (background && foreground) Object.assign(options, {color:background, symbolColor:foreground});
  }
  return electron_1.ipcRenderer.invoke("window:set-title-bar-overlay", options);
}
