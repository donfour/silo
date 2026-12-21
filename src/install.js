// A first visit starts the mesh before the service worker can take control.
// Save those early responses directly, without delaying the draw or fetching
// a second copy. Later requests are handled entirely by the service worker.
const supported = import.meta.env?.PROD && 'serviceWorker' in navigator && window.isSecureContext
const root = supported && new URL('./', location.href).href
const worker = root && root + 'sw.js'

export function registerApp() {
  if (!supported) return
  navigator.serviceWorker.register(worker, { scope: root, updateViaCache: 'none' }).catch((error) => {
    console.warn('Offline access is unavailable', error)
  })
}

export function firstVisitStore() {
  if (!supported || navigator.serviceWorker.controller?.scriptURL === worker) return
  return async (xhr) => {
    try {
      const cache = await caches.open('silo-scenes:' + root)
      const type = xhr.getResponseHeader('Content-Type') || 'application/octet-stream'
      await cache.put(xhr.responseURL, new Response(xhr.response, { headers: { 'Content-Type': type } }))
    } catch {
      // Storage can be disabled, evicted or full. The online walk still works.
    }
  }
}
