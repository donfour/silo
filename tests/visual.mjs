import { launch } from './launch.mjs'
import { mkdirSync } from 'node:fs'
const { browser, page, errors } = await launch()
const dir = process.env.OUT || 'screenshots'
mkdirSync(dir, { recursive: true })
try {
  const list = process.argv.slice(2).map(Number)
  for (const i of list.length ? list : Array.from({ length: 14 }, (_, i) => i)) {
    const stats = await page.evaluate((i) => window.visit(i), i)
    const file = dir + '/' + String(i + 1).padStart(2, '0') + '.jpg'
    await page.screenshot({ path: file, type: 'jpeg', quality: 95, timeout: 60000 })
    console.log(file, stats)
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser.close()
}
