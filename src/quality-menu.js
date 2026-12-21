// Open the menu without moving the camera. The transparent dismiss button
// consumes outside taps so closing the menu never captures the mouse.
export function qualityMenu(select) {
  const toggle = document.querySelector('#settings')
  const menu = document.querySelector('#quality')
  const dismiss = document.querySelector('#dismiss')
  const options = [...menu.querySelectorAll('button')]

  function show(open, restoreFocus = true) {
    toggle.setAttribute('aria-expanded', String(open))
    menu.hidden = dismiss.hidden = !open
    if (!open && restoreFocus) toggle.focus({ preventScroll: true })
  }
  function choose(name) {
    select(name)
    for (const b of options) b.setAttribute('aria-pressed', String(b.dataset.quality === name))
  }
  toggle.onclick = () => show(menu.hidden)
  dismiss.onclick = () => show(false)
  for (const button of options)
    button.onclick = () => {
      choose(button.dataset.quality)
      show(false)
    }
  document.addEventListener('keydown', (event) => {
    if (!menu.hidden && event.key === 'Escape') show(false)
  })
  document.addEventListener('focusin', (event) => {
    if (
      !menu.hidden &&
      !menu.contains(event.target) &&
      event.target !== toggle &&
      event.target !== dismiss
    ) {
      show(false, false)
    }
  })
  return choose
}
