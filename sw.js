/* 公勝保經｜差旅費一鍵報帳系統 service worker
   策略：同源 GET 一律「網路優先」，連不上（離線）才退回快取，確保改版後不會卡在舊版。
   跨網域請求（OSRM、Nominatim、ArcGIS、OSM 圖磚、CDN 元件）完全不攔截。 */
const CACHE_NAME = 'gongsheng-travel-v6';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-64.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(PRECACHE.map((u) =>
        cache.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys
        .filter((k) => k !== CACHE_NAME)
        .map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  const isNav = req.mode === 'navigate';
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(isNav ? './index.html' : req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(isNav ? './index.html' : req, { ignoreSearch: !isNav })
        .then((hit) => hit || (isNav ? caches.match('./') : undefined))
        .then((hit) => hit || Response.error()))
  );
});
