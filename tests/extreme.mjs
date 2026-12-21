// Exercise the same production preset selector and moving benchmark as the public viewer.
// With a Vite preview running, use node tests/extreme.mjs http://localhost:4173/
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const url = process.argv[2] || 'http://localhost:4173/'
const width = Number(process.env.WIDTH || 640)
const frames = Number(process.env.FRAMES || 5)
const dir = '.local/extreme'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: process.env.MESA
    ? [
        '--enable-webgl',
        '--use-gl=angle',
        '--use-angle=gl-egl',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--disable-dev-shm-usage',
      ]
    : ['--enable-webgl', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(150000)
  const errors = [],
    assets = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (/\/(field-|relief-|extreme-)/.test(response.url())) assets.push(response.url())
    if (!response.ok() && response.status() !== 304) errors.push(response.url())
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('GL_INVALID')) errors.push(msg.text())
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.trial || window.failed)
  assert.equal(await page.evaluate(() => window.failed), undefined)
  assert.equal(assets.length, 0, 'Default viewer should not load tracing assets')
  console.log(await page.evaluate(() => window.trial.renderer))
  const quality = page.locator('#quality')
  await page.locator('#res').selectOption(String(width))
  await quality.selectOption('Extreme')
  await page.waitForFunction(() => !document.querySelector('#quality').disabled)
  assert.equal(await quality.inputValue(), 'Extreme')
  assert.equal(assets.length, 3)
  for (const value of ['Ultra', 'Extreme']) {
    await page.locator('#compare').click()
    assert.equal(await quality.inputValue(), value)
  }
  assert.equal(assets.length, 3, 'Returning to Extreme should reuse the volume')
  await page.screenshot({ path: dir + '/controls.png' })
  async function capture(index, preset, name, n = 1) {
    const r = await page.evaluate((args) => window.trial.picture(...args), [index, preset, width, n])
    const image = Buffer.from(r.url.split(',')[1], 'base64')
    await writeFile(dir + '/' + name + '.png', image)
    const stats = await sharp(image).stats()
    assert.ok(stats.channels[0].stdev > 10, 'Empty frame')
    console.log(name, r.tri, r.calls)
    return { tri: r.tri, calls: r.calls, image }
  }
  const a = await capture(0, 5, 'ultra')
  const b = await capture(0, 6, 'east', 2)
  assert.equal(b.calls, a.calls + 1)
  assert.equal(b.tri, a.tri + 1)
  assert.ok(!a.image.equals(b.image))
  await capture(1, 6, 'gallery')
  await capture(2, 6, 'shaft')
  await page.locator('#ms').uncheck()
  await capture(0, 6, 'single-sample')
  await page.locator('#ms').check()
  const result = await page.evaluate(
    ([width, frames]) => window.benchLive(0, 6, width, frames),
    [width, frames],
  )
  assert.equal(result.preset, 'Extreme')
  assert.equal(result.frames, frames)
  assert.ok(result.fps > 0)
  console.log('Motion', result)
  await writeFile(dir + '/motion.json', JSON.stringify(result, null, 2))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
