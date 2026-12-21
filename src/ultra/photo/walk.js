import { section, stairEdge } from '../cinematic/section.js'

// In metres. Two interleaved stairs advance 120 degrees and 28 risers per
// landing. Track the winding explicitly. Choosing a floor from XY alone would
// send the walker to another flight at every projected crossing.
const TURN = (2 * Math.PI) / 3
const A = Math.asin(3.16 / 9.41)
const H = 4.94
const RIM = 18.32,
  BACK = 19.54
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))

export class Walker {
  constructor(cinema = false) {
    this.cinema = cinema
    this.x = 12.35
    this.y = cinema ? -0.51 : -0.62
    this.z = 0
    this.level = 0
    this.vx = this.vy = this.phase = this.sway = 0
  }
  eye() {
    const offset = this.cinema
      ? (0.022 * this.sway * Math.sin(this.phase - 0.22)) / Math.max(1.38, Math.hypot(this.vx, this.vy))
      : 0
    return [
      this.x - this.vy * offset,
      this.y + this.vx * offset,
      this.z + 1.67 + this.sway * (0.013 * Math.sin(this.phase * 2) + 0.003 * Math.sin(this.phase)),
    ]
  }
  // Project a short horizontal step to the inset walkable region. On the
  // bridge use the actual centres of the curved concrete returns. Choose
  // the nearest edge at a junction, so a glancing impact slides along it.
  move(dx, dy) {
    let x = this.x + dx,
      y = this.y + dy
    let r = Math.hypot(x, y)
    const a = this.level * TURN,
      c = Math.cos(a),
      s = Math.sin(a)
    const sign = x * c + y * s < 0 ? -1 : 1
    const u = sign * (x * c + y * s),
      v = sign * (y * c - x * s)
    const off0 = Math.atan2(v, u)
    const flight = off0 < 0 ? this.level - 1 : this.level
    const fraction = ((off0 < 0 ? TURN : 0) + off0 - A) / (TURN - 2 * A)
    const outer = this.cinema ? stairEdge(flight, fraction) : 7.41
    const core = this.cinema ? 4.89 * section.core : 4.89
    if (r > outer && r < RIM) {
      // The straight run is extended toward the centre. Invert the
      // radial offset at each bell before evaluating the cast fillet.
      const scale = this.cinema ? section.outer : 1
      const corner = Math.max(8.864 - u / scale, u - 15.76, 0)
      let half = Math.min(2.18, 3.16 - Math.sqrt(Math.max(0, 1.98 ** 2 - corner ** 2)))
      if (this.cinema) {
        const bell = clamp((half + 0.6 - 1.79) / 0.85, 0, 1)
        const taper = clamp((u - 15.88) / 1.42, 0, 1)
        const width = scale + (1 - scale) * taper * taper * (3 - 2 * taper)
        half = width * (half + 0.6 - section.inset * (1 - bell * bell * (3 - 2 * bell))) - 0.6
      }
      // At even levels an original projecting window sits on one cheek.
      const blocked = Math.abs(this.level) % 2 === 0
      const limit =
        blocked && v > 0 ? Math.min(half, 0.19 + Math.max(0, Math.abs(u - 17.6) - 0.35) * 0.9) : half
      if (Math.abs(v) > limit) {
        const lateral = Math.abs(v) - limit
        const radial = Math.min(r - outer, RIM - r)
        if (radial < lateral) {
          const edge = r < (outer + RIM) / 2 ? outer : RIM
          x *= edge / r
          y *= edge / r
        } else {
          const dv = sign * (Math.sign(v) * limit - v)
          x -= s * dv
          y += c * dv
        }
      }
    }
    r = Math.hypot(x, y)
    const radius = clamp(r, core, BACK)
    let off = Math.atan2(sign * (y * c - x * s), sign * (x * c + y * s))
    this.z = this.level * H
    if (radius <= outer + 0.001) {
      if (off > TURN * 0.5) {
        this.level++
        off -= TURN
      } else if (off < -TURN * 0.5) {
        this.level--
        off += TURN
      }
      // Buffer landings before the ends of the model.
      if (this.level === 40 || this.level === -77) {
        const dir = Math.sign(this.level)
        if (off * dir > A - 0.05) {
          const t = this.level * TURN + dir * (A - 0.05)
          x = sign * radius * Math.cos(t)
          y = sign * radius * Math.sin(t)
          off = dir * (A - 0.05)
        }
      }
      const f = (Math.sign(off) * Math.max(0, Math.abs(off) - A)) / (TURN - 2 * A)
      this.z = (this.level + f) * H
    }
    // A preset change checks the new limits with a zero-length step.
    // Keep coordinates bit-exact when no radial correction is needed.
    const correction = radius / r
    this.x = x * correction
    this.y = y * correction
  }
  advance(dt, keys, yaw, bob = true, handedness = 1) {
    const f = keys.has('KeyW') - keys.has('KeyS')
    const h = handedness * (keys.has('KeyD') - keys.has('KeyA'))
    const speed =
      (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 3.32 : 1.38) / Math.max(1, Math.hypot(f, h))
    const x = (f * Math.cos(yaw) + h * Math.sin(yaw)) * speed
    const y = (f * Math.sin(yaw) - h * Math.cos(yaw)) * speed
    if (!f && !h && Math.hypot(this.vx, this.vy, this.sway) < 0.001) return false
    const n = Math.ceil(dt * 120)
    for (let i = 0; i < n; i++) {
      const step = dt / n,
        t = 1 - Math.exp(-step * 12)
      this.vx += (x - this.vx) * t
      this.vy += (y - this.vy) * t
      const lastX = this.x,
        lastY = this.y
      this.move(this.vx * step, this.vy * step)
      const distance = Math.hypot(this.x - lastX, this.y - lastY)
      this.phase += distance * 4.2
      this.sway += ((bob ? Math.min(1, distance / step) : 0) - this.sway) * t
    }
    return true
  }
}
