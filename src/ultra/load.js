import meta from './scene/compact.json'
import { start } from './renderer.js'
import { mobileProfile } from './mobile.js'
import { ahead, prefetch, transfers } from './transfers.js'
import { splitScans, unpack } from './delivery.js'

const urls = import.meta.glob(
  [
    './scene/compact.bin',
    './{mobile,scene}/{ultra,normal}*.webp',
    './delivery/*.{gz,bin}',
    './mobile/height.bin',
    './extreme/relief.webp',
    './photo/returns.bin',
    './cinematic/{light.webp,joinery.bin}',
  ],
  { eager: true, query: '?url&no-inline', import: 'default' },
)

// Start the mesh before synchronous WebGL initialization. Use one XHR for
// progress and data. WebKit can fetch an HTML preload a second time for XHR.
export function beginLoad(report) {
  const batch = transfers(urls, __ASSET_BYTES__, report)
  const geometry = ahead(batch.asset('./scene/compact.bin'))
  return (gl) => load(gl, geometry, batch)
}

// Register the remaining weights synchronously before progress events run.
function load(gl, geometry, { asset, ready }) {
  const mobile = mobileProfile(navigator)
  const astc = mobile && gl.getExtension('WEBGL_compressed_texture_astc')
  const sizes = __ASSET_BYTES__
  const lut = asset('./delivery/grade.gz', 'blob')
  const scans = asset(mobile ? './delivery/phone.bin' : './delivery/desktop.bin', 'blob')
  const lighting = {
    field: asset('./delivery/field.gz', 'blob'),
    relief: asset(mobile ? './mobile/height.bin' : './extreme/relief.webp', 'blob'),
    returns: asset('./photo/returns.bin', 'blob'),
    light: asset('./cinematic/light.webp', 'blob'),
    joinery: asset('./cinematic/joinery.bin', 'blob'),
  }
  // Keep a single progress slot for each layer, including a WebP retry
  // if a driver advertises ASTC but rejects a texture array.
  const layers = Array.from({ length: 8 }, (_, i) => {
    const name = (i < 4 ? 'ultra' : 'normal') + (i % 4)
    const webp = (mobile ? './mobile/' : './scene/') + name + '.webp'
    const read = asset(astc ? './delivery/' + name + '.ktx.gz' : webp, 'blob')
    return { read, fallback: () => read(webp), size: sizes['./mobile/' + name + '.ktx'] }
  })
  const depth = mobile ? 2 : 5
  let next
  return start({
    gl,
    meta,
    mobile,
    astc,
    ready,
    lighting,
    async base() {
      // Give the mesh and small maps a head start. Queue larger layers
      // while the browser decodes the scans, in their GPU upload order.
      const [pack, grade] = await Promise.all([
        scans(),
        lut().then((blob) => unpack(blob, sizes['./scene/grade.rgb'], 3)),
      ])
      next = prefetch(
        layers.map((layer) => layer.read),
        depth,
      )
      return { lut: grade, ...splitScans(pack, mobile, sizes) }
    },
    async file() {
      const mesh = await geometry()
      // Start the remaining encoded transfers during mesh decoding.
      for (const name of Object.keys(lighting)) lighting[name] = ahead(lighting[name])
      return mesh
    },
    materials: {
      async compressed(index) {
        return unpack(await next(), layers[index].size, 16)
      },
      fallback(index) {
        next = prefetch(
          layers.slice(index).map((layer) => layer.fallback),
          depth,
        )
      },
      webp: () => next(),
    },
  })
}
