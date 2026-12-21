// Rasterize the same letter as the title and favicon. Apple and Android
// apply their own corner masks, so those icons use an opaque full bleed.
import { mkdir, readFile } from 'node:fs/promises'
import sharp from 'sharp'

const icon = await readFile('public/favicon.svg', 'utf8')
const glyph = icon.match(/<path .*?\/>/)[0]
await mkdir('public/icons', { recursive: true })
for (const [name, size, scale, radius] of [
  ['apple-touch-icon', 180, 0.89, 0],
  ['silo-192', 192, 0.89, 18],
  ['silo-512', 512, 0.89, 18],
  ['maskable-512', 512, 0.78, 0],
]) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 2}" height="${size * 2}" viewBox="0 0 100 100">
    <defs><radialGradient id="paper" cx="51%" cy="46%" r="74%">
      <stop stop-color="#fff4d0"/><stop offset=".65" stop-color="#e9d9a6"/><stop offset="1" stop-color="#b99459"/>
    </radialGradient></defs>
    <rect width="100" height="100" rx="${radius}" fill="url(#paper)"/>
    <g transform="translate(50 50) scale(${scale}) translate(-50 -50)">${glyph}</g>
  </svg>`
  const png = sharp(Buffer.from(svg)).resize(size)
  if (!radius) png.removeAlpha()
  await png.png().toFile('public/icons/' + name + '.png')
}
