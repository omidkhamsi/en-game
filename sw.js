// A separate cache for each GitHub Pages project on this origin.
const root = self.registration.scope;
const prefix = 'english-life-' + root + ':';
const version = prefix + '1-standalone';
const page = new URL('./index.html', root).href;
const assets = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.webp'].map(file => new URL(file, root).href);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets.map(url => new Request(url, {cache:'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  url.hash = '';
  const key = url.href === root ? page : url.href;
  if (!assets.includes(key)) return;
  // Offline launches return immediately. Refresh the document for the next launch.
  const cache = caches.open(version);
  const old = cache.then(c => c.match(key));
  const refresh = old.then(async hit => {
    if (hit && key !== page) return hit;
    const response = await fetch(request, {cache:'no-cache'});
    if (response.ok && (!response.redirected) && (key !== page || response.headers.get('content-type')?.includes('text/html'))) {
      await (await cache).put(key, response.clone());
    }
    return response;
  });
  event.waitUntil(refresh.then(() => {}, () => {}));
  event.respondWith(old.then(hit => hit || refresh));
});
