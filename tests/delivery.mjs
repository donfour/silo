import assert from 'node:assert/strict'
import { globSync, readFileSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { packageAssets } from '../scripts/assets/delivery.mjs'
import { scanPaths, splitScans, unpack, unpackField } from '../src/ultra/delivery.js'
import { prefetch } from '../src/ultra/transfers.js'

const root = 'src/ultra'
const read = (key) => readFileSync(root + '/' + key)
const blob = (key) => new Blob([read('delivery/' + key)])
const match = (actual, source) => assert.ok(source.equals(actual), 'Decoded data changed')

packageAssets(root)
for (const mobile of [true, false]) {
  const paths = scanPaths(mobile)
  const sizes = Object.fromEntries(paths.map((key) => [key, statSync(root + '/' + key).size]))
  const { images, reflection, tower } = splitScans(
    blob(mobile ? 'phone.bin' : 'desktop.bin'),
    mobile,
    sizes,
  )
  for (const [i, map] of [...images, ...reflection, tower].entries()) {
    assert.equal(map.type, 'image/webp')
    match(new Uint8Array(await map.arrayBuffer()), read(paths[i]))
  }
}
for (const key of globSync('*.ktx', { cwd: root + '/mobile' })) {
  const src = read('mobile/' + key)
  match(await unpack(blob(key + '.gz'), src.length, 16), src)
}
const lut = read('scene/grade.rgb')
match(await unpack(blob('grade.gz'), lut.length, 3), lut)
await assert.rejects(unpack(blob('grade.gz'), lut.length + 1, 3), /Incomplete/)
await assert.rejects(unpack(blob('grade.gz'), lut.length - 1, 3), /Oversize/)
match(await unpackField(blob('field.gz')), gunzipSync(read('extreme/field.bin')))

const starts = []
const take = prefetch(
  Array.from({ length: 5 }, (_, i) => async () => {
    starts.push(i)
    return i
  }),
  2,
)
await new Promise((resolve) => setTimeout(resolve, 0))
assert.deepEqual(starts, [0, 1])
for (let i = 0; i < 5; i++) {
  assert.equal(await take(), i)
  assert.equal(starts.length, Math.min(5, 3 + i))
}
console.log('All delivery assets restored byte for byte, with bounded material transfers.')
