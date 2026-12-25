// Offline support for the home-screen web app. The page itself is fetched fresh when online,
// so updates arrive on their own; everything falls back to the cache when offline.
const CACHE = "hdh-__VERSION__";
const FILES = ["./", "index.html", "fonts.css", "manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png", __FONTS__];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put("index.html", copy));
      return res;
    }).catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});

// Leaderboard notifications (server/board.js sends them; one at a time, a new one replaces the last)
self.addEventListener("push", (e) => {
  let n = {};
  try { n = e.data.json(); } catch (err) { /* shown without its words */ }
  e.waitUntil(self.registration.showNotification(n.title || "100 Days Hard", { body: n.text || "There's news on the board", icon: "icons/icon-192.png", tag: "board" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => {
    if (l.length) { l[0].postMessage("board"); return l[0].focus(); }
    return self.clients.openWindow("./#board");
  }));
});
