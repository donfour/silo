import { A, B, R, hand, angle, start, elevation, count, c } from '../config'
import { radial } from '../generation/Builder'
const deep = Math.min(count, Math.ceil(count * 0.76))
const upper = Math.max(1, start - 1)
const deck = Math.min(count, Math.max(1, Math.floor(count * 0.52)))
function view(
  name: string,
  f: number,
  x: number,
  z: number,
  h: number,
  tx: number,
  tz: number,
  th: number,
  fly = false,
  lens = c.cameraFov,
  roll = 0,
) {
  return {
    name,
    f,
    pos: radial(angle(f), z, elevation(f) + h, x),
    target: radial(angle(f), tz, elevation(f) + th, tx),
    fly,
    lens,
    roll,
  }
}
const eye = c.playerEyeHeight
export const views = [
  view('Central Atrium', start, -1.59, R + 0.52, eye, 2.81, 0, 0.95),
  view('The Crown', start, 6.65, 8.8, 2.4, 6.55, 8.75, 35, true),
  view('The Drop', start, -6.41, 9.21, 2, -6.41, 9.01, -33, true),
  view('Spiral Stair', start, hand * 0.23, 5.45, eye, hand * 4.35, 4.61, 2.4),
  view('Concrete & Steel', start, 0.21, R + 2.32, eye, 2.51, R + 0.52, 1.79),
  view('Residential Walk', upper, -0.91, R + 2.38, eye, 10, R + 1, 0.92),
  view('Gallery Landing', start, 0.64, R - 0.6, eye, 0, B, 1.62, false, 59),
  view('Mechanical Walk', deep, -0.46, R + 2.34, eye, -10, R + 0.62, 1.75),
  {
    name: 'Maintenance Deck',
    f: deep,
    pos: radial(angle(deep) - 4 * A, R - 0.41, elevation(deep) + eye, -0.24),
    target: radial(angle(deep) - 4 * A, R - 5.54, elevation(deep) + 0.81, -0.8),
    fly: false,
    lens: c.cameraFov,
  },
  view('Midlevel Crossing', deck, -1.54, 9.82, eye, -9, 2.31, -12),
  view('Freight Stair', start, -hand * 0.25, -5.45, eye, -hand * 4.35, -4.61, 2.4),
  view('Lower Crossing', deep, 0.48, R - 3.15, eye, -1, 3.55, 2.33, false, 58),
  // Paired 2:1 cinematography studies. The free camera can leave either mark.
  view(
    'Shaft Lights',
    Math.max(1, Math.round(count * 0.8)),
    11.72,
    6.77,
    -2.033,
    -2.76,
    -0.72,
    39,
    true,
    60,
    0.138,
  ),
  view('Bridge Elevation', start, 13.36, 5.8, 6.467, 0, 10.8, 3.4, true, 41, 0.015),
]
