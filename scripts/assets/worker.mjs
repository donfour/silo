import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// All URLs are relative to sw.js, including when hosted at /silo/.
// The app shell is replaced as a unit. Large, individually hashed files can
// be reused across releases without keeping a second copy of the city.
export function writeWorker(dir) {
  const shell = ['./', 'manifest.webmanifest', 'favicon.svg']
  for (const file of readdirSync(join(dir, 'icons')).sort()) shell.push('icons/' + file)
  const scene = []
  for (const file of readdirSync(join(dir, 'assets')).sort()) {
    const small = /\.(css|js|woff2)$|^(paper|steps|dust)-/.test(file)
    ;(small ? shell : scene).push('assets/' + file)
  }
  const revision = createHash('sha256')
  for (const file of shell) revision.update(readFileSync(join(dir, file === './' ? 'index.html' : file)))
  const release = revision.digest('hex').slice(0, 16)
  const source = readFileSync('src/service-worker.js', 'utf8')
  writeFileSync(
    join(dir, 'sw.js'),
    [
      'const RELEASE = ' + JSON.stringify(release),
      'const SHELL = ' + JSON.stringify(shell),
      'const SCENE = ' + JSON.stringify(scene),
      source,
    ].join('\n'),
  )
}
