import { readFileSync, writeFileSync } from 'node:fs'
const list = [
  'three/LICENSE',
  '@dimforge/rapier3d-compat/LICENSE',
  '@sparkjsdev/spark/LICENSE',
  'postprocessing/LICENSE.md',
  'lucide/LICENSE',
  'meshoptimizer/LICENSE.md',
  '@fontsource/ibm-plex-mono/LICENSE',
  '@fontsource/barlow-condensed/LICENSE',
  '@fontsource-variable/manrope/LICENSE',
]
const parts = list.map((file) => file + '\n\n' + readFileSync('node_modules/' + file, 'utf8'))
parts.push(
  'Basis Universal transcoder — Copyright 2019-2022 Binomial LLC. Apache License 2.0.\n\n' +
    readFileSync('node_modules/@dimforge/rapier3d-compat/LICENSE', 'utf8'),
)
writeFileSync('public/THIRD_PARTY.txt', parts.join('\n\n-----------------------------------\n\n'))
