// The training's key in the scanner link (S144): node tests/link-key.js. Made-up data only.
const { chromium } = require("playwright"), http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };
let passed = 0, failed = 0; const check = (n, ok, x) => { ok ? passed++ : failed++; console.log((ok ? "  ok   " : "  FAIL ") + n + (ok || x === undefined ? "" : "  -> " + JSON.stringify(x))); };
(async () => {
  const seen = [], server = http.createServer((q, s) => { seen.push(q.url + " " + (q.headers.referer || "")); let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { "content-type": MIME[path.extname(f)] || "application/octet-stream" }); fs.createReadStream(f).pipe(s); }).listen(0);
  const browser = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] }), base = "http://localhost:" + server.address().port + "/", K1 = "a1".repeat(20), K2 = "b2".repeat(20), Q = (t, enc) => "?scriptUrl=" + (enc ? encodeURIComponent : String)("https://backend.test/s/X/exec") + "&tid=" + t;
  async function ctxOf(sw) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 700 }, permissions: ["camera"], serviceWorkers: sw ? "allow" : "block" }), page = await ctx.newPage(), keys = [], errs = []; page.on("pageerror", e => errs.push(String(e)));
    await ctx.route(u => u.hostname !== "localhost", r => { const u = new URL(r.request().url()); if (u.hostname !== "backend.test") return r.abort(); let k = u.searchParams.get("k"), t = u.searchParams.get("tid"); if (r.request().method() === "POST") { const b = JSON.parse(r.request().postData()); k = b.k; t = b.tid; } keys.push(t + ":" + k); r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ title: "Sample Seminar", present: 0, total: 5, now: Date.now() }) }); });
    return { ctx, page, keys, errs, go: async u => { keys.length = 0; await page.goto(base + u); await page.waitForTimeout(900); } };
  }
  const sent = () => seen.some(x => /[?&#]k=|a1a1a1|b2b2b2/.test(x));
  let a = await ctxOf(false), p = a.page; const last = (t, k) => a.keys.length > 0 && a.keys.every(x => x === t + ":" + k);
  await a.go(Q("T1") + "#k=" + K1); check("a new link: the engine gets the key", last("T1", K1), a.keys); check("the website never gets it", !sent()); check("the page knows its training", await p.evaluate(() => !COA_NO_LINK));
  const url1 = p.url(); await p.reload(); await p.waitForTimeout(700); check("a refresh keeps it", last("T1", K1) && p.url() === url1 && !sent());
  await p.evaluate(() => { offlineQueue.push({ id: "1-AAAA", timestamp: new Date().toISOString(), scanId: "S-1" }); localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(offlineQueue)); });
  a.keys.length = 0; await p.evaluate(k => { location.hash = "k=" + k; }, K2); await p.waitForTimeout(1400); check("another key in the same tab: the page opens again with it", a.keys.length > 0 && a.keys[a.keys.length - 1] === "T1:" + K2 && await p.evaluate(k => COA_K === k, K2), a.keys); check("and the website did not get it", !sent());
  await p.evaluate(() => { location.hash = ""; }); await p.waitForTimeout(300); check("a lost end is put back while the page is open", p.url().endsWith("#k=" + K2) && await p.evaluate(k => COA_K === k, K2));
  await a.go(Q("T2") + "#k=" + K1); check("the link of another training in the same tab", last("T2", K1), a.keys);
  await a.go(Q("T1")); check("a link without its end: it says so, and nothing is asked", await p.evaluate(() => COA_NO_LINK) && !a.keys.length, a.keys); check("in words", /Open this scanner from the training/.test(await p.textContent("body")));
  await p.evaluate(k => { location.hash = "k=" + k; }, K1); await p.waitForTimeout(1400); check("then the whole link in the same tab: it opens", last("T1", K1) && await p.evaluate(() => !COA_NO_LINK), a.keys);
  for (const enc of [false, true]) {
    await a.go(Q("T1", enc) + "&k=" + K1); check("an earlier link works" + (enc ? " (encoded)" : ""), last("T1", K1), a.keys); check("its key is moved behind #, the rest stays", p.url() === base + Q("T1", enc) + "#k=" + K1, p.url());
    seen.length = 0; await p.reload(); await p.waitForTimeout(700); check("a refresh does not send it anymore", last("T1", K1) && !sent(), seen);
  }
  await a.go("?preview=1"); check("the preview has no key, and its address stays", p.url() === base + "?preview=1"); check("no errors on the page", !a.errs.length, a.errs); await a.ctx.close();
  // the copy kept for use without internet
  a = await ctxOf(true); p = a.page; await a.go(Q("T1") + "&k=" + K1); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500); await a.go(Q("T1") + "&k=" + K1); await a.go(Q("T1") + "#k=" + K1);
  const kept = await p.evaluate(async () => { const o = []; for (const n of await caches.keys()) for (const r of await (await caches.open(n)).keys()) o.push(r.url); return o; }); check("the kept copies have no key and no training", kept.length > 3 && !kept.some(u => /[?#]/.test(u) && u.startsWith(location_(base))), kept.filter(u => /[?#]/.test(u)));
  await a.ctx.setOffline(true); await p.goto(base + Q("T2") + "#k=" + K2); await p.waitForTimeout(800); check("without internet: the page opens and reads its link", await p.evaluate(k => COA_TID === "T2" && COA_K === k, K2));
  await browser.close(); server.close(); console.log(passed + " passed, " + failed + " failed"); process.exit(failed ? 1 : 0);
  function location_(b) { return b.replace(/\/$/, ""); }
})();
