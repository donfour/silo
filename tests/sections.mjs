// Verify the bound construction and the two index submission paths without
// a browser. At least every triangle intersecting all five clip half-spaces
// must be submitted, including a triangle that encloses the entire viewport.
import assert from 'node:assert/strict'
import { partition, visibility } from '../src/ultra/cinematic/sections.js'

let seed = 48291
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32
const planes = [
  [0, 0, 1, 0],
  [1, 0, 1, 0],
  [-1, 0, 1, 0],
  [0, 2, 1, 0],
  [0, -2, 1, 0],
]
const rangeCount = 161
const indexCount = rangeCount * 3
const indices = Uint32Array.from({ length: indexCount }, (_, i) => i)
const ranges = Array.from({ length: rangeCount }, (_, i) => [3 * i, 3])
for (const stride of [3, 5]) {
  const verts = new Float32Array(indices.length * stride)
  for (let i = 0; i < rangeCount; i++) {
    const x = random() * 24 - 12,
      y = random() * 22 - 11,
      z = random() * 22 - 8
    for (let k = 0; k < 3; k++) {
      verts.set([x + random() * 4, y + random() * 4, z + random() * 3], (3 * i + k) * stride)
    }
  }
  verts.set([-30, -20, 2], 0)
  verts.set([30, -20, 2], stride)
  verts.set([0, 40, 2], stride * 2)
  const groups = partition(verts, indices, ranges, stride)
  assert.equal(groups.length, rangeCount * 8)
  // Long invisible gaps exercise both buffer growth and byte offset conversion.
  const alternates = []
  for (let i = 0; i < 161; i++)
    alternates.push(i * 3000, 3000, i % 2 ? 40 : 0, 0, 1, i % 2 ? 41 : 1, 1, 2)
  for (const useMulti of [false, true]) {
    let spans = []
    const gl = {
      drawElements(_, size, _type, offset) {
        spans.push([offset / 4, size])
      },
    }
    const multi = {
      multiDrawElementsWEBGL(_, sizes, a, _type, offsets, b, n) {
        for (let i = 0; i < n; i++) gl.drawElements(_, sizes[a + i], _type, offsets[b + i])
      },
    }
    const select = visibility(gl, useMulti ? multi : null)
    assert.equal(select.filter(alternates, planes, 1, 0, 0), 81000)
    assert.equal(select.flush(), useMulti ? 1 : 81)
    assert.deepEqual(
      spans,
      Array.from({ length: 81 }, (_, i) => [i * 6000, 3000]),
    )
    for (let j = 0; j < 20; j++) {
      const angle = j * 0.42,
        c = Math.cos(angle),
        s = Math.sin(angle),
        dz = 3 * Math.sin(j)
      spans = []
      const count = select.filter(groups, planes, c, s, dz)
      select.flush()
      assert.equal(
        count,
        spans.reduce((total, [, n]) => total + n / 3, 0),
      )
      for (let i = 0; i < rangeCount; i++) {
        const points = [0, 1, 2].map((k) => {
          const at = (3 * i + k) * stride
          const x = verts[at],
            y = verts[at + 1]
          return [x * c - y * s, y * c + x * s, verts[at + 2] + dz]
        })
        if (planes.every(([u, v, w, b]) => points.some(([x, y, z]) => u * x + v * y + w * z + b >= 0))) {
          assert.ok(spans.some(([start, n]) => start <= 3 * i && 3 * i + 3 <= start + n))
        }
      }
    }
    assert.equal(select.filter(groups, planes, 1, 0, -50), 0)
    assert.equal(select.flush(), 0)
  }
}
console.log('Section bounds, rotated frusta, empty submits and both draw paths passed.')
