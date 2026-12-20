import * as THREE from 'three'
import type { World } from './World'
import { B, start, elevation, angle } from '../config'
import { radial } from '../generation/Builder'

// Supply a local reconstruction in Y-up metres, centered at the rear of the first suite.
export async function loadScan(
  name: string,
  world: World,
  renderer: THREE.WebGLRenderer,
  refresh: () => void,
) {
  if (!/^[a-z0-9_-]+\.spz$/i.test(name)) throw Error('Expected an SPZ filename')
  const { SparkRenderer, SplatMesh } = await import('@sparkjsdev/spark')
  const spark = new SparkRenderer({ renderer, onDirty: refresh })
  const scan = new SplatMesh({
    url: import.meta.env.BASE_URL + 'assets/splats/' + name,
    raycastable: false,
  })
  await scan.initialized
  scan.position.copy(radial(angle(start), B + 5.8, elevation(start)))
  world.scene.add(spark, scan)
  refresh()
}

// Override opaque geometry only. Posed depth is positive planar camera Z in metres,
// not Euclidean distance or the non-linear values in the GL depth attachment.
export function captureDepth(
  world: World,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
) {
  const { width, height } = renderer.getDrawingBufferSize(new THREE.Vector2())
  const rt = new THREE.WebGLRenderTarget(width, height)
  const mat = new THREE.ShaderMaterial({
    vertexShader: `attribute vec4 details;varying float depthZ;void main(){
   vec3 p=position;
   #ifndef PROP
    p.x*=1.+2.*details.y*p.z;
    p.y+=position.x*details.z;
   #endif
   vec4 view=modelViewMatrix*instanceMatrix*vec4(p,1.);
   depthZ=-view.z;
   gl_Position=projectionMatrix*view;
  }`,
    fragmentShader: `varying float depthZ;void main(){
    float depth=clamp(log(160./max(.1,depthZ))/log(1600.),1./255.,1.);
    gl_FragColor=vec4(vec3(depth),1.);
  }`,
  })
  const prop = new THREE.ShaderMaterial({
    defines: { PROP: 1 },
    vertexShader: mat.vertexShader,
    fragmentShader: mat.fragmentShader,
  })
  const restore: (() => void)[] = []
  const previous = renderer.getRenderTarget()
  const pixels = new Uint8Array(width * height * 4)
  try {
    world.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const material = o.material,
        visible = o.visible
      restore.push(() => {
        o.material = material
        o.visible = visible
      })
      if (
        !(o instanceof THREE.InstancedMesh) ||
        material === world.decal ||
        material === world.label ||
        material === world.mistMaterial
      )
        o.visible = false
      else o.material = o.geometry.getAttribute('details') ? mat : prop
    })
    renderer.setRenderTarget(rt)
    renderer.render(world.scene, camera)
    renderer.readRenderTargetPixels(rt, 0, 0, width, height, pixels)
  } finally {
    renderer.setRenderTarget(previous)
    restore.forEach((fn) => fn())
    mat.dispose()
    prop.dispose()
    rt.dispose()
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!,
    frame = ctx.createImageData(width, height)
  for (let j = 0; j < height; j++)
    frame.data.set(pixels.subarray(j * 4 * width, (j + 1) * 4 * width), (height - j - 1) * 4 * width)
  ctx.putImageData(frame, 0, 0)
  const f = height * 0.5 * camera.projectionMatrix.elements[5]
  return {
    png: canvas.toDataURL(),
    camera: {
      intrinsics: { width, height, fx: f, fy: f, cx: width / 2, cy: height / 2 },
      extrinsics: {
        position: camera.position.toArray(),
        quaternion: camera.quaternion.toArray(),
        coordinateSystem: 'rub',
      },
    },
  }
}
