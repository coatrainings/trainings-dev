// A device whose clock is off, and a void with its reason (S140): node tests/clock.js [--shots <folder>]. Made-up data only.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
const shots = process.argv.indexOf("--shots") > 0 ? process.argv[process.argv.indexOf("--shots") + 1] : "";
let passed = 0, failed = 0; const check = (n, ok, x) => { ok ? passed++ : failed++; console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || x === undefined ? "" : "  -> " + JSON.stringify(x))); };
(async () => {
  const server = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); }).listen(0);
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
  const MIN = 60000;
  async function open(shift, o) {
    o = o || {}; const calls = [], st = { online: true, now: o.now !== false, delay: o.delay || 0 }, ctx = await browser.newContext({ viewport: o.vp || { width: 1366, height: 700 }, permissions: ["camera"], serviceWorkers: "block" }), page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(String(e)));
    await page.addInitScript(s => { const R = Date, r = R.now.bind(R); window.__shift = s; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(r() + window.__shift); } static now() { return r() + window.__shift; } }; }, shift);
    await ctx.route(u => u.hostname === "backend.test", async route => {
      if (!st.online) return route.abort("internetdisconnected"); const q = route.request(), send = b => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(b) });
      if (q.method() === "GET") { if (st.delay) await new Promise(f => setTimeout(f, st.delay)); return send(Object.assign({ title: "Sample Seminar", present: 0, total: 5 }, st.now ? { now: Date.now() } : {})); }
      const b = JSON.parse(q.postData()); calls.push(b); send(b.action === "voidScan" && !b.reason ? { status: "error", code: "REASON", message: "Type the reason for voiding this scan." } : { status: "success", message: "Welcome", person: { id: "1", name: "Sample Person", office: "Sample" } });
    });
    await page.goto("http://localhost:" + server.address().port + "/?scriptUrl=" + encodeURIComponent("https://backend.test/s/X/exec") + "&tid=T1&k=" + "a".repeat(64));
    await page.waitForTimeout(700 + st.delay); return { page, ctx, calls, st, errs, strip: () => page.evaluate(() => { const e = document.getElementById("coa-clock"); return e.hidden ? "" : e.textContent; }), scan: id => page.evaluate(i => { coaSubmit_(i, "camera"); }, id) };
  }
  const near = t => Math.abs(new Date(t) - Date.now()) < 15000;

  let a = await open(0); check("a right clock: no strip", await a.strip() === ""); await a.scan("1-AAAA"); await a.page.waitForTimeout(300); check("and nothing more is sent with the scan", near(a.calls[0].timestamp) && !("clockOff" in a.calls[0]), a.calls[0]); await a.ctx.close();
  a = await open(MIN); check("1 minute off: no strip", await a.strip() === ""); await a.ctx.close();
  a = await open(0, { delay: 5000 }); check("a slow answer is not taken for a wrong clock", await a.strip() === ""); await a.ctx.close();
  a = await open(-90 * MIN, { now: false }); check("an engine from before: no check, the device's time", await a.strip() === ""); await a.scan("1-AAAA"); await a.page.waitForTimeout(300); check("as before", !("clockOff" in a.calls[0]) && !near(a.calls[0].timestamp)); await a.ctx.close();

  a = await open(-90 * MIN); check("90 minutes behind: the strip", /clock is 1 hour 30 min behind\. The right time is used\. Please correct the clock\.$/.test(await a.strip()), await a.strip());
  await a.scan("1-AAAA"); await a.page.waitForTimeout(300); check("the scan has the right time and says how far off", near(a.calls[0].timestamp) && a.calls[0].clockOff === -90 && !("clockKept" in a.calls[0]), a.calls[0]);
  if (shots) await a.page.screenshot({ path: shots + "/clock-1366.png" });
  a.st.online = false; await a.ctx.setOffline(true); await a.scan("2-BBBB"); await a.page.waitForTimeout(200); check("offline after the check: kept with the right time", await a.page.evaluate(() => offlineQueue.length === 1 && offlineQueue[0].clock === -90));
  check("and it is not among those to look at", !/waiting/.test(await a.strip())); a.st.online = true; await a.ctx.setOffline(false); await a.page.evaluate(() => syncOfflineQueue()); await a.page.waitForTimeout(500);
  check("sent later with the right time", a.calls.some(c => c.id === "2-BBBB" && near(c.timestamp) && c.clockOff === -90));
  await a.page.evaluate(() => { coaSeen["1"] = Date.now(); window.__shift = 0; }); await a.page.waitForTimeout(3500); check("the clock is corrected: the strip goes away", await a.strip() === "", await a.strip());
  check("and nobody is held back by the one-minute rule", await a.page.evaluate(() => !coaSeen["1"])); await a.scan("3-CCCC"); await a.page.waitForTimeout(300); const c3 = a.calls.find(c => c.id === "3-CCCC"); check("the next scan is as usual", near(c3.timestamp) && !("clockOff" in c3), c3);
  check("no errors on the page", !a.errs.length, a.errs); await a.ctx.close();

  a = await open(40 * MIN, { now: true }); await a.page.evaluate(() => { coaClock = null; offlineQueue = [{ id: "4-DDDD", timestamp: new Date().toISOString(), scanId: "S-1", clock: null }, { id: "5-EEEE", timestamp: new Date().toISOString(), scanId: "S-2" }]; isSyncing = true; return refreshAttendanceCount(); });
  check("scans from before the check are counted on the strip", /40 minutes ahead.* 2 waiting scans were made before/.test(await a.strip()), await a.strip());
  await a.page.evaluate(() => { isSyncing = false; return syncOfflineQueue(); }); await a.page.waitForTimeout(500); const k = a.calls.filter(c => /^[45]-/.test(c.id)); check("they keep the device's time, and say so", k.length === 2 && k.every(c => c.clockKept === true && c.clockOff === 40 && !near(c.timestamp)), k); await a.ctx.close();

  // opened without internet, then online: the waiting scans are not sent before the clock is checked
  a = await open(-90 * MIN); await a.ctx.setOffline(true); await a.page.evaluate(() => { coaClock = null; }); await a.scan("6-FFFF"); await a.page.waitForTimeout(200); check("made before a check", await a.page.evaluate(() => offlineQueue.length === 1 && offlineQueue[0].clock === null));
  a.st.delay = 700; await a.ctx.setOffline(false); await a.page.waitForTimeout(2200); const f6 = a.calls.filter(c => c.id === "6-FFFF"); check("back online: sent once, after the check, and it says so", f6.length === 1 && f6[0].clockKept === true && f6[0].clockOff === -90, f6); await a.ctx.close();
  a = await open(-90 * MIN, { delay: 0 }); await a.page.evaluate(() => { coaClock = null; }); a.st.delay = 700; await a.scan("7-GGGG"); await a.page.waitForTimeout(1600); const g7 = a.calls.filter(c => c.id === "7-GGGG"); check("a scan in the first moment waits for the check too", g7.length === 1 && g7[0].clockKept === true, g7); await a.ctx.close();

  for (const vp of [{ width: 1366, height: 700 }, { width: 740, height: 800 }, { width: 390, height: 780 }]) {
    a = await open(-90 * MIN, { vp }); const p = a.page;
    check(vp.width + ": the strip is no wider than the screen", await p.evaluate(() => { const e = document.getElementById("coa-clock"), w = document.documentElement.scrollWidth; e.hidden = true; const without = document.documentElement.scrollWidth; e.hidden = false; return w === without; }));
    check(vp.width + ": the strip is on the screen", await p.evaluate(() => { const r = document.getElementById("coa-clock").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.width > 200; }));
    if (shots) await p.screenshot({ path: shots + "/strip-" + vp.width + ".png" });
    await p.evaluate(() => { manualPin = "1234"; manualEl("manual-modal") && (manualEl("manual-modal").hidden = false); openManualModal && openManualModal(); }).catch(() => {});
    await p.evaluate(() => { voidSelected = { person: { id: "1", name: "Sample Person" }, scan: { label: "8:01 AM, Morning In", row: 2, stamp: "x" } }; showVoidConfirm(); }); await p.waitForTimeout(200);
    if (shots) await p.screenshot({ path: shots + "/void-" + vp.width + ".png" });
    await p.evaluate(() => confirmVoid()); check(vp.width + ": a void with no reason is not sent", !a.calls.some(c => c.action === "voidScan") && await p.evaluate(() => manualEl("void-error").textContent) === "Choose the reason.");
    await p.selectOption("#void-why", "other"); await p.evaluate(() => confirmVoid()); check("Other asks for the words", await p.evaluate(() => !manualEl("void-reason").hidden && manualEl("void-error").textContent === "Type the reason."));
    if (vp.width === 390) await p.fill("#void-reason", "Scanned a friend's code"); else await p.selectOption("#void-why", "Wrong person");
    await p.evaluate(() => confirmVoid()); await p.waitForTimeout(200); const v = a.calls.find(c => c.action === "voidScan"); check("the void is sent with its reason", v && v.reason === (vp.width === 390 ? "Scanned a friend's code" : "Wrong person"), v); check("no errors on the page", !a.errs.length, a.errs); await a.ctx.close();
  }
  await browser.close(); server.close(); console.log("\n" + passed + " passed, " + failed + " failed"); process.exit(failed ? 1 : 0);
})();
