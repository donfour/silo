// Independent camera moves through the live scene, captured at fixed simulation time.
import { init } from './launch.mjs'
import { prepare } from './fast.mjs'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
const out = process.env.OUT || '.local/fidelity/film'
const width = Number(process.env.WIDTH || 1280)
const cfg = JSON.parse(readFileSync('src/config/city.json'))
const { browser, page } = await init(width, width / 2)
mkdirSync(out, { recursive: true })
const fps = 24
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await page.evaluate(prepare)
  let frame = 0
  for (const [id, count] of [
    [14, 48],
    [4, 84],
    [13, 60],
  ]) {
    const pose = await page.evaluate((i) => {
      window.visit(i - 1)
      const c = window.camera
      return { p: c.position.toArray(), q: c.quaternion.toArray(), fov: c.fov }
    }, id)
    for (let j = 0; j < count; j++) {
      if (process.env.SCOUT && ![0, Math.floor(count / 2), count - 1].includes(j)) {
        frame++
        continue
      }
      const pic = await page.evaluate(
        ({ id, t, time, cfg, pose }) => {
          const { camera: c, world: w, renderer: r, fx } = window
          const h = t - 0.5
          c.position.fromArray(pose.p)
          c.quaternion.fromArray(pose.q)
          c.fov = pose.fov
          if (id === 4) {
            const S = cfg.coreRadius + cfg.stairWidth
            const r = S - 1.348
            const phi = 0.334 + t * 1.158
            const hand = cfg.stairDirection
            const ground = (cfg.floorHeight * (phi - 1.82 / S)) / ((2 * Math.PI) / 3 - 3.64 / S)
            c.position.set(
              Math.sin(phi * hand) * r,
              ground + cfg.playerEyeHeight + 0.12,
              Math.cos(phi) * r,
            )
            c.lookAt(
              Math.sin((phi + 0.706) * hand) * (r + 0.115),
              c.position.y + 0.73 - h * 0.56,
              Math.cos(phi + 0.706) * (r + 0.115),
            )
            c.fov = 60
          } else if (id === 14) {
            c.position.x += h * 0.63
            c.position.z -= h * 0.93
            c.position.y += h * 0.37
            c.rotateY(0.047 * h)
          } else {
            c.position.y += 2.37 * h
            c.position.z -= h * 0.37
            c.rotateX(h * 0.052)
          }
          c.updateProjectionMatrix()
          w.update(c.position)
          w.time.value = time
          w.shadow.update(r, w, c.position)
          fx.draw()
          return r.domElement.toDataURL('image/jpeg', 0.977).split(',')[1]
        },
        { id, t: j / (count - 1), time: frame / fps, cfg, pose },
      )
      if (errors.length) throw Error(errors[0])
      writeFileSync(out + '/' + String(frame).padStart(3, '0') + '.jpg', Buffer.from(pic, 'base64'))
      frame++
      if (frame % 12 === 0) console.log(frame, 'of 192')
    }
  }
} finally {
  await browser.close()
}
