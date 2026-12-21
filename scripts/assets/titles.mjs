// Bake the title study's dust helix once. Coordinates use the short edge of
// the viewport as a unit, so the same treads work in portrait and landscape.
import sharp from 'sharp'

let seed = 42
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const gaussian = () => random() + random() + random() + random() - 2
const { sin, cos, min, max } = Math

function layer(width, height) {
  const pixels = Buffer.alloc(width * height * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 75
    pixels[i + 1] = 46
    pixels[i + 2] = 6
  }
  function deposit(x, y, size, opacity, soft = false) {
    for (let j = max(0, Math.floor(y)); j < min(height, y + size); j++) {
      for (let i = max(0, Math.floor(x)); i < min(width, x + size); i++) {
        const covered = (min(i + 1, x + size) - max(x, i)) * (min(j + 1, y + size) - max(y, j))
        const d = soft ? Math.hypot((i + 0.5 - x) / size - 0.5, (j + 0.5 - y) / size - 0.5) * 2 : 0
        const k = 4 * (j * width + i) + 3
        pixels[k] += Math.round((255 - pixels[k]) * covered * opacity * max(0, 1 - d))
      }
    }
  }
  const save = (name) =>
    sharp(pixels, { raw: { width, height, channels: 4 } })
      .webp({ lossless: true, effort: 6 })
      .toFile('src/title/' + name + '.webp')
  return { deposit, save }
}

const scale = 800
const steps = layer(1.5 * scale, Math.round(1.1 * scale))
for (let i = 0; i < 81000; i++) {
  const step = Math.floor(random() * 84),
    angle = (step + random() * 0.8) * 0.164 - 0.7
  const radius = 0.205 + random() * 0.274,
    depth = sin(angle) * 0.5 + 0.5
  const shift = step / 84,
    spread = 0.002 + (1 - shift) ** 2 * 0.021 + random() ** 9 * 0.105
  const x = 0.67 + radius * cos(angle) + gaussian() * spread + (0.65 - shift) * 0.35
  const y = 0.17 + shift * 0.92 + radius * sin(angle) * 0.401 + gaussian() * spread
  const fade = min(1, shift * 3.7) * (0.09 + 0.91 * depth)
  const size = (0.00045 + 0.00255 * random() ** 3 + 0.0015 * depth) * scale
  steps.deposit(x * scale, y * scale, size, fade * (0.12 + random() * 0.73))
}
await steps.save('steps')

// Soft particles close to the lens and finer ones in the distance.
const dust = layer(800, 800)
for (let i = 0; i < 1580; i++) {
  const soft = i < 12
  dust.deposit(
    random() * 800,
    random() * 800,
    soft ? 5 + random() * 21 : 0.72 + random() ** 3 * 2.3,
    0.14 + 0.74 * random(),
    soft,
  )
}
await dust.save('dust')

const n = 512
const paper = Buffer.alloc(n * n)
const field = Array.from({ length: 256 * 256 }, () => random() - 0.5)
function noise(x, y, f) {
  const u = x / f,
    v = y / f,
    i = Math.floor(u),
    j = Math.floor(v)
  const sample = (a, b) => field[(a & 255) + 256 * (b & 255)]
  const easing = (t) => t * t * (3 - 2 * t)
  const s = easing(u - i),
    t = easing(v - j)
  return (
    (1 - t) * ((1 - s) * sample(i, j) + s * sample(i + 1, j)) +
    t * ((1 - s) * sample(i, j + 1) + s * sample(i + 1, j + 1))
  )
}
for (let y = 0; y < n; y++)
  for (let x = 0; x < n; x++) {
    const variation =
      noise(x, y, 120) * 18 + noise(x, y, 31) * 11 + noise(x, y, 7) * 7 + noise(x, y, 2) * 5
    paper[y * n + x] = 128 + (random() + random() - 1) * 21 + variation
  }
await sharp(paper, { raw: { width: n, height: n, channels: 1 } })
  .webp({ quality: 90 })
  .toFile('src/title/paper.webp')
