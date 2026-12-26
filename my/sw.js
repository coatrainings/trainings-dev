// SW.JS (<site>/my/): makes My Trainings installable as an app. It keeps the app's own small pages and icons,
// so the app opens even on a weak connection; My Trainings itself always comes fresh from Google.
// Its copies are named after its own folder. Other pages on the same host (the scanner, a DEV site) have theirs: never delete those.
const MINE = "my-trainings:" + new URL("./", self.location).pathname + ":", CACHE = MINE + "v4";
const SHELL = ["./", "./console/", "./back.js", "./bar.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png", "./icons/favicon-32.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE && (n.startsWith(MINE) || n === "my-trainings-v1" && MINE === "my-trainings:/my/:")).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
// the app's pages: the newest from the network, the saved copy when there is no connection
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); if (r.ok) caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./"))));
});
