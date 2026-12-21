import './style.css'
import meta from './scene/compact.json'
import { start } from './renderer.js'
import { mobileProfile } from './mobile.js'

// Vite fingerprints URL strings only. Fetch the selected resources below.
const urls = import.meta.glob(['./scene/*.{bin,rgb,webp}', './mobile/*.{ktx,webp}'], {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})

export async function load() {
  const message = document.getElementById('message')
  const gl = document.querySelector('canvas').getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!gl) throw new Error('WebGL2 is unavailable.')
  const query = new URLSearchParams(location.search)
  const mobile = mobileProfile(query, navigator)
  if (mobile) {
    gl.canvas.addEventListener(
      'webglcontextlost',
      () => {
        // Keep this outside the controls so the benchmark cleanup and
        // startup error handlers cannot hide the manual recovery link.
        const notice = document.createElement('p')
        notice.id = 'graphicsLost'
        notice.setAttribute('role', 'alert')
        document.getElementById('ultra').append(notice)
        const url = new URL(location.href)
        url.searchParams.set('safe', '1')
        const retry = document.createElement('a')
        retry.href = url.href
        retry.textContent = 'Reopen with lower memory use'
        notice.append('Graphics context lost. ', retry)
        document.querySelector('#timing').hidden = true
        document.querySelector('main').hidden = true
        document.querySelector('#eye').hidden = true
      },
      { once: true },
    )
  }
  const astc =
    mobile && query.get('mobile') !== 'webp' && gl.getExtension('WEBGL_compressed_texture_astc')
  const data = {}
  async function read(name) {
    const response = await fetch(urls[name])
    if (!response.ok) throw Error(name + ' returned HTTP ' + response.status)
    return new Uint8Array(await response.arrayBuffer())
  }
  // Desktop retains parallel download and its existing texture sets. Phones
  // fetch a layer only when it can be uploaded and its input bytes released.
  const entries = Object.keys(urls).filter(
    (name) => name.startsWith('./scene/') && (!mobile || /\.(bin|rgb)$/.test(name)),
  )
  let complete = 0
  await Promise.all(
    entries.map(async (name) => {
      data[name.slice('./scene/'.length)] = await read(name)
      message.textContent = 'Loading Deepwell · ' + ++complete + ' / ' + entries.length
    }),
  )
  const image = (key, scaled = false) =>
    mobile ? () => read((scaled ? './mobile/' : './scene/') + key + '.webp') : data[key + '.webp']
  const series = (prefix, count) => Array.from({ length: count }, (_, i) => image(prefix + i, true))
  const probe = image('env')
  message.textContent = 'Decoding textures and lightmaps…'
  const payload = {
    meta,
    mobile,
    astc,
    compressed: (prefix, i) => read('./mobile/' + prefix + i + '.ktx'),
    file: data['compact.bin'],
    images: [...series('c', 7), ...series('n', 7)],
    gi: image('bounce'),
    core: image('core'),
    probe,
    hd: mobile ? [] : series('hd', 4),
    lut: data['grade.rgb'],
    ultra: series('ultra', 4),
    nrm: series('normal', 4),
    reflection: [probe, image('probe0'), image('probe1')],
    light: image('full2048'),
    tower: image('tower'),
  }
  for (const key of Object.keys(data)) delete data[key]
  return start(payload)
}
