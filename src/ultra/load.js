import './style.css'
import meta from './scene/compact.json'
import { start } from './renderer.js'

// Vite fingerprints the files and resolves them relative to this module under /silo/.
const urls = import.meta.glob('./scene/*.{bin,rgb,webp}', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})
export async function load() {
  const message = document.getElementById('message')
  if (
    !document.querySelector('canvas').getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    })
  )
    throw new Error('WebGL2 is unavailable.')
  const entries = Object.entries(urls)
  const data = {}
  let complete = 0
  await Promise.all(
    entries.map(async ([name, url]) => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(name + ' returned HTTP ' + response.status)
      data[name.slice('./scene/'.length)] = new Uint8Array(await response.arrayBuffer())
      message.textContent = 'Loading Deepwell Ultra · ' + ++complete + ' / ' + entries.length
    }),
  )
  const series = (prefix, count) => Array.from({ length: count }, (_, i) => data[prefix + i + '.webp'])
  const probe = data['env.webp']
  message.textContent = 'Decoding textures and lightmaps…'
  return start({
    meta,
    file: data['compact.bin'],
    images: [...series('c', 7), ...series('n', 7)],
    gi: data['bounce.webp'],
    core: data['core.webp'],
    probe,
    hd: series('hd', 4),
    lut: data['grade.rgb'],
    ultra: series('ultra', 4),
    nrm: series('normal', 4),
    reflection: [probe, ...series('probe', 2)],
    light: data['full2048.webp'],
    tower: data['tower.webp'],
  })
}
