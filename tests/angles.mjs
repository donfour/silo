import { mkdirSync } from 'node:fs'
import { launch } from './launch.mjs'
const folder = process.env.OUT || '.local/angles'
mkdirSync(folder, { recursive: true })
const { page, browser } = await launch()
for (const [i, [x, z, tx, tz, ty, fov]] of [
  [-5.4, 17.96, 4.15, 0, -2.8, 65],
  [-3.42, 18.54, 3.08, 0, -4.17, 70],
  [-7.65, 16.88, 1.46, 0, -3.85, 73],
  [-9.45, 15.96, 1.14, 0, -5.26, 72],
  [-6.9, 17.11, 3.3, 0, -5.1, 69],
  [-1.2, 16.11, 5, 0, -4.3, 70],
  [7.47, 17.2, -3.2, 0, -6.5, 70],
  [-7.23, 17.96, 5.4, 0, -2.7, 67],
].entries()) {
  await page.evaluate(
    ([x, z, tx, tz, ty, fov]) => {
      camera.position.set(x, 1.73, z)
      camera.fov = fov
      camera.updateProjectionMatrix()
      camera.lookAt(tx, ty, tz)
      world.update(camera.position)
      fx.draw()
    },
    [x, z, tx, tz, ty, fov],
  )
  await page.screenshot({ path: folder + '/angle' + i + '.jpg', quality: 93 })
}
await browser.close()
