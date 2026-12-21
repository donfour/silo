import assert from 'node:assert/strict'
import { transfers } from '../src/ultra/transfers.js'

const requests = {}
globalThis.XMLHttpRequest = class {
  status = 200
  open(method, url) {
    assert.equal(method, 'GET')
    this.url = url
  }
  send() {
    requests[this.url] = this
  }
  complete() {
    this.response = this.responseType === 'blob' ? new Blob() : new ArrayBuffer(1)
    this.onload()
  }
}
const values = []
const { asset, ready } = transfers(
  { mesh: '/mesh', astc: '/astc', webp: '/webp' },
  { mesh: 600, astc: 300, webp: 150 },
  (v) => values.push(v),
)
const mesh = asset('mesh')
const map = asset('astc', 'blob')
const a = mesh()
const b = map()
// Use the actual transfer length where available and disk sizes otherwise.
requests['/mesh'].onprogress({ loaded: 100, total: 200, lengthComputable: true })
requests['/astc'].onprogress({ loaded: 150, lengthComputable: false })
assert.deepEqual(values, [30, 45])
requests['/astc'].status = 503
requests['/astc'].onprogress({ loaded: 300 })
requests['/astc'].onload()
await assert.rejects(b, /503/)
// Falling back to WebP must not advance the same texture twice.
const fallback = map('webp')
requests['/webp'].onprogress({ loaded: 60 })
assert.deepEqual(values, [30, 45])
requests['/webp'].complete()
assert.ok((await fallback) instanceof Blob)
ready(3)
requests['/mesh'].complete()
assert.ok((await a) instanceof Uint8Array)
ready(5)
ready(7)
ready(8)
assert.deepEqual(values, [30, 45, 60, 63, 93, 95, 97, 98])
await assert.rejects(map('missing'), /Missing asset/)
console.log('Weighted progress, HTTP failure, texture fallback and first-frame reserve passed.')
