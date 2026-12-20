import c from './city.json'
export { c }
export const {
  centralVoidRadius: R,
  coreRadius: I,
  walkwayWidth: W,
  floorHeight: H,
  radialSegments: N,
  railingHeight: railH,
  floorCount: count,
} = c
export const T = 2 * Math.PI,
  A = T / N,
  B = R + W,
  S = I + c.stairWidth,
  turn = T / 3,
  landing = 1.82 / S
export const start = Math.min(count - 1, c.startLevel)
export const elevation = (f: number) => (start - f) * H
export const level = (y: number) => Math.max(1, Math.min(count, Math.round(start - y / H)))
export const hand = c.stairDirection
export const angle = (f: number) => ((start - f) % 3) * turn * hand
export const district = (f: number) =>
  f > count * 0.69 ? 'Mechanical' : f <= count * 0.38 ? 'Residential' : 'Midlevels'
export const service = (f: number) =>
  (f % c.maintenanceFloorInterval === 0 && f !== start) || f > count * 0.69
export const pad = (n: number) => String(n).padStart(2, '0')
export const rng = (a: number) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
if (
  ![-1, 1].includes(hand) ||
  !Number.isInteger(N) ||
  !Number.isInteger(count) ||
  count > 199 ||
  c.startLevel < 1 ||
  c.maintenanceFloorInterval < 1 ||
  c.structuralColumnInterval < 1 ||
  N % 6 ||
  N < 24 ||
  W < 3 ||
  R < S + 3 ||
  c.outerRadius < B + 7 ||
  count < 4 ||
  H < 3.7
)
  throw Error('Invalid city dimensions. See README for ranges.')

export const transfer = (f: number) => (f - start) % 3 === 0 || f === 1 || f === count
