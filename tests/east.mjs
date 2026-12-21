import { positions } from './photo-poses.mjs'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { strict as assert } from 'node:assert'
import sharp from 'sharp'
const dest = process.env.OUT || '.local/east/current'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: [
    '--enable-webgl',
    '--disable-dev-shm-usage',
    ...(process.env.MESA
      ? ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu']
      : ['--enable-unsafe-swiftshader']),
  ],
})
try {
  await mkdir(dest, { recursive: true })
  const p = await browser.newPage({ viewport: { width: 1280, height: 640 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) {
      console.log(m.text())
      errors.push(m.text())
    }
  })
  await p.goto(
    (process.env.BASE || 'http://localhost:4198/') +
      (process.env.ORIGINAL
        ? '?extreme&qa'
        : process.env.CINEMATIC === '1'
          ? '?cinematic&qa'
          : '?photo&qa'),
  )
  await p.waitForFunction(() => window.trial || window.failed, null, { timeout: 180000 })
  const data = await p.evaluate(() => ({
    renderer: window.trial?.renderer,
    error: window.failed,
    ms: document.querySelector('#ms').checked,
  }))
  console.log(data)
  assert.ok(!data.error)
  const results = []
  for (const s of (process.env.SHOTS || '3,4,0,1').split(',')) {
    const start = Date.now()
    const [i, q = 6] = s.split('-').map(Number)
    const pose = process.env.FEET
      ? positions[i]
      : process.env.POSES
        ? JSON.parse(process.env.POSES)[i]
        : null
    const { url, ...stats } = await p.evaluate(
      (a) => (Array.isArray(a[0]) ? window.trial.study(...a) : window.trial.picture(...a)),
      [pose || i, q, +process.env.WIDTH || 1440, +process.env.SAMPLES || 2],
    )
    const frame = Buffer.from(url.split(',')[1], 'base64')
    await writeFile(dest + '/' + s + '.png', frame)
    const { channels } = await sharp(frame).stats()
    assert.ok(channels[0].stdev > 10)
    results.push({ s, ...stats, ms: Date.now() - start })
    console.log(results.at(-1))
  }
  await writeFile(dest + '/stats.json', JSON.stringify({ ...data, results }, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
