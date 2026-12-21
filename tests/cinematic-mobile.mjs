// Run the actual controls in an iPhone-sized browser. A shortened real run
// overrides just the frame count. ALLOCATION_ONLY explicitly skips raster
// commands after the first render, solely to exercise lifetime and recovery.
import { chromium, webkit, devices } from 'playwright'
import assert from 'node:assert/strict'
const {
  BASE = 'http://127.0.0.1:4217/',
  WK,
  CHROMIUM,
  WEBKIT,
  LONG,
  FRAMES = LONG ? '150' : '60',
  LOSE_CONTEXT,
  WIDTH = '1280',
  ALLOCATION_ONLY,
  RECOVER,
  RELOAD,
  WEBP,
} = process.env
const browser = WEBKIT
  ? await webkit.launch({ executablePath: WK || undefined })
  : await chromium.launch({
      executablePath: CHROMIUM || undefined,
      args: [
        '--enable-webgl',
        '--disable-dev-shm-usage',
        ...(process.env.MESA
          ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu']
          : ['--enable-unsafe-swiftshader']),
      ],
    })
const errors = []
const files = []
try {
  const page = await browser.newPage({ ...devices['iPhone 15'], viewport: { width: 402, height: 874 } })
  page.setDefaultTimeout(300000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('crash', () => errors.push('Page crashed'))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
    files.push(new URL(r.url()).pathname)
  })
  page.on('console', (m) => {
    if (m.text().startsWith('checked') || m.type() === 'error' || m.type() === 'warning')
      console.log(m.text())
  })
  await page.addInitScript(
    ({ recover, webp, reload }) => {
      // Simulate loss of the old tab's storage on process restart.
      if (reload) sessionStorage.removeItem('deepwell:mobile:benchmark:v1')
      const gl = WebGL2RenderingContext.prototype
      window.resources = { created: 0, canvasWrites: 0, fences: 0, peak: 0, lost: false }
      const r = window.resources
      document.addEventListener('webglcontextlost', () => (r.lost = true), true)
      if (recover)
        sessionStorage.setItem(
          'deepwell:mobile:benchmark:v1',
          JSON.stringify({ view: 'Shaft', time: Date.now() }),
        )
      for (const name of ['width', 'height']) {
        const proto = HTMLCanvasElement.prototype
        const d = Object.getOwnPropertyDescriptor(proto, name)
        Object.defineProperty(proto, name, {
          ...d,
          set(x) {
            r.canvasWrites++
            d.set.call(this, x)
          },
        })
      }
      for (const f of [
        'createTexture',
        'createRenderbuffer',
        'createFramebuffer',
        'createBuffer',
        'createVertexArray',
        'fenceSync',
        'deleteSync',
        'getExtension',
      ]) {
        const original = gl[f]
        gl[f] = function (...args) {
          if (webp && f === 'getExtension' && args[0] === 'WEBGL_compressed_texture_astc') return null
          if (f.startsWith('create')) r.created++
          if (f === 'fenceSync') r.peak = Math.max(r.peak, ++r.fences)
          if (f === 'deleteSync') r.fences--
          return original.apply(this, args)
        }
      }
    },
    { recover: !!RECOVER, webp: !!WEBP, reload: !!RELOAD },
  )
  await page.goto(BASE + '?cinematic&controls' + (LONG ? '&longTest' : ''))
  await page.waitForFunction(() => window.trial || window.failed)
  const start = await page.evaluate(() => {
    if (window.failed) throw Error(window.failed)
    return {
      memory: window.trial.memory,
      pose: window.trial.pose(),
      width: +document.querySelector('#res').value,
      ms: document.querySelector('#ms').checked,
    }
  })
  console.log('Initial', start)
  assert.equal(start.pose.mode, 6)
  assert.equal(start.memory.mobile, true)
  assert.equal(start.memory.safe, !!RECOVER)
  assert.equal(start.width, RECOVER ? 960 : 1280)
  assert.equal(start.ms, false)
  if (WEBP) assert.equal(start.memory.compressed.length, 0)
  assert.ok(start.memory.total < (start.memory.compressed.length === 2 ? 210 : 290) * 1e6)
  assert.ok(!files.some((name) => /\/hd[0-3]-/.test(name)))
  if (RECOVER) {
    assert.equal(start.ms, false)
    assert.match(await page.locator('#stat').innerText(), /interrupted at Shaft/)
  }
  const width = RECOVER ? 960 : Number(WIDTH)
  const before = await page.evaluate(
    ({ frames, width, allocationOnly, expected }) => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      if (allocationOnly) {
        // This is an allocation regression test only. Never report these timings.
        for (const key of ['drawElements', 'drawArrays', 'blitFramebuffer', 'clear', 'clearBufferfv'])
          gl[key] = () => {}
        const multi = gl.getExtension('WEBGL_multi_draw')
        if (multi) multi.multiDrawElementsWEBGL = () => {}
      }
      if (width !== +document.querySelector('#res').value) {
        document.querySelector('#res').value = width
        document.querySelector('#res').dispatchEvent(new Event('change'))
        window.trial.picture(0, 6, width)
      }
      const bench = window.benchLive
      window.benchLive = (i, mode, w, n, progress) => {
        if (n !== expected || w !== width || mode !== 6) throw Error('Unexpected benchmark settings')
        return bench(i, mode, w, frames, (count) => {
          progress(count)
          const state = JSON.parse(localStorage.getItem('deepwell:mobile:benchmark:v1'))
          if (!state?.view.includes(count + '/' + n) || (i && !state.view.includes('East 42')))
            throw Error('Missing checkpoint')
          window.checkpoints = (window.checkpoints || 0) + 1
          console.log('checked', i, count)
        })
      }
      const initial = { ...window.resources, targets: window.trial.memory.targetBuilds }
      document.querySelector('#all').click()
      return initial
    },
    { frames: Number(FRAMES), width, allocationOnly: !!ALLOCATION_ONLY, expected: LONG ? 150 : 60 },
  )
  if (RELOAD) {
    // Interrupt at the first break in Gallery, then replay from localStorage.
    await page.waitForFunction(() => /Gallery · 20/.test(document.querySelector('#timing').textContent))
    await page.reload()
    await page.waitForFunction(() => window.trial || window.failed)
    const report = await page.locator('#stat').innerText()
    assert.match(report, /Previous test interrupted at 2 \/ 5 · Gallery · 20/)
    assert.match(report, /East 42 .*fps/)
    assert.match(report, /Recovery settings · 960 × 480/)
    assert.equal(await page.evaluate(() => window.trial.memory.safe), true)
    await page.locator('#all').tap()
    await page.locator('#timing').tap()
    await page.waitForFunction(() => document.querySelector('#timing').hidden)
    assert.match(await page.locator('#stat').innerText(), /Benchmark stopped/)
    assert.equal(await page.evaluate(() => localStorage.getItem('deepwell:mobile:benchmark:v1')), null)
    assert.deepEqual(errors, [])
    console.log('Reload, saved partial results, recovery settings and touch cancellation passed.')
  } else {
    await page.waitForFunction(
      () => window.lastBench || !document.querySelector('main').hidden || window.resources.lost,
      null,
      { timeout: 1800000, polling: 500 },
    )
    const result = await page.evaluate(() => ({
      ...window.resources,
      targets: window.trial.memory.targetBuilds,
      views: window.lastBench?.results.map((r) => [r.shot, r.frames, r.width, r.samples]),
      checkpoints: window.checkpoints || 0,
      backup: localStorage.getItem('deepwell:mobile:benchmark:v1'),
      marker: sessionStorage.getItem('deepwell:mobile:benchmark:v1'),
      issue: window.lastBench ? null : document.querySelector('#stat').innerText(),
    }))
    console.log(ALLOCATION_ONLY ? 'Allocation test (raster skipped)' : 'Rendered sweep', before, result)
    assert.deepEqual(errors, [])
    assert.equal(result.lost, false)
    assert.equal(result.issue, null)
    assert.equal(result.marker, null)
    assert.equal(result.fences, 0)
    assert.equal(result.peak, 1)
    assert.equal(result.backup, null)
    assert.equal(result.checkpoints, 5 * Math.floor((Number(FRAMES) - 1) / 20))
    for (const prop of ['targets', 'created', 'canvasWrites'])
      assert.equal(result[prop], before[prop], prop)
    assert.equal(result.views.length, 5)
    for (const [i, v] of result.views.entries())
      assert.deepEqual(v, [i, +FRAMES, width, start.ms ? 4 : 0])
    if (LOSE_CONTEXT) {
      await page.evaluate(() =>
        document
          .querySelector('canvas')
          .getContext('webgl2')
          .getExtension('WEBGL_lose_context')
          .loseContext(),
      )
      await page.waitForSelector('#graphicsLost a')
      const url = new URL(await page.locator('#graphicsLost a').getAttribute('href'))
      assert.ok(url.searchParams.has('safe') && url.searchParams.has('cinematic'))
      console.log('Context loss shows recovery link.')
    }
  }
} finally {
  await browser.close()
}
