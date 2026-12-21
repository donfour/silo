export function controls(canvas, rotate, mobile) {
  const root = document.body
  const enter = document.querySelector('#enter')
  const status = document.querySelector('#lock-status')
  const pad = document.querySelector('#stick')
  const thumb = pad.querySelector('i')
  const keys = new Set()
  const stick = { x: 0, y: 0 }
  let look = null,
    move = null,
    mode = 'idle'
  const touch = (on) => root.classList.toggle('touch', on)
  touch(mobile || matchMedia('(pointer:coarse)').matches)

  // Only the browser can confine the mouse. Stay on the guide until the
  // canvas actually owns pointer lock, including while a prompt is open.
  const locked = () => document.pointerLockElement === canvas
  function setMode(next, message = '') {
    mode = next
    const active = mode === 'locked'
    root.classList.toggle('exploring', active)
    document.querySelector('main').inert = active
    status.textContent = message
    if (!active) keys.clear()
  }
  function denied() {
    // Some engines both reject the promise and fire pointerlockerror.
    if (mode !== 'pending' || locked()) return
    const restricted = !canvas.requestPointerLock || window.top !== window
    setMode(
      'idle',
      restricted
        ? 'Mouse lock unavailable here. Open Silo in a desktop browser tab.'
        : 'Mouse lock blocked. Allow mouse capture in your browser and click to retry.',
    )
  }
  function capture() {
    if (mode !== 'idle' || document.pointerLockElement) return
    touch(false)
    canvas.focus({ preventScroll: true })
    setMode('pending')
    if (!canvas.requestPointerLock) return denied()
    try {
      // Safari can return void. Use pointerlockchange as the source of truth.
      canvas.requestPointerLock()?.catch(denied)
    } catch {
      denied()
    }
  }
  enter.onclick = capture
  canvas.addEventListener('click', (e) => {
    if (e.pointerType !== 'touch' && !root.classList.contains('touch')) capture()
  })
  document.addEventListener('pointerlockerror', denied)
  document.addEventListener('pointerlockchange', () => {
    if (locked()) {
      // Esc or switching away may have cancelled a pending request.
      if (mode === 'idle' || document.hidden) document.exitPointerLock()
      else setMode('locked')
    } else if (mode === 'locked') setMode('idle')
  })
  document.addEventListener('mousemove', (e) => {
    if (mode === 'locked' && locked()) rotate(e.movementX * 0.003, e.movementY * 0.003)
  })
  canvas.addEventListener('contextmenu', (e) => {
    if (locked()) e.preventDefault()
  })
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (locked()) document.exitPointerLock()
      setMode('idle')
      return
    }
    if (e.altKey || e.metaKey || e.ctrlKey) return
    if (e.code === 'Enter' && e.target === canvas && !e.repeat) capture()
    if (mode !== 'locked' || !locked()) return
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(e.code)) keys.add(e.code)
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
    // A permission prompt can temporarily take focus. Cancel only if
    // the page actually goes into the background while awaiting a grant.
    if (document.hidden && mode === 'pending') setMode('idle')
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
