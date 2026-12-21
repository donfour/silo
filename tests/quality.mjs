import assert from 'node:assert/strict'
import { graphics, presets } from '../src/ultra/quality.js'
import { Walker } from '../src/ultra/photo/walk.js'

assert.deepEqual(presets, ['low', 'medium', 'best'])
for (const [device, sizes] of [
  [{}, [960, 1600, 1920]],
  [{ mobile: true, apple: true }, [640, 960, 1280]],
  [{ mobile: true }, [800, 1280, 1600]],
  [{ software: true }, [480, 640, 960]],
]) {
  for (const [n, preset] of presets.entries()) {
    const g = graphics(preset, 1280, 640, device)
    assert.deepEqual([g.width, g.height], [sizes[n], sizes[n] / 2])
    assert.equal(g.msaa, !device.apple && !device.software && n > 0)
    assert.equal(g.compact, !!device.apple || n === 0)
    const v = graphics(preset, 402, 874, device)
    assert.ok(Math.abs(v.width / v.height - 402 / 874) < 0.01)
    assert.ok(Math.abs((v.width * v.height) / (g.width * g.height) - 1) < 0.015)
  }
}
for (const [key, x, y] of [
  ['KeyW', 0, -1],
  ['KeyA', -1, 0],
  ['KeyS', 0, 1],
  ['KeyD', 1, 0],
]) {
  const keyboard = new Walker(),
    touch = new Walker()
  for (let i = 0; i < 40; i++) {
    keyboard.advance(1 / 60, new Set([key]), Math.PI)
    touch.advance(1 / 60, new Set(), Math.PI, { x, y })
  }
  assert.deepEqual(keyboard.eye(), touch.eye())
}
console.log('Three graphics settings, phone pixel budgets and touch directions passed.')
