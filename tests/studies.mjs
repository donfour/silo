import { init } from '../scripts/demo/launch.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const out = process.env.OUT || 'screenshots'
const width = Number(process.env.WIDTH || 1920)
mkdirSync(out, { recursive: true })
const { browser, page } = await init(width, width / 2)
try {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800))
  })
  const clips = process.env.SURVEY ? Array.from({ length: 12 }, (_, i) => i) : [12, 13]
  for (const i of clips) {
    const result = await page.evaluate((i) => {
      const counts = window.visit(i)
      const { renderer: r, camera: c } = window
      return {
        stats: counts,
        pos: c.position.toArray(),
        lens: c.fov,
        width: r.domElement.width,
        shot: r.domElement.toDataURL('image/jpeg', 0.983).split(',')[1],
      }
    }, i)
    assert.equal(result.width, width)
    const key = String(i + 1).padStart(2, '0')
    writeFileSync(out + '/' + key + '.jpg', Buffer.from(result.shot, 'base64'))
    console.log(key, JSON.stringify({ stats: result.stats, pos: result.pos, lens: result.lens }))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
