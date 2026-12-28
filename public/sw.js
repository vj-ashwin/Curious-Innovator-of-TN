// Lets the installed app open offline. Data is cached separately by Firestore.
const CACHE = 'site-v1'

async function cachePage(response) {
  const cache = await caches.open(CACHE)
  const html = await response.clone().text()
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1])
  await Promise.all(assets.map(async (asset) => (await cache.match(asset)) || cache.add(asset)))
  await cache.put('/', response)
  // Drop the files of earlier releases.
  for (const request of await cache.keys()) {
    const { pathname } = new URL(request.url)
    if (pathname.startsWith('/assets/') && !assets.includes(pathname)) await cache.delete(request)
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(fetch('/', { cache: 'no-cache' }).then(cachePage).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    // Every address serves the same page, so the newest copy is kept under "/".
    event.respondWith(
      fetch(request).then(
        (response) => {
          if (response.ok) event.waitUntil(cachePage(response.clone()))
          return response
        },
        () => caches.match('/'),
      ),
    )
  } else {
    // The server's Vary header would otherwise hide the cached scripts while offline.
    event.respondWith(caches.match(request, { ignoreVary: true }).then((cached) => cached || fetch(request)))
  }
})
