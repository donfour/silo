import { init } from './launch.mjs'
import { prepare } from './fast.mjs'
import { times, path } from './tour.mjs'
import { writeFileSync, existsSync, mkdirSync } from 'node:fs'
const test = process.argv.includes('--scout')
const fps = 24
const w = test ? 640 : 1280,
  h = (w * 9) / 16
const out = '.local/demo/' + (test ? 'scout' : 'source')
mkdirSync(out, { recursive: true })
const { browser, page } = await init(w, h)
try {
  if (process.env.PREPASS !== '0') await page.evaluate(prepare)
  const all = times.map((_, i) => i)
  const selected = process.env.SHOTS ? process.env.SHOTS.split(',').map(Number) : all
  for (const i of selected) {
    const start = Date.now()
    const n = times[i] * fps,
      offset = times.slice(0, i).reduce((a, b) => a + b, 0)
    const frames = test
      ? [0, ...(i === 4 ? [22, 42, 54, 64, 82] : [Math.floor(n / 2)]), n - 1]
      : Array.from({ length: n }, (_, i) => i)
    const filename = (j) => out + '/' + i + '-' + String(j).padStart(3, '0') + '.jpg'
    // Restart partial shots at their first frame to rebuild the same props and door state.
    if (process.env.RESUME && frames.every((j) => existsSync(filename(j)))) continue
    for (const j of frames) {
      const file = filename(j)
      const u = j / (n - 1)
      const data = await page.evaluate(
        ({ q, time, shot, seconds }) => {
          const { world: w, renderer: r, camera: c, fx, walker } = window
          const { f, a, x, y, z, X, Y, Z, lens } = q
          const { sin, cos } = Math
          const v = (x, y, z) =>
            c.position.clone().set(x * cos(a) + z * sin(a), y + (42 - f) * 4.5, z * cos(a) - x * sin(a))
          const pos = v(x, y, z),
            target = v(X, Y, Z)
          c.fov = lens
          c.updateProjectionMatrix()
          c.position.copy(pos)
          c.lookAt(target)
          if (window.prevShot !== shot) {
            w.open.clear()
            w.update(pos, true)
            window.prevShot = shot
            if (shot === 4) {
              walker.set(v(0, 1.71, 20.45))
              c.position.copy(pos)
            }
          }
          w.populate(pos)
          if (shot === 4) {
            const d = w.doors.find((d) => d.id === f)
            if (seconds >= 0.57 && !w.open.has(f)) {
              const saved = c.position.clone()
              c.position.copy(walker.pos)
              c.lookAt(d.center)
              if (!walker.interact()) throw Error('Door unavailable')
              c.position.copy(saved)
              c.lookAt(target)
            }
            d.progress = seconds > 0.57 ? 1 - Math.exp(-7 * (seconds - 0.57)) : 0
            d.group.position.copy(d.center)
            d.group.translateX(d.progress * 1.54)
          }
          w.time.value = seconds + time
          w.shadow.update(r, w, pos)
          fx.draw()
          return r.domElement.toDataURL('image/jpeg', 0.973).split(',')[1]
        },
        { q: path(i, u, j / fps), time: offset, shot: i, seconds: j / fps },
      )
      writeFileSync(file, Buffer.from(data, 'base64'))
      if (test || j % 20 === 0 || j === n - 1)
        console.log(
          new Date().toISOString().slice(11, 19),
          i,
          j + 1,
          '/',
          n,
          Math.round((Date.now() - start) / (j + 1)) + 'ms',
        )
    }
  }
} finally {
  await browser.close()
}
