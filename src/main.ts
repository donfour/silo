import { captureDepth, loadScan } from './render/atlasBridge'
import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import '@fontsource-variable/manrope'
import './style.css'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { CameraFX } from './render/CameraFX'
import { World } from './render/World'
import { views } from './engine/views'
import { Walker } from './engine/Walker'
import { UI } from './ui'
import { radial } from './generation/Builder'
import { c, R, S, elevation, angle } from './config'

const params = new URLSearchParams(location.search),
  qa = params.has('qa')
const canvas = document.querySelector('canvas')!
const touch = matchMedia('(pointer:coarse)').matches
let quality = THREE.MathUtils.clamp(
  Math.round(Number(params.get('quality') ?? (touch ? 0 : 2))) || 0,
  0,
  3,
)
let pixel = 1,
  lens = c.cameraFov
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: qa,
})
renderer.toneMappingExposure = 1.13
const gl = renderer.getContext()
const info = gl.getExtension('WEBGL_debug_renderer_info')
const software =
  !!info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
let cheap = false,
  lastInput = 0
function movement(active: boolean) {
  if (!software || active === cheap || (active && quality === 3)) return
  cheap = active
  world.reduceMotionCost(active)
  resize()
}
const camera = new THREE.PerspectiveCamera(c.cameraFov, innerWidth / innerHeight, 0.05, 180)
const world = new World(),
  fx = new CameraFX(renderer, world.scene, camera)
const walker = new Walker(world, camera)
const meter = document.getElementById('meter')!
let dirty = true,
  started = false,
  drag = -1,
  last = performance.now(),
  frames = 0,
  total = 0,
  webglTime = 0,
  fps = 0
const ui = new UI({
  quality,
  choose,
  start,
  stop,
  visit,
  go,
  bob: (v) => (walker.bob = v),
  exposure: (v) => {
    renderer.toneMappingExposure = v
    dirty = true
  },
  interact,
})
if (qa && !params.has('hud')) document.body.classList.add('clean')
function resize() {
  const aspect = innerWidth / innerHeight
  camera.fov = aspect < 1 ? Math.min(90, lens + (1 - aspect) * 48) : lens
  fx.resize(innerWidth, innerHeight, cheap ? Math.min(pixel, 560 / innerWidth) : pixel)
  dirty = true
}
function choose(q: number) {
  quality = world.quality = q
  // Inspection quality keeps resolution fixed during movement.
  pixel = q === 3 ? 1.5 : Math.min(devicePixelRatio, [0.78, 1, 1.38][q])
  if (q === 3) cheap = false
  world.filter(renderer, q)
  fx.configure(q)
  resize()
  if (started) {
    world.update(walker.pos, true)
    walker.rebuild()
  }
}
function arrive(pos: THREE.Vector3, target: THREE.Vector3, fly = false) {
  walker.clear()
  walker.set(pos, fly)
  camera.lookAt(target)
  if (fly)
    walker.home.copy(
      radial(angle(world.lastLevel), R - 3, elevation(world.lastLevel) + c.playerEyeHeight + 0.06),
    )
  dirty = true
}
function go(n: number) {
  lens = c.cameraFov
  resize()
  const h = elevation(n) + c.playerEyeHeight
  arrive(radial(angle(n), R - 1.3, h), radial(angle(n), S, h))
  ui.setName(0, n)
}
function visit(i: number) {
  const v = views[i]
  ui.setName(i)
  lens = v.lens
  resize()
  arrive(v.pos, v.target, v.fly)
  if ('roll' in v && v.roll) camera.rotateZ(v.roll)
  if (qa) {
    world.animate(0)
    world.shadow.update(renderer, world, camera.position)
    fx.draw()
    return { ...renderer.info.render }
  }
}
function interact() {
  if (walker.interact()) {
    ui.sound.impact(true)
    lastInput = performance.now()
  }
}
function start() {
  if (ui.active || !started) return
  ui.playing(true)
  if (!touch) {
    try {
      if (!canvas.requestPointerLock) ui.hint('Drag to look around   ·   Esc to release')
      canvas.requestPointerLock?.()?.catch(() => ui.hint('Drag to look around   ·   Esc to release'))
    } catch {
      ui.hint('Drag to look around   ·   Esc to release')
    }
  }
  if (walker.fly) ui.hint('Fly mode    ·    Space / Q   Rise / descend    ·    F   Return to bridge')
  last = performance.now()
}
function stop() {
  if (!ui.active) return
  walker.clear()
  drag = -1
  ui.playing(false)
  movement(false)
  dirty = true
  if (document.pointerLockElement) document.exitPointerLock()
  if (world.lastLevel !== views[ui.index].f) ui.setName(ui.index, world.lastLevel)
}
canvas.onpointerdown = (e) => {
  if (!ui.active) {
    start()
    if (document.pointerLockElement) return
  }
  if (!document.pointerLockElement) {
    drag = e.pointerId
    canvas.setPointerCapture(drag)
  }
}
canvas.onpointerup = canvas.onpointercancel = () => (drag = -1)
document.onpointerlockchange = () => {
  if (!document.pointerLockElement) stop()
}
document.onmousemove = (e) => {
  if (document.pointerLockElement && ui.active) {
    walker.turn(e.movementX, e.movementY)
    lastInput = performance.now()
  }
}
canvas.onpointermove = (e) => {
  if (e.pointerId === drag && !document.pointerLockElement) {
    walker.turn(e.movementX * 2, e.movementY * 2)
    lastInput = performance.now()
  }
}
document.onkeydown = (e) => {
  if (e.code === 'Escape') {
    if (ui.panel) ui.close()
    else stop()
    return
  }
  if (ui.panel || !started || e.ctrlKey || e.altKey || e.metaKey) return
  if (!ui.active) {
    if (e.code === 'ArrowRight') ui.next(1)
    if (e.code === 'ArrowLeft') ui.next(-1)
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF'].includes(e.code)) start()
    if (!ui.active) return
  }
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
  walker.keys.add(e.code)
  if (!e.repeat && e.code === 'KeyE') interact()
  if (!e.repeat && e.code === 'KeyF') {
    walker.toggleFly()
    ui.hint(walker.fly ? 'Fly mode   ·   Space / Q   Rise / descend' : 'Walking')
  }
}
document.onkeyup = (e) => walker.keys.delete(e.code)
window.onblur = () => walker.clear()
const stick = document.getElementById('stick')!,
  jump = document.getElementById('jump')!
stick.onpointerdown = (e) => stick.setPointerCapture(e.pointerId)
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect()
  walker.stick.set((e.clientX - r.left - 53) / 35, 0, (e.clientY - r.top - 53) / 35).clampLength(0, 1)
  stick.firstElementChild!.setAttribute(
    'style',
    `transform:translate(${walker.stick.x * 35}px,${walker.stick.z * 35}px)`,
  )
}
stick.onlostpointercapture = () => {
  walker.stick.setScalar(0)
  stick.firstElementChild!.removeAttribute('style')
}
jump.onpointerdown = (e) => {
  jump.setPointerCapture(e.pointerId)
  walker.keys.add('Space')
}
jump.onlostpointercapture = () => walker.keys.delete('Space')
function frame(now: number) {
  requestAnimationFrame(frame)
  const raw = (now - last) / 1000,
    dt = Math.max(0, Math.min(0.15, raw))
  last = now
  if (document.hidden) return
  const moving =
    ui.active &&
    (world.doors.some((d) => Math.abs(d.progress - Number(world.open.has(d.id))) > 0.002) ||
      walker.keys.size > 0 ||
      walker.stick.lengthSq() > 0 ||
      walker.velocity.x ** 2 + walker.velocity.z ** 2 > 0.001 ||
      now - lastInput < 750 ||
      (!walker.grounded && !walker.fly))
  if (software) {
    if (!dirty && !moving && !cheap && meter.hidden) return
    movement(moving)
  }
  if (!dirty && !ui.active && meter.hidden && now - webglTime < 135) return
  webglTime = now
  if (ui.active) {
    walker.advance(dt)
    ui.sound.update(camera, walker.step)
    const d = walker.door()
    ui.status(
      world.lastLevel,
      walker.fly,
      d
        ? (touch ? 'Tap' : '[ E ]') + '   ' + (world.open.has(d.id) ? 'Close' : 'Open') + '   ' + d.kind
        : '',
    )
  }
  world.animate(dt)
  world.shadow.update(renderer, world, camera.position)
  fx.draw()
  dirty = false
  if (ui.active || !meter.hidden) {
    frames++
    total += raw
    if (total > 1.25) {
      fps = frames / total
      meter.textContent =
        Math.round(fps) +
        ' FPS    ' +
        renderer.info.render.calls +
        ' draws    ' +
        Math.round(renderer.info.render.triangles / 1e3) +
        'k tris    ' +
        pixel.toFixed(2) +
        '×'
      const old = pixel
      if (quality < 3 && !software && fps < 35) pixel = Math.max(quality === 0 ? 0.6 : 0.76, pixel - 0.1)
      if (quality < 3 && !software && fps > 56)
        pixel = Math.min(Math.min(devicePixelRatio, [0.88, 1, 1.38][quality]), pixel + 0.06)
      if (old !== pixel) resize()
      frames = total = 0
    }
  } else frames = total = 0
}
async function init() {
  await Promise.all([world.load(renderer), RAPIER.init()])
  choose(quality)
  const i = Math.min(views.length - 1, Math.max(0, parseInt(params.get('view') ?? '1') - 1 || 0))
  if (!qa) visit(i)
  const models = world.furnish()
  if (!qa) {
    await renderer.compileAsync(world.scene, camera)
    world.shadow.update(renderer, world, camera.position)
    fx.draw()
    dirty = false
    started = true
    ui.ready()
    window.onresize = resize
    requestAnimationFrame(frame)
  }
  await models
  const scan = params.get('splat')
  if (scan)
    loadScan(scan, world, renderer, () => (dirty = true)).catch((err) =>
      console.warn('Optional scan unavailable', err),
    )
  started = true
  if (qa) {
    visit(i)
    ui.ready()
    Object.assign(window, {
      depth: () => captureDepth(world, renderer, camera),
      visit,
      walker,
      world,
      camera,
      renderer,
      fx,
      ui,
      go,
      choose,
      frame,
      movement,
    })
  } else {
    world.populate(camera.position)
    if (world.props.children.length) dirty = true
  }
}
init().catch((err) => {
  console.error(err)
  document.getElementById('loading')!.textContent =
    'Unable to load Deepwell. Check WebGL2 support and reload.'
})
