/* sw.js — cache-first ให้แอปใช้ออฟไลน์ได้ (รวมฟอนต์ที่เคยโหลดแล้ว) */
const CACHE = 'liftlog-v1';
const ASSETS = [
  './', './index.html', './manifest.json',
  './css/style.css',
  './js/storage.js', './js/exercises.js', './js/program.js', './js/timer.js', './js/app.js',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if(e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      // cache ฟอนต์/ไฟล์อื่นที่โหลดสำเร็จ ไว้ใช้ออฟไลน์ครั้งหน้า
      if(res.ok && (e.request.url.startsWith(self.location.origin) || e.request.url.includes('fonts.'))){
        const clone = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, clone));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
