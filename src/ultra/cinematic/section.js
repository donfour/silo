// Metres. The cast work and its lightmaps were authored on the original
// survey. Keep shared dimensions here for the vertex shader and walker.
export const section = {
  core: 1.062,
  outer: 0.849,
  inset: 0.367,
  bay: 0.17,
  shoulder: 0.075,
  peak: 0.29,
  end: 0.52,
  smaller: 0.48,
}
export const sectionGLSL = Object.entries(section)
  .map(([key, value]) => 'const float section_' + key + '=' + value + ';')
  .join('\n')

const ease = (x) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}
export function stairEdge(floor, fraction) {
  const { outer, shoulder, peak, end, bay, smaller } = section
  const row = (floor + 78) % 6
  const span = row === 1 ? bay : row === 4 ? bay * smaller : 0
  const widened = ease((fraction - shoulder) / (peak - shoulder)) * ease((end - fraction) / (end - peak))
  return 8.03 * (outer + span * widened) - 0.62
}
