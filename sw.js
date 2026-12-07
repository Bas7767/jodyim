// Service Worker สำหรับ จดยืม PWA
const CACHE_NAME = 'kraiyuemwa-v2';
const ASSETS_TO_CACHE = [
  'index.html',
  'manifest.json',
  'icon-192.svg',
  'icon-512.svg'
];


// ติดตั้ง Service Worker และ Cache ไฟล์หลัก
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Caching app shell');
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => {
      console.log('[SW] Install complete');
      return self.skipWaiting();
    })
  );
});

// เปิดใช้งาน Service Worker และลบ Cache เก่า
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => {
            console.log('[SW] Deleting old cache:', name);
            return caches.delete(name);
          })
      );
    }).then(() => {
      console.log('[SW] Activate complete');
      return self.clients.claim();
    })
  );
});

// ดักจับ Fetch Request — Cache First สำหรับไฟล์ในแอป
self.addEventListener('fetch', (event) => {
  // ข้าม CDN requests ที่ไม่ใช่ไฟล์แอปเรา
  const url = new URL(event.request.url);

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        console.log('[SW] Serving from cache:', event.request.url);
        return cachedResponse;
      }

      // ถ้าไม่มีใน Cache ให้ดึงจาก Network
      return fetch(event.request).then((networkResponse) => {
        // Cache เฉพาะ same-origin requests
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          url.origin === self.location.origin
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => {
        // ถ้า Network ล้มเหลว คืน index.html
        if (event.request.destination === 'document') {
          return caches.match('index.html');
        }
      });
    })
  );
});
