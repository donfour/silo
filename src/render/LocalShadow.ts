import * as THREE from 'three'
import { B, angle, elevation, service } from '../config'
import { radial } from '../generation/Builder'
import type { World } from './World'

// Cache the nearest ceiling fixture's depth map. Rooms are static within a
// streaming interval, so this pass runs only when the selected fixture changes.
export class LocalShadow {
  private light = new THREE.PerspectiveCamera(126, 1, 0.13, 8)
  private key = ''
  private depth = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide })
  private target = new THREE.WebGLRenderTarget(768, 768, {
    depthTexture: new THREE.DepthTexture(768, 768),
  })
  private projection = new THREE.Matrix4()
  uniforms = {
    shadowProjection: { value: this.projection },
    shadowDepth: { value: this.target.depthTexture },
    shadowEnabled: { value: 0 },
  }
  update(renderer: THREE.WebGLRenderer, w: World, p: THREE.Vector3) {
    const f = w.lastLevel,
      a = angle(f)
    const local = p.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), -a)
    if (!w.ready || !w.quality || local.z < B - 1.7 || Math.abs(local.x) > 4.5) {
      this.uniforms.shadowEnabled.value = 0
      this.key = ''
      return
    }
    const tech = service(f)
    const z = tech ? 2 + 3.89 * Math.max(0, Math.min(3, Math.round((local.z - B - 2) / 3.89))) : 4.49
    const key = f + '-' + z
    if (this.key === key) return
    this.key = key
    const src = radial(a, B + z, elevation(f) + (tech ? 3.01 : 2.5), tech ? 0 : 0.33)
    this.light.position.copy(src)
    this.light.up.set(Math.sin(a), 0, Math.cos(a))
    this.light.lookAt(src.x, src.y - 1, src.z)
    this.light.updateMatrixWorld()
    this.projection.multiplyMatrices(this.light.projectionMatrix, this.light.matrixWorldInverse)
    const restore: (() => void)[] = []
    const prev = renderer.getRenderTarget()
    for (const [id, b] of w.batches)
      if (id !== f) {
        b.group.visible = false
        restore.push(() => (b.group.visible = true))
      }
    w.scene.traverse((o) => {
      if (
        o instanceof THREE.Mesh &&
        (!(o instanceof THREE.InstancedMesh) || [w.mistMaterial, w.decal, w.label].includes(o.material))
      ) {
        const visible = o.visible
        restore.push(() => (o.visible = visible))
        o.visible = false
      }
    })
    try {
      w.scene.overrideMaterial = this.depth
      renderer.setRenderTarget(this.target)
      renderer.render(w.scene, this.light)
    } finally {
      renderer.setRenderTarget(prev)
      w.scene.overrideMaterial = null
      restore.forEach((fn) => fn())
    }
    this.uniforms.shadowEnabled.value = 1
  }
}
