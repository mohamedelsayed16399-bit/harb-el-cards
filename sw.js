/* حرب البطاقات — عمل بلا إنترنت */
const CACHE = "harb-el-cards-v101";
const ASSETS = [
  "./",
  "index.html",
  "style.css",
  "data.js",
  "engine.js",
  "ui.js",
  "main.js",
  "manifest.webmanifest",
  "icon.svg",
  "icon-192.png",
  "icon-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* الصفحة: من الشبكة أولاً حتى تصل التحديثات، والملفات: من الكاش مع تحديث في الخلفية */
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const isPage = e.request.mode === "navigate";

  if (isPage){
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => { try { c.put(e.request, copy); } catch(err){} });
        return res;
      }).catch(() => caches.match(e.request).then((cached) => cached || caches.match("index.html")))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then((cached) => {
      const network = fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => { try { c.put(e.request, copy); } catch(err){} });
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
