export function appleMobile(nav) {
  return (
    /iPhone|iPod|iPad/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
  )
}

// Keep desktop and phone resources independent. In particular a touchscreen
// laptop or a narrow desktop window must still get the original materials.
export function mobileProfile(query, nav) {
  if (query.get('mobile') === '0') return false
  return query.has('mobile') || query.has('safe') || /Android/.test(nav.userAgent) || appleMobile(nav)
}

// The packer emits little-endian KTX1, one ASTC 4x4 face per layer. Validate
// every mip before issuing any GL commands. Even a 1x1 mip takes a full block.
export function astcLevels(data, size) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const u32 = (offset) => view.getUint32(offset, true)
  const levels = Math.log2(size) + 1
  if (
    u32(0) !== 0x58544bab ||
    u32(4) !== 0xbb313120 ||
    u32(8) !== 0x0a1a0a0d ||
    u32(12) !== 0x04030201 ||
    u32(16) !== 0 ||
    u32(24) !== 0 ||
    u32(28) !== 0x93b0 ||
    u32(36) !== size ||
    u32(40) !== size ||
    u32(44) !== 0 ||
    u32(48) !== 0 ||
    u32(52) !== 1 ||
    u32(56) !== levels
  )
    throw Error('Invalid mobile texture')
  const images = []
  let cursor = 64 + u32(60)
  for (let l = 0; l < levels; l++) {
    const n = size >> l
    const bytes = 16 * Math.ceil(n / 4) ** 2
    if (u32(cursor) !== bytes || cursor + 4 + bytes > data.length) throw Error('Invalid mobile mip')
    cursor += 4
    images.push(data.subarray(cursor, cursor + bytes))
    cursor += bytes
  }
  return images
}

export async function materialArray(gl, extension, source, size, configure) {
  const t = gl.TEXTURE_2D_ARRAY
  const format = extension.COMPRESSED_RGBA_ASTC_4x4_KHR
  const texture = gl.createTexture()
  let bytes = 0
  function check() {
    if (gl.getError() !== gl.NO_ERROR || gl.isContextLost()) throw Error('ASTC array upload failed')
  }
  try {
    gl.bindTexture(t, texture)
    gl.texStorage3D(t, Math.log2(size) + 1, format, size, size, 4)
    configure()
    check()
    for (let layer = 0; layer < 4; layer++) {
      const images = astcLevels(await source(layer), size)
      for (const [level, data] of images.entries()) {
        const n = size >> level
        gl.compressedTexSubImage3D(t, level, 0, 0, layer, n, n, 1, format, data)
        bytes += data.byteLength
      }
      check()
    }
    return bytes
  } catch (e) {
    gl.deleteTexture(texture)
    throw e
  }
}

// WebKit can terminate the page without firing a context loss event.
// Preserve the short progress report in this tab and, for ten minutes,
// independently of the tab. Storage may be denied in private browsing.
export function benchmarkMarker(view) {
  const key = 'deepwell:mobile:benchmark:v1'
  for (const name of ['sessionStorage', 'localStorage']) {
    try {
      const storage = window[name]
      if (view === undefined) {
        const state = JSON.parse(storage.getItem(key))
        if (typeof state?.view === 'string' && Date.now() - state.time < 10 * 60 * 1000)
          return state.view
        if (state) storage.removeItem(key)
      } else if (view === null) storage.removeItem(key)
      else storage.setItem(key, JSON.stringify({ view, time: Date.now() }))
    } catch {
      // Try the other store if the browser denied this one.
    }
  }
  return null
}
