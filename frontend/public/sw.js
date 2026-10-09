/**
 * SHEGUARD Service Worker
 * Handles push notifications from the Web Push API.
 */

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle incoming push messages
self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload;
  try {
    payload = event.data.json();
  } catch {
    payload = { title: 'SHEGUARD', body: event.data.text() };
  }

  const title = payload.title || 'SHEGUARD Safety Alert';
  const options = {
    body: payload.body || '',
        icon: '/shield.svg',
    badge: '/shield.svg',
    tag: payload.data?.type || 'sheguard-notification',
    data: {
      url: payload.data?.url || '/dashboard',
      type: payload.data?.type || 'notification',
      journeyId: payload.data?.journeyId || null,
      ...payload.data,
    },
    requireInteraction: payload.data?.type === 'sos' || payload.urgent === true,
    actions: [
      { action: 'open', title: 'Open SHEGUARD' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || '/dashboard';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Focus existing tab if one is open
      for (const client of clientList) {
        if (client.url === targetUrl && 'focus' in client) {
          return client.focus();
        }
      }
      // Otherwise open new tab
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Handle notification close (optional analytics)
self.addEventListener('notificationclose', (event) => {
  // No action needed — notification was simply dismissed
});
