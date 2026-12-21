const RELEASE = "2c19829c0fb78717"
const SHELL = ["./","manifest.webmanifest","favicon.svg","icons/apple-touch-icon.png","icons/maskable-512.png","icons/silo-192.png","icons/silo-512.png","assets/dust-B6wJVqLQ.webp","assets/ibm-plex-mono-latin-500-normal-DCk7SIos.woff2","assets/index-DUyruS7n.js","assets/index-g86u6AJo.css","assets/paper-BPmNSaK7.webp","assets/steps-CLbCgZgk.webp"]
const SCENE = ["assets/compact-CtMAwdV0.bin","assets/desktop-MWuogxtv.bin","assets/field-66t2mPPi.gz","assets/grade-Dl5v3Xr0.gz","assets/height-CAHkt5od.bin","assets/joinery-BhfjV0MQ.bin","assets/light-w7WsVGZm.webp","assets/normal0-BI7I1fZx.webp","assets/normal0-r4r20Q0t.webp","assets/normal0.ktx-Cj2wzfXx.gz","assets/normal1-DQvwY2Rk.webp","assets/normal1-DarSrUsb.webp","assets/normal1.ktx-DYICZEsN.gz","assets/normal2-DIQ0cHC7.webp","assets/normal2-s173U8t-.webp","assets/normal2.ktx-DplEtmnq.gz","assets/normal3-Bi4-DIpZ.webp","assets/normal3-L3daSbz8.webp","assets/normal3.ktx-CICtjX9M.gz","assets/phone-CxBw-kJl.bin","assets/relief-xVci1jW5.webp","assets/returns-B-d4OyB8.bin","assets/ultra0-9JW3Ka9I.webp","assets/ultra0-B4Ao_EsM.webp","assets/ultra0.ktx-79qsN0S4.gz","assets/ultra1-BiANPbpF.webp","assets/ultra1-C8JWMkNt.webp","assets/ultra1.ktx-DmwG9WVd.gz","assets/ultra2-BCh0ORgO.webp","assets/ultra2-CEQlJyAa.webp","assets/ultra2.ktx-Bk-b7a23.gz","assets/ultra3-Bi1CoR5O.webp","assets/ultra3-Ccrj81Wy.webp","assets/ultra3.ktx-LsYY8BHG.gz"]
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
