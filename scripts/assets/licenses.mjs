import { copyFileSync } from 'node:fs'

// The live application embeds the meshoptimizer decoder. Other build tools
// and the offline generator are not shipped to visitors.
copyFileSync('node_modules/meshoptimizer/LICENSE.md', 'public/THIRD_PARTY.txt')
