import sharp from 'sharp'
import { NodeIO, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import {
  meshopt,
  simplify,
  dedup,
  weld,
  prune,
  textureCompress,
  flatten,
  join,
} from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { execFileSync } from 'node:child_process'
import { readFileSync, cpSync, existsSync, chmodSync, mkdirSync } from 'node:fs'
import { join as pathJoin } from 'node:path'
const textures = [
  'concrete_panels',
  'concrete_slab_wall_02',
  'hangar_concrete_floor',
  'metal_plate_02',
  'green_metal_rust',
  'dirty_tiles',
  'old_wood_floor',
  'wood_textured_concrete',
  'rusty_metal_04',
  'metal_grate_rusty',
]
const folder = 'public/assets/'
for (const type of ['models', 'textures']) mkdirSync(folder + type, { recursive: true })
if (!process.argv.includes('--models')) {
  cpSync('node_modules/three/examples/jsm/libs/basis', folder + 'basis', { recursive: true })
  for (const [kind, size] of [
    ['surface', 512],
    ['stone', 1024],
  ]) {
    const files = []
    for (const id of textures) {
      const path = '.sources/' + id + '/'
      const read = async (name) =>
        sharp(path + name + '.jpg')
          .resize(size, size)
          .removeAlpha()
          .toColourspace('srgb')
          .raw()
          .toBuffer()
      const packed = kind === 'surface'
      const raw = await read(packed ? 'nor_gl' : 'Diffuse')
      const data = packed ? await read('Rough') : existsSync(path + 'AO.jpg') ? await read('AO') : null
      for (let i = 0; i < raw.length; i += 3) {
        if (packed) raw[i + 2] = data[i]
        else if (data)
          for (let j = 0; j < 3; j++) raw[i + j] = raw[i + j] * (0.25 + (0.75 * data[i]) / 255)
      }
      const out = path + kind + '.png'
      files.push(out)
      await sharp(raw, { raw: { width: size, height: size, channels: 3 } })
        .flip()
        .png()
        .toFile(out)
    }
    const platform = process.platform === 'win32' ? 'win' : process.platform
    const bin =
      process.env.BASISU ||
      pathJoin(
        'node_modules',
        'basisu',
        'bin',
        platform,
        process.arch === 'x64' ? 'x64_sse' : process.arch,
        platform === 'win' ? 'basisu.exe' : 'basisu',
      )
    if (!process.env.BASISU && platform !== 'win') chmodSync(bin, 0o755)
    execFileSync(
      bin,
      [
        '-tex_array',
        '-tex_type',
        '2darray',
        '-ktx2',
        '-mipmap',
        ...(kind === 'surface'
          ? ['-linear', '-uastc', '-uastc_level', '1', '-uastc_rdo_l', '1.3']
          : ['-q', '200']),
        ...files,
        '-output_file',
        folder + 'textures/' + kind + '.ktx2',
      ],
      { stdio: 'inherit' },
    )
  }
}
if (process.argv.includes('--textures')) process.exit(0)
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
for (const [id, data] of Object.entries(JSON.parse(readFileSync('references/assets.json')))) {
  if (!data[id + '.gltf']) continue
  const doc = await io.read('.sources/' + id + '/' + id + '.gltf')
  doc.setLogger(new Logger(Logger.Verbosity.WARN))
  for (const m of doc.getRoot().listMaterials())
    m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null)
  const count = () =>
    doc
      .getRoot()
      .listMeshes()
      .flatMap((m) => m.listPrimitives())
      .reduce((s, p) => s + p.getIndices().getCount() / 3, 0)
  const before = count()
  await doc.transform(
    prune(),
    dedup(),
    flatten(),
    join(),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, 5200 / before), error: 0.002 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 85 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  )
  console.log(id, before, count())
  await io.write(folder + 'models/' + id + '.glb', doc)
}
