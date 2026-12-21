// Project a small set of surveyed features onto the private review grid.
// This runs offline. There is no target data or camera compensation at runtime.
import { studies } from '../../src/ultra/cinematic/studies.js'
import { section, stairEdge } from '../../src/ultra/cinematic/section.js'

const { cos, sin, atan2, hypot, PI } = Math
const polar = (a, r, z) => [r * cos(a), r * sin(a), z]
const dot = (a, b) => a.reduce((total, x, i) => total + x * b[i], 0)

export function project([x, y, z, X, Y, Z, mm, roll], point, width = 580) {
  const t = atan2(Y - y, X - x)
  const u = atan2(Z - z, hypot(X - x, Y - y))
  const v = [point[0] - x, point[1] - y, point[2] - z]
  const front = dot(v, polar(t, cos(u), sin(u)))
  if (front <= 0) return null
  // The survey mirrors the horizontal camera axis after the lens roll.
  const right = dot(v, [sin(t), -cos(t), 0])
  const up = dot(v, polar(t, -sin(u), cos(u)))
  const scale = (width * mm) / (36 * front)
  return [
    width / 2 - scale * (cos(roll) * right + sin(roll) * up),
    width / 4 - scale * (cos(roll) * up - sin(roll) * right),
  ]
}

function trace() {
  const first = Math.asin(3.16 / 9.41)
  const turn = (2 * PI) / 3
  const edge = []
  // Crossing camera and original unscaled survey at 6d84c19.
  const baseline = [10.51, -11.12, 11.29, 11.08, -1.13, 5.36, 23.78, -0.052]
  const original = []
  for (let i = 0; i <= 800; i++) {
    const f = i / 800
    const az = turn - PI + first + f * (turn - 2 * first)
    // Outside face of casting with the high rail inset on 128 mm shoes.
    const radius = ((stairEdge(1, f) + 0.62) * (8.03 - 0.128)) / 8.03
    const h = 4.94 * (1 + f) + 0.065 + 1.17 + 0.113
    const p = project(studies[0], polar(az, radius, h))
    if (p) edge.push(p)
    const old = project(baseline, polar(az, 8.03 - 0.128, h))
    if (old) original.push(old)
  }
  // Approximate contour picks on a 580 x 290 grid. A closest-point
  // residual measures screen alignment, not construction tolerances.
  const marks = [
    [457, 25],
    [424, 42],
    [420, 62],
    [439, 92],
    [506, 124],
    [573, 149],
  ]
  const rows = marks.map(([x, y]) => {
    const distance = ([u, v]) => hypot(x - u, y - v)
    const nearest = (points) => Math.min(...points.map(distance))
    return { x, y, before: nearest(original), revised: nearest(edge) }
  })
  const mean = (key) => rows.reduce((total, p) => total + p[key], 0) / rows.length
  console.table(
    rows.map(({ x, y, before, revised }) => ({
      x,
      y,
      before: +before.toFixed(1),
      revised: +revised.toFixed(1),
    })),
  )
  console.log('Mean contour error in pixels', mean('before').toFixed(1), '→', mean('revised').toFixed(1))
  const width = 2 * (1.78 - section.inset) * section.outer
  console.log('Bridge width in metres', width.toFixed(3))
  console.log('Shaft vanishing point', project(studies[1], [0, 0, 1e8]).map(Math.round))
}
trace()
