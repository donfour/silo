import meta from './scene/compact.json'
import { start } from './renderer.js'
import { mobileProfile } from './mobile.js'
import { transfers } from './transfers.js'

const urls = import.meta.glob(
  [
    './scene/*.{bin,rgb,webp}',
    '!./scene/full2048.webp',
    './mobile/*.{ktx,webp,bin}',
    './extreme/{field.bin,relief.webp}',
    './photo/returns.bin',
    './cinematic/{light.webp,joinery.bin}',
  ],
  { eager: true, query: '?url&no-inline', import: 'default' },
)

export async function load(gl, report) {
  const mobile = mobileProfile(navigator)
  const astc = mobile && gl.getExtension('WEBGL_compressed_texture_astc')
  const { asset, ready } = transfers(urls, __ASSET_BYTES__, report)
  const file = asset('./scene/compact.bin')
  const lut = asset('./scene/grade.rgb')
  const lighting = {
    field: asset('./extreme/field.bin', 'blob'),
    relief: asset(mobile ? './mobile/height.bin' : './extreme/relief.webp', 'blob'),
    returns: asset('./photo/returns.bin', 'blob'),
    light: asset('./cinematic/light.webp', 'blob'),
    joinery: asset('./cinematic/joinery.bin', 'blob'),
  }

  // Desktop fetches in parallel. Phones request one layer at a time at
  // upload, with an optional ASTC representation of the larger textures.
  const compressed = {}
  function image(key, scaled = false) {
    const webp = (mobile && scaled ? './mobile/' : './scene/') + key + '.webp'
    if (astc && /^(ultra|normal)/.test(key)) {
      const read = asset('./mobile/' + key + '.ktx')
      compressed[key] = read
      return () => read(webp)
    }
    return asset(webp)
  }
  const series = (prefix, count) => Array.from({ length: count }, (_, i) => image(prefix + i, true))
  const textures = {
    images: [...series('c', 7), ...series('n', 7)],
    ultra: series('ultra', 4),
    nrm: series('normal', 4),
    reflection: [image('env'), image('probe0'), image('probe1')],
    tower: [image('tower')],
  }
  const [geometry, grade] = await Promise.all([
    file(),
    lut(),
    ...(!mobile
      ? Object.entries(textures).map(async ([key, reads]) => {
          textures[key] = await Promise.all(reads.map((read) => read()))
        })
      : []),
  ])
  return start({
    gl,
    meta,
    mobile,
    astc,
    ready,
    lighting,
    compressed: (prefix, i) => compressed[prefix + i](),
    file: geometry,
    lut: grade,
    ...textures,
    tower: textures.tower[0],
  })
}
