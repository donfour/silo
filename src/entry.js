import { load } from './ultra/load.js'
import { controls } from './controls.js'
import { mobileProfile } from './ultra/mobile.js'

const canvas = document.querySelector('canvas')
const loading = document.querySelector('#loading')
const message = document.querySelector('#message')
const progress = document.querySelector('progress')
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
  if (sessionStorage.getItem('deepwell:retry') === 'low') preset = 'low'
  sessionStorage.removeItem('deepwell:retry')
} catch {
  /* Browser storage is optional. */
}

function fail(reason) {
  if (stopped) return
  stopped = true
  if (document.pointerLockElement) document.exitPointerLock()
  ui.hidden = true
  loading.hidden = false
  progress.hidden = true
  message.textContent = reason
  retry.hidden = false
  retry.onclick = () => {
    try {
      sessionStorage.setItem('deepwell:retry', 'low')
    } catch {}
    location.reload()
  }
}

async function start() {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return fail('Deepwell needs a browser with WebGL 2 and hardware acceleration.')
  canvas.addEventListener(
    'webglcontextlost',
    () => fail('Graphics interrupted. Retry on Low to use less memory.'),
    { once: true },
  )
  const scene = await load(gl, (text, amount) => {
    if (stopped) return
    message.textContent = text + '…'
    if (amount) progress.value = amount
    else progress.removeAttribute('value')
  })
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
  const buttons = [...document.querySelectorAll('#quality button')]
  function select(name) {
    preset = name
    scene.configure(preset)
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.quality === preset))
    dirty = true
  }
  select(preset)
  scene.draw()
  if (gl.getError() !== gl.NO_ERROR) throw Error('The graphics driver rejected the initial frame.')
  loading.hidden = true
  ui.hidden = false
  for (const button of buttons) button.onclick = () => select(button.dataset.quality)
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
