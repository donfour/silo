import RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import { c, elevation, H, count } from '../config'
import { vec } from '../generation/Builder'
import type { World } from '../render/World'
export class Walker {
  keys = new Set<string>()
  stick = vec()
  fly = false
  bob = true
  step = 0
  grounded = false
  pos = vec()
  velocity = vec()
  home = vec()
  private sim!: RAPIER.World
  private body!: RAPIER.Collider
  private control!: RAPIER.KinematicCharacterController
  private gates = new Map<number, RAPIER.Collider>()
  private phase = 0
  private eyeOffset = c.playerEyeHeight - 0.87
  constructor(
    public world: World,
    public camera: THREE.PerspectiveCamera,
  ) {
    camera.rotation.order = 'YXZ'
  }
  rebuild() {
    this.sim?.free()
    this.sim = new RAPIER.World(vec())
    this.gates.clear()
    for (const b of this.world.solids()) {
      const p = b.center,
        d = b.size
      const coll = this.sim.createCollider(
        RAPIER.ColliderDesc.cuboid(d.x * 0.5, d.y * 0.5, d.z * 0.5)
          .setRotation(b.q)
          .setTranslation(p.x, p.y, p.z),
      )
      if (b.door !== undefined) {
        this.gates.set(b.door, coll)
        coll.setEnabled(!this.world.open.has(b.door))
      }
    }
    for (const b of this.world.batches.values())
      for (const ramp of b.ramps) {
        this.sim.createCollider(
          RAPIER.ColliderDesc.trimesh(
            ramp.positions,
            ramp.index,
            RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
          ),
        )
      }
    this.body = this.sim.createCollider(RAPIER.ColliderDesc.capsule(0.594, 0.276))
    this.control = this.sim.createCharacterController(0.014)
    this.control.enableAutostep(0.225, 0.12, false)
    this.control.enableSnapToGround(0.28)
    this.control.setMaxSlopeClimbAngle(0.93)
    this.control.setMinSlopeSlideAngle(0.965)
    this.positionBody()
    this.sim.step()
  }
  positionBody() {
    const { x, y, z } = this.pos
    this.body.setTranslation({ x, y: y - this.eyeOffset, z })
  }
  set(pos: THREE.Vector3, fly = false) {
    this.pos.copy(pos)
    this.pos.y += 0.033
    this.camera.position.copy(this.pos)
    this.home.copy(this.pos)
    this.velocity.setScalar(0)
    this.grounded = false
    this.fly = fly
    this.world.update(this.pos)
    this.rebuild()
  }
  turn(x: number, y: number) {
    this.camera.rotation.y -= x * 0.0021
    this.camera.rotation.x = THREE.MathUtils.clamp(this.camera.rotation.x - y * 0.0021, -1.563, 1.563)
  }
  toggleFly() {
    if (!this.fly) {
      this.home.copy(this.pos)
      this.fly = true
    } else this.set(this.home)
  }
  door() {
    const v = this.camera.getWorldDirection(vec())
    return this.world.doors.find(
      (d) =>
        d.center.distanceToSquared(this.pos) < 6.25 &&
        v.dot(d.center.clone().sub(this.pos).normalize()) > 0.39,
    )
  }
  interact() {
    const d = this.door()
    if (!d) return
    const opening = !this.world.open.has(d.id)
    if (
      !opening &&
      Math.abs(d.center.clone().sub(this.pos).applyQuaternion(d.q.clone().invert()).z) < 0.55
    )
      return
    if (opening) this.world.open.add(d.id)
    else this.world.open.delete(d.id)
    this.gates.get(d.id)?.setEnabled(!opening)
    this.sim.step()
    return true
  }
  clear() {
    this.keys.clear()
    this.stick.setScalar(0)
    this.velocity.setScalar(0)
  }
  advance(dt: number) {
    this.phase += Math.min(0.15, dt)
    while (this.phase >= 1 / 60) {
      this.phase -= 1 / 60
      this.tick(1 / 60)
    }
    if (this.world.update(this.pos)) this.rebuild()
    this.camera.position.copy(this.pos)
    if (this.bob && this.grounded && !this.fly)
      this.camera.position.y +=
        0.014 * Math.sin(this.step * 2) * Math.min(1, Math.hypot(this.velocity.x, this.velocity.z))
  }
  tick(dt: number) {
    const k = (key: string) => Number(this.keys.has(key))
    const input = vec(k('KeyD') - k('KeyA') + this.stick.x, 0, k('KeyS') - k('KeyW') + this.stick.z)
    if (input.lengthSq() > 1) input.normalize()
    const sprint = k('ShiftLeft') || k('ShiftRight')
    const speed = this.fly ? (sprint ? 15 : 5.6) : sprint ? 4.34 : 2.28
    if (this.fly) {
      input.applyQuaternion(this.camera.quaternion)
      input.y += k('Space') - k('KeyQ')
      this.velocity.lerp(input.multiplyScalar(speed), 1 - Math.exp(-10 * dt))
      this.pos.addScaledVector(this.velocity, dt)
      this.pos.y = THREE.MathUtils.clamp(this.pos.y, elevation(count) + 0.3, elevation(1) + H - 0.35)
      return
    }
    input.applyAxisAngle(vec(0, 1, 0), this.camera.rotation.y).multiplyScalar(speed)
    const v = this.velocity
    v.x = THREE.MathUtils.damp(v.x, input.x, 13, dt)
    v.z = THREE.MathUtils.damp(v.z, input.z, 13, dt)
    v.y = this.grounded ? (k('Space') ? 3.3 : -0.42) : Math.max(-19, v.y - 10.4 * dt)
    this.control.computeColliderMovement(this.body, v.clone().multiplyScalar(dt))
    const d = this.control.computedMovement()
    this.grounded = this.control.computedGrounded()
    if (this.grounded) this.step += Math.hypot(d.x, d.z) * 4.3
    this.pos.add(d)
    this.positionBody()
    this.sim.step()
    if (this.pos.y < elevation(count) - 1) this.set(this.home)
  }
}
