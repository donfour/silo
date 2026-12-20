import { launch } from './launch.mjs'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
process.env.WIDTH = '480'
process.env.HEIGHT = '270'
const config = JSON.parse(readFileSync('src/config/city.json'))
const { browser, page, errors } = await launch()
try {
  const report = await page.evaluate((c) => {
    const w = window.walker,
      cam = window.camera,
      g = window.world
    const pos = (x, z, h = c.playerEyeHeight) => cam.position.clone().set(x, h, z)
    const loc = () => w.pos.toArray().map((n) => +n.toFixed(3))
    const walk = (n, x, z) => {
      cam.lookAt(pos(x, z, cam.position.y))
      w.keys.add('KeyW')
      for (let i = 0; i < n; i++) w.advance(1 / 60)
      w.keys.clear()
    }
    const r = c.centralVoidRadius,
      b = r + c.walkwayWidth,
      f = c.startLevel,
      H = c.floorHeight
    const result = { start: loc() }
    // Start the barrier probe on a closed section, clear of the bridge opening.
    w.set(pos(-4.99, r + 0.22))
    result.railStart = loc()
    walk(38, w.pos.x * 0.6, 0)
    result.rail = loc()
    // Walk through the center of a bridge in each district into its end wall.
    result.walls = []
    for (const level of [f, Math.floor(c.floorCount * 0.52), Math.ceil(c.floorCount * 0.76)]) {
      const a = ((((f - level) % 3) * 2 * Math.PI) / 3) * c.stairDirection
      const at = (d) => pos(d * Math.sin(a), d * Math.cos(a), c.playerEyeHeight + (f - level) * H)
      w.set(at(r - 2))
      const target = at(b + 2)
      walk(225, target.x, target.z)
      const stopped = Math.hypot(w.pos.x, w.pos.z)
      w.keys.add('KeyE')
      walk(45, target.x, target.z)
      result.walls.push({ level, stopped, end: Math.hypot(w.pos.x, w.pos.z) })
    }
    w.set(pos(0, r - 1))
    walk(317, 0, 0)
    result.bridge = loc()
    const rad = c.coreRadius + c.stairWidth / 2
    w.set(pos(0, rad))
    const trace = []
    function spiral(end, dir) {
      w.keys.add('KeyW')
      for (let i = 0; i < 525; i++) {
        const phi = Math.atan2(w.pos.x, w.pos.z)
        if ((phi - end) * dir > -0.035) break
        const target = phi + dir * 0.145
        cam.lookAt(pos(Math.sin(target) * rad, Math.cos(target) * rad, w.pos.y))
        w.advance(1 / 60)
        if (i % 65 === 0) trace.push(loc())
      }
      w.clear()
    }
    spiral((c.stairDirection * (Math.PI * 2)) / 3, c.stairDirection)
    result.up = loc()
    result.upper = g.lastLevel
    spiral(0, -c.stairDirection)
    result.back = loc()
    result.lower = g.lastLevel
    result.trace = trace
    w.set(pos(0, r - 0.5))
    w.advance(0.1)
    w.keys.add('Space')
    w.advance(0.14)
    result.jump = loc()
    w.clear()
    w.toggleFly()
    w.keys.add('Space')
    w.advance(0.14)
    result.fly = loc()
    w.toggleFly()
    result.home = loc()
    return result
  }, config)
  console.log(report)
  assert.equal(errors.length, 0)
  assert.ok(Math.hypot(report.rail[0], report.rail[2]) > config.centralVoidRadius, 'rail')
  for (const { level, stopped, end } of report.walls) {
    const edge = config.centralVoidRadius + config.walkwayWidth
    assert.ok(stopped > edge - 0.9 && stopped < edge - 0.24, 'reach solid end wall on ' + level)
    assert.ok(Math.abs(end - stopped) < 0.03, 'end wall stays solid on ' + level)
  }
  assert.ok(report.bridge[2] < 6, 'bridge')
  assert.ok(report.up[2] < -2.14, 'reach next bridge')
  assert.equal(report.upper, config.startLevel - 1, 'stairs up')
  assert.ok(Math.abs(report.up[1] - config.playerEyeHeight - config.floorHeight) < 0.34)
  assert.equal(report.lower, config.startLevel, 'stairs down')
  assert.ok(Math.abs(report.back[1] - config.playerEyeHeight) < 0.34)
  assert.ok(report.jump[1] > config.playerEyeHeight + 0.18)
  assert.ok(report.fly[1] > report.jump[1])
} finally {
  await browser.close()
}
