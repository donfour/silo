import { firefox } from 'playwright'

export async function init(width, height) {
  const browser = await firefox.launch({
    headless: process.env.HEADLESS === '1',
    firefoxUserPrefs: {
      'webgl.force-enabled': true,
      'webgl.disabled': false,
      'webgl.allow-software': true,
    },
  })
  try {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    page.on('pageerror', (e) => console.error(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') console.warn(m.text().slice(0, 800))
    })
    const site = new URL(process.env.BASE || 'http://127.0.0.1:3000/')
    site.searchParams.set('qa', '1')
    await page.goto(site.toString())
    await page.waitForFunction(() => window.visit !== undefined, undefined, { timeout: 90000 })
    return { browser, page }
  } catch (e) {
    await browser.close()
    throw e
  }
}
