import { registerApp } from './install.js'
import { qualityMenu } from './quality-menu.js'
import { beginLoad } from './ultra/load.js'
import { controls } from './controls.js'
import { mobileProfile } from './ultra/mobile.js'

const canvas = document.querySelector('canvas')
const loading = document.querySelector('#loading')
const message = document.querySelector('#message')
const meter = document.querySelector('#meter')
const percent = document.querySelector('#percent')
const retry = document.querySelector('#retry')
const ui = document.querySelector('main')
const level = document.querySelector('#level')

// Retired bookmarks enter the same walk. Copying the address shares the root.
if (location.search || location.hash || location.pathname.endsWith('/index.html')) {
  history.replaceState(null, '', new URL('./', location.href))
}
let stopped = false
let preset = 'best'
try {
  if (sessionStorage.getItem('silo:retry') === 'low') preset = 'low'
  sessionStorage.removeItem('silo:retry')
} catch {
  /* Browser storage is optional. */
}

function progress(value) {
  if (stopped) return
  meter.setAttribute('aria-valuenow', String(value))
  meter.style.setProperty('--loaded', value / 100)
  percent.textContent = value + '%'
}

function fail(reason) {
  if (stopped) return
  stopped = true
  if (document.pointerLockElement) document.exitPointerLock()
  ui.hidden = true
  loading.removeAttribute('aria-hidden')
  loading.hidden = false
  loading.classList.remove('revealing')
  loading.classList.add('failed')
  meter.hidden = true
  message.classList.remove('sr-only')
  message.textContent = reason
  retry.hidden = false
  retry.onclick = () => {
    try {
      sessionStorage.setItem('silo:retry', 'low')
    } catch {}
    location.reload()
  }
}

async function start() {
  const load = beginLoad(progress)
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return fail('Silo needs a browser with WebGL 2 and hardware acceleration.')
  canvas.addEventListener(
    'webglcontextlost',
    () => fail('Graphics interrupted. Retry on Low to use less memory.'),
    { once: true },
  )
  const scene = await load(gl)
  if (stopped) return
  const mobile = mobileProfile(navigator)
  let dirty = true,
    settle = 0,
    lastLevel = 42,
    previous = performance.now()
  let fence = null
  const input = controls(
    canvas,
    (dx, dy) => {
      scene.rotate(dx, dy)
      dirty = true
    },
    mobile,
  )
  const select = qualityMenu((name) => {
    preset = name
    scene.configure(preset)
    dirty = true
  })
  select(preset)
  scene.draw()
  if (gl.getError() !== gl.NO_ERROR) throw Error('The graphics driver rejected the initial frame.')
  // Only the first successful frame completes the meter. Never hold the
  // walk back for a loading animation.
  progress(100)
  ui.hidden = false
  loading.setAttribute('aria-hidden', 'true')
  loading.classList.add('revealing')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) loading.hidden = true
  else
    setTimeout(() => {
      if (!stopped) loading.hidden = true
    }, 500)
  let resize
  window.addEventListener('resize', () => {
    clearTimeout(resize)
    resize = setTimeout(() => {
      if (!stopped) select(preset)
    }, 120)
  })
  // Wait for the last phone frame without blocking touch input. The walk has
  // no timing breaks and the renderer sleeps once the temporal image settles.
  function frame(now) {
    if (stopped) return
    requestAnimationFrame(frame)
    if (fence) {
      const status = gl.clientWaitSync(fence, 0, 0)
      if (status === gl.TIMEOUT_EXPIRED) return
      gl.deleteSync(fence)
      fence = null
      if (status === gl.WAIT_FAILED)
        return fail('Graphics interrupted. Retry on Low to use less memory.')
    }
    const dt = Math.min(0.12, Math.max(0, (now - previous) * 0.001))
    previous = now
    input.updateLook(dt)
    if (scene.move(dt, input.keys, input.stick)) dirty = true
    if (lastLevel !== scene.level) {
      lastLevel = scene.level
      level.textContent = 'Level ' + lastLevel
    }
    if (!dirty && !settle) return
    try {
      scene.draw()
      settle = dirty ? scene.settleFrames : settle - 1
      dirty = false
      if (mobile) {
        fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        gl.flush()
      }
    } catch (error) {
      console.error(error)
      fail('Unable to draw this view. Retry on Low to use less memory.')
    }
  }
  requestAnimationFrame(frame)
}
start().catch((error) => {
  console.error(error)
  fail('The stairwell could not load. Check your connection and try again.')
})

registerApp()
