import { H, I, S, hand, landing, turn, railH } from '../config'
import { Builder, M, iron, steel, dark, white, radial, PI, vec, yaw } from './Builder'

const flight = turn - 2 * landing
const bronze = 0xad865c
export const returnAngle = 0.086
export const crest = 0.068
export const curbR = S - 0.027
const gripR = I + 0.34
const point = (a: number, y: number, t: number, r: number, h: number) =>
  radial(a + hand * (landing + t * flight), r, y + H * t + h)

// Only the front edge gets the costly rounded nosing. Its sockets and ridges
// are measured in metres in the surface shader, independently of the radius.
export function tread(g: Builder, b: number, inc: number, sy: number, rise: number) {
  g.wedge(b, inc, sy - (rise + 0.052) * 0.5, I - 0.07, S - 0.063, rise + 0.052, M.Tread, 0xbdb6a7)
  if (g.lod >= 2) return
  const a = b - hand * inc * 0.5
  const r = (I + 0.145 + S - 0.15) * 0.5
  const w = S - I - 0.295
  g.block(a, hand * 0.024, sy - 0.011, r, 0.077, 0.032, w, M.Nosing, bronze)
  // The front roll and the second, recessed traction strip take different finishes.
  if (!g.economy) {
    g.line(
      a,
      -hand * 0.012,
      sy - 0.004,
      I + 0.15,
      -hand * 0.012,
      sy - 0.004,
      S - 0.164,
      0.017,
      M.Grip,
      bronze,
    )
    g.block(a, hand * 0.081, sy + 0.001, r, 0.014, 0.006, w, M.Rubber, 0x3b3631)
  }
}

// Wall grip, steel brackets and ferrules. The short returns run into the wall
// at each landing. Keep the fixtures within the core's collision envelope.
export function wallGrip(g: Builder, a: number, y: number) {
  if (g.lod >= 2) return
  const segments = g.economy ? 18 : 36
  const grip = (t: number) => point(a, y, t, gripR, 1.006)
  let tail = grip(0)
  for (let i = 1; i <= segments; i++) {
    const next = grip(i / segments)
    g.beam(tail, next, 0.058, M.Grip, bronze)
    tail = next
  }
  for (const side of [-1, 1]) {
    const t = side < 0 ? 0 : 1
    const at = a + hand * (landing + flight * t)
    let p = grip(t)
    for (let j = 1; j <= 5; j++) {
      const phi = j * PI * 0.1
      const q = radial(at, gripR - 0.186 * (1 - Math.cos(phi)), p.y, hand * side * 0.151 * Math.sin(phi))
      g.beam(p, q, 0.058, M.Grip, bronze)
      p = q
    }
    g.line(
      at,
      hand * side * 0.151,
      p.y,
      I + 0.08,
      hand * side * 0.151,
      p.y,
      I + 0.167,
      0.119,
      M.Steel,
      iron,
    )
  }
  for (let i = 0; i <= 6; i++) {
    const t = i / 6
    const b = a + hand * (landing + flight * t),
      sy = y + t * H + 1.006
    g.line(b, 0, sy - 0.142, I + 0.085, 0, sy - 0.142, I + 0.151, 0.145, M.Steel, iron)
    g.line(b, 0, sy - 0.142, I + 0.151, 0, sy - 0.142, gripR, 0.043, M.Steel, steel)
    g.tube(b, 0, sy - 0.073, gripR, 0.041, 0.149, M.Steel, steel)
    g.beam(grip(t - 0.007), grip(t + 0.007), 0.067, M.Steel, 0x918065)
  }
}

// Housed step lights throw amber light across the outside of the flight.
// Their elevations and the wall lanterns share stations with the lighting shader.
export function lights(g: Builder, a: number, y: number) {
  if (g.lod > 2) return
  for (let j = 0; j < 3; j++) {
    const t = (j + 0.5) / 3,
      b = a + hand * (landing + t * flight),
      sy = y + t * H
    const h = sy + 2.24
    g.block(b, 0, h, I + 0.213, 0.381, 1.44, 0.22, M.Steel, 0x544f45)
    if (j === 1 && g.lod < 2) {
      // Return air baffle above the bracket on the warm side of the core.
      const vent = b + hand * 0.241
      g.block(vent, 0, h + 0.32, I + 0.135, 0.628, 0.433, 0.084, M.Steel, iron)
      g.block(vent, 0, h + 0.32, I + 0.18, 0.581, 0.389, 0.014, M.Rubber, dark)
      for (let k = -4; k <= 4; k++)
        g.block(vent, 0, h + 0.32 + 0.042 * k, I + 0.21, 0.55, 0.017, 0.056, M.Aluminium, steel)
    }
    g.tube(b, 0, h, I + 0.369, 0.324, 1.39, M.Lantern, white)
    if (g.lod < 2) {
      for (const d of [-1, 1]) {
        g.tube(b, 0, h + d * 0.692, I + 0.369, 0.354, 0.055, M.Steel, iron)
        g.put(
          'bulb',
          radial(b, I + 0.369, h + d * 0.684),
          yaw(b),
          vec(0.312, 0.274, 0.312),
          M.Lantern,
          white,
        )
        g.tube(b, 0, h + d * 0.636, I + 0.369, 0.351, 0.027, M.Grip, bronze)
        g.tube(b, 0, h + d * 0.246, I + 0.369, 0.338, 0.029, M.Steel, iron)
        g.tube(b, d * 0.153, h, I + 0.446, 0.023, 1.39, M.Steel, steel)
        if (!g.economy) {
          for (const v of [-1, 1])
            g.line(
              b,
              d * 0.188,
              h + v * 0.684,
              I + 0.309,
              d * 0.188,
              h + v * 0.684,
              I + 0.345,
              0.032,
              M.Grip,
              steel,
            )
        }
      }
      g.sprite(b, 0, h, I + 0.563, 2.05, white, 0.24)
      const r = curbR - 0.15
      g.block(b, 0, sy + 0.461, r - 0.014, 0.37, 0.216, 0.059, M.Steel, 0x575249)
      g.block(b, 0, sy + 0.46, r - 0.049, 0.315, 0.158, 0.02, M.Rubber, dark)
      g.block(b, 0, sy + 0.45, r - 0.064, 0.26, 0.089, 0.016, M.Bulb, 0xffcc89)
      g.block(b, 0, sy + 0.528, r - 0.071, 0.356, 0.044, 0.099, M.Steel, iron)
      for (const side of [-1, 1])
        g.block(b, side * 0.082, sy + 0.452, r - 0.078, 0.012, 0.107, 0.011, M.Steel, iron)
      g.sprite(b, 0, sy + 0.433, r - 0.096, 0.76, 0xffbb68, 0.16)
    }
  }
}

export function railPost(g: Builder, a: number, h: number, r: number, x = 0) {
  const base = h + 0.89
  g.tube(a, x, (base + h + railH) / 2, r, 0.042, railH - 0.89, M.Steel, iron)
  if (g.lod < 2 && !g.economy) {
    g.tube(a, x, base + 0.015, r, 0.112, 0.057, M.Steel, iron)
    g.tube(a, x, h + railH - 0.043, r, 0.064, 0.041, M.Grip, bronze)
  }
}
