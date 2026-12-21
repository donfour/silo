// Decode the same three indexed modules that are used by the browser.
import { MeshoptDecoder } from 'meshoptimizer/decoder'
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('../../src/ultra/scene/', import.meta.url)
const binary = readFileSync(new URL('compact.bin', root))
const { batches } = JSON.parse(readFileSync(new URL('compact.json', root)))
await MeshoptDecoder.ready
const output = []
function add({ count, encoded: [start, bytes] }, stride, type) {
  const data = Buffer.alloc(count * stride)
  MeshoptDecoder.decodeGltfBuffer(data, count, stride, binary.subarray(start, start + bytes), type)
  output.push(Buffer.from(new Uint32Array([count]).buffer), data)
}
for (const batch of batches.slice(0, 3)) {
  add(batch, 20, 'ATTRIBUTES')
  add(batch.lod.at(-1), 4, 'TRIANGLES')
}
writeFileSync(process.argv[2], Buffer.concat(output))
