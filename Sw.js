// Room 110 Mess Service Worker (PWA Install + Lock-Screen Push Notifications)
self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

// Required by Chrome on Android (including Realme) for "Install app"
self.addEventListener('fetch', function (event) {
  // Pass-through network handler so live Google Apps Script & Sheets data stays fresh
  return;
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