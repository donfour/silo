// Optional opaque depth prepass for the offline capture. Restrict the override to
// the three batches that share the city vertex format. Leave other passes intact.
export function prepare() {
  const { world: w, fx, camera: c } = window
  const scene = w.scene
  const z = w.mat.clone()
  z.uniforms = { clock: w.time }
  z.colorWrite = false
  z.fragmentShader = 'void main(){gl_FragColor=vec4(1.);}'
  const rp = fx.fx.passes[0],
    render = rp.render.bind(rp)
  rp.render = (renderer, input, ...rest) => {
    renderer.setRenderTarget(input)
    renderer.clear()
    const masked = []
    scene.traverse((o) => {
      if (
        o.visible &&
        o.isMesh &&
        (!o.isInstancedMesh || ![w.mat, w.cheap, w.distant].includes(o.material))
      ) {
        o.visible = false
        masked.push(o)
      }
    })
    const old = scene.overrideMaterial
    scene.overrideMaterial = z
    try {
      renderer.render(scene, c)
    } finally {
      scene.overrideMaterial = old
      for (const o of masked) o.visible = true
    }
    rp.clearPass.enabled = false
    render(renderer, input, ...rest)
  }
}
