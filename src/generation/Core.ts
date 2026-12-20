import { lights, tread, wallGrip, railPost, returnAngle, crest, curbR } from './StairFit'
import { transfer, count, hand, R, S, H, I, turn, angle, elevation, landing, railH } from '../config'
import {
  Builder,
  M,
  cement,
  dark,
  iron,
  steel,
  wall,
  gold,
  hot,
  white,
  PI,
  tan,
  cos,
  radial,
  yaw,
  vec,
} from './Builder'

export function core(g: Builder, f: number) {
  const a = angle(f),
    y = elevation(f),
    l = g.lod
  // Stave-lined service drum with recessed joints and backlit opal bulkheads.
  const panels = l < 2 ? 36 : l === 2 ? 24 : 12
  for (let i = 0; i < panels; i++) {
    const step = (2 * PI) / panels,
      b = i * step
    g.wedge(b, step, y + H / 2, I - 0.68, I + 0.11, H + 0.002, M.Drum, i % 3 === 0 ? 0x878681 : 0x939189)
    if (l < 3 && i % 3 === 1) {
      g.block(b, 0, y + H / 2, I + 0.12, 0.085, H, 0.056, M.Steel, dark)
      if (l < 2) g.tube(b, 0, y + H / 2, I + 0.172, 0.077, H, M.Aluminium, iron)
    }
  }
  g.solid(a, 0, y + H / 2, 0, I * 1.48, H, I * 1.48)
  for (let i = 0; i < 18; i++) g.solid((i * PI) / 9, 0, y + H / 2, I, 1.43, H, 0.56)
  flight(g, f, a, true)
  // A second helix gives porters a separate passage. Transfer landings across
  // the back of the well connect it to the main route once per revolution.
  flight(g, f, a + PI, transfer(f))
}
function flight(g: Builder, f: number, a: number, crossing: boolean) {
  const l = g.lod,
    y = elevation(f)
  // Landing and its numbered beacon.
  if (crossing && l < 3) {
    g.block(a, 0, y + 1.72, I + 0.245, 1.29, 3.44, 0.41, M.Steel, 0x4b4b42)
    g.block(a, 0, y + 1.8, I + 0.465, 1.14, 2.93, 0.055, M.Paint, 0x934f2e)
    g.sign(a, 0, y + 1.95, I + 0.499, 1.05, 1.15, f, 0)
    if (l < 2) {
      const primary = Math.cos(a - angle(f)) > 0
      g.block(a, 0, y + 0.994, I + 0.512, 0.946, 0.234, 0.046, M.Steel, dark)
      g.sign(a, 0, y + 0.994, I + 0.54, 0.883, 0.162, primary ? 219 : 220, 0)
      for (const side of [-1, 1]) {
        g.block(a, side * 0.562, y + 1.79, I + 0.497, 0.021, 2.935, 0.019, M.Grip, 0xa29074)
        for (const dy of [0.45, 1.46, 2.98])
          g.line(
            a,
            side * 0.513,
            y + dy,
            I + 0.482,
            side * 0.513,
            y + dy,
            I + 0.513,
            0.033,
            M.Aluminium,
            steel,
          )
        g.block(a, 0, y + 0.994 + side * 0.113, I + 0.536, 0.974, 0.011, 0.012, M.Grip, steel)
      }
    }
    g.block(a, 0, y + 3.18, I + 0.64, 1.31, 0.14, 0.53, M.Steel, dark)
    g.block(a, 0, y + 3.099, I + 0.76, 1.12, 0.041, 0.16, M.Bulb, white)
    g.sprite(a, 0, y + 3.06, I + 0.79, 2.3, hot, 0.52)
    for (const side of [-1, 1]) {
      for (const lh of [1.59, 2.98])
        g.block(a, side * 0.86, y + lh, I + 0.207, 0.103, 0.115, 0.568, M.Steel, iron)
      g.block(a, side * 0.86, y + 2.29, I + 0.52, 0.12, 1.64, 0.17, M.Steel, dark)
      g.block(a, side * 0.86, y + 2.29, I + 0.624, 0.082, 1.52, 0.048, M.Bulb, hot)
      g.sprite(a, side * 0.86, y + 2.29, I + 0.68, 1.8, hot, 0.3)
    }
  }
  if (crossing) g.solid(a, 0, y + 1.7, I + 0.45, 1.98, 3.4, 0.41)
  else if (l < 2) {
    g.block(a, 0, y + 1.38, I + 0.14, 1.06, 0.54, 0.12, M.Steel, iron)
    g.sign(a, 0, y + 1.38, I + 0.204, 0.48, 0.53, f, 0)
  }
  const parts = l < 3 ? 6 : 3
  for (let k = 0; k < parts; k++) {
    const d = (2 * landing) / parts,
      b = a - landing + (k + 0.5) * d
    g.wedge(b, d, y - 0.38, I - 0.1, S, 0.76, M.Slab, cement)
    if (!crossing) {
      g.wedge(b, d, y + crest + 0.012, S - 0.179, S + 0.122, 1.68, M.Parapet, 0x89867a)
      if (l < 3) {
        g.wedge(b, d, y + crest + 0.856, curbR - 0.162, curbR + 0.162, 0.068, M.Coping, wall)
        for (const hh of [railH, 0.987]) {
          const h = y + crest + hh
          g.beam(
            radial(b - d * 0.5, curbR, h),
            radial(b + d * 0.5, curbR, h),
            hh === railH ? 0.065 : 0.034,
            hh === railH ? M.Grip : M.Steel,
            iron,
          )
        }
        if (k % 2 === 0) railPost(g, b, y + crest, curbR)
      }
      g.solid(b, 0, y + 0.51, S - 0.03, S * d + 0.04, 1.15, 0.32)
    }
  }
  for (let j = 0; j < 8; j++) {
    const d = (S - I) / 8,
      r = I + d * (j + 0.5)
    g.solid(a, 0, y - 0.2, r, 2 * r * tan(landing) + 0.028, 0.4, d + 0.017)
  }
  // Treads share the same radii and angular sweep as the sloped collision strips.
  if (f > 1) {
    const steps = Math.ceil(H / 0.17),
      flight = turn - 2 * landing,
      inc = flight / steps,
      rise = H / steps
    const strips = l < 2 ? (g.economy ? 24 : 40) : l === 2 ? 16 : l === 3 ? 10 : 6
    for (let i = 0; i < strips; i++) {
      const b = a + hand * (landing + (flight * (i + 0.5)) / strips),
        sy = y + (H * (i + 0.5)) / strips,
        dy = (hand * H) / strips,
        da = flight / strips
      g.wedge(b, da, sy - 0.435, I - 0.12, S, 0.67, M.Slab, cement, dy)
      // At the ends of a flight the radius blends into the bridge abutment.
      const r = curbR,
        d0 = crossing ? returnAngle : 0,
        d1 = Math.cos(a - angle(f)) > 0 || transfer(f - 1) ? returnAngle : 0
      const da2 = (flight - d0 - d1) / strips
      const t0 = d0 + i * da2
      const center = a + hand * (landing + t0 + da2 / 2)
      const hy = y + (H * (t0 + da2 / 2)) / flight + crest
      const climb = (hand * H * da2) / flight
      g.wedge(center, da2, hy + 0.012, r - 0.15, r + 0.15, 1.68, M.Parapet, 0x89867a, climb)
      if (l < 3) {
        g.wedge(center, da2, hy + 0.856, r - 0.162, r + 0.162, 0.068, M.Coping, wall, climb)
        const edge = (d: number, off: number) => radial(center + da2 * d, r, hy + off + climb * d)
        if (l < 2) {
          g.beam(edge(-0.5, railH), edge(0.5, railH), 0.065, M.Grip, 0x907861)
          g.beam(edge(-0.5, 0.987), edge(0.5, 0.987), 0.034, M.Steel, iron)
          if (i % (strips / 8) === 0) {
            const start = center - hand * da2 * 0.5
            const h = hy - hand * climb * 0.5
            railPost(g, start, h, r)
            g.block(start, 0, h + 0.01, r + 0.149, 0.019, 1.664, 0.013, M.Steel, iron)
            if (!g.economy)
              g.beam(
                edge(-0.5 * hand - 0.13, railH),
                edge(-0.5 * hand + 0.13, railH),
                0.074,
                M.Steel,
                iron,
              )
          }
        } else {
          g.wedge(center, da2, hy + railH, r - 0.036, r + 0.036, 0.057, M.Grip, iron, climb)
          if (i % 2 === 0) railPost(g, center, hy, r)
        }
      }
      g.solid(b, 0, sy + 0.56, r, r * da + 0.06, 1.16 + Math.abs(dy), 0.27)
    }
    if (l < 3)
      for (let j = 0; j < steps; j++) {
        const b = a + hand * (landing + inc * (j + 0.5)),
          sy = y + rise * (j + 1)
        tread(g, b, inc, sy, rise)
      }
    lights(g, a, y)
    wallGrip(g, a, y)
    // One watertight walking surface, shared edges and true helical grade.
    // Blend into each landing so the controller never strikes a box end.
    if (g.physics) {
      const k = steps * 2,
        n = 5,
        positions: number[] = [],
        index: number[] = []
      for (let u = 0; u <= k; u++) {
        const b = a + hand * (landing + (flight * u) / k)
        const h = y + (H * u) / k + rise * 0.38 * Math.min(u / 3, (k - u) / 3, 1)
        for (let j = 0; j <= n; j++) {
          positions.push(...radial(b, I + ((S - I) * j) / n, h).toArray())
          if (j === n || u === k) continue
          const i = u * (n + 1) + j,
            l = i + n + 1
          if (hand > 0) index.push(i, i + 1, l, l, i + 1, l + 1)
          else index.push(i, l, i + 1, l, l + 1, i + 1)
        }
      }
      g.ramps.push({ positions: new Float32Array(positions), index: new Uint32Array(index) })
    }
  }
  if (f === 1 || f === count) {
    const t = a + hand * (f === 1 ? landing : -landing)
    const r = (I + S) / 2
    for (const h of [0.39, 0.74, railH]) g.block(t, 0, y + h, r, 0.073, 0.08, S - I, M.Yellow, gold)
    for (const z of [I + 0.45, r, S - 0.12]) g.tube(t, 0, y + 0.55, z, 0.074, 1.1, M.Steel, iron)
    g.solid(t, 0, y + 0.55, r, 0.15, 1.2, S - I)
  }
  if (crossing) bridge(g, f, a)
}

function bridge(g: Builder, f: number, a: number) {
  const y = elevation(f),
    len = R - S + 0.48,
    mid = S + len * 0.5 - 0.39,
    l = g.lod,
    half = S * tan(landing)
  g.block(a, 0, y - 0.18, mid, half * 2, 0.36, len, M.Slab, wall)
  g.solid(a, 0, y - 0.18, mid, half * 2, 0.36, len + 0.1)
  // Ribbed concrete soffit spans the two longitudinal girders. Round
  // openings reveal the underside of the deck and its three cable ducts.
  if (l < 3 && !g.economy) {
    g.put('web', radial(a, mid, y - 0.546), yaw(a), vec(2.85, 0.48, len - 0.36), M.Form, 0xada295)
    for (const x of [-0.48, 0, 0.48])
      g.line(a, x, y - 0.414, mid - len * 0.5, x, y - 0.414, mid + len * 0.5, 0.102, M.Steel, iron)
    g.block(a, 0, y - 0.376, mid, 2.05, 0.049, len, M.Steel, dark)
  }
  for (const side of [-1, 1]) {
    const x = side * (half - 0.067)
    const start = S + 0.44
    const run = R + 0.16 - start
    const cZ = start + run * 0.5
    g.block(a, x, y + 0.016, cZ, 0.31, 1.7, run, M.Parapet, cement)
    g.solid(a, x, y + 0.57, mid, 0.27, 1.19, len)
    if (l < 4) {
      g.block(a, x, y + 0.856, cZ, 0.326, 0.068, run, M.Coping, wall)
      for (const h of [0.987, railH]) {
        if (l < 2)
          g.line(
            a,
            x,
            y + h,
            start,
            x,
            y + h,
            start + run,
            h === railH ? 0.065 : 0.034,
            h === railH ? M.Grip : M.Steel,
            h === railH ? 0x907861 : iron,
          )
        else g.block(a, x, y + h, cZ, 0.053, 0.049, run, M.Steel, iron)
      }
      g.block(a, x * 0.77, y - 0.513, mid, 0.413, 0.51, len, M.Form, cement)
      g.block(a, x * 0.61, y - 0.53, cZ, 0.083, 0.32, run, M.Steel, dark)
      for (let j = 0; j <= 6; j++) {
        const zz = start + (run * j) / 6
        railPost(g, a, y, zz, x)
        g.block(a, x + side * 0.155, y + 0.02, zz, 0.016, 1.68, 0.021, M.Steel, iron)
        if (l < 2) {
          if (j < 6)
            g.block(a, x * 0.87, y + 0.005, zz + run / 12, 0.187, 0.014, run / 6 - 0.03, M.Grate, steel)
          g.block(a, x * 0.39, y + 0.004, zz, half * 0.78, 0.011, 0.014, M.Steel, iron)
        }
      }
      // The return bends into the spiral instead of ending in a square corner.
      const reach = landing + returnAngle
      const endX = side * curbR * Math.sin(reach),
        endZ = curbR * cos(reach)
      const slope = (side * hand * H) / (turn - 2 * landing)
      const endH = y + crest + slope * returnAngle
      // Match the tangent and slope at the two ends of each curved return.
      const N = l < 2 ? 12 : 5
      const q = (t: number) => {
        const u = 1 - t,
          p = u * u * u,
          b = 3 * u * u * t,
          d = 3 * u * t * t,
          e = t * t * t
        return [
          x * (p + b) + (endX - side * 0.43 * cos(reach)) * d + endX * e,
          start * p + (start - 0.54) * b + (endZ + 0.43 * Math.sin(reach)) * d + endZ * e,
          y * (p + b) + (endH - (0.43 * slope) / curbR) * d + endH * e,
        ]
      }
      const [xPost, zPost, yPost] = q(0.58)
      railPost(g, a, yPost, zPost, xPost)
      for (let j = 0; j < N; j++) {
        const [x0, z0, h0] = q(j / N),
          [x1, z1, h1] = q((j + 1) / N)
        const ax = Math.atan2(z0 - z1, x1 - x0)
        const u = (x0 + x1) / 2,
          v = (z0 + z1) / 2
        const band = (hh: number, d: number, off: number, m: M, t: number) => {
          g.block(
            a + ax,
            u * Math.cos(ax) - v * Math.sin(ax),
            (h0 + h1) * 0.5 + off,
            u * Math.sin(ax) + v * Math.cos(ax),
            Math.hypot(x1 - x0, z1 - z0) + d * 0.19,
            hh,
            d,
            m,
            t,
            0,
            (h1 - h0) / hh,
          )
        }
        band(1.68, 0.302, 0.012, M.Parapet, cement)
        band(0.068, 0.326, 0.856, M.Coping, wall)
        for (const h of [0.987, railH]) {
          if (l < 2)
            g.line(
              a,
              x0,
              h0 + h,
              z0,
              x1,
              h1 + h,
              z1,
              h === railH ? 0.065 : 0.034,
              h === railH ? M.Grip : M.Steel,
              h === railH ? 0x907861 : iron,
            )
          else band(0.048, 0.054, h, M.Steel, iron)
        }
      }
    }
    if (l < 2) g.block(a, x * 0.81, y + 0.006, mid, 0.064, 0.015, len, M.Yellow, 0x978762)
  }
}
