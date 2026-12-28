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

  // Note la discussion à ouvrir : sur iPhone, le message direct peut se perdre.
  const remember = conversationId
    ? caches
        .open('rejoins-notification')
        .then((cache) => cache.put('/pending-conversation', new Response(JSON.stringify({ conversationId, at: Date.now() }))))
        .catch(() => {})
    : Promise.resolve();

  event.waitUntil(
    remember
      .then(() => clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then((windows) => {
        // Application déjà ouverte : on lui demande d'afficher la conversation.
        if (windows.length > 0 && conversationId) {
          windows.forEach((page) => page.postMessage({ type: 'open-conversation', conversationId }));
          return windows[0].focus().catch(() => clients.openWindow(url));
        }
        return clients.openWindow(url);
      })
  );
});
