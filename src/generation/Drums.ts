import { H, R, A, N, c } from '../config'
import { Builder, M, dark, iron, radial, yaw, vec } from './Builder'

/** Carry alternate galleries on continuous piers. The glazed maintenance band
 * has protective ribs, an oxidised retaining ring and a recessed service side. */
export function drums(g: Builder, y: number, f: number) {
  const l = g.lod,
    r = R - 3.18
  const full = l < 2

  // The ring is independent of the rotating landing angle.
  for (let j = 0; j < N; j += c.structuralColumnInterval) {
    let a = (j + c.structuralColumnInterval * 0.5) * A
    // Preserve clearance along both sets of bridge axes when spacing changes.
    const lane = Math.PI / 3,
      offset = a - lane * Math.round(a / lane)
    if (Math.abs(offset) < 0.215) a += (offset < 0 ? -0.215 : 0.215) - offset
    const odd = (j / c.structuralColumnInterval) % 3 === 1
    const industrial = f > c.floorCount * 0.69
    const band = f % 2 === Number(odd) || industrial
    const diameter = 1.155
    const tube = (h: number, d: number, len: number, m: M, t: number) => {
      g.put('shaft', radial(a, r, y + h), yaw(a), vec(d, len, d), m, t)
    }
    tube(H * 0.5, diameter, H + 0.006, M.Pier, 0x8e8d83)
    if (l < 2) g.solid(a, 0, y + H * 0.5, r, 1.24, H, 1.24)
    if (band) {
      const h = odd ? 0.125 : industrial ? 0.64 : 0.414
      // The shallow, shielded diffusers in the machine well occur at twice
      // the residential density. Scale the retaining bands and ribs with them.
      const height = industrial ? 0.68 : 1
      tube(h, 1.49, 0.932 * height, M.Steel, 0x575047)
      tube(h, 1.521, 0.793 * height, M.Lantern, 0xffe5c5)
      if (l < 3) {
        for (const side of [-1, 1]) {
          tube(h + side * (0.386 * height + 0.039), 1.546, 0.078, M.Steel, iron)
          tube(h + side * (0.386 * height + 0.129), 1.29, 0.126, M.Parapet, 0x78756b)
        }
        if (full) {
          for (let i = 0; i < 10; i++) {
            const b = (i * Math.PI) / 5
            g.block(
              a + b,
              -Math.sin(b) * r,
              y + h,
              Math.cos(b) * r + 0.768,
              0.029,
              0.81 * height,
              0.032,
              M.Steel,
              dark,
            )
          }
          for (const sign of [-1, 1])
            g.block(a, sign * 0.565, y + H / 2, r + 0.24, 0.126, H, 0.19, M.Steel, iron)
          g.sprite(a, 0, y + h, r - 0.86, 3, 0xffe6bd, 0.065)
        }
      }
    }
    if (f % 2 === 0) {
      // Splayed bearer at the gallery slab
      g.block(a, 0, y - 0.265, r + 2.14, 1.13, 0.61, 3.61, M.Form, 0x938d81)
      if (l < 3) g.line(a, 0, y - 1.25, r + 0.42, 0, y - 0.4, R + 0.5, 0.64, M.Slab, 0x918b7b, 0.61)
    }
  }
}
