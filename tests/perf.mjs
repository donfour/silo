import { launch } from './launch.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
import os from 'node:os'
const { browser, page, errors } = await launch()
const report = {
  cpu: os.cpus()[0].model,
  platform: os.platform() + ' ' + os.arch(),
  browser: browser.version(),
  date: new Date().toISOString(),
  samples: [],
}
try {
  const data = await page.evaluate(() => {
    const gl = window.renderer.getContext()
    const vendor = gl.getExtension('WEBGL_debug_renderer_info')
    const entries = performance.getEntriesByType('resource')
    return {
      renderer: vendor ? gl.getParameter(vendor.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      viewport: [innerWidth, innerHeight],
      encodedBytes: entries.reduce((s, r) => s + r.encodedBodySize, 0),
      decodedBytes: entries.reduce((s, r) => s + r.decodedBodySize, 0),
      networkBytes: entries.reduce((s, r) => s + r.transferSize, 0),
    }
  })
  Object.assign(report, data)
  console.log(report)
  for (const preset of (process.env.PRESETS || (process.env.GPU === '1' ? '2,1,0,3' : '2,1,0,3,4'))
    .split(',')
    .map(Number)) {
    const sample = await page.evaluate(
      async ([q, n]) => {
        const { camera, renderer, fx, world, walker } = window
        const start = performance.now()
        window.choose(q === 4 ? 2 : q)
        window.movement(q === 4)
        const buildMs = performance.now() - start
        const gl = renderer.getContext()
        const read = () => gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        fx.draw()
        read()
        let draw = 0,
          physics = 0
        const t = performance.now()
        for (let i = 0; i < n; i++) {
          await new Promise(requestAnimationFrame)
          const begin = performance.now()
          walker.turn(5, 0)
          walker.advance(1 / 60)
          world.animate(1 / 60)
          physics += performance.now() - begin
          const r = performance.now()
          fx.draw()
          draw += performance.now() - r
          read()
        }
        const total = performance.now() - t
        return {
          quality: ['low', 'balanced', 'high', 'max', 'high-software-motion'][q],
          n,
          fps: Math.round((n / total) * 1e5) / 100,
          frameMs: +(total / n).toFixed(2),
          physicsMs: +(physics / n).toFixed(2),
          drawSubmitMs: +(draw / n).toFixed(2),
          buildMs: Math.round(buildMs),
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        }
      },
      [preset, Number(process.env.FRAMES || 5)],
    )
    report.samples.push(sample)
    console.log(sample)
  }
  if (errors.length) throw Error(errors.join('\n'))
  mkdirSync('references', { recursive: true })
  writeFileSync(process.env.REPORT || 'references/performance.json', JSON.stringify(report, null, 2))
} finally {
  await browser.close()
}
