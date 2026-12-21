import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args:
    process.env.GPU === '1'
      ? ['--enable-webgl']
      : ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
})
const dir = process.env.OUT || 'screenshots'
mkdirSync(dir, { recursive: true })
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      isMobile: touch,
      hasTouch: touch,
    })
    const errors = []
    page.on('pageerror', (e) => {
      console.warn(e)
      errors.push(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.warn(m.text())
        errors.push(m.text())
      }
    })
    page.setDefaultTimeout(80000)
    const url = new URL(process.env.BASE || 'http://localhost:5173/')
    url.searchParams.set('walk', '1')
    await page.goto(url.href)
    await page.waitForSelector('body.ready', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: dir + (touch ? '/mobile.jpg' : '/explorer.jpg'), quality: 96 })
    console.log('captured', touch, await page.locator('h1').textContent())
    await page.click('#sound')
    await page.click('#sound')
    await page.click('#next')
    assert.equal(await page.locator('h1').textContent(), 'The Crown')
    await page.click('#prev')
    await page.click('#index')
    assert.equal(await page.locator('#use').count(), 0)
    assert.equal(await page.locator('.view').count(), 14)
    assert.doesNotMatch(await page.locator('#content').innerText(), /apartment|canteen|pump station/i)
    for (const [i, name] of [
      [6, 'Gallery Landing'],
      [7, 'Mechanical Walk'],
      [10, 'Freight Stair'],
      [11, 'Lower Crossing'],
    ]) {
      assert.ok((await page.locator('[data-n="' + i + '"]').innerText()).includes(name))
    }
    await page.click('[data-n="3"]')
    assert.equal(await page.locator('h1').textContent(), 'Spiral Stair')
    await page.click('#settings')
    if (!touch) await page.click('.preset:first-child')
    await page.fill('#number', '120')
    await page.click('form button')
    assert.equal(await page.locator('h1').textContent(), 'Landing 120')
    await page.click('#start')
    await page.waitForSelector('body.active', { state: 'attached' })
    if (touch) await page.tap('#exit')
    else {
      await page.keyboard.down('KeyW')
      await page.waitForTimeout(300)
      await page.keyboard.up('KeyW')
      console.log('Pointer lock:', await page.evaluate(() => !!document.pointerLockElement))
      await page.keyboard.press('Escape')
    }
    await page.waitForSelector('body:not(.active)', { state: 'attached' })
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
}
