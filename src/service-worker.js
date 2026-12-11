/* Stillcut service worker: uygulamanın çevrimdışı açılması için.
 *
 * Bu dosya bir şablondur. Yayın derlemesinde vite.config.ts içindeki eklenti aşağıdaki
 * yer tutucuları (sürüm ve dosya listeleri) doldurup dist/sw.js olarak yazar.
 *
 * - Uygulama kabuğu (HTML, JS, CSS, yazı tipleri, ikonlar) kurulumda önbelleğe alınır.
 * - FFmpeg çekirdeği (~30 MB) yalnızca ilk kullanıldığında indirilir ve ayrı bir
 *   önbellekte saklanır. Bir kez kullanıldıysa çevrimdışıyken de çalışır.
 * - Sayfa istekleri önce ağdan denenir (yeni sürüm hemen gelsin), ağ yoksa önbellekten.
 * - Videolar ve kareler buradan hiç geçmez: onlar blob: adresleri ve OPFS'te kalır.
 * - Yeni sürüm, açık sekmeler kapanınca devreye girer (skipWaiting yok): böylece açık bir
 *   sayfanın ihtiyaç duyduğu eski dosyalar onun altından silinmez.
 */
const VERSION = '__VERSION__';
const PRECACHE = __PRECACHE__;
const LAZY = __LAZY__;
const SHELL = `stillcut-shell-${VERSION}`;
const RUNTIME = 'stillcut-runtime';

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('stillcut-shell-') && key !== SHELL) await caches.delete(key);
      }
      // Çalışma anı önbelleğinde yalnızca hâlâ kullanılan dosyaları tut (dosya adları içerik özetli).
      const runtime = await caches.open(RUNTIME);
      for (const req of await runtime.keys()) {
        const path = new URL(req.url).pathname;
        if (!LAZY.includes(path)) await runtime.delete(req);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => (await caches.match('/', { cacheName: SHELL })) ?? Response.error()),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && LAZY.includes(url.pathname)) {
        const copy = res.clone();
        caches.open(RUNTIME).then((c) => c.put(req, copy));
      }
      return res;
    })(),
  );
});
