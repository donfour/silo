import { chromium } from 'playwright'
import fs from 'node:fs'
const font = (family, url) =>
  `@font-face{font-family:${family};src:url("data:font/woff2;base64,${fs.readFileSync('node_modules/' + url).toString('base64')}") format("woff2");font-weight:100 900;}`
const fonts =
  font('Manrope', '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2') +
  font('IBM', '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2')
const wordmark = fs.readFileSync('src/ui.ts', 'utf8').match(/const wordmark = `(.*?)`/)[1]
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
try {
  const page = await browser.newPage({ viewport: { width: 740, height: 320 } })
  for (const [key, level, name] of [
    ['atrium', '42', 'CENTRAL ATRIUM'],
    ['gallery', '41', 'RESIDENTIAL WALK'],
    ['mechanical', '92', 'MECHANICAL WALK'],
  ]) {
    await page.setContent(`<style>
${fonts}
*{margin:0;box-sizing:border-box}
body{height:100%;display:flex;flex-direction:column;justify-content:end;align-items:flex-start;padding:0 0 48px 58px;background:radial-gradient(ellipse 620px 300px at 110px 102%,#070a0be6 0%,#080b0b99 35%,#06090947 60%,transparent 100%);color:#fffbf2}
.brand{display:flex;align-items:center;gap:18px;font:800 39px/1 Manrope;letter-spacing:0.19em;margin:0 0 18px -3px;text-shadow:0 3px 9px #0009}
svg{color:#f3b76f;width:54px;height:54px;filter:drop-shadow(0 2px 4px #1010109c)}
p{display:flex;align-items:center;gap:16px;font:500 17px/1.2 IBM;letter-spacing:.12em;text-shadow:0 1px 6px #000}
span{color:#ffc687}
i{width:48px;height:1.5px;background:#f4c38c;box-shadow:0 1px 5px #0005}
</style>${key === 'atrium' ? wordmark : ''}<p><span>LEVEL ${level}</span><i></i>${name}</p>`)
    await page.evaluate(async () => await document.fonts.ready)
    await page.screenshot({ path: '.local/demo/' + key + '.png', omitBackground: true })
  }
} finally {
  await browser.close()
}
