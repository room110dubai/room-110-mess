// Room 110 Mess Service Worker (Instant Shell Cache + PWA Install + Lock-Screen Push)
var CACHE_NAME = 'r110-shell-v3';
var CORE_ASSETS = ['./', './index.html', './logo.png', './manifest.json'];

self.addEventListener('install', function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS).catch(function () {});
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

// Stale-While-Revalidate for app shell & static CDNs -> instant startup on tap
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  var isSameOrigin = url.origin === self.location.origin;
  var isStaticCdn = url.hostname === 'cdnjs.cloudflare.com' || url.hostname === 'cdn.jsdelivr.net';
  if (!isSameOrigin && !isStaticCdn) return;

  var isHtmlNav = event.request.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html');
  if (isHtmlNav) {
    event.respondWith(
      caches.open(CACHE_NAME).then(function (cache) {
        return fetch(event.request).then(function (resp) {
          if (resp && resp.status === 200) cache.put(event.request, resp.clone());
          return resp;
        }).catch(function () {
          return cache.match(event.request);
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(event.request).then(function (cached) {
        var netFetch = fetch(event.request).then(function (resp) {
          if (resp && resp.status === 200) {
            cache.put(event.request, resp.clone());
          }
          return resp;
        }).catch(function () { return cached; });
        return cached || netFetch;
      });
    })
  );
});

// Handle incoming Web Push / FCM notifications when app is closed or in background
self.addEventListener('push', function (event) {
  var data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { notification: { title: 'Room 110 Mess', body: event.data ? event.data.text() : 'New update' } };
  }
  var n = data.notification || data;
  var title = n.title || 'Room 110 Mess';
  var options = {
    body: n.body || 'Tap to open Room 110 Mess',
    icon: './logo.png',
    badge: './logo.png',
    data: { url: (n.click_action || './') }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (var i = 0; i < clientList.length; i++) {
        var c = clientList[i];
        if ('focus' in c) return c.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});