// BAR.JS (<site>/my/): the installed app on a computer without its title bar (owner, 2026-12-26), for My Trainings (./) and the consoles (./console/).
// Chrome and Edge call it Window Controls Overlay (manifest: display_override). The person turns it on once, with the small arrow in the title bar.
// Minimize, maximize and close stay. This page keeps a thin strip beside them: it moves the window, and nothing of the page is ever under the buttons.
// The page inside tells its colors, { coaBar: { w, l, r } }: the width and color of the sidebar, and the color of the bar beside it. So the strip looks like a part of them.
// With the title bar on, only its color follows the sidebar. Phones, tablets and browsers without this feature: nothing changes.
(function () {
  if (!("windowControlsOverlay" in navigator)) return;
  var OK = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent|google)\.com$/, COLOR = /^(#[0-9a-f]{6}|rgba?\([\d., %\/]+\)|color\(srgb [\d.e\- %\/]+\))$/i, KEY = "coaMyTrainingsBar:" + location.pathname.replace(/console\/(index\.html)?$/, "").replace(/index\.html$/, "");
  var WCO = window.matchMedia("(display-mode: window-controls-overlay)"), meta = document.querySelector('meta[name="theme-color"]'), now = { w: 0, l: "#0f766e", r: "#0f766e" };
  var st = document.createElement("style"), bar = document.createElement("div"); bar.id = "tbar"; bar.setAttribute("aria-hidden", "true");
  st.textContent = ":root { --tbh:env(titlebar-area-height, 0px); } #tbar { display:none; } @media (display-mode: window-controls-overlay) {" +
    " #tbar { display:block; position:fixed; left:0; right:0; top:0; height:var(--tbh); z-index:2; -webkit-app-region:drag; app-region:drag; user-select:none; }" +
    " body > iframe { top:var(--tbh); height:calc(100% - var(--tbh)); } }";
  document.head.appendChild(st); document.body.appendChild(bar);
  function good(m) { return !!m && typeof m.w === "number" && m.w >= 0 && m.w < 2000 && COLOR.test(m.l) && COLOR.test(m.r); }
  function paint() {
    bar.style.background = "linear-gradient(90deg, " + now.l + " " + now.w + "px, " + now.r + " " + now.w + "px)";
    if (meta) meta.content = WCO.matches ? now.r : now.l;                            // the color under the window buttons, or of the title bar
  }
  try { var k = JSON.parse(localStorage.getItem(KEY) || "null"); if (good(k)) now = k; } catch (e) { /* the first colors */ }
  paint(); WCO.addEventListener("change", paint);
  window.addEventListener("message", function (e) {
    var m = (e.data || {}).coaBar; if (!OK.test(e.origin) || !good(m)) return;
    now = { w: m.w, l: m.l, r: m.r }; paint(); try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (x) { /* not kept */ }
  });
})();
