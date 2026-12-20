// With no flags only local geometry and OpenGL-format camera poses are exported.
import { launch } from '../tests/launch.mjs'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { randomUUID, createHash } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
const dir = '.local/atlas/'
mkdirSync(dir, { recursive: true })
const command = process.argv[2]
const save = (name, obj) => writeFileSync(dir + name, JSON.stringify(obj, null, 2))
if (!command) {
  process.env.WIDTH = '1280'
  process.env.HEIGHT = '720'
  process.env.PARAMS = '&view=' + (process.env.VIEW || 7)
  const { browser, page, errors } = await launch()
  try {
    const { png, camera } = await page.evaluate(() => window.depth())
    save('camera.json', camera)
    writeFileSync(dir + 'depth.png', Buffer.from(png.split(',')[1], 'base64'))
    await page.screenshot({ path: dir + 'reference.jpg', quality: 95 })
    if (errors.length) throw Error(errors.join('\n'))
    console.log('Exported camera.json, depth.png and reference.jpg to ' + dir)
  } finally {
    await browser.close()
  }
} else {
  if (!['--submit-paid', '--resume'].includes(command) || !process.env.WLT_API_KEY)
    throw Error('Provide WLT_API_KEY and explicitly choose --submit-paid or --resume')
  const base = 'https://api.atlas.worldlabs.ai/api/v2'
  const request = async (route, body, key) => {
    const headers = { 'WLT-Api-Key': process.env.WLT_API_KEY, 'Content-Type': 'application/json' }
    if (key) headers['Idempotency-Key'] = key
    const r = await fetch(base + route, {
      headers,
      method: body ? 'POST' : 'GET',
      body: body && JSON.stringify(body),
    })
    if (!r.ok)
      throw Error(
        'Atlas returned HTTP ' +
          r.status +
          '. Retain the operation ID or retry with the saved idempotency key.',
      )
    return r.json()
  }
  let id
  if (command === '--submit-paid') {
    const camera = JSON.parse(readFileSync(dir + 'camera.json'))
    const png = readFileSync(dir + 'depth.png')
    const prompt =
      process.env.PROMPT ||
      'Architectural photograph of an unoccupied gallery landing in a deep underground settlement. Weathered concrete, muted painted steel, warm practical fixtures, wall-mounted vents and pipe risers. Retain the architectural proportions, aged surfaces, and clear walking path.'
    const digest = createHash('sha256')
      .update(png)
      .update(JSON.stringify({ prompt, camera }))
      .digest('hex')
    const reqFile = 'request-' + digest + '.json'
    if (!existsSync(dir + reqFile)) {
      const { id: assetId } = await request('/assets', {
        asset: {
          displayName: 'Deepwell depth',
          base64: 'data:image/png;base64,' + png.toString('base64'),
        },
      })
      if (!assetId) throw Error('No input asset ID returned.')
      const body = {
        targetFrames: [{ camera, depth: { logDepthAsset: { assetId }, zMin: 0.1, zMax: 160 } }],
        contextFrames: [],
        prompt,
        enhancePrompt: false,
        modelParameters: { seed: 48291 },
        returnDepth: false,
      }
      save(reqFile, { key: randomUUID(), body })
    }
    const { key, body } = JSON.parse(readFileSync(dir + reqFile))
    const op = await request('/tasks:atlasChisel', body, key)
    if (!op.id) throw Error('Missing operation ID')
    id = op.id
    save('operation.json', { id })
  } else id = JSON.parse(readFileSync(dir + 'operation.json')).id
  for (let i = 0; i < 180; i++) {
    const op = await request('/operations/' + encodeURIComponent(id))
    if (op.done) {
      if (op.error) throw Error(JSON.stringify(op.error))
      const url = op.response.frames[0].imageAsset.url
      const file = await fetch(url)
      if (!file.ok) throw Error('Unable to download result')
      writeFileSync(dir + 'result.png', Buffer.from(await file.arrayBuffer()))
      console.log('Saved AtlasChisel result')
      process.exit(0)
    }
    await wait(5000)
  }
  throw Error('Remote operation may still be running. Resume polling with --resume.')
}
