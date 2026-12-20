import { drums } from './Drums'
import { detailBay, platform } from './Details'
import {
  transfer,
  A,
  R,
  H,
  B,
  W,
  c,
  angle,
  elevation,
  N,
  service,
  district,
  rng,
  railH,
  count,
} from '../config'
import {
  Builder,
  M,
  cement,
  dark,
  iron,
  steel,
  wall,
  vermilion,
  gold,
  hot,
  cool,
  PI,
  tan,
  sin,
  sage,
  radial,
  yaw,
  vec,
} from './Builder'
import { fan, pipeBank, chair, planter, notice } from './GalleryProps'

export function gallery(g: Builder, f: number) {
  const a = angle(f),
    y = elevation(f),
    l = g.lod,
    tech = service(f),
    deck = tech && (f % c.maintenanceFloorInterval === 0 || f === Math.ceil(0.76 * count)),
    color = district(f) === 'Residential' ? sage : tech ? 0x735037 : 0x50616a
  const bays = N / 2,
    w = 2 * B * tan(A)
  drums(g, y, f)
  for (let j = 0; j < bays; j++) {
    const back = transfer(f) && j === bays / 2
    const b = a + j * 2 * A,
      r = rng(c.seed + f * 349 + j * 19),
      isPier = (j * 2) % c.structuralColumnInterval === 0
    const tint = tech ? 0x938676 : [wall, 0x8e8e7e, 0xa9a296, cement][Math.floor(r() * 4)]
    const light = r() < 0.59 || j === 0,
      fluor = r() < (tech ? 0.34 : 0.14),
      lamp = fluor ? cool : hot
    const winTint = [0xffbf84, 0xffc688, 0xffdb9b, 0xe7c08c, 0xb6d7ca, 0xf0b772][Math.floor(r() * 6)]
    const lit = r() > (tech ? 0.77 : 0.54)
    g.wedge(b, 2 * A, y - 0.295, R, B + 0.26, 0.59, M.Slab, tint)
    // Recessed radial strips under deep slab edges. Edge reveals stay visible from below.
    g.wedge(b, 2 * A, y - 0.283, R - 1.06, R + 0.015, 0.573, M.Slab, 0x948d80)
    if (l < 3) {
      // A continuous rounded shadow line below the lip of the gallery.
      for (const side of [-1, 1])
        g.wedge(b + side * A * 0.5, A, y - 0.566, R - 1.094, R - 1.015, 0.104, M.Coping, 0x9d9486)
    }
    if (l < 4 && (f % 2 === 0 || f > count * 0.69)) {
      for (const t of [-0.51, 0.51]) {
        const d = b + t * A
        g.block(d, 0, y - 0.587, R - 0.143, 0.319, 0.064, 1.84, M.Steel, dark)
        if (l <= 2 && !g.economy)
          g.put(
            'strip',
            radial(d, R - 0.14, y - 0.634),
            yaw(d),
            vec(0.222, 0.049, 1.56),
            M.Strip,
            0xffe6cb,
          )
        else g.block(d, 0, y - 0.632, R - 0.14, 0.214, 0.048, 1.56, M.Strip, 0xffe6cb)
      }
    }
    if (l <= 2) {
      g.wedge(b, 2 * A, y - 0.03, R + 0.11, B + 0.12, 0.078, M.Floor, 0xb5ad99)
      g.wedge(b, 2 * A, y - 0.49, R - 0.07, R + 0.1, 0.18, M.Form, 0x6e6b5e)
      if (!l) g.wedge(b, 2 * A, y + 0.012, R + 0.59, R + 0.68, 0.009, M.Yellow, gold)
    }
    g.solid(b, 0, y - 0.245, R + W / 2, w + 0.18, 0.5, W + 0.16)
    g.block(b, 0, y + H / 2, B + 0.21, w + 0.12, H, 0.42, M.Panel, tint)
    g.solid(b, 0, y + H / 2, B + 0.21, w + 0.12, H, 0.52)
    if (l < 4) {
      if (deck && j === bays - 2) platform(g, b, y)
      else if (j !== 0 && !back) {
        for (let i = 0; i < 2; i++) {
          const d = b + A * (i - 0.5)
          g.wedge(d, A, y + 0.12, R - 0.19, R + 0.2, 1.43, M.Parapet, tint)
          g.wedge(d, A, y + railH, R - 0.025, R + 0.055, 0.06, M.Steel, iron)
          if (l < 3) {
            g.wedge(d, A, y + 0.965, R - 0.02, R + 0.043, 0.037, M.Steel, iron)
            for (const x of [-0.91, 0.4]) g.tube(d, x, y + 0.97, R + 0.016, 0.045, 0.279, M.Steel, dark)
          }
          g.solid(d, 0, y + 0.56, R, R * A + 0.08, 1.18, 0.4)
        }
      } else {
        const len = R * tan(A) - 1.77
        for (const side of [-1, 1]) {
          const x = side * (1.78 + len * 0.5)
          g.block(b, x, y + railH, R + 0.17, len, 0.089, 0.09, M.Yellow, gold)
          g.solid(b, x, y + 0.55, R + 0.17, len, 1.15, 0.16)
          g.block(b, x, y + 0.49, R + 0.17, len, 0.09, 0.07, M.Steel, iron)
        }
      }
    }
    if (l <= 2 && !back && f % 2 === 0 && !(deck && j === bays - 2)) detailBay(g, b, y, f, j, tech)
    // Enclosed air-return walkways alternate with the open streets. Borrowed
    // light passes through the transoms above their deep concrete spandrels.
    if (
      f % 2 === 1 &&
      j > 0 &&
      !back &&
      !(deck && j === bays - 2) &&
      (j + Math.floor(f / 4)) % 7 !== 4
    ) {
      const width = 2 * R * tan(A)
      g.block(b, 0, y + H * 0.5, R - 0.005, width + 0.085, H, 0.345, M.Form, 0x918e84)
      g.solid(b, 0, y + H * 0.5, R, width, H, 0.4)
      if (l < 3) {
        const broad = (j + f) % 3 !== 1
        const wide = broad ? 1.68 : 1.04
        const x = (j % 2 === 0 ? 1 : -1) * 0.32
        for (let i = 0; i < 3; i++) {
          const h = y + 1.104 + (i * (H - 2.04)) / 2
          const warm = r()
          const warmth = warm > 0.62 || (lit && i === 1) ? (warm > 0.89 ? 0xc6d6c8 : 0xe5ba94) : 0x534e48
          for (const d of [-1, 1]) {
            if (l > 1 && d === 1) continue
            if (l < 2 && !g.economy) {
              g.put(
                'port',
                radial(b, R + d * 0.268, h, x),
                yaw(b),
                vec(wide + 0.135, 0.931, 0.235),
                M.Steel,
                0x6c6253,
              )
            } else g.block(b, x, h, R + d * 0.22, wide + 0.151, 0.928, 0.113, M.Steel, 0x393630)
            g.block(b, x, h, R + d * 0.263, wide, 0.785, 0.052, M.Glass, warmth, 0, 0, warm * 0.77)
            g.block(b, x, h - 0.461, R + d * 0.256, wide + 0.139, 0.064, 0.322, M.Form, 0x787169)
            if (l < 2 && broad)
              g.block(
                b,
                x + (warm > 0.5 ? 0.37 : -0.42),
                h,
                R + d * 0.335,
                0.038,
                0.801,
                0.09,
                M.Steel,
                iron,
              )
          }
        }
        for (const side of [-1, 1]) {
          const u = side * (width * 0.5 - 0.57)
          g.block(b, u, y + H * 0.5, R - 0.208, 0.433, H, 0.288, M.Form, cement)
          g.tube(b, u - side * 0.271, y + H * 0.5, R - 0.223, 0.191, H, M.Paint, iron)
          if (l < 2)
            for (const h of [0.9, 3.28])
              g.tube(b, u - side * 0.271, y + h, R - 0.224, 0.217, 0.074, M.Steel, iron)
        }
      }
    }
    if (isPier) {
      pier(g, b + A, y, f, tech)
    } else if (l < 3) {
      g.block(b + A, 0, y + H * 0.5, B - 0.06, 0.52, H, 0.47, M.Form, cement)
      if (l < 2) pipeBank(g, b + A, 0, y, B - 0.31, H)
    }
    if (l <= 2) {
      // The recessed entry skirting, ceiling beams, supply and return runs.
      g.block(b + A, 0, y + H - 0.73, (R + B) / 2, 0.35, 0.59, W + 0.17, M.Form, tint)
      g.block(b, 0, y + H - 0.724, B - 0.21, w + 0.05, 0.29, 0.76, M.Steel, iron)
      for (let k = 0; k < (l === 2 ? 1 : tech ? 7 : 4); k++) {
        const z = B - 0.61 - 0.241 * k
        g.block(
          b,
          0,
          y + H - 0.95,
          z,
          z * 2 * tan(A) + 0.05,
          0.19,
          0.21,
          M.Steel,
          k === 2 ? vermilion : iron,
        )
      }
      g.block(b, 0, y + 0.49, B - 0.05, w, 0.98, 0.14, M.Plaster, color)
      g.block(b, 0, y + 0.15, B - 0.108, w, 0.29, 0.15, M.Steel, dark)
      g.block(b, 0, y + 1.01, B - 0.11, w, 0.065, 0.082, M.Paint, 0x806445)
    }
    if (j === 0) landingWall(g, b, y, f, tech, w)
    else {
      if (l < 3) entrance(g, b, y, j, color)
      if (tech && j % 3 === 1 && l < 2) fan(g, b, 0.85, y + 1.95, B - 0.28, 1.59)
      else windowBay(g, b, y, winTint, lit, r(), w)
    }
    if (light) {
      const z = B - W * 0.49
      if (l < 3) {
        g.block(b, 0, y + H - 1, z, 1.67, 0.19, 0.47, M.Steel, dark)
        g.block(b, 0, y + H - 1.083, z, 1.57, 0.068, 0.53, M.Aluminium, steel)
        if (!l) for (const x of [-0.67, 0.67]) g.tube(b, x, y + H - 0.78, z, 0.046, 0.5, M.Steel, iron)
      }
      g.block(b, 0, y + H - 1.16, z, 1.39, 0.098, 0.26, M.Bulb, lamp)
      if (l < 3) g.block(b, 0, y + H - 1.134, z - 0.18, 1.72, 0.208, 0.067, M.Steel, dark)
      if (l === 0)
        for (let i = 0; i < 7; i++)
          g.block(b, 0.205 * (i - 3), y + H - 1.168, z, 0.016, 0.15, 0.32, M.Steel, dark)
      if (l < 3) g.sprite(b, 0, y + H - 1.26, z, 3.85, lamp, 0.3)
    }
    if (l < 2) {
      if (tech && j % 3 === 2) {
        g.block(b, 1.27, y + 0.56, B - 0.48, 1.4, 1.11, 0.93, M.Paint, 0x5a625b)
        g.solid(b, 1.27, y + 0.56, B - 0.48, 1.4, 1.11, 0.93)
        if (!l) g.prop('metal_toolbox', b, 1.13, y + 1.12, B - 0.49, 0.56)
      }
      if (!tech && !back && f % 2 === 0 && j % 3 === 1) laundry(g, b, y, r)
      if (!tech && j % 4 === 2) chair(g, b, 1.2, y, B - 0.59)
      if (j % 4 === 3) planter(g, b, 1.49, y, B - 0.69, r)
      if (!l) {
        if (j % 4 === 0 && j) {
          g.solid(b, 1.93, y + 0.387, B - 0.68, 0.78, 0.79, 0.76)
          g.prop(tech ? 'propane_tank' : 'wooden_crate_01', b, 1.93, y + 0.02, B - 0.68, 0.81)
        }
        if (j % 5 === 1 && !tech) {
          g.solid(b, 1.17, y + 0.39, B - 0.73, 0.46, 0.78, 0.47)
          g.prop('potted_plant_01', b, 1.17, y + 0.02, B - 0.73, 0.97)
        }
        if (j === 1) {
          g.solid(b, 0.06, y + 0.46, B - 0.74, 0.67, 0.97, 0.71)
          g.prop(
            tech ? 'portable_welding_cart' : 'painted_wooden_chair_02',
            b,
            0.06,
            y + 0.02,
            B - 0.74,
            1.03,
            PI + 0.46,
          )
        }
        if (j % 5 === 4) g.prop('power_box_01', b, 2.36, y + 1.28, B - 0.24, 0.7)
        if (j % 6 === 0 && j) notice(g, b, 0, y + 1.8, B - 0.29, 0.79)
        if (j % 5 === 2 || tech)
          g.shadow(b, 0.9 - r() * 1.8, y + 0.023, B - 1.45 - r(), 1.27 + r() * 2, 0.85 + r(), true)
      }
    }
  }
  if (l < 2) {
    for (let j = 0; j < N / 2; j++)
      g.wedge(a + j * 2 * A, 2 * A, y + H / 2, c.outerRadius, c.outerRadius + 0.75, H, M.Form, wall)
  }
  // Cap the well at both extrema.
  if (f === 1 || f === count) {
    const cy = y + (f === 1 ? H : 0)
    g.tube(0, 0, cy - 0.28, 0, (B + 1) * 2, 0.55, M.Floor, wall)
    g.solid(0, 0, cy - 0.28, 0, R * 2, 0.55, R * 2)
  }
}

// End each primary bridge with a level marker on the continuous gallery wall.
function landingWall(g: Builder, a: number, y: number, f: number, tech: boolean, width: number) {
  if (g.lod > 2) return
  const housing = district(f) === 'Residential'
  const enamel = tech ? 0x924729 : housing ? 0x516658 : 0x40596a
  g.block(a, 0, y + 1.99, B - 0.084, 1.72, 1.83, 0.17, M.Steel, dark)
  g.block(a, 0, y + 1.99, B - 0.169, 1.64, 1.75, 0.044, M.Paint, enamel)
  g.sign(a, 0, y + 2.13, B - 0.197, 1.2, 1.32, f)
  g.sign(a, 0, y + 1.31, B - 0.197, 1.35, 0.22, tech ? 203 : housing ? 202 : 214)
  g.solid(a, 0, y + 1.45, B - 0.1, width, 2.9, 0.26)
  if (g.lod === 2) return
  g.block(a, 0, y + 3.02, B - 0.22, 1.8, 0.111, 0.51, M.Steel, iron)
  g.block(a, 0, y + 2.948, B - 0.33, 1.31, 0.056, 0.107, M.Bulb, hot)
  for (const side of [-1, 1]) {
    for (const h of [1.2, 2.78])
      g.line(
        a,
        side * 0.735,
        y + h,
        B - 0.163,
        side * 0.735,
        y + h,
        B - 0.216,
        0.041,
        M.Aluminium,
        steel,
      )
    if (width < 5) continue
    const u = side * (width / 2 - 0.81)
    pipeBank(g, a, u, y, B - 0.315, H)
    g.solid(a, u, y + 1.5, B - 0.26, 0.62, 3, 0.39)
    for (const h of [0.42, 1.97, 3.08]) g.block(a, u, y + h, B - 0.1, 0.72, 0.096, 0.25, M.Steel, iron)
    if (width < 5.8) continue
    g.block(a, side * 1.34, y + 2.28, B - 0.069, 0.64, 0.88, 0.14, M.Steel, dark)
    for (let i = 0; i < 10; i++)
      g.block(a, side * 1.34, y + 1.936 + 0.076 * i, B - 0.14, 0.57, 0.031, 0.109, M.Steel, iron)
  }
}

function pier(g: Builder, a: number, y: number, f: number, tech: boolean) {
  const l = g.lod
  g.block(a, 0, y + H / 2, R + 0.56, 1.06, H, 1.47, M.Form, 0x9a8f7c)
  g.solid(a, 0, y + H / 2, R + 0.58, 1.26, H, 1.64)
  if (l >= 4) return
  g.block(a, 0, y + H - 0.69, R + 0.79, 1.43, 0.74, 2.21, M.Slab, cement)
  g.block(a, 0, y + 0.2, R + 0.61, 1.32, 0.46, 1.79, M.Slab, cement)
  const wayfinding = tech || Math.abs(Math.sin(a - angle(f))) < 0.17
  if (wayfinding) {
    g.block(a, 0, y + 1.86, R - 0.188, 1.03, 2.9, 0.067, M.Paint, tech ? 0x734732 : 0x595a4b)
    g.sign(a, 0, y + 2.1, R - 0.227, 0.87, 1.06, f)
    g.block(a, 0, y + 3.06, R - 0.32, 0.97, 0.138, 0.4, M.Steel, iron)
  } else {
    g.block(a, 0, y + H * 0.5, R - 0.208, 0.807, H, 0.244, M.Form, 0x847d72)
    if (l < 3 && (f + Math.round(a / A)) % 4 === 1) {
      g.block(a, 0, y + 2.18, R - 0.381, 0.351, 1.688, 0.206, M.Steel, iron)
      g.tube(a, 0, y + 2.18, R - 0.493, 0.269, 1.507, M.Lantern, 0xffdfb0)
      for (const dh of [-0.76, -0.31, 0.31, 0.76])
        g.tube(a, 0, y + 2.18 + dh, R - 0.493, 0.29, 0.042, M.Steel, iron)
    }
  }
  if (l <= 2) {
    g.line(a, 0, y + H - 1.96, R + 0.59, 0, y + H - 0.65, R + 2.51, 0.46, M.Form, cement, 0.46)
    if (wayfinding) g.block(a, 0, y + 1.48, R - 0.23, 0.95, 0.073, 0.017, M.Yellow, gold)
    g.block(a, 0, y + 1.91, R + 1.33, 0.99, 3.12, 0.14, M.Slab, cement)
    g.sign(a, 0, y + 1.95, R + 1.408, 0.87, 1.06, f, 0)
    for (const side of [-1, 1]) {
      g.tube(a, side * 0.56, y + H * 0.5, R - 0.03, 0.14, H, M.Steel, iron)
      g.tube(a, side * 0.58, y + H * 0.5, R + 0.6, 0.21, H, M.Paint, side === 1 ? vermilion : 0x696652)
      if (l === 0) {
        for (const d of [0.63, 1.04, 2.77, 3.29]) {
          g.tube(a, side * 0.58, y + d, R + 0.6, 0.258, 0.078, M.Steel, steel)
          g.tube(a, side * 0.56, y + d, R - 0.03, 0.17, 0.067, M.Steel, steel)
        }
      }
    }
  }
  if (!l) {
    g.block(a, 0, y + 3.1, R + 1.48, 0.85, 0.11, 0.38, M.Steel, iron)
    g.block(a, 0, y + 3.03, R + 1.53, 0.71, 0.1, 0.15, M.Bulb, hot)
    g.sprite(a, 0, y + 3, R + 1.67, 1.58, hot, 0.3)
    g.shadow(a, 0, y + 0.018, R + 1.11, 2.46, 2.2)
    g.sign(a, 0, y + 1.1, R - 0.234, 0.77, 0.24, 209)
  }
}
function entrance(g: Builder, b: number, y: number, j: number, t: number) {
  const x = -1.47,
    z = B - 0.15
  g.block(b, x, y + 1.33, z, 1.67, 2.67, 0.33, M.Steel, dark)
  g.block(b, x, y + 1.24, z - 0.18, 1.34, 2.47, 0.074, M.Paint, j % 5 === 2 ? vermilion : t)
  if (g.lod > 1) return
  for (const h of [0.57, 1.69]) g.block(b, x, y + h, z - 0.23, 1.04, 0.86, 0.038, M.Paint, t)
  g.block(b, x + 0.49, y + 1.09, z - 0.276, 0.097, 0.36, 0.04, M.Steel, dark)
  g.block(b, x + 0.4, y + 1.16, z - 0.32, 0.24, 0.045, 0.083, M.Aluminium, steel)
  g.block(b, x, y + 1.87, z - 0.251, 0.57, 0.33, 0.024, M.Steel, dark)
  g.sign(b, x, y + 1.87, z - 0.266, 0.45, 0.29, 230 + j)
  if (j % 4 === 2) g.block(b, x, y + 2.53, z - 0.21, 0.71, 0.042, 0.086, M.Bulb, hot)
  g.shadow(b, x, y + 0.014, z - 0.09, 2.15, 0.96)
}
function windowBay(g: Builder, b: number, y: number, tint: number, lit: boolean, v: number, w: number) {
  const x = 0.91,
    h = 1.43 + v * 0.41,
    z = B - 0.21,
    width = w * 0.454
  if (g.lod < 3) {
    g.block(b, x, y + 1.94, z + 0.1, width + 0.23, h + 0.24, 0.29, M.Steel, dark)
    g.block(b, x, y + 1.87 - h / 2, z - 0.065, width + 0.41, 0.14, 0.39, M.Slab, wall)
  }
  g.block(b, x, y + 1.94, z - 0.058, width, h, 0.038, M.Glass, lit ? tint : 0x3a403a, 0, 0, v)
  if (g.lod < 2) {
    for (let i = -1; i <= 1; i++)
      g.block(b, x + (i * width) / 4, y + 1.94, z - 0.12, 0.053, h, 0.085, M.Steel, dark)
    g.block(b, x, y + 2.29, z - 0.12, width, 0.063, 0.089, M.Steel, dark)
  }
}
function laundry(g: Builder, b: number, y: number, r: () => number) {
  const z = R + 0.41
  for (const x of [-1.5, 1.5]) g.tube(b, x, y + 1.1, z, 0.041, 2.2, M.Steel, iron)
  g.line(b, -1.5, y + 2.16, z, 1.5, y + 2.16, z, 0.018, M.Cable, dark)
  for (let i = 0; i < 4; i++) {
    const h = 0.74 + r() * 0.81,
      w = 0.44 + r() * 0.16,
      t = [0x9d7157, 0x54615d, 0xbcb195, 0x806452][Math.floor(r() * 4)]
    for (let j = 0; j < 6; j++)
      g.block(
        b,
        -1.08 + i * 0.72 + ((j - 3) * w) / 6,
        y + 2.15 - h * 0.5,
        z + sin(j * 2) * 0.03,
        w * 0.19,
        h + 0.027 * sin(j),
        0.049,
        M.Plaster,
        t,
      )
  }
}
