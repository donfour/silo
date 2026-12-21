import { Walker } from '../src/ultra/photo/walk.js'
import assert from 'node:assert/strict'

const cinematic = process.env.CINEMATIC === '1'
const H = 4.94,
  turn = (2 * Math.PI) / 3
const close = (x, y, tolerance = 0.00001) =>
  assert.ok(Math.abs(x - y) < tolerance, x + ' differs from ' + y)
for (const dir of [1, -1]) {
  const w = new Walker(cinematic)
  // Walk across the bridge, up/down complete flights, and out to the rim
  // on each landing. Check both directions, including floor index wrap.
  const radial = (distance, angle) => {
    const n = Math.ceil(Math.abs(distance) * 100)
    for (let i = 0; i < n; i++)
      w.move((distance * Math.cos(angle)) / n, (distance * Math.sin(angle)) / n)
  }
  w.y = 0
  radial(6 - w.x, 0)
  const end = dir > 0 ? 40 : 77
  for (let k = 1; k <= end; k++) {
    for (let i = 1; i <= 750; i++) {
      const angle = dir * (k - 1 + i / 750) * turn
      const z = w.z
      w.move(6 * Math.cos(angle) - w.x, 6 * Math.sin(angle) - w.y)
      assert.ok(Math.abs(w.z - z) < 0.012, 'vertical continuity')
      assert.ok(dir * (w.z - z) > -1e-6)
    }
    close(w.level, dir * k)
    close(w.z, dir * k * H)
    const angle = k * turn * dir
    radial(15, angle)
    close(Math.hypot(w.x, w.y), 19.54)
    radial(6 - 19.54, angle)
    close(Math.hypot(w.x, w.y), 6)
  }
  for (let i = 0; i < 810; i++) w.move(-dir * w.y * 0.003, dir * w.x * 0.003)
  close(w.z, end * dir * H)
}

const rail = new Walker(cinematic)
for (let i = 0; i < 450; i++) rail.move(0, 0.02)
close(rail.y, cinematic ? 0.599637 : 1.18)
for (let i = 0; i < 275; i++) rail.move(0, -0.02)
close(rail.y, cinematic ? -0.599637 : -1.18)
const run = (hz) => {
  const w = new Walker(cinematic)
  const keys = new Set(['KeyW'])
  for (let i = 0; i < 2 * hz; i++) w.advance(1 / hz, keys, Math.PI)
  return w.x
}
close(run(30), run(144), 0.004)
const rim = new Walker(cinematic)
rim.x = 19
rim.y = 0
for (let i = 1; i <= 5000; i++) {
  const a = (2 * Math.PI * i) / 5000
  rim.move(19 * Math.cos(a) - rim.x, 19 * Math.sin(a) - rim.y)
  close(Math.hypot(rim.x, rim.y), 19)
  close(rim.z, 0)
}
console.log(
  'Passed both directions, 117 level changes and bridge crossings, rail, terminal stops, gallery and frame-rate checks.',
)
