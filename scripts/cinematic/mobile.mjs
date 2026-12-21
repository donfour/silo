// Offline mobile texture pack. No transcoder, WASM heap, or 4K decode on the phone.
import sharp from 'sharp'
import { path as encoder } from 'basisu'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../../', import.meta.url))
const source = root + 'src/ultra/scene/'
const dest = root + 'src/ultra/mobile/'
await mkdir(root + '.local/', { recursive: true })
await mkdir(dest, { recursive: true })
const cwd = await mkdtemp(root + '.local/astc-')
function compress(...args) {
  execFileSync(encoder, args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] })
}
try {
  for (const prefix of ['ultra', 'normal']) {
    const size = prefix === 'ultra' ? 2048 : 1024
    for (let i = 0; i < 4; i++) {
      const key = prefix + i
      const resized = sharp(source + key + '.webp').resize(size, size)
      await resized
        .clone()
        .png()
        .toFile(cwd + '/' + key + '.png')
      // Same source and resolution when a driver lacks ASTC array support.
      await resized.webp({ quality: 93, effort: 5, smartSubsample: true }).toFile(dest + key + '.webp')
      compress(
        '-file',
        key + '.png',
        '-uastc',
        '-uastc_level',
        '2',
        '-mipmap',
        '-linear',
        '-mip_linear',
        '-max_threads',
        '4',
        '-output_file',
        key + '.basis',
      )
      compress('-unpack', '-file', key + '.basis', '-format_only', '10', '-ktx_only')
      const packed = await readFile(cwd + '/' + key + '_transcoded_ASTC_RGBA_0000.ktx')
      assert.equal(packed.readUInt32LE(28), 0x93b0)
      assert.equal(packed.readUInt32LE(36), size)
      assert.equal(packed.readUInt32LE(56), Math.log2(size) + 1)
      await writeFile(dest + key + '.ktx', packed)
      console.log(key, packed.length)
    }
  }
  for (const prefix of ['c', 'n']) {
    for (let i = 0; i < 7; i++) {
      const key = prefix + i + '.webp'
      await sharp(source + key)
        .resize(512, 512)
        .webp({ quality: 93, effort: 5, smartSubsample: true })
        .toFile(dest + key)
    }
  }
  // The height shader only reads red. Preserve that byte for all four layers.
  const height = await sharp(source + '../extreme/relief.webp')
    .extractChannel(0)
    .raw()
    .toBuffer()
  assert.equal(height.length, 4 * 1024 * 1024)
  await writeFile(dest + 'height.bin', gzipSync(height, { level: 9 }))
} finally {
  await rm(cwd, { recursive: true, force: true })
}
