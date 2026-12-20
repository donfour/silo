import { launch } from './launch.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const config = JSON.parse(readFileSync('src/config/city.json'))
const { browser, page, errors } = await launch({ viewport: { width: 512, height: 288 } })
try {
  const report = await page.evaluate((c) => {
    const w = window.walker,
      cam = window.camera
    const pos = (x, z, y = w.pos.y) => cam.position.clone().set(x, y, z)
    const R = c.centralVoidRadius,
      rad = c.coreRadius + c.stairWidth / 2
    const dir = c.stairDirection
    const forward = (steps, aim) => {
      w.keys.add('KeyW')
      for (let j = 0; j < steps; j++) {
        const p = aim()
        if (!p) break
        cam.lookAt(p)
        w.advance(1 / 60)
      }
      w.clear()
    }
    w.set(pos(0, -R - 1.25, c.playerEyeHeight))
    forward(500, () => (w.pos.z < -rad ? pos(0, 0) : null))
    const joined = w.pos.clone()
    let phi = 0
    const at = () => Math.atan2(-w.pos.x, -w.pos.z)
    forward(1800, () => {
      const p = at()
      phi += Math.atan2(Math.sin(p - phi), Math.cos(p - phi))
      if (phi * dir >= Math.PI * 2 - 0.03) return null
      const ahead = p + dir * 0.147
      return pos(-Math.sin(ahead) * rad, -Math.cos(ahead) * rad)
    })
    const climbed = w.pos.clone()
    forward(510, () => pos(0, -R - 4))
    return {
      joined: joined.toArray(),
      climbed: climbed.toArray(),
      exit: w.pos.toArray(),
      level: w.world.lastLevel,
      rotation: phi,
    }
  }, config)
  console.log(report)
  assert.equal(errors.length, 0)
  assert.ok(Math.abs(report.joined[2]) < config.coreRadius + config.stairWidth)
  assert.ok(Math.abs(report.rotation) > 6.2)
  assert.equal(report.level, config.startLevel - 3)
  assert.ok(report.exit[2] < -config.centralVoidRadius)
} finally {
  await browser.close()
}
