export function scanPaths(mobile) {
  const dir = mobile ? './mobile/' : './scene/'
  const layers = (prefix) => Array.from({ length: 7 }, (_, i) => dir + prefix + i + '.webp')
  return [
    ...layers('c'),
    ...layers('n'),
    './scene/env.webp',
    './scene/probe0.webp',
    './scene/probe1.webp',
    './scene/tower.webp',
  ]
}

export function splitScans(blob, mobile, sizes) {
  let offset = 0
  const maps = scanPaths(mobile).map((name) => {
    const start = offset
    offset += sizes[name]
    return blob.slice(start, offset, 'image/webp')
  })
  if (offset !== blob.size) throw Error('Incomplete material pack')
  return { images: maps.slice(0, 14), reflection: maps.slice(14, 17), tower: maps[17] }
}

// Rebuild bytes directly in their final buffer. In particular, avoid holding
// two expanded copies of the radiance volume or a full texture on the phone.
export async function unpack(blob, length, stride) {
  const reader = blob.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const data = new Uint8Array(length)
  let lane = 0,
    offset = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    let cursor = 0
    while (cursor < value.length) {
      if (lane === stride) throw Error('Oversize payload')
      const end = Math.min(value.length, cursor + Math.ceil((length - offset) / stride))
      while (cursor < end) {
        data[offset] = value[cursor++]
        offset += stride
      }
      if (offset >= length) offset = ++lane
    }
  }
  if (lane !== stride) throw Error('Incomplete payload')
  return data
}

export async function unpackField(blob) {
  const field = await unpack(blob, 216 * 216 * 72 * 4, 4)
  for (let i = 0; i < field.length; i += 4) {
    field[i] += field[i + 1]
    field[i + 2] += field[i + 1]
  }
  return field
}
