import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
export async function launch(options = {}) {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROME || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args:
      process.env.GPU === '1'
        ? ['--enable-webgl']
        : [
            '--no-sandbox',
            '--enable-unsafe-swiftshader',
            '--use-gl=angle',
            '--use-angle=swiftshader',
            '--disable-dev-shm-usage',
            '--enable-webgl',
          ],
  })
  const page = await browser.newPage({
    viewport: { width: +process.env.WIDTH || 1080, height: +process.env.HEIGHT || 640 },
    ...options,
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error('error', e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
    console.log(m.type(), m.text().slice(0, 2200))
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto((process.env.BASE || 'http://localhost:5173/') + '?qa=1' + (process.env.PARAMS || ''))
  await page.waitForFunction(() => !!window.visit, undefined, { timeout: 90000 })
  return { browser, page, errors }
}
