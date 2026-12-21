// Run against a built preview. Read real camera uniforms without putting a
// debug API or a second camera in the published walk.
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const { BASE = 'http://localhost:4173/', OUT = '.local/walk', MESA, CHROMIUM, WK, DEVICE } = process.env
await mkdir(OUT, { recursive: true })
const args = MESA
  ? ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist']
  : ['--enable-unsafe-swiftshader']
async function check(phone) {
  const name = phone ? 'phone' : 'desktop'
  const browser =
    phone && WK
      ? await webkit.launch({ executablePath: WK })
      : await chromium.launch({ executablePath: CHROMIUM, args })
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 640 },
      ...(phone && {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
        isMobile: true,
        hasTouch: true,
      }),
    })
    page.setDefaultTimeout(180000)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(-300))
    })
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype
      const { getUniformLocation, uniform3fv } = gl
      const map = new WeakMap()
      window.pose = {}
      window.loadingValues = []
      new MutationObserver(() => {
        const meter = document.querySelector('#meter')
        window.loadingValues.push(Number(meter.getAttribute('aria-valuenow')))
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['aria-valuenow'] })
      gl.getUniformLocation = function (program, name) {
        const loc = getUniformLocation.call(this, program, name)
        if (loc && (name === 'eye' || name === 'fwd')) map.set(loc, name)
        return loc
      }
      gl.uniform3fv = function (loc, value, ...args) {
        if (map.has(loc)) window.pose[map.get(loc)] = Array.from(value)
        return uniform3fv.call(this, loc, value, ...args)
      }
    })
    const url = new URL(BASE)
    url.search = '?walk&shot=3&fly&benchmark&rev=' + Date.now()
    // Hold the architecture request only in the test so a fast cache hit
    // cannot skip the title check. No timing controls ship in the viewer.
    let meshRequests = 0
    let release
    const gate = new Promise((resolve) => {
      release = resolve
    })
    await page.route('**/assets/compact-*.bin', async (route) => {
      meshRequests++
      await gate
      await route.continue()
    })
    try {
      await page.goto(url.href, { waitUntil: 'domcontentloaded' })
      assert.ok(await page.locator('#loading .logo').isVisible())
      const meter = page.getByRole('progressbar', { name: 'Loading Silo' })
      assert.ok(await meter.isVisible())
      if (!phone) await page.waitForFunction(() => window.loadingValues.length > 0)
      const value = await meter.evaluate((el) => {
        const n = el.getAttribute('aria-valuenow')
        return el.querySelector('#percent').textContent === n + '%' ? Number(n) : NaN
      })
      assert.ok(value >= 0 && value < 100)
      assert.equal(await page.locator('main').isVisible(), false)
      await page.screenshot({ path: OUT + '/' + name + '-title.png' })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const animation = await page
        .locator('.dust')
        .evaluate((el) => getComputedStyle(el, '::before').animationName)
      assert.equal(animation, 'none')
      assert.equal(
        await meter.locator('.track').evaluate((el) => getComputedStyle(el, '::after').animationName),
        'none',
      )
      await page.emulateMedia({ reducedMotion: 'no-preference' })
    } finally {
      release()
    }
    await page.waitForFunction(
      () => document.querySelector('#loading').hidden || !document.querySelector('#retry').hidden,
    )
    assert.deepEqual(errors, [])
    assert.equal(await page.locator('#retry').isVisible(), false)
    assert.equal(meshRequests, 1, 'Expected a single mesh request')
    const values = await page.evaluate(() => window.loadingValues)
    assert.ok(values.some((v) => v > 0 && v < 100))
    assert.ok(values.every((v, i) => !i || v > values[i - 1]))
    assert.equal(values.at(-1), 100)
    assert.equal(await page.locator('#meter').isVisible(), false)
    console.log(name, values.length, 'progress updates, first frame reached 100%')
    assert.equal(page.url(), new URL('./', BASE).href)
    assert.equal(await page.title(), 'Silo')
    const hint = page.locator('#exit-hint')
    assert.equal(await hint.isVisible(), false)
    const settings = page.locator('#settings')
    const menu = page.locator('#quality')
    const press = (item) => (phone ? item.tap() : item.click())
    const choose = async (name) => {
      await press(settings)
      assert.equal(await settings.getAttribute('aria-expanded'), 'true')
      await press(menu.getByRole('button', { name, exact: true }))
      assert.equal(await menu.isVisible(), false)
    }
    assert.equal(await menu.isVisible(), false)
    assert.deepEqual(await page.locator('#quality button').allTextContents(), ['Low', 'Medium', 'Best'])
    const selected = () => page.locator('#quality [aria-pressed=true]').textContent()
    assert.equal(await selected(), 'Best')
    assert.equal(await page.locator('#stick').isVisible(), phone)
    assert.equal(await page.locator('#enter').isVisible(), !phone)
    assert.equal(await page.evaluate(() => typeof window.trial), 'undefined')
    const width = () => page.locator('canvas').evaluate((c) => c.width)
    const best = await width()
    if (phone) assert.equal(best, 1280)
    console.log(name, 'Best', best)
    const pose = await page.evaluate(() => window.pose)
    assert.ok(Math.abs(pose.eye[0] - 12.35) < 0.005)
    await page.screenshot({ path: OUT + '/' + name + '.png' })
    await press(settings)
    await page.screenshot({ path: OUT + '/' + name + '-settings.png' })
    if (phone) await page.touchscreen.tap(520, 235)
    else await page.keyboard.press('Escape')
    assert.equal(await menu.isVisible(), false)
    assert.equal(await page.evaluate(() => Boolean(document.pointerLockElement)), false)
    const sizes = {}
    for (const q of ['Medium', 'Low']) {
      await choose(q)
      assert.equal(await selected(), q)
      sizes[q] = await width()
    }
    assert.ok(sizes.Low < sizes.Medium && sizes.Medium < best)
    console.log(name, sizes)
    const changed = async (key) =>
      page.waitForFunction(
        ([key, old]) => window.pose[key].some((v, i) => Math.abs(v - old[i]) > 0.005),
        [key, pose[key]],
      )
    if (phone) {
      // Playwright tap verifies native touch. A two-finger drag uses CDP on Chromium.
      if (!WK) {
        const c = await page.context().newCDPSession(page)
        const touch = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints })
        const rect = await page.locator('#stick').boundingBox()
        const x = Math.round(rect.x + rect.width / 2),
          y = Math.round(rect.y + rect.height / 2)
        await touch('touchStart', [
          { id: 1, x, y },
          { id: 2, x: 900, y: 300 },
        ])
        await touch('touchMove', [
          { id: 1, x, y: y - 35 },
          { id: 2, x: 800, y: 290 },
        ])
        await changed('eye')
        await changed('fwd')
        await touch('touchEnd', [])
        await page.waitForFunction(() => !document.querySelector('#stick i').style.transform)
        console.log(name, 'simultaneous steering and look')
      }
      await page.setViewportSize({ width: 402, height: 874 })
      await page.waitForFunction(
        () => document.querySelector('canvas').width < document.querySelector('canvas').height,
      )
      await choose('Best')
      await page.screenshot({ path: OUT + '/portrait.png' })
    } else {
      assert.deepEqual(await page.locator('#guide kbd').allTextContents(), [
        'W',
        'A',
        'S',
        'D',
        'Shift',
        'Esc',
      ])
      await page.locator('#enter').click()
      await page.waitForFunction(() => document.pointerLockElement?.tagName === 'CANVAS')
      await hint.waitFor()
      assert.equal(await page.locator('#guide').isVisible(), false)
      await page.screenshot({ path: OUT + '/exploring.png' })
      await page.mouse.move(640, 320)
      await page.mouse.move(720, 302)
      await changed('fwd')
      await page.keyboard.down('w')
      try {
        await changed('eye')
      } finally {
        await page.keyboard.up('w')
      }
      // CDP can send virtual mouse positions beyond the viewport. With
      // pointer lock the camera must keep rotating on consecutive deltas.
      for (const x of [1500, 2600, 3600]) {
        const before = await page.evaluate(() => window.pose.fwd)
        await page.mouse.move(x, 302)
        await page.waitForFunction(
          (old) => window.pose.fwd.some((v, i) => Math.abs(v - old[i]) > 0.005),
          before,
          { timeout: 12000 },
        )
        assert.equal(await page.evaluate(() => document.pointerLockElement?.tagName), 'CANVAS')
      }
      await page.keyboard.press('Escape')
      await page.waitForFunction(
        () => !document.pointerLockElement && !document.body.classList.contains('exploring'),
      )
      assert.equal(await hint.isVisible(), false)
      const canvas = page.locator('canvas')
      const enter = page.locator('#enter')
      const status = page.locator('#lock-status')
      // Walking smooths to a stop, but the view direction must be fixed.
      const heading = await page.evaluate(() => window.pose.fwd)

      // The guide stays visible during a prompt or after denial, and mouse
      // movement over the page must never emulate an active lock.
      await canvas.evaluate((c) => {
        c.requestPointerLock = () => {}
      })
      await enter.click()
      assert.equal(await enter.isVisible(), true)
      assert.equal(await hint.isVisible(), false)
      await page.keyboard.press('Escape')
      await page.evaluate(() => document.dispatchEvent(new Event('pointerlockerror')))
      assert.equal(await status.textContent(), '')
      await canvas.evaluate((c) => {
        c.requestPointerLock = () => Promise.reject(new DOMException('Denied', 'NotAllowedError'))
      })
      await enter.click()
      await status.waitFor()
      assert.match(await status.textContent(), /Mouse lock blocked/)
      assert.equal(await hint.isVisible(), false)
      assert.equal(await enter.isVisible(), true)
      await page.mouse.move(620, 48)
      await page.mouse.move(620, -12)
      await page.mouse.move(620, 320)
      await page.screenshot({ path: OUT + '/capture-blocked.png' })
      assert.deepEqual(await page.evaluate(() => window.pose.fwd), heading)
      await canvas.evaluate((c) => {
        // Emulate focus moving to a browser permission prompt on retry.
        c.requestPointerLock = () => {
          window.dispatchEvent(new Event('blur'))
          return Element.prototype.requestPointerLock.call(c)
        }
      })
      await page.mouse.click(620, 320)
      await page.waitForFunction(() => document.pointerLockElement?.tagName === 'CANVAS', null, {
        timeout: 12000,
      })
      await hint.waitFor()
      assert.equal(await status.textContent(), '')
      // Browser-initiated lock loss must also leave Explore.
      await page.evaluate(() => document.exitPointerLock())
      await hint.waitFor({ state: 'hidden' })
      await choose('Best')
      assert.equal(await width(), best)
      console.log(
        name,
        'pointer lock beyond viewport, WASD, Esc, denied capture, retry, browser unlock, Best restored',
      )
    }
    assert.equal(await selected(), 'Best')
    assert.equal(await page.locator('canvas').evaluate((c) => c.getContext('webgl2').getError()), 0)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
if (DEVICE !== 'phone') await check(false)
if (DEVICE !== 'desktop') await check(true)
