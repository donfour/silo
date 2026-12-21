import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import { appleMobile, mobileProfile, astcLevels, materialArray } from '../src/ultra/mobile.js'

const desktop = {
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
  platform: 'MacIntel',
  maxTouchPoints: 0,
}
const iphone = {
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)',
  platform: 'iPhone',
  maxTouchPoints: 5,
}
const check = mobileProfile
assert.equal(appleMobile(iphone), true)
assert.equal(appleMobile({ ...desktop, maxTouchPoints: 5 }), true)
assert.equal(appleMobile(desktop), false)
assert.equal(appleMobile({ userAgent: 'Android', platform: 'Linux', maxTouchPoints: 5 }), false)
assert.equal(check(iphone), true)
assert.equal(check({ ...desktop, maxTouchPoints: 5 }), true)
assert.equal(check(desktop), false)
assert.equal(check({ ...desktop, platform: 'Win32', maxTouchPoints: 10 }), false)

const base = 'src/ultra/mobile/'
for (const [prefix, count, n] of [
  ['c', 7, 512],
  ['n', 7, 512],
  ['normal', 4, 1024],
  ['ultra', 4, 2048],
]) {
  for (let i = 0; i < count; i++) {
    const file = base + prefix + i
    const { width, height } = await sharp(file + '.webp').metadata()
    assert.equal(width, n)
    assert.equal(height, n)
    if (n === 512) continue
    const bytes = await readFile(file + '.ktx')
    const levels = astcLevels(bytes, n)
    assert.equal(levels.length, 1 + Math.log2(n))
    assert.equal(levels[0].byteLength, n * n)
    assert.equal(levels.at(-1).byteLength, 16)
    assert.throws(() => astcLevels(bytes.subarray(0, -1), n))
    assert.throws(() => astcLevels(bytes, 512))
  }
}
const height = gunzipSync(await readFile(base + 'height.bin'))
const src = await sharp('src/ultra/extreme/relief.webp').extractChannel(0).raw().toBuffer()
assert.ok(src.equals(height))

// An extension may exist on a driver that rejects array uploads. Ensure an
// interrupted upload gives up its partially populated texture before fallback.
let released = 0
const gl = {
  createTexture() {
    return 1
  },
  bindTexture() {},
  texStorage3D() {},
  compressedTexSubImage3D() {},
  deleteTexture() {
    released++
  },
  getError() {
    return 0
  },
  NO_ERROR: 0,
  isContextLost() {
    return false
  },
}
await assert.rejects(
  materialArray(
    gl,
    {},
    async (i) => {
      if (i > 0) throw Error('Interrupted')
      return readFile(base + 'ultra0.ktx')
    },
    2048,
    () => {},
  ),
  /Interrupted/,
)
assert.equal(released, 1)
console.log(
  'Mobile detection, fallback maps, KTX mip chains, height bytes and interrupted upload passed.',
)
