import { globSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { writeWorker } from './scripts/assets/worker.mjs'
import { packageAssets } from './scripts/assets/delivery.mjs'

// Weight the files selected for this device without HEAD requests or a
// dependency on Content-Length (which can be absent or compressed).
const root = resolve('src/ultra')
packageAssets(root)
const sizes = Object.fromEntries(
  globSync('*/**/*.{bin,rgb,webp,ktx,gz}', { cwd: root }).map((file) => [
    './' + file.replaceAll('\\', '/'),
    statSync(resolve(root, file)).size,
  ]),
)

// The same build can run at /, a GitHub Pages project path or a custom domain.
export default defineConfig({
  base: './',
  define: { __ASSET_BYTES__: JSON.stringify(sizes) },
  plugins: [
    {
      name: 'silo-offline',
      apply: 'build',
      writeBundle(options) {
        writeWorker(options.dir)
      },
    },
  ],
})
