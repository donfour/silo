// Cold loads against an unmodified production build. Serve the same file types
// with gzip as Pages, then shape the whole connection (not each request).
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const {
  BUILD = 'dist',
  OUT = '.local/startup/run',
  REFERENCE,
  REPEATS = '1',
  MBPS = '20',
  RTT = '90',
  DEVICE,
  MESA,
  CHROMIUM,
} = process.env
const root = resolve(BUILD)
const mime = {
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.ktx': 'image/ktx',
  '.rgb': 'image/x-rgb',
  '.gz': 'application/gzip',
}
const files = new Map()
for (const key of [
  'index.html',
  'favicon.svg',
  ...(existsSync(root + '/sw.js')
    ? ['sw.js', 'manifest.webmanifest', ...readdirSync(root + '/icons').map((f) => 'icons/' + f)]
    : []),
  ...readdirSync(root + '/assets').map((f) => 'assets/' + f),
]) {
  const ext = extname(key)
  const body = readFileSync(root + sep + key)
  const gzip = ['.html', '.css', '.js', '.svg', '.bin'].includes(ext)
  const headers = { 'Content-Type': mime[ext] || 'application/octet-stream' }
  const data = gzip ? gzipSync(body) : body
  if (gzip) headers['Content-Encoding'] = 'gzip'
  headers['Content-Length'] = data.length
  files.set('/' + key, { headers, data })
}
const server = createServer((req, res) => {
  const file = files.get(req.url === '/' ? '/index.html' : req.url)
  if (!file) return res.writeHead(404).end()
  res.writeHead(200, file.headers).end(file.data)
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch({
  executablePath: CHROMIUM,
  args: MESA
    ? ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader'],
})
async function sample(profile, index) {
  assert.ok(['desktop', 'full', 'phone', 'fallback'].includes(profile))
  const phone = profile === 'phone' || profile === 'fallback'
  const page = await browser.newPage({
    viewport: { width: 1280, height: 640 },
    ...(phone && {
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
      isMobile: true,
      hasTouch: true,
    }),
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(-220))
  })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: Number(RTT),
    downloadThroughput: Number(MBPS) * 125000,
    uploadThroughput: -1,
  })
  await page.addInitScript((profile) => {
    // The full profile lets a software renderer exercise the desktop Best
    // resolution and 4x MSAA for pixel comparisons only.
    if (profile === 'full') {
      const gl = WebGL2RenderingContext.prototype
      const get = gl.getParameter
      gl.getParameter = function (key) {
        return key === 0x9246 || key === 0x1f01 ? 'Desktop test' : get.call(this, key)
      }
    }
    if (profile === 'fallback') {
      const gl = WebGL2RenderingContext.prototype
      const ext = gl.getExtension
      gl.getExtension = function (name) {
        return name === 'WEBGL_compressed_texture_astc' ? null : ext.call(this, name)
      }
    }
    window.steps = []
    new MutationObserver(() => {
      const n = Number(document.querySelector('#meter').getAttribute('aria-valuenow'))
      window.steps.push([n, Math.round(performance.now())])
      if (n === 100 && !window.capture) {
        const canvas = document.querySelector('canvas')
        window.dimensions = [canvas.width, canvas.height]
        window.capture = canvas.toDataURL()
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['aria-valuenow'] })
  }, profile)
  await page.goto('http://127.0.0.1:' + server.address().port + '/')
  await page.waitForFunction(() => window.capture || !document.querySelector('#retry').hidden, null, {
    timeout: 150000,
  })
  assert.deepEqual(errors, [])
  const result = await page.evaluate(() => ({
    steps: window.steps,
    image: window.capture,
    dimensions: window.dimensions,
    resources: performance
      .getEntriesByType('resource')
      .map((r) => [
        r.name.split('/').at(-1),
        Math.round(r.startTime),
        Math.round(r.responseEnd),
        r.encodedBodySize,
      ]),
  }))
  assert.ok(result.image)
  const { image, ...timing } = result
  const base = OUT + '/' + profile + '-' + index
  const png = Buffer.from(image.split(',')[1], 'base64')
  writeFileSync(base + '.png', png)
  if (REFERENCE)
    assert.ok(png.equals(readFileSync(REFERENCE + '/' + profile + '-1.png')), profile + ' frame changed')
  if (profile === 'full') assert.deepEqual(result.dimensions, [1920, 960])
  assert.equal(
    result.resources.filter((r) => r[0].startsWith('compact-')).length,
    1,
    'Mesh requested twice',
  )
  assert.ok(result.steps.every(([n], i) => i === 0 || result.steps[i - 1][0] < n))
  const summary = {
    profile,
    index,
    ms: result.steps.at(-1)[1],
    bytes: result.resources.reduce((n, r) => n + r[3], 0),
    requests: result.resources.length,
    ktx: result.resources.filter((r) => r[0].includes('.ktx')).length,
    mbps: Number(MBPS),
    rtt: Number(RTT),
    browser: browser.version(),
  }
  console.log(summary)
  writeFileSync(base + '.json', JSON.stringify({ ...summary, ...timing }, null, 2))
  await page.close()
}
try {
  for (let i = 1; i <= Number(REPEATS); i++)
    for (const p of DEVICE ? DEVICE.split(',') : ['phone', 'desktop', 'fallback']) await sample(p, i)
} finally {
  await browser.close()
  server.close()
}
