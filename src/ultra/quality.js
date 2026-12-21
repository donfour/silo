// These are equivalent widths at the original 2:1 camera gate. Keep the
// same pixel budget on other aspect ratios, including portrait phones.
export const presets = ['low', 'medium', 'best']
export function graphics(preset, width, height, { apple, mobile, software }) {
  const tier = presets.indexOf(preset)
  const widths = apple
    ? [640, 960, 1280]
    : software
      ? [480, 640, 960]
      : mobile
        ? [800, 1280, 1600]
        : [960, 1600, 1920]
  const budget = widths[tier] ** 2 / 2
  const aspect = Math.min(4, Math.max(0.25, width / Math.max(1, height)))
  const round = (n) => Math.max(4, Math.round(n / 4) * 4)
  return {
    width: round(Math.sqrt(budget * aspect)),
    height: round(Math.sqrt(budget / aspect)),
    msaa: !apple && !software && tier > 0,
    compact: apple || preset === 'low',
  }
}
