// The build supplies RELEASE, SHELL and SCENE. Cache names include the
// project path since other GitHub Pages projects can share the same origin.
const scope = self.registration.scope
const prefix = 'silo-shell:' + scope + ':'
const shell = prefix + RELEASE
const scenes = 'silo-scenes:' + scope
const assets = new Set(SCENE.map((file) => new URL(file, scope).href))
const pages = new Set(SHELL.map((file) => new URL(file, scope).href))

self.addEventListener('install', (event) => {
  // No geometry or texture variants here. Only cache the ones actually
  // requested by the current device. Let existing windows finish their walk.
  event.waitUntil(
    caches.open(shell).then((cache) =>
      cache.addAll(
        SHELL.map(
          (file) =>
            new Request(new URL(file, scope), {
              cache: file.startsWith('assets/') ? 'force-cache' : 'reload',
            }),
        ),
      ),
    ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      for (const name of names) {
        if (name.startsWith(prefix) && name !== shell) await caches.delete(name)
      }
      const cache = await caches.open(scenes)
      for (const request of await cache.keys()) {
        if (!assets.has(request.url)) await cache.delete(request)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || request.headers.has('range')) return
  const url = new URL(request.url)
  if (request.mode === 'navigate') {
    url.search = ''
    if (url.href === scope + 'index.html') url.href = scope
  }
  const key = url.href
  const name = pages.has(key) ? shell : assets.has(key) ? scenes : null
  if (!name) return

  // Return the stream immediately. A failed cache write must never break
  // rendering on a phone with little free storage.
  let write
  const response = (async () => {
    const cached = await caches.match(key, { cacheName: name }).catch(() => undefined)
    if (cached) return cached
    const result = await fetch(request)
    if (result.status === 200 && !result.redirected) {
      const copy = result.clone()
      write = caches
        .open(name)
        .then((cache) => cache.put(key, copy))
        .catch(() => {})
    }
    return result
  })()
  event.respondWith(response)
  event.waitUntil(
    response.then(
      () => write,
      () => {},
    ),
  )
})
