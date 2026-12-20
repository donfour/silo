import * as THREE from 'three'

// Footprint in local XZ. Round ends stay circular at the design dimensions.
function slot(path: THREE.Path, x: number, z: number, w: number, d: number, ccw = false) {
  const rad = w * 0.5,
    span = (d - w) * 0.5
  if (ccw) {
    path.absarc(x, z + span, rad, 0, Math.PI, false)
    path.absarc(x, z - span, rad, Math.PI, 2 * Math.PI, false)
  } else {
    path.absarc(x, z + span, rad, Math.PI, 0, true)
    path.absarc(x, z - span, rad, 0, -Math.PI, true)
  }
  path.closePath()
}
function cast(path: THREE.Shape, r: number) {
  const shape = new THREE.ExtrudeGeometry(path, {
    depth: 1 - r * 2,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 1,
    curveSegments: 4,
  })
  shape.computeBoundingBox()
  const size = shape.boundingBox!.getSize(new THREE.Vector3())
  return shape
    .center()
    .rotateX(-Math.PI / 2)
    .scale(1 / size.x, 1 / size.z, 1 / size.y)
}
export function strip() {
  const path = new THREE.Shape()
  slot(path, 0, 0, 0.214, 1.54)
  return cast(path, 0.012)
}
export function bridgeWeb() {
  const path = new THREE.Shape()
  path.moveTo(-1.44, -5.41)
  path.lineTo(-1.44, 5.41)
  path.lineTo(1.44, 5.41)
  path.lineTo(1.44, -5.41)
  path.closePath()
  for (let j = 0; j < 3; j++) {
    const hole = new THREE.Path()
    slot(hole, 0, (j - 1) * 3.53, 1.82, 3.26, true)
    path.holes.push(hole)
  }
  return cast(path, 0.053)
}

// Welded sash with a recessed rubber seal. The opening has a real return so
// that crossing the window changes the amount of the pane in view.
export function port() {
  const path = new THREE.Shape()
  const shape = (p: THREE.Path, x: number, y: number, r: number) => {
    p.moveTo(-x + r, -y)
    p.lineTo(x - r, -y)
    p.quadraticCurveTo(x, -y, x, -y + r)
    p.lineTo(x, y - r)
    p.quadraticCurveTo(x, y, x - r, y)
    p.lineTo(-x + r, y)
    p.quadraticCurveTo(-x, y, -x, y - r)
    p.lineTo(-x, -y + r)
    p.quadraticCurveTo(-x, -y, -x + r, -y)
    p.closePath()
  }
  shape(path, 0.86, 0.48, 0.16)
  const inner = new THREE.Path()
  shape(inner, 0.793, 0.414, 0.108)
  path.holes.push(inner)
  return new THREE.ExtrudeGeometry(path, { depth: 0.22, bevelEnabled: false, curveSegments: 2 })
    .center()
    .scale(1 / 1.72, 1 / 0.96, 1 / 0.22)
}
