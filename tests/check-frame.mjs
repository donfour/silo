// The default study cameras have deep shadows, but still expose the surrounding
// masonry. Non-finite HDR values can black out whole blocks after mip bloom.
import assert from 'node:assert/strict'
import sharp from 'sharp'
export async function checkFrame(jpeg, view) {
  const tiles = await sharp(jpeg).resize(72, 36, { fit: 'fill' }).greyscale().raw().toBuffer()
  const dark = tiles.filter((v) => v <= 9).length / tiles.length
  assert(dark < 0.22, 'View ' + view + ' lost ' + Math.round(100 * dark) + '% of tiles to near black')
  assert(Math.max(...tiles) - Math.min(...tiles) >= 35, 'Missing contrast in view ' + view)
}
