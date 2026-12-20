import { firefox } from 'playwright'
import assert from 'node:assert/strict'
const browser = await firefox.launch({
  headless: !process.env.VIRTUAL_X,
  firefoxUserPrefs: {
    'webgl.force-enabled': true,
    'webgl.disabled': false,
    'gfx.webrender.software': true,
    'webgl.allow-software': true,
  },
})
const page = await browser.newPage({ viewport: { width: 860, height: 500 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) console.warn(m.text().slice(0, 650))
})
try {
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
  console.log(browser.version(), webgl)
  if (!webgl) throw Error('Firefox has no WebGL2 context on this device')
  await page.goto((process.env.BASE || 'http://localhost:5173/') + '?qa=1&hud=1')
  await page.waitForFunction(() => window.visit !== undefined, undefined, { timeout: 90000 })
  await page.screenshot({ path: (process.env.OUT || 'screenshots') + '/firefox.jpg', quality: 94 })
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
