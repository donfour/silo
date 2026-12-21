// Camera in metres, Z up. Rotate the camera and aim point together with the
// landing so the same close-up can be compared across maintenance districts.
const revised = process.env.CINEMATIC === '1'
export const positions = []
for (const k of [0, -13, -67]) {
  const angle = (k * 2 * Math.PI) / 3
  function world([x, y, z]) {
    return [
      x * Math.cos(angle) - y * Math.sin(angle),
      x * Math.sin(angle) + y * Math.cos(angle),
      z + k * 4.94,
    ]
  }
  function view(camera, target, lens = 21) {
    positions.push([...world(camera), ...world(target), lens, 0])
  }
  if (!k) {
    view(revised ? [5.67, 1.43, 1.67] : [6.11, 1.6, 1.67], [4.1, 5.36, 3.04])
    view([3, 5.196, 4.14], [-1.33, 6.31, 5.85])
    if (revised) {
      view([18.66, -2.46, 1.67], [19.21, 3.1, 1.65], 19)
      view([13.47, -0.57, 1.67], [14.23, -2.51, 0.09], 25)
    } else {
      view([18.81, 0, 1.67], [18.39, 4.87, 1.58])
      view([14.4, -0.95, 1.67], [14.67, -3.71, 0.52], 24)
    }
    view(revised ? [6.1, 0.22, 1.67] : [6.75, 0.22, 1.67], [4.12, 0.48, 2.39], 31)
    view(revised ? [5.65, -1.76, 1.67] : [6.4, -1.99, 1.67], [5.18, -5.03, -0.76])
  } else view([8.7, 0, 1.67], [4.22, 1.02, 2.16], 25)
}
