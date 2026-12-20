import { Builder, M, iron, steel, dark, cream, radial, yaw, vec, PI, cos, sin } from './Builder'
import { B, H } from '../config'

// Dial sits on a short brass test point, normal to the wall of the tunnel.
// A pipe collar, back plate and bezel give readable depth at grazing angles.
export function gauge(
  g: Builder,
  a: number,
  y: number,
  x: number,
  z: number,
  k: number,
  serial: number,
) {
  const neck = x - k * 0.33
  const h = y + 1.851
  g.line(a, x, h, z, neck, h, z, 0.076, M.Grip, 0xb89566)
  g.line(a, neck, h - 0.06, z, neck, h + 0.138, z, 0.083, M.Steel, iron)
  const rim = neck - k * 0.104
  const axis = vec(-k, 0, 0).applyQuaternion(yaw(a))
  const orientation = yaw(0).setFromUnitVectors(vec(0, 1, 0), axis)
  g.put(
    'shaft',
    radial(a, z, h, (neck + k * 0.052 + rim) * 0.5),
    orientation,
    vec(0.307, 0.161, 0.307),
    M.Steel,
    dark,
  )
  g.put('shaft', radial(a, z, h, rim - k * 0.016), orientation, vec(0.324, 0.039, 0.324), M.Grip, steel)
  g.sign(a, rim - k * 0.041, h, z, 0.291, 0.291, 215 + (serial % 3), -k * PI * 0.5, cream)
  for (const t of [-1, 1])
    g.line(a, x, y + 1.29, z + t * 0.138, x, y + 1.29, z + t * 0.175, 0.381, M.Steel, iron)
  const harrow = x - k * 0.19
  g.block(a, harrow, y + 1.245, z, 0.021, 0.143, 0.265, M.Paint, 0xd7b776)
  g.sign(a, harrow - k * 0.015, y + 1.245, z, 0.232, 0.094, 218, -k * PI * 0.5, 0x22211e)
}
export function fanGuard(g: Builder, a: number, x: number, y: number, z: number, d: number) {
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
export function housewares(g: Builder, a: number, y: number) {
  // Reading lamp cord, mug rim and handle, shelf labels, folded paper.
  g.line(a, 2.3, y + 0.971, B + 6.24, 2.62, y + 0.926, B + 6.49, 0.011, M.Cable, dark)
  g.line(a, 2.62, y + 0.926, B + 6.49, 2.72, y + 0.21, B + 6.55, 0.011, M.Cable, dark)
  g.put('ring', radial(a, B + 4.5, y + 0.691, 0.961), yaw(a), vec(0.05, 0.063, 0.35), M.Tile, cream)
  g.tube(a, 0.87, y + 0.802, B + 4.5, 0.148, 0.009, M.Tile, dark)
  g.tube(a, 0.87, y + 0.797, B + 4.5, 0.167, 0.01, M.Tile, cream)
  for (let k = 0; k < 3; k++) {
    const zz = B + 4.475 + k * 0.004
    g.block(a, 0.19 + k * 0.027, y + 0.59 + k * 0.046, zz, 0.306, 0.031, 0.273, M.Plaster, 0xc3b7a2)
  }
  for (let j = 0; j < 3; j++) {
    g.block(
      a,
      0.575 + j * 0.011,
      y + 0.569 + 0.002 * j,
      B + 4.678,
      0.232,
      0.002,
      0.184,
      M.Plaster,
      j === 1 ? 0x897953 : cream,
    )
  }
  for (let i = 0; i < 11; i++) {
    g.block(
      a,
      0.589,
      y + 0.576,
      B + 4.62 + i * 0.011,
      i % 3 ? 0.174 : 0.123,
      0.0008,
      0.0021,
      M.Paint,
      iron,
    )
  }
  for (const h of [1.94, 2.71]) {
    for (let j = 0; j < 9; j++) {
      const zz = B + 4.19 + j * 0.066
      for (const dy of [0.102, 0.17, 0.26]) {
        if ((j + Math.floor(dy * 20)) % 3 === 0) continue
        g.block(a, 2.369, y + h + dy, zz, 0.006, 0.009, 0.058, M.Paint, j % 3 ? 0xc49b61 : 0x363331)
      }
    }
  }
  // Enamel service trunking, held to the ceiling by saddles.
  for (const k of [-1, 1]) {
    const x = k * 2.67
    g.line(a, x, y + 1.19, B + 1.8, x, y + 3.4, B + 1.8, 0.028, M.Paint, iron)
    for (const h of [1.57, 2.62, 3.15]) g.tube(a, x, y + h, B + 1.8, 0.046, 0.052, M.Steel, steel)
    g.tube(a, x, y + H - 0.934, B + 1.8, 0.119, 0.128, M.Steel, iron)
  }
}
