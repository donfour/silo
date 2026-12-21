import meta from './scene/compact.json'
import { start } from './renderer.js'
import { mobileProfile } from './mobile.js'

const urls = import.meta.glob(
  ['./scene/*.{bin,rgb,webp}', '!./scene/full2048.webp', './mobile/*.{ktx,webp}'],
  { eager: true, query: '?url&no-inline', import: 'default' },
)

export async function load(gl, status) {
  const mobile = mobileProfile(navigator)
  const astc = mobile && gl.getExtension('WEBGL_compressed_texture_astc')
  const data = {}
  async function read(name) {
    if (!urls[name]) throw Error('Missing material ' + name)
    const response = await fetch(urls[name])
    if (!response.ok) throw Error(name + ' returned HTTP ' + response.status)
    return new Uint8Array(await response.arrayBuffer())
  }
  // Fetch the desktop maps in parallel. Phones stream one layer at a time
  // to avoid allocating several full-size decoded images simultaneously.
  const entries = Object.keys(urls).filter(
    (name) => name.startsWith('./scene/') && (!mobile || /\.(bin|rgb)$/.test(name)),
  )
  let complete = 0
  await Promise.all(
    entries.map(async (name) => {
      data[name.slice('./scene/'.length)] = await read(name)
      status('Loading materials', ++complete / entries.length)
    }),
  )
  const image = (key, scaled = false) =>
    mobile ? () => read((scaled ? './mobile/' : './scene/') + key + '.webp') : data[key + '.webp']
  const series = (prefix, count) => Array.from({ length: count }, (_, i) => image(prefix + i, true))
  status('Lighting the stairwell')
  const payload = {
    gl,
    meta,
    mobile,
    astc,
    compressed: (prefix, i) => read('./mobile/' + prefix + i + '.ktx'),
    file: data['compact.bin'],
    lut: data['grade.rgb'],
    images: [...series('c', 7), ...series('n', 7)],
    ultra: series('ultra', 4),
    nrm: series('normal', 4),
    reflection: [image('env'), image('probe0'), image('probe1')],
    tower: image('tower'),
  }
  for (const key of Object.keys(data)) delete data[key]
  return start(payload)
}
