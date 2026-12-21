// The architectural modules have a left-handed survey basis here. Restore
// the chiral details (raised lettering) about each sign's own centreline.
export function typeOnBoard(vertices, yaw = 0) {
  const v = new Int16Array(vertices.buffer, vertices.byteOffset, vertices.length / 2)
  const n = new Int8Array(vertices.buffer, vertices.byteOffset, vertices.length)
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  for (let i = 0; i < v.length; i += 10) {
    const center = Math.sign(v[i] * c + v[i + 1] * s) * 1.01 * 1300
    const d = 2 * (center + v[i] * s - v[i + 1] * c)
    v[i] = Math.round(v[i] - s * d)
    v[i + 1] = Math.round(v[i + 1] + c * d)
    const j = 2 * i + 8,
      k = 2 * (n[j] * s - n[j + 1] * c)
    n[j] = Math.round(n[j] - s * k)
    n[j + 1] = Math.round(n[j + 1] + c * k)
  }
}
export async function parts(packed) {
  const { default: url } = await import('./joinery.bin?url')
  const response = await fetch(url)
  if (!response.ok) throw Error('Missing cinematic details')
  const raw = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  const result = []
  let offset = 0
  while (offset < raw.byteLength) {
    const [size, count] = new Uint32Array(raw, offset, 2)
    offset += 8
    const data = new Uint8Array(raw, offset, size)
    const ix = new Uint32Array(raw, offset + size, count)
    const bounds =
      result.length > 5
        ? [15.11, -0.65, -0.69, 17.76, 0.65, 5.1]
        : result.length > 2
          ? [16.61, 0.49, 0.82, 17.25, 1.21, 5.01]
          : result.length === 0
            ? [-2, -0.16, -0.08, 8.05, 8.05, 5.1]
            : [7.52, -1.83, -0.84, 17.52, 1.83, 1.26]
    result.push({ lod: [packed(data, ix, [[0, count, ...bounds]])] })
    offset += size + count * 4
  }
  return result
}

// Step the narrower maintenance trunks back towards the gallery. Shorten
// only their tie beams so the inside edge remains embedded in the shaft.
export function setBack(bytes) {
  const v = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
  for (let i = 0; i < v.length; i += 10) {
    const x = v[i] / 1300,
      y = v[i + 1] / 1300
    const theta = ((Math.atan2(y, x) < Math.PI / 6 ? 22.6 : 37.4) * Math.PI) / 180
    const c = Math.cos(theta),
      s = Math.sin(theta)
    const u = x * c + y * s
    const shift = 1.72
    const dx = v[i + 3] === 1 ? shift * Math.min(1, Math.max(0, (17.72 - u) / 3.1)) : shift
    v[i] += Math.round(1300 * c * dx)
    v[i + 1] += Math.round(1300 * s * dx)
  }
}

// Integer operations below 2^24 stay exact in the shader as well. Use the
// same circuit output for the air integral, local spill and lamp housing.
export function circuitOutput(spindle, floor) {
  const q = (spindle * 31 + (floor + 101) * 59) % 127
  const load = ((q * q + q * 17 + 11) % 113) / 113
  return load < 0.083 ? 0.145 : 0.46 + 1.02 * load
}
