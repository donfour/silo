// Sweep both routes at three distances from the wall. Measure the camera
// separately from the Rapier capsule, including the transition to the landing.
import { launch } from './launch.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const config = JSON.parse(readFileSync('src/config/city.json'))
const { browser, page, errors } = await launch({ viewport: { width: 480, height: 270 } })
try {
  const table = await page.evaluate((c) => {
    const w = window.walker,
      cam = window.camera,
      H = c.floorHeight,
      r0 = c.coreRadius,
      S = r0 + c.stairWidth,
      eye = c.playerEyeHeight
    const point = (a, r, h) => w.pos.clone().set(r * Math.sin(a), h, r * Math.cos(a))
    const turn = (2 * Math.PI) / 3
    const data = []
    w.bob = false
    for (const start of [0, Math.PI]) {
      for (const line of [0.305, 0.5, 0.763]) {
        const r = r0 + line * c.stairWidth
        w.set(point(start, r, eye))
        for (const way of [1, -1]) {
          const sgn = way * c.stairDirection
          let t = 0,
            last = cam.position.y,
            peak = 0,
            back = 0,
            off = 0,
            err = 0
          w.keys.add('KeyW')
          for (; t < 800; t++) {
            const phi = Math.atan2(w.pos.x, w.pos.z)
            const local = (phi - start) * c.stairDirection
            const where = Math.atan2(Math.sin(local), Math.cos(local))
            const end = way === 1 ? turn : 0
            if ((end - where) * way < 0.025) break
            cam.lookAt(point(phi + sgn * 0.147, r, w.pos.y))
            w.advance(1 / 60)
            const dy = (cam.position.y - last) * way
            peak = Math.max(peak, dy)
            if (!w.grounded) off++
            back = Math.max(back, -dy)
            last = cam.position.y
            const fraction = (where - 1.82 / S) / (turn - 3.64 / S)
            if (fraction > 0.05 && fraction < 0.95)
              err = Math.max(err, Math.abs(last - eye - H * fraction - 0.12))
          }
          w.clear()
          data.push({
            route: start ? 'service' : 'main',
            r: +r.toFixed(3),
            way,
            t,
            level: w.world.lastLevel,
            y: +w.pos.y.toFixed(3),
            peakMm: Math.round(peak * 1000),
            reverseMm: Math.round(back * 1000),
            off,
            err: +err.toFixed(3),
          })
        }
      }
    }
    return data
  }, config)
  console.table(table)
  assert.deepEqual(errors, [])
  for (const s of table) {
    assert.equal(s.off, 0, 'unexpected loss of ground contact')
    assert.ok(s.peakMm < 55, 'sudden camera movement')
    assert.ok(s.err < 0.1, 'camera too far from stair grade')
    assert.ok(s.t < 800, 'failed to reach the next landing')
    assert.equal(s.level, config.startLevel - Number(s.way === 1))
    assert.ok(Math.abs(s.y - config.playerEyeHeight - (s.way === 1 ? config.floorHeight : 0)) < 0.2)
  }
} finally {
  await browser.close()
}
