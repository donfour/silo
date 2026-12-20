import { A, R, H, B, rng, c } from '../config'
import {
  Builder,
  M,
  dark,
  iron,
  steel,
  gold,
  hot,
  cool,
  radial,
  PI,
  tan,
  cos,
  sin,
  sage,
} from './Builder'

export function detailBay(g: Builder, a: number, y: number, f: number, j: number, mechanical: boolean) {
  const r = rng(c.seed + j * 313 + f * 787)
  const half = R * tan(A)
  const l = g.lod
  // Cable runs between pairs of pier brackets. The drop and bundle count vary per run.
  if (l < 2 && !g.economy) {
    const bundles = 1 + Number(r() < 0.5) + Number(mechanical)
    const drop = 0.14 + r() * 0.28
    for (let k = 0; k < bundles; k++) {
      const point = (i: number) => {
        const t = i / 6
        return radial(
          a,
          R - 0.055 + k * 0.065,
          y + H - 0.39 - (drop + 0.06 * k) * 4 * t * (1 - t),
          (t * 2 - 1) * half,
        )
      }
      for (let i = 0; i < 6; i++)
        g.beam(point(i), point(i + 1), k ? 0.026 : 0.048, M.Cable, k === 1 ? iron : dark)
    }
    if (j !== 0) {
      const span = (R + 0.4) * tan(A)
      for (let k = 0; k < 2; k++) {
        const z = R + 0.59 + 0.24 * k
        g.line(
          a,
          -span,
          y + H - 0.74,
          z,
          span,
          y + H - 0.74,
          z,
          k ? 0.106 : 0.19,
          M.Steel,
          k ? iron : 0x807561,
        )
        if (!l)
          for (const x of [-1.78, 0, 1.78]) {
            g.line(
              a,
              x - 0.047,
              y + H - 0.74,
              z,
              x + 0.047,
              y + H - 0.74,
              z,
              k ? 0.134 : 0.236,
              M.Steel,
              dark,
            )
            g.block(a, x, y + H - 0.56, z, 0.061, 0.36, 0.065, M.Steel, dark)
          }
      }
    }
  }
  if (l < 3 && j !== 0 && (j + f) % 4 === 1) {
    const span = half * 1.22
    g.block(a, 0, y - 0.24, R - 0.018, span, 0.409, 0.085, M.Paint, j % 3 === 0 ? sage : 0x55453c)
    g.sign(a, 0, y - 0.24, R - 0.069, span * 0.85, 0.25, 210 + ((j + f) % 4), PI, 0xffe7b9)
    for (const x of [-1.34, 1.34]) {
      g.block(a, x, y - 0.21, R - 0.061, 0.067, 0.39, 0.042, M.Aluminium, steel)
      g.block(a, x, y - 0.1, R - 0.105, 0.044, 0.046, 0.068, M.Bulb, hot)
    }
  }
  if (l < 2 && j > 0 && r() < (mechanical ? 0.48 : 0.21)) {
    const z = R + 0.31
    g.block(a, 0, y + 0.57, z, 1.27, 0.91, 0.53, M.Steel, iron)
    g.block(a, 0, y + 0.59, z - 0.292, 1.2, 0.7, 0.081, M.Paint, sage)
    for (let i = 0; i < 10; i++)
      g.block(a, -0.11, y + 0.31 + i * 0.06, z - 0.351, 0.79, 0.033, 0.065, M.Aluminium, dark)
    for (const x of [-0.5, 0.5]) g.block(a, x, y + 0.18, z, 0.1, 0.38, 0.26, M.Steel, dark)
    g.solid(a, 0, y + 0.55, z, 1.29, 1.14, 0.58)
    g.block(a, 0.45, y + 0.79, z - 0.35, 0.071, 0.072, 0.052, M.Bulb, 0xf55423)
    g.sprite(a, 0.45, y + 0.79, z - 0.42, 0.79, 0xff4a18, 0.22)
    if (r() > 0.6)
      for (let j = 0; j < 6; j++)
        g.sprite(a, -0.25, y + 0.53 + j * 0.29, z - 0.56 - 0.11 * j, 1.3 + j * 0.43, cool, 0.044, true)
  } else if (!mechanical && j > 0 && l < 2 && r() < 0.24) {
    // Window boxes with irregular trailing shoots outside the handrail.
    g.block(a, 0, y + 0.86, R - 0.033, 1.57, 0.32, 0.39, M.Wood, 0x986246)
    for (const x of [-0.56, 0.56]) g.block(a, x, y + 0.89, R - 0.036, 0.057, 0.42, 0.44, M.Steel, dark)
    for (let i = 0; i < 9; i++) {
      const u = (r() - 0.5) * 1.39,
        h = 0.12 + r() * 0.37
      g.line(
        a,
        u,
        y + 1.02,
        R,
        u + 0.09,
        y + 1.02 + h,
        R - 0.23,
        0.16,
        M.Plaster,
        i % 2 ? 0x738043 : 0x475323,
        0.12,
      )
      if (!l && i % 2) {
        const length = 4 + Math.floor(r() * 10)
        for (let k = 0; k < length; k++) {
          const t = u + 0.071 * sin(0.75 * k)
          g.line(
            a,
            t,
            y + 1.09 - 0.089 * k,
            R - 0.27,
            t + 0.13 * cos(k * 3),
            y + 0.95 - 0.089 * k,
            R - 0.37,
            0.11,
            M.Plaster,
            k % 3 ? 0x596932 : 0x859449,
            0.056,
          )
        }
      }
    }
  }
  if (l || !j) return
  // Branch pipes, fuse panel, meters and paper strips near the sealed doors.
  const x = -0.36,
    z = B - 0.29
  g.block(a, x, y + 1.45, z, 0.324, 0.545, 0.231, M.Paint, 0x626053)
  for (const s of [-1, 1]) {
    g.tube(a, x + s * 0.086, y + 2.5, z, 0.04, 1.65, M.Aluminium, steel)
    g.block(a, x + s * 0.08, y + 1.53, z - 0.121, 0.086, 0.104, 0.02, M.Bulb, s < 0 ? 0xff5522 : hot)
  }
  g.block(a, x, y + 1.36, z - 0.13, 0.21, 0.061, 0.043, M.Cable, dark)
  g.block(a, 0.88, y + 0.04, B - 0.78, 1.83, 0.046, 0.64, M.Rubber, dark)
  g.shadow(a, 0, y + 0.017, R + 0.08, 3.7, 0.47)
  if (j % 4 === 0) {
    g.block(a, 1.34, y + 1.27, B - 0.61, 0.39, 0.41, 0.35, M.Tile, 0xaa8c62)
    g.shadow(a, 1.32, y + 1.056, B - 0.51, 1.02, 0.73)
  }
}

// A cantilevered service bay shares the gallery threshold with the slab.
// Rail colliders follow the three outer edges and leave the fourth open.
export function platform(g: Builder, a: number, y: number) {
  const half = R * tan(A),
    z = R - 3.47,
    mid = (R + z) / 2,
    l = g.lod
  g.block(a, 0, y - 0.19, mid, half * 2, 0.38, 3.52, M.Steel, steel)
  g.solid(a, 0, y - 0.21, mid, half * 2, 0.42, 3.51)
  for (const k of [-1, 1]) {
    const x = k * (half - 0.07)
    g.block(a, x, y - 0.28, mid, 0.21, 0.67, 3.71, M.Steel, iron)
    g.line(a, x, y - 0.43, z + 0.12, x, y - 2.3, R + 0.39, 0.18, M.Steel, steel, 0.23)
    g.block(a, x, y - 1.36, R + 0.39, 0.28, 2.51, 0.34, M.Steel, iron)
    g.solid(a, x, y + 0.54, mid, 0.15, 1.21, 3.56)
    if (l < 3) {
      for (const h of [0.25, 0.61, 1.1])
        g.block(a, x, y + h, mid, 0.072, 0.071, 3.61, M.Yellow, h === 1.1 ? gold : iron)
      for (let j = 0; j <= 3; j++)
        g.block(a, x, y + 0.55, z + 1.16 * j, 0.081, 1.11, 0.081, M.Steel, steel)
    }
  }
  g.solid(a, 0, y + 0.55, z, 2 * half, 1.17, 0.18)
  if (l > 2) return
  for (const h of [0.18, 0.53, 0.84, 1.1])
    g.block(a, 0, y + h, z, half * 2, 0.061, 0.071, M.Yellow, h === 1.1 ? gold : iron)
  for (let j = -2; j <= 2; j++)
    g.block(a, j * half * 0.48, y + 0.55, z, 0.085, 1.11, 0.086, M.Steel, iron)
  g.block(a, 0, y - 0.26, z - 0.07, half * 2, 0.61, 0.127, M.Paint, 0x876333)
  g.sign(a, 0, y - 0.26, z - 0.14, 2.73, 0.39, 204)
  if (l > 1) return
  for (let j = 0; j < 6; j++)
    g.block(a, 0, y + 0.009, z + 0.28 + j * 0.57, half * 2, 0.02, 0.56, M.Grate, 0xaa9270)
  for (const x of [-0.84, 0.84]) g.block(a, x, y + 0.028, mid, 0.065, 0.022, 3.48, M.Yellow, gold)
  g.block(a, -1.51, y + 0.45, z + 1.08, 1.29, 0.87, 1.47, M.Paint, sage)
  g.block(a, -1.51, y + 0.92, z + 1.08, 1.39, 0.125, 1.58, M.Steel, iron)
  for (let i = 0; i < 7; i++)
    g.block(a, -1.5, y + 0.2 + i * 0.089, z + 1.84, 0.83, 0.032, 0.061, M.Steel, dark)
  g.solid(a, -1.51, y + 0.52, z + 1.08, 1.4, 1.05, 1.61)
  g.tube(a, -2.02, y + 1.59, z + 0.43, 0.072, 3.17, M.Steel, dark)
  g.line(a, -2.02, y + 3.17, z + 0.43, -1.33, y + 2.82, z + 1.13, 0.097, M.Aluminium, steel)
  g.block(a, -1.33, y + 2.79, z + 1.19, 0.78, 0.16, 0.29, M.Steel, dark)
  g.block(a, -1.33, y + 2.72, z + 1.23, 0.69, 0.09, 0.32, M.Bulb, hot)
  g.sprite(a, -1.33, y + 2.6, z + 1.24, 2.42, hot, 0.37)
  if (!l) {
    g.prop('metal_toolbox', a, -1.49, y + 0.99, z + 1.12, 0.92, 0.38)
    g.prop('portable_welding_cart', a, 1.5, y + 0.025, z + 1, 1.32, -0.55)
    g.solid(a, 1.5, y + 0.62, z + 1, 0.89, 1.23, 1.27)
    for (let i = 0; i < 6; i++)
      g.sprite(a, 1.67, y + 0.58 + i * 0.37, z - 0.61, 1.8 + i * 0.22, cool, 0.071, true)
  }
}
