// BACK.JS (<site>/my/): the Back button of the phone (owner, 2026-12-25), for My Trainings (./) and the consoles (./console/).
// The page from Google sits in a frame, so Android's Back knew only this page and closed the app. Now each tap inside adds one step to this page's
// history (up to 12), and Back takes one away and asks the page inside first: close the window on top, or show the page before.
//   inside → here   { coaBack: "ready" | "tap" | "done" | "none" }      here → inside   { coaBack: "back" }
// "none": nothing is left to go back to. On My Trainings a note says so, and the next Back leaves; in a console it goes back to My Trainings.
// One step for each tap, never several at once: Chrome skips the steps that a page adds by itself.
// Phones, tablets and the installed app only. In a computer's browser the Back button stays as it is. An older engine never says "tap", so nothing changes.
(function () {
  var app = false, touch = false; try { app = window.matchMedia("(display-mode: standalone), (display-mode: window-controls-overlay)").matches || window.navigator.standalone === true; touch = window.matchMedia("(pointer: coarse)").matches; } catch (e) { return; }
  if (!app && !touch) return;
  var MAX = 12, OK = /^https:\/\/([a-z0-9-]+\.)*(googleusercontent|google)\.com$/, CONSOLE = /\/console\/(index\.html)?$/.test(location.pathname);
  var at = function (s) { return s && Number(s.coaBack) || 0; }, cur = at(history.state), inside = null, own = false;
  function ask() { try { inside.w.postMessage({ coaBack: "back" }, inside.o); return true; } catch (e) { return false; } }
  function step() { history.pushState({ coaBack: ++cur }, "", location.href); }
  function drop(n) { if (n) { own = true; history.go(-n); } }                      // our own steps taken away: nothing is asked
  function note(t) {
    var d = document.getElementById("bknote"); if (d) d.remove(); d = document.createElement("div"); d.id = "bknote"; d.setAttribute("role", "status"); d.textContent = t;
    d.style.cssText = "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);z-index:9;background:#1e293b;color:#fff;font:14px Arial,Helvetica,sans-serif;padding:11px 18px;border-radius:22px;max-width:86%;text-align:center;box-shadow:0 6px 20px rgba(15,23,42,.35)";
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3000);
  }
  function none() {
    if (!CONSOLE) { drop(cur); note("Press Back again to close My Trainings."); return; }
    var going = false; window.addEventListener("beforeunload", function () { going = true; }, { once: true });
    history.go(-(cur + 1));                                                         // the page before the console; on a slow connection it takes a while
    setTimeout(function () { if (going) return; drop(cur); note("Press Back again to close this console."); }, 1200);      // there is none: it was opened on its own
  }
  window.addEventListener("message", function (e) {
    var d = (e.data || {}).coaBack; if (!d || !e.source || !OK.test(e.origin)) return;
    inside = { w: e.source, o: e.origin };
    if (d === "tap" && cur < MAX) step(); else if (d === "none") none(); else if (d === "done" && !cur) step();      // a window over a page that one tap opened
  });
  window.addEventListener("popstate", function (e) {
    var was = cur; cur = at(e.state); if (own) { own = false; return; }
    if (cur < was && inside && !ask()) none();
  });
})();
