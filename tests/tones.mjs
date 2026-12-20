// Broad luminance checks for a pair of user-supplied references and WebGL
// captures. The result is descriptive and never a test of perceptual identity.
import sharp from 'sharp'
const files = process.argv.slice(2)
for (const file of files.length ? files : ['screenshots/13.jpg', 'screenshots/14.jpg']) {
  const pixels = await sharp(file).resize(640, 320).removeAlpha().toColourspace('srgb').raw().toBuffer()
  const luma = [],
    rgb = [0, 0, 0],
    count = pixels.length / 3
  for (let p = 0; p < pixels.length; p += 3) {
    for (let c = 0; c < 3; c++) rgb[c] += pixels[p + c] / count
    luma.push(0.21 * pixels[p] + 0.72 * pixels[p + 1] + 0.07 * pixels[p + 2])
  }
  luma.sort((a, b) => a - b)
  const mean = 0.21 * rgb[0] + 0.72 * rgb[1] + 0.07 * rgb[2]
  const deviation = Math.sqrt(luma.reduce((sum, v) => sum + (v - mean) ** 2, 0) / count)
  console.log(file, {
    meanRGB: rgb.map(Math.round),
    meanY: Math.round(mean),
    sd: Math.round(deviation),
    median: Math.round(luma[count / 2]),
  })
}
