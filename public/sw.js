const CACHE_NAME = 'calendar-finance-v23';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg', '/icon-192.png', '/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Never cache Supabase API requests (they contain auth tokens / encrypted vault payloads)
  if (url.hostname.endsWith('.supabase.co')) return;
  // Never intercept or cache the Service Worker script itself
  if (url.origin === self.location.origin && url.pathname === '/sw.js') return;

  // Navigation requests: network-first, updating cached app shell when online
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          }
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Static same-origin assets: stale-while-revalidate
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetched = fetch(request)
          .then((res) => {
            if (res && res.status === 200) {
              const clone = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Calendar Finance',
    body: 'Tienes un pago próximo por revisar en tu calendario.',
    url: '/?tab=calendar',
  }
  try {
    if (event.data) {
      const data = event.data.json()
      payload = {
        title: typeof data.title === 'string' && data.title ? data.title : payload.title,
        body: typeof data.body === 'string' && data.body ? data.body : payload.body,
        url: typeof data.url === 'string' && data.url.startsWith('/') ? data.url : payload.url,
      }
    }
  } catch {
    // Fallback to generic Zero-Knowledge notification text
  }
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'calendar-finance-push',
      data: { url: payload.url },
    })
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/') || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) {
        if ('navigate' in clients[0] && targetUrl !== '/') {
          clients[0].navigate(targetUrl).catch(() => {});
        }
        return clients[0].focus();
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
