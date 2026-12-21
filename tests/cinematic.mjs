// Keep text legible and the D key screen-right in the clockwise survey.
import assert from 'node:assert/strict'
import { Walker } from '../src/ultra/photo/walk.js'
import { typeOnBoard, circuitOutput } from '../src/ultra/cinematic/modules.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

for (let k = -4; k <= 4; k++) {
  const a = (2 * k * Math.PI) / 3
  const c = Math.cos(a),
    s = Math.sin(a)
  const board = new Uint8Array(40)
  const coords = new Int16Array(board.buffer)
  for (const i of [0, 1]) {
    coords[i * 10] = Math.round(1300 * (4.2 * c - (0.72 + 0.41 * i) * s))
    coords[i * 10 + 1] = Math.round(1300 * (4.2 * s + (0.72 + 0.41 * i) * c))
  }
  typeOnBoard(board, a)
  const x = coords[0] * c + coords[1] * s
  const y = coords[1] * c - coords[0] * s
  assert.ok(Math.abs(x / 1300 - 4.2) < 0.002)
  assert.ok(Math.abs(y / 1300 - 1.3) < 0.002)
  assert.ok(y > coords[11] * c - coords[10] * s)
}
const w = new Walker(true)
const stationary = w.eye()
for (const cinematic of [true, false, true]) {
  w.cinema = cinematic
  w.move(0, 0)
  assert.deepEqual(w.eye(), stationary)
}
w.y = 0
const start = w.eye()
for (let i = 0; i < 30; i++) w.advance(1 / 60, new Set(['KeyD']), Math.PI, false, -1)
assert.ok(w.eye()[1] < start[1] - 0.34)
const data = gunzipSync(readFileSync(new URL('../src/ultra/cinematic/joinery.bin', import.meta.url)))
let at = 0,
  section = 0
while (at < data.length) {
  const size = data.readUInt32LE(at),
    count = data.readUInt32LE(at + 4)
  at += 8 + size
  assert.equal(size % 20, 0)
  assert.equal(count % 3, 0)
  for (let i = 0; i < count; i++) assert.ok(data.readUInt32LE(at + 4 * i) < size / 20)
  at += count * 4
  section++
}
assert.equal(section, 8)
assert.equal(at, data.length)
console.log('Clockwise navigation, sign alignment and eight Blender modules passed.')

// Test all actual spindle addresses, including negative levels.
const output = new Set()
for (let i = 1; i < 36; i += 2)
  for (let k = -78; k <= 41; k++) {
    const value = circuitOutput(i, k)
    assert.ok(value > 0 && value < 1.5)
    assert.equal(value, circuitOutput(i, k))
    output.add(value)
  }
assert.ok(output.size > 40)
console.log('Lamp variation and deterministic circuit levels passed.')

// Press into the outside wall on both windings. The passing bays end
// before a landing and must be reachable from either direction.
for (const winding of [0, Math.PI]) {
  for (const level of [-2, -1, 0, 1, 2]) {
    const landing = (2 * Math.PI * level) / 3 + winding
    const pad = Math.asin(3.16 / 9.41)
    const flight = (2 * Math.PI) / 3 - 2 * pad
    for (const f of [0.12, 0.29, 0.43, 0.65, 0.91]) {
      const angle = landing + pad + f * flight
      const player = new Walker(true)
      player.level = level + Math.round(f)
      player.x = 6 * Math.cos(angle)
      player.y = 6 * Math.sin(angle)
      for (let i = 0; i < 170; i++) player.move(0.018 * Math.cos(angle), 0.018 * Math.sin(angle))
      const radius = Math.hypot(player.x, player.y)
      assert.ok(Math.abs(player.z - (level + f) * 4.94) < 0.0001)
      assert.ok(radius > 6.18 && radius < 7.57)
      if (f === 0.29) {
        const expected = level === 1 ? 7.563 : level === -2 ? 6.853 : 6.197
        assert.ok(Math.abs(radius - expected) < 0.002)
      }
    }
  }
}
console.log('Passing bay clearance and landing transitions passed.')
