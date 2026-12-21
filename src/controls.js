export function controls(canvas, rotate, mobile) {
  const root = document.body
  const enter = document.querySelector('#enter')
  const pad = document.querySelector('#stick')
  const thumb = pad.querySelector('i')
  const keys = new Set()
  const stick = { x: 0, y: 0 }
  let look = null,
    move = null,
    freeMouse = false,
    previous = null
  const touch = (on) => root.classList.toggle('touch', on)
  touch(mobile || matchMedia('(pointer:coarse)').matches)
  function exploring(on) {
    root.classList.toggle('exploring', on)
    document.querySelector('main').inert = on
    previous = null
    if (!on) {
      freeMouse = false
      keys.clear()
    }
  }
  function fallback() {
    if (document.hidden || document.pointerLockElement === canvas) return
    freeMouse = true
    exploring(true)
  }
  function capture() {
    touch(false)
    canvas.focus({ preventScroll: true })
    if (!canvas.requestPointerLock) return fallback()
    try {
      // Safari returns void while newer implementations return a Promise.
      canvas.requestPointerLock()?.catch(fallback)
    } catch {
      fallback()
    }
  }
  enter.onclick = capture
  canvas.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' || root.classList.contains('touch')) return
    if (freeMouse) exploring(false)
    else if (!document.pointerLockElement) capture()
  })
  document.addEventListener('pointerlockerror', fallback)
  document.addEventListener('pointerlockchange', () => {
    freeMouse = false
    exploring(document.pointerLockElement === canvas)
  })
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) rotate(e.movementX * 0.003, e.movementY * 0.003)
    else if (freeMouse) {
      if (previous) rotate((e.clientX - previous.x) * 0.003, (e.clientY - previous.y) * 0.003)
      previous = { x: e.clientX, y: e.clientY }
    }
  })
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (document.pointerLockElement) document.exitPointerLock()
      exploring(false)
    }
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) keys.add(e.code)
    if (e.code === 'Enter' && e.target === canvas) capture()
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  function releasePad() {
    move = null
    stick.x = stick.y = 0
    thumb.style.transform = ''
  }
  const clear = () => {
    keys.clear()
    look = null
    releasePad()
    if (freeMouse) exploring(false)
  }
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', clear)
  function steer(e) {
    if (e.pointerId !== move) return
    const r = pad.getBoundingClientRect()
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2
    const length = Math.hypot(dx, dy)
    const radius = r.width * 0.32
    const scale = length < 3 ? 0 : 1 / Math.max(radius, length)
    if (scale) root.classList.add('steered')
    stick.x = dx * scale
    stick.y = dy * scale
    thumb.style.transform = 'translate(' + stick.x * radius + 'px,' + stick.y * radius + 'px)'
  }
  pad.addEventListener('pointerdown', (e) => {
    if (move !== null) return
    move = e.pointerId
    pad.setPointerCapture(move)
    steer(e)
  })
  pad.addEventListener('pointermove', steer)
  pad.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === move) releasePad()
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') {
      touch(false)
      return
    }
    touch(true)
    if (look) return
    look = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(look.id)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== look?.id) return
    const sensitivity = 2.7 / Math.max(500, innerWidth)
    rotate((e.clientX - look.x) * sensitivity, (e.clientY - look.y) * sensitivity)
    look.x = e.clientX
    look.y = e.clientY
    root.classList.add('touched')
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === look?.id) look = null
  })
  return { keys, stick }
}
