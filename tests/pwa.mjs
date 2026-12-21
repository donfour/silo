// Exercise a real first launch, then open a new tab with both the network
// and Chromium HTTP cache disabled. Only service worker storage can help.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const {
  BASE = 'http://127.0.0.1:4173/',
  OUT = '.local/pwa/run',
  CHROMIUM,
  MESA,
  DEVICE,
  REFERENCE,
} = process.env
const root = new URL('./', BASE).href
const launch = {
  executablePath: CHROMIUM,
  args: MESA
    ? ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader'],
}
mkdirSync(OUT, { recursive: true })

async function check(phone) {
  const profile = phone ? 'phone' : 'desktop'
  // A temporary persistent profile supports Chrome's installability checks.
  // Playwright's default incognito context always fails them.
  const context = await chromium.launchPersistentContext('', {
    ...launch,
    viewport: { width: 1280, height: 640 },
    ...(phone && {
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
      isMobile: true,
      hasTouch: true,
    }),
  })
  try {
    const errors = []
    await context.addInitScript(() => {
      new MutationObserver(() => {
        if (!window.shot && document.querySelector('#meter')?.getAttribute('aria-valuenow') === '100')
          window.shot = document.querySelector('canvas').toDataURL()
      }).observe(document, { subtree: true, attributes: true, attributeFilter: ['aria-valuenow'] })
    })
    let first
    for (const offline of [false, true]) {
      const page = await context.newPage()
      const tag = profile + (offline ? '-offline' : '-online')
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      if (offline) {
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
        await context.setOffline(true)
      }
      const assets = new Set()
      page.on('pageerror', (e) => errors.push(String(e)))
      page.on('console', (e) => {
        if (e.type() === 'error' || e.type() === 'warning') console.log(tag, e.text().slice(-180))
      })
      page.on('response', (res) => {
        if (res.status() >= 400) errors.push(res.status() + ' ' + res.url())
        if (res.url().startsWith(root + 'assets/')) {
          assets.add(res.url())
          if (offline && !res.fromServiceWorker()) errors.push('Offline cache miss: ' + res.url())
        }
      })
      const nav = await page.goto(root)
      assert.equal(nav.status(), 200)
      assert.equal(nav.fromServiceWorker(), offline)
      if (!offline) {
        const manifest = await cdp.send('Page.getAppManifest')
        assert.equal(manifest.url, root + 'manifest.webmanifest')
        assert.deepEqual(manifest.errors, [])
        const info = JSON.parse(manifest.data)
        // Manifest ids resolve against the origin. Check Chrome's actual
        // app identity rather than resolving an id against the manifest.
        assert.equal((await cdp.send('Page.getAppId')).appId, root)
        for (const k of ['scope', 'start_url']) assert.equal(new URL(info[k], manifest.url).href, root)
        assert.equal(info.display, 'standalone')
        assert.equal(info.name, 'Silo')
        assert.equal(
          await page.locator('link[rel=apple-touch-icon]').evaluate((el) => el.href),
          root + 'icons/apple-touch-icon.png',
        )
        await page.waitForFunction(
          () => navigator.serviceWorker.controller?.state === 'activated',
          null,
          { timeout: 60000 },
        )
        assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope), root)
        const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
        console.log(tag, 'installability', installabilityErrors)
        assert.deepEqual(installabilityErrors, [])
      }
      await page.waitForFunction(() => window.shot || !document.querySelector('#retry').hidden, null, {
        timeout: 150000,
      })
      assert.equal(await page.locator('#retry').isVisible(), false)
      const frame = Buffer.from((await page.evaluate(() => window.shot)).split(',')[1], 'base64')
      writeFileSync(OUT + '/' + tag + '.png', frame)
      if (offline) assert.ok(frame.equals(first), 'Offline frame changed')
      else {
        first = frame
        if (REFERENCE)
          assert.ok(
            frame.equals(readFileSync(REFERENCE + '/' + profile + '-1.png')),
            'Original frame changed',
          )
        await page.waitForFunction(
          async (urls) => (await Promise.all(urls.map((url) => caches.match(url)))).every(Boolean),
          [...assets],
        )
      }
      assert.equal(await page.locator('#quality [aria-pressed=true]').textContent(), 'Best')
      assert.ok(
        [...assets].some((url) =>
          url.startsWith(root + 'assets/' + (phone ? 'phone' : 'desktop') + '-'),
        ),
      )
      assert.ok(
        ![...assets].some((url) =>
          url.startsWith(root + 'assets/' + (phone ? 'desktop' : 'phone') + '-'),
        ),
      )
      assert.deepEqual(errors, [])
      console.log(tag, assets.size, 'assets, first frame ready on Best')
      await page.close()
    }
  } finally {
    await context.close()
  }
}
if (DEVICE !== 'phone') await check(false)
if (DEVICE !== 'desktop') await check(true)
