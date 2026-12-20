// All assets are CC0. Use upstream checksums and leave sources in a local build cache.
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
const run = promisify(execFile)
const textures = [
  'concrete_panels',
  'concrete_wall_004',
  'hangar_concrete_floor',
  'rusty_metal_02',
  'metal_plate_02',
  'green_metal_rust',
  'dirty_tiles',
  'old_wood_floor',
  'wood_textured_concrete',
  'rusty_metal_04',
  'concrete_slab_wall_02',
  'metal_grate_rusty',
]
const models = [
  'industrial_storage_cart',
  'potted_plant_01',
  'potted_plant_02',
  'metal_toolbox',
  'propane_tank',
  'vintage_cabinet_01',
  'mid_century_lounge_chair',
  'wooden_crate_01',
  'power_box_01',
  'painted_wooden_chair_02',
  'portable_welding_cart',
  'sofa_02',
]
async function get(path, f) {
  await mkdir(dirname(path), { recursive: true })
  const validate = async () => {
    try {
      const buf = await readFile(path)
      return f.md5 ? createHash('md5').update(buf).digest('hex') === f.md5 : JSON.parse(buf)
    } catch {
      return false
    }
  }
  if (!(await validate())) {
    await run('curl', [
      '-fLsS',
      '--retry',
      '2',
      '--max-time',
      '65',
      '-A',
      'Deepwell/1.0 scene builder',
      f.url,
      '-o',
      path,
    ])
    if (!(await validate())) throw Error('Checksum mismatch ' + path)
  }
}
const manifest = {}
const queue = []
for (const k of [...textures, ...models]) {
  queue.push(async () => {
    const dir = '.sources/' + k + '/'
    await get(dir + 'files.json', { url: 'https://api.polyhaven.com/files/' + k })
    const d = JSON.parse(await readFile(dir + 'files.json'))
    const entries = {}
    if (models.includes(k)) {
      const f = d.gltf['1k'].gltf
      entries[k + '.gltf'] = f
      for (const [key, value] of Object.entries(f.include)) entries[key] = value
    } else {
      for (const m of ['Diffuse', 'nor_gl', 'Rough', 'AO'])
        if (d[m]?.['1k']?.jpg) entries[m + '.jpg'] = d[m]['1k'].jpg
    }
    manifest[k] = Object.fromEntries(
      Object.entries(entries).map(([p, { url, md5 }]) => [p, { url, md5 }]),
    )
    for (const [p, f] of Object.entries(entries)) queue.push(() => get(dir + p, f))
  })
}
let fails = 0
async function work() {
  while (queue.length) {
    try {
      await queue.shift()()
    } catch (e) {
      console.warn(e.message)
      fails++
    }
  }
}
await Promise.all(Array.from({ length: 7 }, work))
await mkdir('references', { recursive: true })
await writeFile(
  'references/assets.json',
  JSON.stringify(Object.fromEntries([...textures, ...models].map((k) => [k, manifest[k]])), null, 2),
)
console.log('downloads complete, failures:', fails)
if (fails) process.exitCode = 1
