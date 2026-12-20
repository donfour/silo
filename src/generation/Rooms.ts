import { gauge, fanGuard, housewares } from './Fittings'
import { A, H, B, c, district, rng } from '../config'
import {
  Builder,
  M,
  cement,
  dark,
  iron,
  steel,
  wall,
  vermilion,
  cream,
  gold,
  hot,
  cool,
  white,
  radial,
  PI,
  tan,
  cos,
  sin,
  yaw,
  vec,
  sage,
} from './Builder'

export function notice(g: Builder, a: number, x: number, y: number, z: number, w: number) {
  g.block(a, x, y, z, w + 0.085, w * 1.24, 0.09, M.Wood, iron)
  g.sign(a, x, y, z - 0.05, w, w * 1.16, 201)
}
export function pipeBank(
  g: Builder,
  a: number,
  x: number,
  y: number,
  z: number,
  h: number,
  dense: boolean,
) {
  const n = dense ? 6 : 3
  for (let j = 0; j < n; j++) {
    const xx = x + (j - (n - 1) / 2) * 0.19,
      d = [0.2, 0.08, 0.155, 0.15, 0.107, 0.2][j]
    g.tube(a, xx, y + h * 0.5, z, d, h, M.Steel, j % 3 ? steel : vermilion)
    if (!g.lod)
      for (const b of [0.47, 1.92, 2.04, 3.03]) g.tube(a, xx, y + b, z, d + 0.048, 0.083, M.Steel, iron)
  }
}
export function fan(g: Builder, a: number, x: number, y: number, z: number, d: number) {
  g.block(a, x, y, z, d * 1.14, d * 1.14, 0.23, M.Steel, iron)
  g.put('disc', radial(a, z - 0.14, y, x), yaw(a + PI), vec(d, d, 1), M.Rubber, dark)
  for (let i = 0; i < 9; i++) {
    const t = (i * 2 * PI) / 9
    g.line(
      a,
      x + 0.09 * d * sin(t),
      y + 0.09 * d * cos(t),
      z - 0.22,
      x + 0.396 * d * sin(t + 0.32),
      y + 0.396 * d * cos(t + 0.32),
      z - 0.189,
      d * 0.122,
      M.Aluminium,
      steel,
      0.062,
    )
  }
  g.put('disc', radial(a, z - 0.285, y, x), yaw(a + PI), vec(d * 0.25, d * 0.25, 1), M.Steel, iron)
  if (!g.lod && d > 2) fanGuard(g, a, x, y, z, d)
  for (let i = -6; i <= 6; i++) g.block(a, x, y + (i * d) / 13, z - 0.31, d, 0.025, 0.04, M.Steel, dark)
}
export function chair(g: Builder, a: number, x: number, y: number, z: number) {
  for (const j of [-1, 1]) {
    for (const k of [-1, 1])
      g.block(a, x + j * 0.85, y + 0.24, z + 0.24 * k, 0.08, 0.48, 0.08, M.Steel, iron)
    g.block(a, x + 0.85 * j, y + 0.71, z + 0.23, 0.08, 0.67, 0.074, M.Steel, dark)
  }
  for (let j = 0; j < 4; j++)
    g.block(a, x, y + 0.47, z + 0.15 * j - 0.22, 2.14, 0.087, 0.138, M.Wood, 0xb68a5b)
  for (let j = 0; j < 2; j++)
    g.block(a, x, y + 0.75 + 0.177 * j, z + 0.23, 2.14, 0.147, 0.074, M.Wood, 0x9c714a)
  g.shadow(a, x, y + 0.014, z, 2.68, 1.31)
  g.solid(a, x, y + 0.42, z, 2.16, 0.84, 0.62)
}
export function planter(g: Builder, a: number, x: number, y: number, z: number, r: () => number) {
  g.tube(a, x, y + 0.23, z, 0.51, 0.46, M.Tile, 0x9b6544)
  g.tube(a, x, y + 0.44, z, 0.58, 0.098, M.Steel, iron)
  for (let j = 0; j < 16; j++) {
    const u = r() * 6.28,
      d = 0.21 + r() * 0.26
    g.line(
      a,
      x,
      y + 0.41,
      z,
      x + cos(u) * d,
      y + 0.61 + r() * 0.72,
      z + sin(u) * d,
      0.106,
      M.Plaster,
      j % 2 ? 0x78813e : 0x4d6032,
      0.027,
    )
  }
  g.solid(a, x, y + 0.36, z, 0.57, 0.72, 0.57)
  g.shadow(a, x, y + 0.018, z, 1.17, 1.03)
}
function room(g: Builder, a: number, y: number, f: number, length: number, tech: boolean) {
  const width = B * tan(A) * 2,
    half = width * 0.5,
    z = B + length * 0.5,
    m = tech ? M.Slab : M.Plaster
  const tint = tech ? 0x807869 : 0xcbb79b
  g.block(
    a,
    0,
    y - 0.18,
    z,
    width,
    0.38,
    length + 0.12,
    tech ? M.Floor : M.Wood,
    tech ? steel : 0xb6865c,
  )
  g.block(a, 0, y + H - 0.58, z, width, 0.26, length + 0.12, M.Form, wall)
  g.solid(a, 0, y - 0.18, z, width, 0.38, length + 0.17)
  g.solid(a, 0, y + H - 0.58, z, width, 0.26, length + 0.12)
  for (const k of [-1, 1]) {
    const part = half - 0.8,
      x = k * (0.8 + part * 0.5)
    g.block(a, x, y + H * 0.5, B, part, H, 0.38, M.Panel, wall)
    g.solid(a, x, y + H * 0.5, B, part, H, 0.38)
    g.block(a, k * half, y + H * 0.5, z, 0.22, H, length, m, tint)
    g.solid(a, k * half, y + H * 0.5, z, 0.22, H, length)
    g.block(a, k * (half - 0.12), y + 0.56, z, 0.07, 1.14, length, M.Paint, tech ? 0x685d45 : sage)
    g.block(a, k * 0.799, y + 1.36, B, 0.16, 2.72, 0.58, M.Steel, iron)
    g.block(a, k * 0.804, y + 1.48, B - 0.309, 0.045, 1.62, 0.049, M.Bulb, hot)
    g.block(a, k * 1.77, y + 0.64, B - 0.202, 1.91, 1.23, 0.07, M.Plaster, sage)
  }
  g.block(a, 0, y + H / 2, B + length, width, H, 0.16, m, tint)
  g.solid(a, 0, y + H / 2, B + length, width, H, 0.16)
  g.block(a, 0, y + H * 0.5 + 1.33, B, 1.77, H - 2.66, 0.45, M.Form, cement)
  g.block(a, 0, y + 2.96, B - 0.305, 2.89, 0.51, 0.18, M.Steel, dark)
  g.sign(a, 0, y + 2.955, B - 0.4, 2.69, 0.38, tech ? 203 : district(f) === 'Commons' ? 214 : 202)
  g.sign(a, 1.78, y + 1.96, B - 0.201, 0.91, 1.15, f)
  notice(g, a, -1.83, y + 1.89, B - 0.27, 1.26)
  pipeBank(g, a, 2.54, y, B - 0.23, H, false)
  g.doors.push({
    id: f,
    center: radial(a, B, y + 1.32),
    q: yaw(a),
    kind: tech ? 'Service tunnel' : district(f) === 'Commons' ? 'Mess hall' : 'Apartment ' + f + 'A',
  })
  g.solid(a, 0, y + 1.32, B, 1.48, 2.64, 0.18, 0, f)
}
export function doorPanel(g: Builder) {
  g.block(0, 0, 0, 0, 1.51, 2.65, 0.17, M.Paint, 0x607267)
  for (const k of [-1, 1]) {
    g.block(0, 0, 0.32, k * 0.09, 1.17, 0.84, 0.06, M.Steel, dark)
    g.block(0, 0, 0.32, k * 0.13, 1.04, 0.68, 0.027, M.Glass, 0xc88447, 0, 0, 0.26)
    for (let j = -2; j <= 2; j++)
      g.block(0, j * 0.18, 0.32, k * 0.155, 0.024, 0.74, 0.033, M.Steel, iron)
    g.block(0, 0.52, -0.26, k * 0.174, 0.064, 0.52, 0.081, M.Aluminium, steel)
    g.block(0, 0, -1.05, k * 0.097, 1.39, 0.32, 0.056, M.Steel, iron)
    g.sign(0, -0.24, -0.34, k * 0.1, 0.61, 0.21, 208, k === 1 ? 0 : PI)
  }
}
function pendant(g: Builder, a: number, x: number, y: number, z: number, drop: number) {
  g.tube(a, x, y + drop + 0.45, z, 0.026, 0.97, M.Cable, dark)
  g.put('shade', radial(a, z, y + drop, x), yaw(a), vec(0.68, 0.35, 0.68), M.Steel, 0x535044)
  g.put('bulb', radial(a, z, y + drop - 0.18, x), yaw(a), vec(0.29, 0.23, 0.29), M.Bulb, white)
  g.sprite(a, x, y + drop - 0.26, z, 2.28, hot, 0.44)
}
export function suite(g: Builder, a: number, y: number, f: number) {
  room(g, a, y, f, 7, false)
  if (g.lod) return
  const p = (id: string, x: number, z: number, size: number, rot = PI) =>
    g.prop(id, a, x, y + 0.023, B + z, size, rot)
  p('sofa_02', 0.76, 6.12, 2.84)
  g.solid(a, 0.76, y + 0.47, B + 6.12, 2.84, 0.92, 1.15)
  p('vintage_cabinet_01', -2.21, 4.92, 1.91, PI * 0.5)
  g.solid(a, -2.21, y + 1, B + 4.92, 0.85, 1.9, 1.95)
  p('mid_century_lounge_chair', 2.01, 3.41, 1.14, -0.86)
  g.solid(a, 2.01, y + 0.47, B + 3.41, 1.14, 0.94, 1.14)
  p('potted_plant_01', -1.22, 6.2, 1.58)
  p('painted_wooden_chair_02', -1.52, 2.34, 1.14, 0.72)
  p('wooden_crate_01', 2.25, 1.1, 0.78)
  g.block(a, 0.36, y + 0.03, B + 4.33, 3.32, 0.027, 2.84, M.Rug, 0x865338)
  g.block(a, 0.53, y + 0.525, B + 4.53, 1.66, 0.084, 0.81, M.Wood, 0xbc8d59)
  g.solid(a, 0.53, y + 0.28, B + 4.53, 1.66, 0.56, 0.81)
  for (const x of [-0.18, 1.24])
    for (const z of [4.24, 4.81]) g.block(a, x, y + 0.28, B + z, 0.079, 0.47, 0.079, M.Steel, dark)
  for (let i = 0; i < 3; i++)
    g.block(
      a,
      0.2 + i * 0.027,
      y + 0.59 + i * 0.046,
      B + 4.46,
      0.32,
      0.046,
      0.28,
      M.Plaster,
      [cream, vermilion, sage][i],
    )
  g.tube(a, 0.87, y + 0.686, B + 4.5, 0.159, 0.231, M.Tile, cream)
  g.block(a, 0.68, y + 2.22, B + 6.82, 2.32, 1.48, 0.081, M.Wood, iron)
  g.sign(a, 0.68, y + 2.22, B + 6.76, 2.19, 1.35, 205)
  g.block(a, 2.29, y + 0.89, B + 6.23, 0.68, 0.064, 0.78, M.Wood, iron)
  g.tube(a, 2.29, y + 0.49, B + 6.23, 0.24, 0.88, M.Steel, iron)
  g.tube(a, 2.29, y + 1.19, B + 6.23, 0.09, 0.55, M.Steel, dark)
  g.put('shade', radial(a, B + 6.23, y + 1.53, 2.29), yaw(a), vec(0.49, 0.36, 0.49), M.Bulb, hot)
  g.sprite(a, 2.29, y + 1.49, B + 6.04, 1.9, hot, 0.29)
  // Service heating, brick-red rug binding and the accumulated contents of a small flat.
  for (const k of [-1, 1]) {
    const x = k * (B * tan(A) - 0.21)
    for (const h of [0.121, 1.15, 3.46])
      g.block(a, x, y + h, B + 3.52, 0.083, 0.092, 6.69, M.Wood, 0x765038)
    for (const h of [3.22, 3.34]) g.line(a, x, y + h, B + 0.23, x, y + h, B + 6.86, 0.074, M.Steel, iron)
    for (const dz of [1.3, 3.32, 5.36])
      g.block(a, x, y + 3.25, B + dz, 0.118, 0.36, 0.083, M.Steel, dark)
    g.block(a, x, y + 1.27, B + 1.8, 0.07, 0.23, 0.31, M.Paint, 0xbcb199)
    g.block(a, 0.36 + k * 1.49, y + 0.056, B + 4.33, 0.074, 0.02, 2.62, M.Wood, 0xbb925f)
    g.block(a, 0.36, y + 0.056, B + 4.33 + k * 1.24, 3.04, 0.021, 0.072, M.Wood, 0xbb925f)
  }
  const seed = rng(f * 23 + 9)
  for (let i = 0; i < 113; i++) {
    const x = -1.257 + i * 0.029
    g.line(
      a,
      x,
      y + 0.031,
      B + 2.94,
      x + seed() * 0.022,
      y + 0.021,
      B + 2.8 + seed() * 0.054,
      0.016,
      M.Plaster,
      i % 7 ? 0x97724f : 0x74543c,
      0.012,
    )
  }
  housewares(g, a, y)
  for (let j = 0; j < 18; j++) {
    g.block(a, 2.59, y + 0.52, B + 4.67 + 0.094 * j, 0.252, 0.78, 0.069, M.Paint, 0xbdb195)
  }
  for (const h of [0.22, 0.8])
    g.line(a, 2.54, y + h, B + 4.5, 2.54, y + h, B + 6.62, 0.108, M.Aluminium, steel)
  g.tube(a, 2.56, y + 0.43, B + 4.56, 0.07, 0.89, M.Steel, iron)
  for (const h of [1.94, 2.71]) {
    g.block(a, 2.51, y + h, B + 4.83, 0.47, 0.061, 2.23, M.Wood, 0x8a603e)
    for (let k = 0; k < 2; k++)
      g.block(a, 2.63, y + h - 0.13, B + 4.05 + 1.46 * k, 0.21, 0.24, 0.074, M.Steel, dark)
    for (let j = 0; j < 9; j++) {
      const len = 0.37 + 0.06 * sin(f * j + 3)
      g.block(
        a,
        2.49,
        y + h + 0.034 + len * 0.5,
        B + 4.19 + j * 0.066,
        0.239,
        len,
        0.062,
        M.Plaster,
        [sage, vermilion, iron, cream][(f + j) % 4],
      )
    }
    for (let i = 0; i < 3; i++) {
      g.tube(a, 2.48, y + h + 0.17, B + 5.04 + i * 0.27, 0.215, 0.28, M.Tile, i === 1 ? sage : cream)
      g.tube(a, 2.48, y + h + 0.334, B + 5.04 + i * 0.27, 0.225, 0.056, M.Wood, iron)
    }
  }
  g.shadow(a, 0.55, y + 0.054, B + 4.55, 2.52, 1.58)
  g.shadow(a, 1.88, y + 0.054, B + 3.46, 1.67, 1.41)
  g.shadow(a, 0.69, y + 0.054, B + 5.92, 4.37, 1.91)
  g.solid(a, -1.52, y + 0.47, B + 2.34, 0.81, 0.98, 0.81)
  g.solid(a, 2.25, y + 0.45, B + 1.1, 0.78, 0.87, 0.78)
  g.solid(a, -1.22, y + 0.54, B + 6.2, 0.74, 1.08, 0.74)
  g.solid(a, 2.3, y + 0.47, B + 6.17, 0.72, 1.1, 0.81)
  pendant(g, a, 0.33, y, B + 4.49, 2.96)
  pendant(g, a, -0.59, y, B + 1.43, 2.96)
}
export function workshop(g: Builder, a: number, y: number, f: number) {
  const length = c.outerRadius - B
  room(g, a, y, f, length, true)
  if (g.lod) return
  g.tube(a, 1.99, y + 2.09, B + 3.98, 0.124, 0.45, M.Bulb, hot)
  g.block(a, 2.11, y + 2.09, B + 3.98, 0.18, 0.59, 0.23, M.Steel, dark)
  g.sprite(a, 1.91, y + 2.09, B + 3.98, 1.42, hot, 0.36)
  const half = B * tan(A) - 0.48
  for (const k of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const h = 1.29 + i * 0.397,
        x = half * k,
        d = [0.36, 0.27, 0.27, 0.18, 0.3, 0.13][i]
      g.line(
        a,
        x,
        y + h,
        B + 0.26,
        x,
        y + h,
        B + length,
        d,
        M.Steel,
        i === 0 || i === 4 ? vermilion : steel,
      )
      for (let j = 0; j < 6; j++) {
        const q = B + 1 + j * 2.52
        g.line(a, x, y + h, q, x, y + h, q + 0.09, d + 0.086, M.Steel, iron)
        if (i === 0 || i === 4) {
          g.line(a, x, y + h, q + 0.123, x, y + h, q + 0.188, d + 0.095, M.Aluminium, steel)
          for (let u = 0; u < 8; u++) {
            const b = 0.25 * PI * u
            g.block(
              a,
              x + cos(b) * (d * 0.5 + 0.027),
              y + h + sin(b) * (d * 0.5 + 0.027),
              q + 0.074,
              0.041,
              0.041,
              0.29,
              M.Steel,
              dark,
            )
          }
        }
      }
    }
    g.solid(a, k * half, y + 1.74, B + length / 2, 0.89, 3.48, length)
    for (let i = 0; i < 4; i++) {
      const z = B + 1 + i * 3.9
      g.tube(a, k * half, y + 1.9, z, 0.18, 3.8, M.Paint, sage)
      g.block(a, k * (half - 0.22), y + 1.91, z, 0.115, 3.8, 0.14, M.Steel, iron)
      g.line(
        a,
        k * half,
        y + 1.29,
        z + 0.88,
        k * (half - 0.52),
        y + 1.29,
        z + 0.88,
        0.13,
        M.Steel,
        vermilion,
      )
      const hub = radial(a, z + 0.88, y + 1.29, k * (half - 0.5))
      if (i % 2 === 0) gauge(g, a, y, k * half, z + 0.88, k, i + f + (k + 1))
      g.line(
        a,
        k * (half - 0.41),
        y + 1.29,
        z + 0.88,
        k * (half - 0.565),
        y + 1.29,
        z + 0.88,
        0.086,
        M.Grip,
        steel,
      )
      for (let j = 0; j < 28; j++) {
        const point = (n: number) =>
          radial(
            a,
            z + 0.88 + 0.27 * cos((n * PI) / 14),
            y + 1.29 + 0.27 * sin((n * PI) / 14),
            k * (half - 0.5),
          )
        g.beam(point(j), point(j + 1), 0.052, M.Paint, 0xbc3c21)
        if (j % 7 === 0) g.beam(point(j), hub, 0.044, M.Paint, 0xbc3c21)
      }
    }
    g.block(a, k * 1.72, y + 0.023, B + length * 0.5, 0.098, 0.016, length, M.Yellow, gold)
    g.block(a, k * 0.91, y + 3.44, B + length * 0.5, 0.61, 0.48, length, M.Aluminium, steel)
  }
  for (let i = 0; i < 4; i++) {
    const z = B + 2 + i * 3.89
    g.block(a, 0, y + 3.4, z, 4.86, 0.23, 0.24, M.Steel, dark)
    g.block(a, 0, y + 3.256, z, 1.27, 0.12, 0.42, M.Bulb, i === 2 ? hot : cool)
    g.sprite(a, 0, y + 3.13, z, 3.4, i === 2 ? hot : cool, 0.36)
    g.block(a, 0, y + 3.326, z, 1.53, 0.16, 0.513, M.Steel, iron)
    for (let b = -4; b <= 4; b++) g.block(a, b * 0.149, y + 3.191, z, 0.013, 0.022, 0.425, M.Steel, dark)
    for (const side of [-1, 1]) {
      g.tube(a, side * 0.699, y + 3.57, z, 0.037, 0.43, M.Steel, iron)
      g.block(a, side * 0.68, y + 3.254, z, 0.094, 0.171, 0.469, M.Steel, steel)
    }
    g.shadow(a, 0.72 * sin(i * 8), y + 0.023, z, 1.05 + 0.31 * cos(i), 1.45, true)
  }
  for (const [i, id] of [
    'portable_welding_cart',
    'industrial_storage_cart',
    'wooden_crate_01',
    'propane_tank',
  ].entries()) {
    const x = i % 2 ? 1.33 : -1.36,
      z = B + 3.69 + i * 2.76
    g.prop(id, a, x, y + 0.019, z, 1.36, 1.75)
    g.solid(a, x, y + 0.56, z, 0.99, 1.12, 1.36)
  }
  fan(g, a, 0, y + 1.94, B + length - 0.23, 2.78)
  g.sign(a, 0, y + 0.354, B + length - 0.44, 2.8, 0.32, 204)
  for (let j = 0; j < 7; j++)
    g.sprite(a, -1.84, y + 0.68 + j * 0.38, B + 7, 1 + j * 0.2, cool, 0.07, true)
}

export function commons(g: Builder, a: number, y: number, f: number) {
  room(g, a, y, f, 7, false)

  if (g.lod) return
  const t = rng(f * c.seed)
  notice(g, a, 0, y + 2.28, B + 6.8, 1.93)
  for (const k of [-1, 1]) {
    chair(g, a, k * 1.38, y, B + 6.27)
    planter(g, a, k * 2.19, y, B + 1.26, t)
    pendant(g, a, k * 1.36, y, B + 4.4, 2.97)
    for (const z of [2.62, 4.28]) {
      const x = k * 1.67
      g.block(a, x, y + 0.89, B + z, 1.37, 0.084, 1.1, M.Wood, 0x9c7040)
      g.tube(a, x, y + 0.44, B + z, 0.19, 0.87, M.Steel, iron)
      g.tube(a, x, y + 0.071, B + z, 0.75, 0.11, M.Steel, dark)
      for (const sign of [-1, 1]) {
        const xp = x + sign * 0.85
        g.tube(a, xp, y + 0.26, B + z, 0.119, 0.51, M.Steel, iron)
        g.tube(a, xp, y + 0.52, B + z, 0.41, 0.11, M.Wood, 0xb07b51)
        g.shadow(a, xp, y + 0.013, B + z, 0.74, 0.76)
      }
      g.solid(a, x, y + 0.48, B + z, 1.89, 0.96, 1.12)
      g.shadow(a, x, y + 0.012, B + z, 1.91, 1.35)
      g.tube(a, x + t() * 0.24, y + 1.03, B + z, 0.17, 0.21, M.Tile, cream)
      g.block(a, x - 0.31, y + 0.939, B + z + 0.15, 0.33, 0.014, 0.44, M.Plaster, 0xcabd95)
    }
  }
}
