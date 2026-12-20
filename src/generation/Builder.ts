import { bridgeWeb, port, strip } from './Profiles'
import { resident } from './Residents'
import * as THREE from 'three'
import { railH } from '../config'
export const { sin, cos, PI, tan } = Math
export const vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const radial = (a: number, r: number, y = 0, x = 0) =>
  vec(sin(a) * r + cos(a) * x, y, cos(a) * r - sin(a) * x)
export const yaw = (a: number) => new THREE.Quaternion().setFromAxisAngle(vec(0, 1, 0), a)
export const enum M {
  Panel,
  Slab,
  Floor,
  Steel,
  Paint,
  Tile,
  Wood,
  Form,
  Rust,
  Grate,
  Glass,
  Bulb,
  Label,
  Shadow,
  Cable,
  Aluminium,
  Rubber,
  Plaster,
  Yellow,
  Oil,
  Lantern,
  Parapet,
  Pier,
  Cloth,
  Tread,
  Nosing,
  Grip,
  Drum,
  Coping,
  Strip,
  Rug,
}
export const iron = 0x63584d,
  dark = 0x292d2d,
  steel = 0x99958b,
  wall = 0xb9b4a5,
  cement = 0xa59987,
  gold = 0xd28a36,
  vermilion = 0x98432a,
  sage = 0x546860,
  cream = 0xe7d7b6
export const hot = 0xffc47a,
  white = 0xffe0ae,
  cool = 0xaadbd9
type Shape =
  | 'ring'
  | 'port'
  | 'strip'
  | 'web'
  | 'block'
  | 'pipe'
  | 'plane'
  | 'disc'
  | 'bulb'
  | 'shade'
  | 'shaft'
  | 'worker'
  | 'porter'
  | 'coat'
type Instance = { matrix: THREE.Matrix4; tint: THREE.Color; info: number[] }
export type Solid = { center: THREE.Vector3; q: THREE.Quaternion; size: THREE.Vector3; door?: number }
export type Ramp = { positions: Float32Array; index: Uint32Array }
export type Door = { id: number; center: THREE.Vector3; q: THREE.Quaternion; kind: string }
export type Prop = { id: string; pos: THREE.Vector3; angle: number; size: number }
export type Spr = { pos: THREE.Vector3; radius: number; color: number; power: number; mist: boolean }
const colorCache = new Map<number, THREE.Color>()
export function color(tint: number) {
  let col = colorCache.get(tint)
  if (!col) {
    col = new THREE.Color(tint)
    colorCache.set(tint, col)
  }
  return col
}
const shapes = {
  ring: new THREE.TorusGeometry(1, 0.032, 6, 36),
  port: port(),
  web: bridgeWeb(),
  strip: strip(),
  block: new THREE.BoxGeometry(),
  pipe: new THREE.CylinderGeometry(0.5, 0.5, 1, 10),
  plane: new THREE.PlaneGeometry(),
  disc: new THREE.CircleGeometry(0.5, 20),
  bulb: new THREE.SphereGeometry(0.5, 10, 6),
  worker: resident(0),
  porter: resident(1),
  coat: resident(2),
  shaft: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
  shade: new THREE.CylinderGeometry(0.23, 0.5, 1, 12),
}
export class Builder {
  entries = new Map<string, Instance[]>()
  solids: Solid[] = []
  ramps: Ramp[] = []
  doors: Door[] = []
  props: Prop[] = []
  sprites: Spr[] = []
  constructor(
    public lod: number,
    public physics: boolean,
    public economy = false,
  ) {}
  put(
    shape: Shape,
    p: THREE.Vector3,
    q: THREE.Quaternion,
    size: THREE.Vector3,
    m: M,
    t: number,
    warp = 0,
    tilt = 0,
    special = 0,
  ) {
    const key = shape + (m === M.Shadow || m === M.Oil ? '-decal' : '')
    if (!this.entries.has(key)) this.entries.set(key, [])
    this.entries.get(key)!.push({
      matrix: new THREE.Matrix4().compose(p, q, size),
      tint: color(t),
      info: [m, warp, tilt, special],
    })
  }
  block(
    a: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: M,
    t: number,
    warp = 0,
    tilt = 0,
    special = 0,
  ) {
    this.put('block', radial(a, z, y, x), yaw(a), vec(w, h, d), m, t, warp, tilt, special)
  }
  // The x edges of a wedge meet its neighbours on exact radial seams.
  wedge(a: number, da: number, y: number, ri: number, ro: number, h: number, m: M, t: number, dy = 0) {
    this.block(
      a,
      0,
      y,
      (ri + ro) / 2,
      (ri + ro) * tan(da / 2) + 0.003,
      h,
      ro - ri,
      m,
      t,
      (ro - ri) / (ri + ro),
      dy / h,
    )
  }
  solid(
    a: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    slope = 0,
    door?: number,
  ) {
    if (this.physics)
      this.solids.push({
        center: radial(a, z, y, x),
        size: vec(w, h, d),
        q: yaw(a).multiply(new THREE.Quaternion().setFromAxisAngle(vec(0, 0, 1), slope)),
        door,
      })
  }
  tube(a: number, x: number, y: number, z: number, d: number, h: number, m: M, t: number) {
    this.put('pipe', radial(a, z, y, x), yaw(a), vec(d, h, d), m, t)
  }
  beam(p: THREE.Vector3, b: THREE.Vector3, w: number, m: M, t: number, depth?: number) {
    const axis = b.clone().sub(p)
    this.put(
      depth ? 'block' : 'pipe',
      p.clone().lerp(b, 0.5),
      new THREE.Quaternion().setFromUnitVectors(vec(0, 1, 0), axis.clone().normalize()),
      vec(w, axis.length() + 0.012, depth ?? w),
      m,
      t,
    )
  }
  line(
    a: number,
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    d: number,
    m: M,
    t: number,
    depth?: number,
  ) {
    this.beam(radial(a, z1, y1, x1), radial(a, z2, y2, x2), d, m, t, depth)
  }
  sprite(
    a: number,
    x: number,
    y: number,
    z: number,
    radius: number,
    color: number,
    power = 0.25,
    mist = false,
  ) {
    this.sprites.push({ pos: radial(a, z, y, x), radius, color, power, mist })
  }
  prop(id: string, a: number, x: number, y: number, z: number, size: number, rot = PI) {
    this.props.push({ id, pos: radial(a, z, y, x), angle: a + rot, size })
    this.shadow(a, x, y, z, size * 1.55, size * 1.12)
  }
  shadow(a: number, x: number, y: number, z: number, w: number, d: number, oil = false) {
    const q = yaw(a).multiply(new THREE.Quaternion().setFromAxisAngle(vec(1, 0, 0), -PI / 2))
    this.put('plane', radial(a, z, y + 0.012, x), q, vec(w, d, 1), oil ? M.Oil : M.Shadow, 0xffffff)
  }
  sign(
    a: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    id: number,
    face = PI,
    tint = cream,
  ) {
    this.put('plane', radial(a, z, y, x), yaw(a + face), vec(w, h, 1), M.Label, tint, 0, 0, id)
  }
  rail(a: number, da: number, y: number, r: number, dy: number, stair = false) {
    const l = this.lod,
      h = railH,
      top = y + h
    const bar = (height: number, w: number, d: number, m: M, t: number) =>
      this.block(a, 0, height, r, 2 * r * tan(da / 2) + 0.018, w, d, m, t, 0, dy / w)
    bar(top, 0.083, 0.098, M.Yellow, stair ? gold : 0xc09252)
    if (l < 3) {
      bar(top - 0.105, 0.04, 0.052, M.Steel, dark)
      bar(y + 0.44, 0.042, 0.053, M.Steel, iron)
      bar(y + 0.14, 0.09, 0.065, M.Steel, dark)
      const n = stair ? 1 : 2
      for (let i = 0; i < n; i++) {
        const x = (i / n - 0.5) * 2 * r * tan(da / 2)
        this.block(a, x, y + h / 2 + dy * (i / n - 0.5), r, 0.065, h, 0.082, M.Steel, iron)
        if (l === 0) this.block(a, x, y + 0.1 + dy * (i / n - 0.5), r, 0.122, 0.21, 0.144, M.Steel, dark)
      }
      if (l <= 1) bar(y + 0.71, 0.023, 0.03, M.Aluminium, steel)
    } else if (l === 3) {
      bar(y + 0.53, 0.045, 0.05, M.Steel, iron)
      this.block(a, 0, y + h / 2, r, 0.07, h, 0.07, M.Steel, iron)
    }
    this.solid(a, 0, y + 0.56, r, r * da + 0.05, 1.16 + Math.abs(dy), 0.12)
  }
  finish(group: THREE.Group, material: THREE.Material, decal: THREE.Material, label: THREE.Material) {
    for (const [name, list] of this.entries) {
      const [shape, blend] = name.split('-')
      const geo =
        shape === 'shaft' && this.lod >= 1
          ? new THREE.CylinderGeometry(0.5, 0.5, 1, this.lod === 1 ? 22 : this.lod === 2 ? 18 : 12)
          : shape === 'pipe' && (this.economy || this.lod >= 2)
            ? new THREE.CylinderGeometry(0.5, 0.5, 1, 6)
            : shapes[shape as Shape].clone()
      const mesh = new THREE.InstancedMesh(
        geo,
        blend ? decal : shape === 'plane' ? label : material,
        list.length,
      )
      const info = new Float32Array(list.length * 4)
      for (let j = 0; j < list.length; j++) {
        mesh.setColorAt(j, list[j].tint)
        mesh.setMatrixAt(j, list[j].matrix)
        info.set(list[j].info, j * 4)
      }
      geo.setAttribute('details', new THREE.InstancedBufferAttribute(info, 4))
      group.add(mesh)
    }
    this.entries.clear()
  }
}
