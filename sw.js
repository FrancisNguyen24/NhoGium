// Nhớ Giùm service worker – ưu tiên bản mới khi có mạng, offline thì dùng bản đã lưu
const CACHE = "nhogium-v12-20261230";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith(".html"))) {
    // trang chính: lấy bản mới trước (tối đa 4 giây), lỗi/offline thì dùng bản đã lưu
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const net = await Promise.race([fetch(req, { cache: "no-store" }), new Promise((_, rj) => setTimeout(() => rj("timeout"), 4000))]);
        if (net && net.ok) { e.waitUntil(c.put("./index.html", net.clone())); return net; }
      } catch (err) {}
      return (await c.match("./index.html")) || fetch(req);
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(CACHE); const hit = await c.match(req);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) return c.put(req, r.clone()).then(() => r); return r; }).catch(() => hit);
    if (hit) { e.waitUntil(net); return hit; }
    return net;
  })());
});
