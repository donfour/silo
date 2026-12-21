import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'

const dest = process.env.OUT || '.local/east/browser'
await mkdir(dest, { recursive: true })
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
  const page = await browser.newPage({ viewport: { width: 1280, height: 660 } })
  page.setDefaultTimeout(150000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
  })
  await page.goto(
    (process.env.BASE || 'http://127.0.0.1:4198/') +
      (process.env.CINEMATIC === '1' ? '?cinematic&ground' : '?photo&ground'),
  )
  await page.waitForFunction(() => window.trial || window.failed)
  const pose = () => page.evaluate(() => window.trial.pose())
  assert.equal(await page.evaluate(() => window.failed), undefined)
  const start = await pose()
  console.log(start)
  assert.ok(start.walking && start.mode === 6 && start.level === 42)
  await page.click('#eye')
  await page.screenshot({ path: dest + '/menu.png' })
  await page.keyboard.press('h')
  await page.mouse.move(680, 330)
  await page.mouse.down()
  await page.mouse.move(625, 353)
  await page.mouse.up()
  assert.notEqual((await pose()).yaw, start.yaw)
  await page.keyboard.down('w')
  await page.waitForFunction((x) => window.trial.pose().pos[0] < x - 0.24, start.pos[0])
  await page.keyboard.up('w')
  console.log('movement', await pose())
  await page.keyboard.press('b')
  assert.equal((await pose()).mode, 5)
  await page.keyboard.press('b')
  assert.equal((await pose()).mode, 6)
  await page.keyboard.press('f')
  assert.equal((await pose()).walking, false)
  await page.keyboard.press('h')
  await page.selectOption('#view', 'Crossing')
  const crossing = await pose()
  assert.equal(crossing.walking, false)
  await page.click('#walkToggle')
  assert.deepEqual(await pose(), start)
  if (!process.env.SMOKE) {
    const stats = await page.evaluate(
      (x) => window.benchLive(0, 6, ...x),
      [+process.env.WIDTH || 640, +process.env.FRAMES || 6],
    )
    assert.equal(stats.preset, process.env.CINEMATIC === '1' ? 'Cinematic+' : 'Photo')
    assert.ok(stats.fps > 0)
    const metrics = await page.evaluate(() => ({
      gpu: window.trial.renderer,
      version: window.trial.version,
      tex: window.trial.texBytes,
      geometry: window.trial.vbo,
      transfer: performance.getEntriesByType('resource').reduce((s, r) => s + r.encodedBodySize, 0),
    }))
    await writeFile(dest + '/motion.json', JSON.stringify({ ...metrics, ...stats }, null, 2))
    console.log(metrics, stats)
  }
  assert.deepEqual(errors, [])
  console.log('Interactive browser check passed')
} finally {
  await browser.close()
}
