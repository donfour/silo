import { init } from './launch.mjs'
import { prepare } from './fast.mjs'
import { writeFileSync, mkdirSync } from 'node:fs'
const w = Number(process.env.WIDTH || 1440),
  fps = 24
const { browser, page } = await init(w, w / 2)
const output = process.env.OUT || '.local/studies'
mkdirSync(output, { recursive: true })
try {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 800))
  })
  await page.evaluate(prepare)
  for (const i of [0, 1]) {
    const view = await page.evaluate((i) => {
      window.visit(12 + i)
      const c = window.camera
      return { pos: c.position.toArray(), q: c.quaternion.toArray(), lens: c.fov }
    }, i)
    for (let j = 0; j < fps * 4; j++) {
      const shot = await page.evaluate(
        ({ i, j, view, fps }) => {
          const { camera: c, fx, renderer: r, world: w } = window
          const t = j / (4 * fps) - 0.5
          c.position.fromArray(view.pos)
          c.quaternion.fromArray(view.q)
          if (!i) {
            c.position.y += 3.08 * t
            c.position.x -= 0.37 * t
            c.position.z += 0.39 * t
            c.rotateX(0.081 * t)
          } else {
            c.position.z += 0.83 * t
            c.position.y += 0.53 * t
            c.position.x -= 0.53 * t
            c.rotateY(-0.045 * t)
            c.rotateX(-0.058 * t)
          }
          c.fov = view.lens - 1.24 * t
          c.updateProjectionMatrix()
          w.time.value = i * 4 + j / fps
          w.shadow.update(r, w, c.position)
          fx.draw()
          return r.domElement.toDataURL('image/jpeg', 0.97).split(',')[1]
        },
        { i, j, fps, view },
      )
      if (errors.length) throw new Error(errors[0])
      const frame = i * fps * 4 + j
      writeFileSync(output + '/' + String(frame).padStart(3, '0') + '.jpg', Buffer.from(shot, 'base64'))
      if ((frame + 1) % 12 === 0) console.log(frame + 1, 'of 192')
    }
  }
} finally {
  await browser.close()
}
