// Active la nouvelle version sans attendre.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('push', (event) => {
  let data = {
    title: 'REJOINS',
    body: 'Tu as reçu un nouveau message.',
    url: '/',
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      data: { url: data.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = new URL(
    event.notification.data?.url || '/',
    self.location.origin
  ).href;

  const conversationId = new URL(url).searchParams.get('conversation');

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => {
        // Application déjà ouverte : on lui demande d'afficher la conversation.
        if (windows.length > 0 && conversationId) {
          windows[0].postMessage({ type: 'open-conversation', conversationId });
          return windows[0].focus().catch(() => clients.openWindow(url));
        }
        return clients.openWindow(url);
      })
  );
});
