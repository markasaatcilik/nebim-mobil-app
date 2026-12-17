// Yalnızca sayfanın kendi dosyalarını önbelleğe alır (çevrimdışı açılış için).
// Satış verisi (api.github.com) asla önbelleğe alınmaz; sayfa son veriyi kendi saklar.
const CACHE = 'nm-shell-v13';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  // Önce ağ, olmazsa önbellek: sayfa güncellemeleri hemen gelsin.
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

// Akşam özeti bildirimi (bilgisayardaki program gönderir; içerik şifreli gelir).
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch { p = { title: 'Satış raporu', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(p.title || 'Satış raporu', {
    body: p.body || '',
    tag: p.tag || 'ozet',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-192.png',
    data: { url: p.url || './' },
  }));
});

// Bildirime dokununca uygulamayı aç (açıksa öne getir).
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.navigate ? c.navigate(target).catch(() => {}) : null; return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});
