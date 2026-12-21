export function controls(canvas, rotate, mobile) {
  const root = document.body
  const enter = document.querySelector('#enter')
  const pad = document.querySelector('#stick')
  const thumb = pad.querySelector('i')
  const keys = new Set()
  const stick = { x: 0, y: 0 }
  let look = null,
    move = null,
    mode = 'idle',
    previous = null
  const edge = { x: 0, y: 0 }
  const touch = (on) => root.classList.toggle('touch', on)
  touch(mobile || matchMedia('(pointer:coarse)').matches)
  function setMode(next) {
    mode = next
    const active = mode !== 'idle'
    root.classList.toggle('exploring', active)
    document.querySelector('main').inert = active
    previous = null
    edge.x = edge.y = 0
    if (!active) keys.clear()
  }
  function fallback() {
    // A rejected Promise and a pointerlockerror can both arrive for one
    // request. Neither should re-enter Explore after Esc or a tab switch.
    if (mode === 'pending' && !document.hidden && document.pointerLockElement !== canvas) setMode('free')
  }
  function capture() {
    if (mode === 'pending' || document.pointerLockElement) return
    touch(false)
    canvas.focus({ preventScroll: true })
    setMode('pending')
    if (!canvas.requestPointerLock) return fallback()
    try {
      // Keep this call synchronous with the user gesture. Safari can return
      // void while newer implementations return a Promise.
      canvas.requestPointerLock()?.catch(fallback)
    } catch {
      fallback()
    }
  }
  enter.onclick = capture
  canvas.addEventListener('click', (e) => {
    if (e.pointerType === 'touch' || root.classList.contains('touch')) return
    // A click can regain native capture after a browser's post-Esc cooldown.
    capture()
  })
  document.addEventListener('pointerlockerror', fallback)
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (mode === 'idle') document.exitPointerLock()
      else setMode('locked')
    } else if (mode === 'locked') setMode('idle')
  })

  // Restricted webviews can deny pointer lock. Ramp up a continuous turn
  // over the last 32 pixels so reaching an edge never clips mouse look.
  function edgeSpeed(position, size) {
    return (
      Math.max(-1, Math.min(0, position / 32 - 1)) + Math.min(1, Math.max(0, (position - size) / 32 + 1))
    )
  }
  function trackEdge(e) {
    edge.x = edgeSpeed(e.clientX, innerWidth)
    edge.y = edgeSpeed(e.clientY, innerHeight)
  }
  function updateLook(dt) {
    if (mode === 'free' && (edge.x || edge.y)) rotate(edge.x * 1.5 * dt, edge.y * 1.5 * dt)
  }
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) rotate(e.movementX * 0.003, e.movementY * 0.003)
    else if (mode === 'free') {
      if (previous) rotate((e.clientX - previous.x) * 0.003, (e.clientY - previous.y) * 0.003)
      previous = { x: e.clientX, y: e.clientY }
      trackEdge(e)
    }
  })
  document.documentElement.addEventListener('mouseleave', (e) => {
    if (mode !== 'free') return
    trackEdge(e)
    // Re-entering the window at a different point must not snap the camera.
    previous = null
  })
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (document.pointerLockElement) document.exitPointerLock()
      setMode('idle')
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
    if (mode !== 'locked') setMode('idle')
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
  return { keys, stick, updateLook }
}
