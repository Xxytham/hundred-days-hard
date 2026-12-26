// The home-screen web app opens from the phone's own copy, at once, on any connection or none. Each open also fetches the
// newest page in the background for the next open, so an update is at most one open away. That new page then brings in its
// own sw.js, with all its files.
// The copy is only ever replaced by the same build or a later one (<meta name="build">, the time it was built): right
// after a release GitHub can still hand out the old page for ten minutes, and an old page must never run on data that a
// newer one has already saved.
const BUILD = __BUILD__, CACHE = "hdh-" + BUILD, PAGE = "index.html";
const FILES = ["manifest.webmanifest", "icons/icon-192.png", "icons/apple-touch-icon.png", __FONTS__];
const ask = { cache: "no-cache" }; // check with the server, never take the browser's ten-minute copy

const buildOf = (html) => Number((/<meta name="build" content="(\d+)"/.exec(html) || [])[1] || 0);
const open = () => caches.open(CACHE), copy = () => open().then((c) => c.match(PAGE));
const full = () => open().then((c) => c.keys()).then((k) => k.length > FILES.length);
// Fails unless it's all of the page, of this build or later
async function check(res, build) {
  const html = res.ok && !res.redirected ? await res.clone().text() : "";
  if (!html.trimEnd().endsWith("</html>") || buildOf(html) < build) throw new Error("Not a newer page");
  return res;
}
// Only asks for the page if it's not the one we have, so a normal open costs a few hundred bytes
async function refresh() {
  const old = await copy(), tag = old && old.headers.get("etag");
  const res = await fetch(PAGE, tag ? { cache: "no-store", headers: { "If-None-Match": tag } } : ask);
  if (res.status === 304) return;
  await check(res, old ? buildOf(await old.text()) : BUILD);
  await (await open()).put(PAGE, res);
}

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    if ((await caches.keys()).some((k) => Number(k.slice(4)) > BUILD)) throw new Error("Older than the one in use");
    if (!(await full())) {
      const page = await check(await fetch(PAGE, ask), BUILD); // first, so nothing is stored for a release that isn't all there yet
      await caches.delete(CACHE);
      await (await open()).addAll(FILES.map((f) => new Request(f, ask)));
      await (await open()).put(PAGE, page);
      if (!(await full())) throw new Error("Not everything was kept");
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", (e) => { if (e.data === "refresh") e.waitUntil(refresh().catch(() => {})); }); // back on screen after an hour
self.addEventListener("fetch", (e) => {
  const req = e.request, home = new URL("./", self.location), at = new URL(req.url);
  if (req.method !== "GET" || at.origin !== home.origin) return;
  if (req.mode === "navigate") {
    if (at.pathname !== home.pathname && at.pathname !== home.pathname + PAGE) return; // the download page, /get/
    e.waitUntil(refresh().catch(() => { /* offline, or nothing newer: the copy stays */ }));
    e.respondWith(copy().then((hit) => hit || fetch(req)));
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
