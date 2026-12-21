// Compare matching frames on one device and renderer. Use REFERENCE to
// test a separately served release, or the uncached path in the same build.
import { chromium } from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

process.env.CINEMATIC = '1'
const { positions } = await import('./photo-poses.mjs')
const base = process.env.BASE || 'http://127.0.0.1:4198/'
const dest = process.env.OUT || '.local/perf/check'
const width = Number(process.env.WIDTH || 640)
const samples = Number(process.env.SAMPLES || 1)
const frames = Number(process.env.FRAMES || 0)
const shots = (process.env.SHOTS || '0,1,2,3,4,g0,g3,g6').split(',')
const runs = {
  reference: process.env.REFERENCE
    ? process.env.REFERENCE + '?cinematic&qa'
    : base + '?cinematic&qa&uncached',
  current: base + '?cinematic&qa' + (process.env.SINGLE ? '&singleDraw' : ''),
}
const results = {}
const errors = []
for (const [name, url] of Object.entries(runs)) {
  // Keep the two workloads out of each other's GPU and texture memory.
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: [
      '--enable-webgl',
      '--disable-dev-shm-usage',
      ...(process.env.MESA
        ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu']
        : process.env.GPU
          ? ['--enable-gpu']
          : ['--enable-unsafe-swiftshader']),
    ],
  })
  try {
    await mkdir(dest + '/' + name, { recursive: true })
    const p = await browser.newPage({ viewport: { width: 1280, height: 640 } })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
    })
    await p.goto(url)
    await p.waitForFunction(() => window.trial || window.failed, null, { timeout: 180000 })
    const info = await p.evaluate(() => {
      if (window.failed) throw Error(window.failed)
      const { renderer, vbo, readyMs } = window.trial
      const gl = document.querySelector('canvas').getContext('webgl2')
      return {
        renderer,
        vbo,
        readyMs,
        msaa: document.querySelector('#ms').checked,
        multiDraw: gl.getSupportedExtensions().includes('WEBGL_multi_draw'),
      }
    })
    const data = (results[name] = { ...info, browser: browser.version(), width, samples, views: {} })
    console.log(name, info)
    assert.ok(info.msaa)
    for (const key of shots) {
      const view = key.startsWith('g') ? positions[+key.slice(1)] : Number(key)
      const {
        url: png,
        tri,
        calls,
      } = await p.evaluate(
        (a) => {
          const { study, picture } = window.trial
          return (Array.isArray(a[0]) ? study : picture)(...a)
        },
        [view, 6, width, samples],
      )
      const file = dest + '/' + name + '/' + key + '.png'
      await writeFile(file, Buffer.from(png.split(',')[1], 'base64'))
      const row = (data.views[key] = { tri, calls })
      if (name === 'current') {
        const pixels = (file) => sharp(file).removeAlpha().raw().toBuffer()
        const a = await pixels(dest + '/reference/' + key + '.png'),
          b = await pixels(file)
        assert.equal(a.length, b.length)
        let count = 0,
          peak = 0
        for (let i = 0; i < a.length; i += 3) {
          const e = Math.max(
            Math.abs(a[i] - b[i]),
            Math.abs(a[i + 1] - b[i + 1]),
            Math.abs(a[i + 2] - b[i + 2]),
          )
          if (e > 0) count++
          peak = Math.max(peak, e)
        }
        row.changedPixels = count
        row.peakChannelError = peak
        if (count > 0) errors.push(key + ' changed ' + count + ' pixels')
      }
      console.log(key, row)
      if (frames && Number.isInteger(view)) {
        row.motion = await p.evaluate((a) => window.trial.measure(...a), [view, 6, width, frames])
        console.log('mean ms', row.motion.meanMs)
      }
      await writeFile(dest + '/results.json', JSON.stringify(results, null, 2))
    }
  } finally {
    await browser.close()
  }
}
assert.equal(results.current.renderer, results.reference.renderer)
assert.ok(results.current.vbo > results.reference.vbo, 'The section cache did not initialize')
assert.deepEqual(errors, [])
