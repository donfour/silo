// Diffuse interreflection in the repeating interiors. Discretize the envelope
// into Lambertian patches, solve for the reflected radiance for three bounces,
// then integrate the patches at fixed points in the room. Movable props and
// hard direct shadows are handled by the runtime. Quantize with a square root.
import { readFileSync, writeFileSync } from 'node:fs'
const c = JSON.parse(readFileSync('src/config/city.json'))
const R = c.centralVoidRadius + c.walkwayWidth
const W = R * 2 * Math.tan((2 * Math.PI) / c.radialSegments) - 0.22,
  H = c.floorHeight - 0.71
const w = 14,
  h = 10,
  d = 28
const out = Buffer.alloc(w * h * d * 4 * 2)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sub = (a, b) => a.map((x, k) => x - b[k])
for (const tech of [0, 1]) {
  const L = tech ? c.outerRadius - R : 7
  const lamps = tech
    ? [0, 1, 2, 3].map((i) => [[0, 3.09, 2 + i * 3.89], i === 2 ? [1.9, 1.1, 0.55] : [3.91, 5.73, 6.38]])
    : [
        [
          [-0.59, 2.65, 1.43],
          [2.57, 1.64, 0.95],
        ],
        [
          [0.33, 2.65, 4.49],
          [4.82, 3.08, 1.75],
        ],
        [
          [2.29, 1.51, 6.23],
          [0.97, 0.51, 0.24],
        ],
      ]
  const patches = []
  const size = [W, H, L]
  for (let a = 0; a < 3; a++)
    for (const side of [0, 1]) {
      const b = (a + 1) % 3,
        e = (a + 2) % 3,
        nb = Math.ceil(size[b] / 0.85),
        ne = Math.ceil(size[e] / 0.85)
      for (let i = 0; i < nb; i++)
        for (let j = 0; j < ne; j++) {
          const pos = [0, 0, 0],
            n = [0, 0, 0]
          pos[a] = size[a] * side
          pos[b] = (size[b] * (i + 0.5)) / nb
          pos[e] = (size[e] * (j + 0.5)) / ne
          pos[0] -= W * 0.5
          n[a] = 1 - 2 * side
          const reflect =
            a === 1
              ? side
                ? [0.38, 0.36, 0.32]
                : tech
                  ? [0.24, 0.21, 0.18]
                  : [0.21, 0.104, 0.061]
              : tech
                ? [0.23, 0.196, 0.17]
                : pos[1] < 1.2
                  ? [0.1, 0.155, 0.138]
                  : [0.51, 0.394, 0.284]
          const direct = [0, 0, 0]
          for (const [p, power] of lamps) {
            const v = sub(p, pos),
              ds = dot(v, v)
            const falloff =
              (Math.max(0, dot(v, n)) / ((ds + 0.56) * Math.sqrt(ds))) *
              (p[1] > 2 && v[1] < 0 ? 0.24 : 1)
            for (let k = 0; k < 3; k++) direct[k] += power[k] * falloff
          }
          patches.push({
            pos,
            n,
            area: (size[b] * size[e]) / (ne * nb),
            reflect,
            light: direct,
            acc: [0, 0, 0],
          })
        }
    }
  for (let pass = 0; pass < 3; pass++) {
    for (const p of patches) {
      p.emit = p.light.map((v, k) => v * p.reflect[k])
      p.acc = p.acc.map((v, k) => v + p.emit[k])
    }
    for (const p of patches) {
      p.light = [0, 0, 0]
      for (const q of patches) {
        const v = sub(p.pos, q.pos)
        const s = dot(v, v)
        const wt =
          (Math.max(0, -dot(p.n, v)) * Math.max(0, dot(q.n, v)) * q.area) /
          (Math.PI * s * s + q.area * 0.18)
        for (let k = 0; k < 3; k++) p.light[k] += wt * q.emit[k]
      }
    }
  }
  for (let z = 0; z < d; z++)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = [W * ((x + 0.5) / w - 0.5), (H * (y + 0.5)) / h, (L * (z + 0.5)) / d]
        let E = [0, 0, 0],
          sum = 0
        for (const q of patches) {
          const v = sub(p, q.pos)
          const wt = (Math.max(0, dot(v, q.n)) * q.area) / Math.pow(0.12 + dot(v, v), 1.5)
          sum += wt
          for (let k = 0; k < 3; k++) E[k] += wt * q.acc[k]
        }
        const idx = 4 * ((tech * d + z) * w * h + y * w + x)
        for (let k = 0; k < 3; k++) out[idx + k] = Math.min(255, Math.round(Math.sqrt(E[k] / sum) * 255))
        out[idx + 3] = 255
      }
}
writeFileSync('public/assets/lightmaps/bounce.bin', out)
