// Package the existing render inputs without resampling or re-encoding pixels.
// Rebuild the small, ignored delivery directory before Vite enumerates assets.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'
import { scanPaths } from '../../src/ultra/delivery.js'

function planes(source, stride) {
  const out = Buffer.allocUnsafe(source.length)
  let offset = 0
  for (let lane = 0; lane < stride; lane++) {
    for (let i = lane; i < source.length; i += stride) out[offset++] = source[i]
  }
  return gzipSync(out)
}

export function packageAssets(root) {
  const dest = join(root, 'delivery')
  mkdirSync(dest, { recursive: true })
  const read = (path) => readFileSync(join(root, path))
  const save = (path, data) => writeFileSync(join(dest, path), data)
  // One transfer for the small WebPs. Slice them on the client so that each
  // remains a separate bitmap with the original decoder and color settings.
  for (const mobile of [false, true]) {
    save(mobile ? 'phone.bin' : 'desktop.bin', Buffer.concat(scanPaths(mobile).map(read)))
  }
  for (const prefix of ['ultra', 'normal']) {
    for (let i = 0; i < 4; i++) {
      const name = prefix + i + '.ktx'
      save(name + '.gz', planes(read('mobile/' + name), 16))
    }
  }
  save('grade.gz', planes(read('scene/grade.rgb'), 3))
  // R-G and B-G in modular byte arithmetic compress better than absolute
  // radiance. Leave green and the distance channel untouched.
  const field = gunzipSync(read('extreme/field.bin'))
  for (let i = 0; i < field.length; i += 4) {
    field[i] -= field[i + 1]
    field[i + 2] -= field[i + 1]
  }
  save('field.gz', planes(field, 4))
}
