import * as THREE from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import air from './air.glsl?raw'
import farSource from './distant.frag?raw'
import vertexShader from './city.vert?raw'
import citySource from './city.frag?raw'
import stair from './stair.glsl?raw'
const fragmentShader = citySource.replace('#include <stair>', stair).replace('#include <well>', air)
const farShader = farSource.replace('#include <stair>', stair).replace('#include <well>', air)
import {
  Builder,
  vec,
  radial,
  yaw,
  color,
  type Spr,
  type Prop,
  type Solid,
  type Ramp,
} from '../generation/Builder'
import { c, A, B, H, R, S, I, count, level, rng, service } from '../config'
import { signs } from './atlas'
import { core } from '../generation/Core'
import { gallery } from '../generation/Gallery'
type Batch = { group: THREE.Group; solids: Solid[]; ramps: Ramp[]; lod: number }
type Model = { geo: THREE.BufferGeometry; mat: THREE.ShaderMaterial; base: THREE.Matrix4 }
export class World {
  scene = new THREE.Scene()
  cheap!: THREE.ShaderMaterial
  distant!: THREE.ShaderMaterial
  mat!: THREE.ShaderMaterial
  label!: THREE.ShaderMaterial
  decal!: THREE.ShaderMaterial
  batches = new Map<number, Batch>()
  props = new THREE.Group()
  sprites = new THREE.Group()
  detail: Prop[] = []
  models = new Map<string, Model[]>()
  lastLevel = -1
  origin = vec(1000, 0, 0)
  quality = 2
  ready = false
  time = { value: 0 }
  constructor() {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(155, 24, 12),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
        uniforms: {
          origin: { value: c.startLevel },
          rise: { value: H },
          levels: { value: c.floorCount },
        },
        fragmentShader: `uniform float origin,rise,levels;
        void main(){
          float deep=smoothstep(.48,.71,(origin-cameraPosition.y/rise)/levels);
          gl_FragColor=vec4(mix(vec3(.025,.042,.048),vec3(.013,.011,.009),deep),1.);
        }`,
      }),
    )
    sky.frustumCulled = false
    sky.renderOrder = 150
    this.scene.add(sky)
    this.scene.add(this.props, this.sprites)
  }
  async load(renderer: THREE.WebGLRenderer) {
    const loader = new KTX2Loader()
      .setTranscoderPath(import.meta.env.BASE_URL + 'assets/basis/')
      .detectSupport(renderer)
    const [baseMaps, surfaces, atlas, lightmap] = await Promise.all([
      loader.loadAsync(import.meta.env.BASE_URL + 'assets/textures/stone.ktx2'),
      loader.loadAsync(import.meta.env.BASE_URL + 'assets/textures/surface.ktx2'),
      signs(),
      new THREE.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'assets/lightmaps/arcade.png'),
    ])
    loader.dispose()
    for (const t of [baseMaps, surfaces]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.anisotropy = 1
    }
    const uniforms = Object.fromEntries(
      Object.entries({
        baseMaps,
        surfaces,
        signs: atlas,
        lightmap,
        pierPitch: A * c.structuralColumnInterval,
        R,
        B,
        H,
        I,
        S,
        bay: A * 2,
        limit: 115,
        hand: c.stairDirection,
        originLevel: c.startLevel,
        floorTotal: c.floorCount,
        mech: 0,
      }).map(([key, value]) => [key, { value }]),
    )
    this.cheap = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader: farShader,
      uniforms,
      defines: { NEAR: 1 },
    })
    this.distant = new THREE.ShaderMaterial({ vertexShader, fragmentShader: farShader, uniforms })
    this.mat = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms })
    this.label = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines: { LABEL: 1 },
    })
    this.decal = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  }
  filter(renderer: THREE.WebGLRenderer, q: number) {
    const aniso = Math.min(renderer.capabilities.getMaxAnisotropy(), [1, 1, 2, 8][q])
    for (const name of ['baseMaps', 'surfaces']) {
      const t: THREE.Texture = this.mat.uniforms[name].value
      if (t.anisotropy !== aniso) {
        t.anisotropy = aniso
        t.needsUpdate = true
      }
    }
  }
  async loadGalleryProps() {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    const names = [
      'potted_plant_01',
      'metal_toolbox',
      'wooden_crate_01',
      'propane_tank',
      'power_box_01',
      'painted_wooden_chair_02',
      'portable_welding_cart',
    ]
    await Promise.all(
      names.map(async (id) => {
        const { scene } = await loader.loadAsync(
          import.meta.env.BASE_URL + 'assets/models/' + id + '.glb',
        )
        const box = new THREE.Box3().setFromObject(scene),
          size = box.getSize(vec()),
          center = box.getCenter(vec()),
          s = 1 / Math.max(size.x, size.y, size.z)
        const parts: Model[] = []
        scene.traverse((mesh) => {
          if (!(mesh instanceof THREE.Mesh)) return
          const base = new THREE.Matrix4()
            .makeScale(s, s, s)
            .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z))
            .multiply(mesh.matrixWorld)
          const mat = new THREE.ShaderMaterial({
            vertexShader,
            fragmentShader,
            defines: { PROP: 1 },
            uniforms: { ...this.mat.uniforms, propMap: { value: mesh.material.map } },
            side: THREE.DoubleSide,
          })
          parts.push({ geo: mesh.geometry, mat, base })
        })
        this.models.set(id, parts)
      }),
    )
    this.origin.x = 1e5
    this.ready = true
  }
  dispose(group: THREE.Group, shared = false) {
    group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose()
      if (!shared && o instanceof THREE.Mesh) o.geometry.dispose()
    })
    group.removeFromParent()
    group.clear()
  }
  populate(pos: THREE.Vector3) {
    if (pos.distanceToSquared(this.origin) < 9) return
    this.origin.copy(pos)
    this.dispose(this.props, true)
    this.scene.add(this.props)
    for (const [id, models] of this.models) {
      const list = this.detail.filter(
        (p) => p.id === id && p.pos.distanceToSquared(pos) < (this.quality ? 225 : 87),
      )
      if (!list.length) continue
      for (const { geo, mat, base } of models) {
        const item = new THREE.InstancedMesh(geo, mat, list.length)
        list.forEach((p, i) =>
          item.setMatrixAt(
            i,
            new THREE.Matrix4().compose(p.pos, yaw(p.angle), vec().setScalar(p.size)).multiply(base),
          ),
        )
        this.props.add(item)
      }
    }
  }
  update(pos: THREE.Vector3, force = false) {
    const current = level(pos.y - c.playerEyeHeight)
    if (!force && current === this.lastLevel) {
      this.populate(pos)
      return false
    }
    const wanted = new Map<number, number>(),
      q = this.quality
    this.mat.uniforms.limit.value = (q >= 2 ? 27 : q ? 17 : 9.6) * H
    this.mat.uniforms.mech.value = service(current) ? 1 : 0
    for (let i = 1; i <= count; i++) {
      const d = Math.abs(current - i)
      if (d > (q >= 2 ? 30 : q === 1 ? 19 : 11)) continue
      wanted.set(
        i,
        d === 0 ? 0 : d <= (q ? 2 : 1) ? 1 : d <= (q ? 5 : 3) ? 2 : d <= (q ? 13 : 6) ? 3 : 4,
      )
    }
    for (const [id, b] of this.batches)
      if (wanted.get(id) !== b.lod || force) {
        this.dispose(b.group)
        this.batches.delete(id)
      }
    this.detail = []
    const clouds: Spr[] = []
    for (const [id, lod] of [...wanted.entries()].sort(
      (a, b) => Math.abs(current - a[0]) - Math.abs(current - b[0]),
    )) {
      if (this.batches.has(id) && lod >= 2) continue
      if (this.batches.has(id)) this.dispose(this.batches.get(id)!.group)
      const g = new Builder(lod, lod <= 1, q === 0)
      core(g, id)
      gallery(g, id)
      const group = new THREE.Group()
      g.finish(group, lod >= 3 ? this.distant : q === 0 ? this.cheap : this.mat, this.decal, this.label)
      this.scene.add(group)
      this.batches.set(id, { group, lod, solids: g.solids, ramps: g.ramps })
      this.detail.push(...g.props)
      if (lod < 2) clouds.push(...g.sprites)
    }
    this.dispose(this.sprites)
    this.scene.add(this.sprites)
    this.haze(clouds, pos)
    this.origin.x = 1e5
    this.populate(pos)
    this.lastLevel = current
    for (const [id, b] of this.batches) b.group.renderOrder = Math.abs(current - id)
    return true
  }
  reduceMotionCost(reduce: boolean) {
    for (const { group, lod } of this.batches.values()) {
      if (lod > 2) continue
      for (const o of group.children)
        if (o instanceof THREE.Mesh && (o.material === this.mat || o.material === this.cheap))
          o.material = reduce || !this.quality ? this.cheap : this.mat
    }
  }
  solids() {
    return [...this.batches.values()].flatMap((b) => b.solids)
  }
  animate(dt: number) {
    this.time.value += dt
  }
  mistMaterial = new THREE.ShaderMaterial({
    uniforms: { clock: this.time },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
 attribute vec2 settings;
 uniform float clock;
 varying vec3 dye,ray,local;
 void main(){
  float t=clock;
  vec4 p=instanceMatrix[3];
  if(settings.y>1.5){p.y+=sin(t*.3+p.x)*.25;p.x+=sin(p.z+t*.23)*.42;}
  else if(settings.y>.5){p.x+=.23*sin(t*.6+p.y*3.);p.y+=sin(p.x+t)*.24;}
  vec3 eye=p.xyz-cameraPosition;
  float radius=instanceMatrix[0].x*.5;
  float strength=settings.x*smoothstep(radius+.01,radius+1.16,length(eye))*exp(-length(eye)*.039);
  dye=instanceColor*strength*.37;
  local=position;
  ray=eye+local*radius;
  gl_Position=projectionMatrix*viewMatrix*vec4(p.xyz+local*radius,1.);
 }`,
    // Bound each patch of suspended dust with a fixed 3D volume. Evaluate
    // optical thickness from the actual ray's closest approach to its centre.
    fragmentShader: `varying vec3 dye,ray,local;
 void main(){
 vec3 d=cross(normalize(ray),local);
 float rr=dot(d,d);
 float falloff=pow(max(1.-rr,0.),3.8)/(1.+rr*18.);
 gl_FragColor=vec4(dye*falloff,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  })
  haze(list: Spr[], pos: THREE.Vector3) {
    const rand = rng(322)
    const k = list.length
    if (this.quality)
      for (let i = 0; i < 1400; i++) {
        list.push({
          pos: radial(rand() * 6.28, rand() * 23, pos.y + rand() * 21 - 10),
          radius: 0.009 + rand() * 0.046,
          color: 0xffdeb4,
          power: 0.29 + rand() * 0.71,
          mist: true,
        })
      }
    const geo = new THREE.IcosahedronGeometry(1, 0),
      mesh = new THREE.InstancedMesh(geo, this.mistMaterial, list.length),
      arr = new Float32Array(list.length * 2)
    list.forEach((v, j) => {
      mesh.setMatrixAt(j, new THREE.Matrix4().makeScale(v.radius, v.radius, v.radius).setPosition(v.pos))
      mesh.setColorAt(j, color(v.color))
      arr[j * 2] = v.power
      arr[j * 2 + 1] = j >= k ? 2 : v.mist ? 1 : 0
    })
    geo.setAttribute('settings', new THREE.InstancedBufferAttribute(arr, 2))
    this.sprites.add(mesh)
  }
}
