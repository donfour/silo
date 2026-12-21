// Keep the original city and its existing camera links independent of the Ultra download.
const query = new URLSearchParams(location.search)
const walk = ['walk', 'view', 'quality', 'splat', 'qa'].some((name) => query.has(name))
const panel = document.getElementById('ultra')
if (
  walk &&
  !query.has('ultra') &&
  !query.has('extreme') &&
  !query.has('photo') &&
  !query.has('cinematic')
) {
  panel.remove()
  document.title = 'Deepwell — Underground City'
  import('./main.ts')
} else {
  document.body.style.background = '#090d0d'
  panel.hidden = false
  import('./ultra/load.js')
    .then(({ load }) => load())
    .catch((error) => {
      window.failed = String(error)
      document.getElementById('message').textContent = 'Ultra could not load. ' + error.message
      document.getElementById('fallback').hidden = false
      console.error(error)
    })
}
