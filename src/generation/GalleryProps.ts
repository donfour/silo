import { Builder, M, dark, steel, iron, vermilion, radial, yaw, vec, PI, sin, cos } from './Builder'

export function notice(g: Builder, a: number, x: number, y: number, z: number, w: number) {
  g.block(a, x, y, z, w + 0.085, w * 1.24, 0.09, M.Wood, iron)
  g.sign(a, x, y, z - 0.05, w, w * 1.16, 201)
}
export function pipeBank(g: Builder, a: number, x: number, y: number, z: number, h: number) {
  const n = 3
  for (let j = 0; j < n; j++) {
    const xx = x + (j - (n - 1) / 2) * 0.19,
      d = [0.2, 0.08, 0.155][j]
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
  if (!g.lod) fanGuard(g, a, x, y, z, d)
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
function fanGuard(g: Builder, a: number, x: number, y: number, z: number, d: number) {
  const frame = z - 0.35
  for (const r of [0.173, 0.304, 0.466]) {
    g.put('ring', radial(a, frame, y, x), yaw(a), vec(r * d, r * d, 0.31), M.Steel, iron)
  }
  for (let j = 0; j < 12; j++) {
    const t = (j * PI) / 6
    g.line(
      a,
      x + sin(t) * d * 0.133,
      y + cos(t) * d * 0.133,
      frame,
      x + sin(t) * d * 0.471,
      y + cos(t) * d * 0.471,
      frame,
      0.019,
      M.Steel,
      dark,
    )
    if (j % 3 === 0)
      g.line(
        a,
        x + sin(t) * d * 0.46,
        y + cos(t) * d * 0.46,
        z - 0.1,
        x + sin(t) * d * 0.46,
        y + cos(t) * d * 0.46,
        frame - 0.033,
        0.063,
        M.Steel,
        steel,
      )
  }
  g.line(a, x, y, z - 0.19, x, y, z - 0.376, d * 0.15, M.Steel, dark)
  g.line(a, x, y, z - 0.356, x, y, z - 0.393, d * 0.085, M.Steel, steel)
}
