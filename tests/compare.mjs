// Compare unmodified browser frames. All statistics use the same 2:1 display
// grid. Mean SSIM over 8 x 8 tiles is a framing diagnostic, not a realism score.
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'
const [dir, prior, up, side] = process.argv.slice(2)
const width = 768,
  height = 384
const read = (p) =>
  sharp(p).resize(width, height, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer()
const lum = (p, i) => p[3 * i] * 0.2126 + p[3 * i + 1] * 0.7152 + p[3 * i + 2] * 0.0722
const raw = { width, height, channels: 3 }
const images = []
const stats = {}
for (const [row, n, ref] of [
  [0, 13, up],
  [1, 14, side],
]) {
  const [a, b, c] = await Promise.all([ref, prior + '/' + n + '.jpg', dir + '/' + n + '.jpg'].map(read))
  const heat = Buffer.alloc(a.length)
  function compare(p) {
    let ssim = 0,
      mae = 0,
      l = 0,
      blocks = 0
    for (let y = 0; y < height; y += 8)
      for (let x = 0; x < width; x += 8) {
        let u = 0,
          v = 0,
          uu = 0,
          vv = 0,
          uv = 0
        for (let k = 0; k < 64; k++) {
          const i = (y + (k >> 3)) * width + x + (k % 8)
          const f = lum(a, i),
            g = lum(p, i)
          u += f / 64
          v += g / 64
          uu += (f * f) / 64
          vv += (g * g) / 64
          uv += (f * g) / 64
          l += g
          const d = Math.abs(f - g)
          mae += d
          heat[i * 3] = Math.min(255, d * 5)
          heat[i * 3 + 1] = Math.min(255, d * 1.6)
          heat[i * 3 + 2] = Math.min(255, Math.max(0, d - 72) * 1.75) + Math.max(0, 34 - d * 1.3)
        }
        ssim +=
          ((2 * u * v + 6.5025) * (2 * (uv - u * v) + 58.5225)) /
          ((u * u + v * v + 6.5025) * (uu - u * u + vv - v * v + 58.5225))
        blocks++
      }
    return {
      ssim: +(ssim / blocks).toFixed(4),
      meanY: +(l / (width * height)).toFixed(2),
      mae: +(mae / (width * height)).toFixed(2),
    }
  }
  stats[n] = { reference: compare(a), previous: compare(b), current: compare(c) }
  for (const [j, img] of [a, b, c, heat].entries())
    images.push({ input: img, raw, left: j * width, top: row * height })
  await sharp(heat, { raw })
    .png()
    .toFile(dir + '/error-' + n + '.png')
}
writeFileSync(dir + '/scores.json', JSON.stringify(stats, null, 2))
console.log(stats)
await sharp({ create: { width: 4 * width, height: height * 2, channels: 3, background: '#151515' } })
  .composite(images)
  .jpeg({ quality: 95 })
  .toFile(dir + '/changes.jpg')
