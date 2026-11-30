// Online, every page and file is fetched from the network and revalidated, so a
// deploy shows up on the next load. The cache is only what the app falls back
// on when offline. The version lives in version.js; bump it there.
importScripts('/version.js');
const CACHE = `correspondence-${self.APP_VERSION}`;

const PRECACHE = [
  '/',
  '/styles.css',
  '/app.js',
  '/version.js',
  '/home.js',
  '/rooms.js',
  '/penny/penny.js',
  '/penny/story.css',
  '/penny/hello.js',
  '/penny/hello.css',
  '/penny/office.js',
  '/penny/office.css',
  '/penny/slow.js',
  '/penny/slow.css',
  '/penny/pass.js',
  '/penny/pass.css',
  '/penny/passing.js',
  '/penny/plea.js',
  '/penny/plea.css',
  '/penny/sky.js',
  '/penny/sky.css',
  '/penny/reel.js',
  '/penny/reel.css',
  '/penny/marcus.js',
  '/penny/wander.js',
  '/reels/marcus/',
  '/penny/stars.js',
  '/penny/chimes.js',
  '/penny/tags.js',
  '/penny/tags.css',
  '/penny/pal.js',
  '/penny/pal.css',
  '/penny/tip.js',
  '/penny/notes.js',
  '/penny/places.js',
  '/penny/mail.js',
  '/penny/walk.js',
  '/penny/walk.css',
  '/manifest.webmanifest',
  '/icons/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png',
  '/shared/energy.js',
  '/shared/api.js',
  '/shared/feed.js',
  '/shared/chat.js',
  '/shared/config.js',
  '/splash.js',
  '/shared/identity.js',
  '/shared/handoff.js',
  '/shared/nav.js',
  '/shared/ask.js',
  '/shared/screen.js',
  '/shared/account.js',
  '/shared/live.js',
  '/shared/profile.js',
  '/shared/push.js',
  '/vendor/realtime.js',
  '/room/',
  '/room/room.js',
  '/room/room.css',
  '/room/worlds.js',
  '/room/worlds.css',
  '/room/meadow.css',
  '/room/folk.css',
  '/room/folk.js',
  '/room/roam.js',
  '/shared/meadow.js',
  '/shared/place.js',
  '/postmarks/',
  '/postmarks/postmarks.css',
  '/postmarks/game.js',
  '/postmarks/howto.js',
  '/postmarks/hint.js',
  '/postmarks/difficulty.js',
  '/postmarks/boards.js',
  '/postmarks/finale.js',
  '/postmarks/sound.js',
  '/jam/',
  '/jam/jam.js',
  '/jam/beat.js',
  '/jam/engine.js',
  '/jam/make.js',
  '/jam/sample.js',
  '/jam/mic.js',
  '/jam/form.js',
  '/jam/taste.js',
  '/jam/taste-model.js',
  '/jam/taste.css',
  '/jam/jam.css',
  '/postmarks/ui.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages are cached by path, so /room/?id=… falls back to the room page.
  const key = request.mode === 'navigate' ? url.pathname : request;

  event.respondWith(
    // 'no-cache' makes the browser check with the server instead of trusting
    // its own HTTP cache, which GitHub Pages lets go ten minutes stale.
    fetch(request, { cache: 'no-cache' })
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)));
        }
        return response;
      })
      .catch(async () => {
        const cached = (await caches.match(key)) || (request.mode === 'navigate' && (await caches.match('/')));
        return cached || Response.error();
      })
  );
});

// --- Push notifications ------------------------------------------------------
// The server sends { title, body, url, tag }. One notification per game: a
// newer one for the same game replaces the older.
self.addEventListener('push', (event) => {
  let message;
  try {
    message = event.data?.json() ?? {};
  } catch {
    message = { body: event.data?.text() };
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'correspondence.lol', {
      body: message.body || '',
      tag: message.tag,
      renotify: Boolean(message.tag),
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { url: message.url || '/' },
    })
  );
});

// Tapping a notification goes to its game, reusing an open window if there is one.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((client) => client.url === url) || windows[0];
      if (!open) return self.clients.openWindow(url);
      return (open.url === url ? Promise.resolve(open) : open.navigate(url)).then((client) => (client || open).focus());
    })
  );
});
