import { checkFrame } from './check-frame.mjs'
import { init } from '../scripts/demo/launch.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = process.env.OUT || '.local/review'
const width = +(process.env.WIDTH || 1920)
mkdirSync(out, { recursive: true })
const max = process.env.MAX === '1'
if (max) {
  assert.equal(width % 6, 0, 'Max capture width must be divisible by six')
  const base = new URL(process.env.BASE || 'http://127.0.0.1:3000/')
  base.searchParams.set('quality', '3')
  process.env.BASE = base.toString()
}
const css = max ? width / 1.5 : width
const { browser, page } = await init(css, css / 2)
try {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 900))
  })
  const views = (process.env.VIEWS || '13,14,4,1,6,7,8,11').split(',').map(Number)
  for (const number of views) {
    const result = await page.evaluate((index) => {
      const stats = window.visit(index)
      const { camera: c, renderer: r } = window
      return {
        stats,
        pos: c.position.toArray(),
        lens: c.fov,
        width: r.domElement.width,
        frame: r.domElement.toDataURL('image/jpeg', 0.985).split(',')[1],
      }
    }, number - 1)
    const { frame, ...metrics } = result
    assert.equal(metrics.width, width)
    const id = String(number).padStart(2, '0')
    const jpeg = Buffer.from(frame, 'base64')
    writeFileSync(out + '/' + id + '.jpg', jpeg)
    await checkFrame(jpeg, id)
    console.log(id, JSON.stringify(metrics))
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
