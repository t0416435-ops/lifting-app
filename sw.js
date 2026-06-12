/* sw.js — ออฟไลน์ได้: เสิร์ฟจาก cache ก่อน แล้วอัปเดต cache เบื้องหลัง (stale-while-revalidate) */
const CACHE = 'liftlog-v2';
const ASSETS = [
  './', './index.html', './manifest.json',
  './css/style.css',
  './js/storage.js', './js/exercises.js', './js/program.js', './js/timer.js', './js/ai.js', './js/app.js',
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
  const cacheable = e.request.url.startsWith(self.location.origin) || e.request.url.includes('fonts.');
  e.respondWith(
    caches.match(e.request).then(hit => {
      // ดึงเวอร์ชันใหม่เบื้องหลังเสมอ — เปิดครั้งถัดไปได้โค้ดล่าสุดโดยไม่ต้องเปลี่ยนชื่อ cache
      const refresh = fetch(e.request).then(res => {
        if(res.ok && cacheable){
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      });
      if(hit){ refresh.catch(() => {}); return hit; }
      return refresh.catch(() =>
        e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error());
    })
  );
});
