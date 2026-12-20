import * as THREE from 'three'
import { R, S, c, start, service, angle, elevation, rng } from '../config'
import { type Builder, M, radial, vec, yaw } from './Builder'

// Build one indexed mesh per outfit from elliptical rings. Profile coordinates
// are [height, lateral offset, forward offset, half breadth, half depth] in metres.
type Ring = [number, number, number, number, number]
export function resident(kind: number) {
  const p: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const porter = kind === 1,
    long = kind === 2
  const shell = (dye: number, rings: Ring[], n = 9) => {
    const start = p.length / 3
    for (let j = 0; j < rings.length; j++) {
      const [y, x, z, w, d] = rings[j]
      for (let k = 0; k < n; k++) {
        const a = (k * Math.PI * 2) / n
        const ripple = 1 + 0.037 * Math.sin(k * 5 + j * 3 + kind)
        p.push(x + w * Math.sin(a) * ripple, y, z + d * Math.cos(a) * ripple)
        uv.push(dye, y)
        const i = start + j * n + k,
          next = start + j * n + ((k + 1) % n)
        if (j) idx.push(i - n, next - n, i, i, next - n, next)
      }
    }
    const top = start + (rings.length - 1) * n
    for (let k = 1; k < n - 1; k++) idx.push(start, start + k + 1, start + k, top, top + k, top + k + 1)
  }
  // Boots, overalls and side seams
  for (const s of [-1, 1]) {
    const x = s * (long ? 0.101 : 0.132),
      z = (porter ? 0.115 : 0.058) * s
    shell(1, [
      [0.002, x, z + 0.054, 0.081, 0.16],
      [0.049, x, z + 0.057, 0.083, 0.164],
      [0.092, x, z + 0.049, 0.078, 0.145],
      [0.136, x, z, 0.07, 0.094],
      [0.22, x, z, 0.057, 0.081],
    ])
    shell(2, [
      [0.124, x, z, 0.079, 0.088],
      [0.18, x, z, 0.083, 0.103],
      [0.225, x, z, 0.072, 0.094],
      [0.31, x, z, 0.084, 0.103],
      [0.45, x, z + 0.022, 0.082, 0.104],
      [0.51, x, z + 0.041, 0.074, 0.095],
      [0.537, x, z + 0.02, 0.091, 0.11],
      [0.74, s * 0.101, 0.012, 0.102, 0.118],
      [0.9, s * 0.096, 0, 0.113, 0.121],
      [0.99, s * 0.088, 0, 0.104, 0.124],
    ])
  }
  shell(
    0,
    [
      [long ? 0.555 : 0.793, 0, 0, 0.24, 0.175],
      [0.867, 0, 0, 0.223, 0.153],
      [0.99, 0, 0.006, 0.205, 0.16],
      [1.06, 0, 0.006, 0.201, 0.141],
      [1.109, 0, 0.013, 0.189, 0.144],
      [1.22, 0, 0.024, 0.207, 0.156],
      [1.324, 0, 0.03, 0.226, 0.155],
      [1.406, 0, 0.023, 0.238, 0.128],
      [1.453, 0, 0.018, 0.191, 0.119],
      [1.506, 0, 0.023, 0.081, 0.092],
    ],
    14,
  )
  shell(1, [
    [1, 0, 0.012, 0.219, 0.162],
    [1.052, 0, 0.012, 0.215, 0.16],
  ])
  shell(3, [
    [1.427, 0, 0.032, 0.085, 0.08],
    [1.604, 0, 0.057, 0.073, 0.075],
  ])
  // Chin, cheekbones, brow and crown
  const u = porter ? 0.095 : 0.067
  shell(
    3,
    [
      [1.5, 0, u + 0.056, 0.043, 0.061],
      [1.532, 0, u + 0.021, 0.078, 0.094],
      [1.588, 0, u + 0.007, 0.099, 0.112],
      [1.654, 0, u, 0.102, 0.119],
      [1.704, 0, u - 0.008, 0.096, 0.116],
      [1.744, 0, u - 0.01, 0.066, 0.077],
      [1.759, 0, u - 0.01, 0.019, 0.02],
    ],
    14,
  )
  shell(
    3,
    [
      [1.568, 0, u + 0.103, 0.021, 0.015],
      [1.59, 0, u + 0.116, 0.016, 0.024],
      [1.641, 0, u + 0.106, 0.01, 0.009],
    ],
    6,
  )
  for (const s of [-1, 1]) {
    shell(
      1,
      [
        [1.602, s * 0.042, u + 0.107, 0.021, 0.007],
        [1.611, s * 0.042, u + 0.109, 0.019, 0.006],
      ],
      7,
    )
    shell(
      3,
      [
        [1.557, s * 0.093, u, 0.01, 0.018],
        [1.61, s * 0.098, u, 0.015, 0.02],
        [1.627, s * 0.096, u, 0.008, 0.015],
      ],
      7,
    )
  }
  if (porter) {
    shell(
      5,
      [
        [1.64, 0, u, 0.125, 0.13],
        [1.683, 0, u - 0.01, 0.128, 0.137],
        [1.754, 0, u - 0.012, 0.105, 0.116],
        [1.789, 0, u - 0.019, 0.062, 0.073],
        [1.804, 0, u - 0.026, 0.009, 0.012],
      ],
      12,
    )
    shell(0, [
      [1.644, 0, u, 0.13, 0.138],
      [1.66, 0, u, 0.13, 0.14],
    ])
    shell(5, [
      [1, 0, -0.186, 0.162, 0.102],
      [1.06, 0, -0.213, 0.199, 0.104],
      [1.366, 0, -0.176, 0.195, 0.132],
      [1.442, 0, -0.143, 0.145, 0.095],
    ])
    shell(1, [
      [1.183, 0, -0.193, 0.205, 0.135],
      [1.218, 0, -0.193, 0.206, 0.134],
    ])
  } else {
    if (!long) {
      shell(
        5,
        [
          [1.643, 0, u, 0.112, 0.125],
          [1.669, 0, u - 0.004, 0.12, 0.136],
          [1.701, 0, u - 0.004, 0.114, 0.132],
          [1.77, 0, u - 0.021, 0.089, 0.105],
          [1.792, 0, u - 0.019, 0.011, 0.013],
        ],
        14,
      )
      shell(
        1,
        [
          [1.632, 0, u + 0.104, 0.118, 0.099],
          [1.659, 0, u + 0.103, 0.122, 0.104],
        ],
        14,
      )
    } else
      shell(
        4,
        [
          [long ? 1.39 : 1.54, 0, u - 0.083, 0.111, 0.068],
          [1.607, 0, u - 0.071, 0.112, 0.086],
          [1.668, 0, u - 0.009, 0.114, 0.122],
          [1.7, 0, u - 0.004, 0.112, 0.137],
          [1.745, 0, u - 0.01, 0.088, 0.11],
          [1.777, 0, u - 0.04, 0.047, 0.06],
          [1.785, 0, u - 0.04, 0.014, 0.011],
        ],
        13,
      )
    if (long)
      shell(4, [
        [1.63, 0, u - 0.142, 0.061, 0.055],
        [1.694, 0, u - 0.156, 0.081, 0.093],
        [1.778, 0, u - 0.14, 0.05, 0.053],
      ])
    shell(5, [
      [1.41, 0, 0.032, 0.187, 0.145],
      [1.47, 0, 0.042, 0.16, 0.159],
      [1.507, 0, 0.023, 0.139, 0.144],
      [1.542, 0, 0.016, 0.12, 0.134],
    ])
  }
  // Rolled collar, shoulder webbing and an inset utility pouch.
  shell(0, [
    [1.387, 0, 0.014, 0.187, 0.152],
    [1.433, 0, 0.018, 0.181, 0.147],
    [1.455, 0, 0.018, 0.166, 0.135],
  ])
  if (!long) {
    for (const side of [-1, 1])
      shell(5, [
        [1.029, side * 0.125, 0.102, 0.026, 0.025],
        [1.232, side * 0.137, 0.154, 0.028, 0.023],
        [1.368, side * 0.151, 0.125, 0.031, 0.027],
        [1.442, side * 0.163, 0.074, 0.026, 0.078],
        [1.46, side * 0.152, 0.034, 0.02, 0.064],
      ])
    shell(5, [
      [0.846, 0.104, 0.144, 0.076, 0.057],
      [0.868, 0.104, 0.152, 0.092, 0.067],
      [1.018, 0.104, 0.138, 0.093, 0.069],
      [1.033, 0.104, 0.128, 0.087, 0.068],
    ])
    shell(1, [
      [0.96, 0.104, 0.143, 0.095, 0.072],
      [0.979, 0.104, 0.143, 0.095, 0.072],
    ])
  } else {
    shell(0, [
      [1.137, 0, -0.081, 0.177, 0.137],
      [1.314, 0, -0.076, 0.213, 0.16],
      [1.46, 0, -0.092, 0.166, 0.143],
      [1.525, 0, -0.058, 0.125, 0.115],
    ])
  }
  // Pockets and sleeves, with a folded arm on the listener.
  for (const s of [-1, 1]) {
    const bent = long || (s === 1 && !porter)
    const wrist = bent ? 1.196 : 0.892
    const wx = s * (bent ? 0.095 : 0.21),
      wz = bent ? 0.217 : 0.14
    const elbow = bent ? 1.085 : 1.135
    shell(0, [
      [elbow - 0.04, s * 0.257, 0.053, 0.062, 0.078],
      [elbow + 0.054, s * 0.267, 0.012, 0.081, 0.098],
      [1.194, s * 0.252, 0.009, 0.08, 0.083],
      [1.318, s * 0.224, 0.011, 0.092, 0.098],
      [1.403, s * 0.199, 0.021, 0.084, 0.087],
      [1.448, s * 0.188, 0.016, 0.05, 0.071],
    ])
    shell(0, [
      [wrist - 0.04, wx, wz, 0.062, 0.079],
      [(wrist + elbow) * 0.5, s * 0.225, (wz + 0.066) * 0.62, 0.092, 0.09],
      [elbow + 0.025, s * 0.261, 0.038, 0.08, 0.101],
    ])
    shell(1, [
      [wrist - 0.067, wx, wz, 0.068, 0.069],
      [wrist - 0.017, wx, wz, 0.07, 0.074],
    ])
    shell(3, [
      [wrist - 0.124, wx, wz + 0.031, 0.041, 0.052],
      [wrist - 0.06, wx, wz + 0.018, 0.055, 0.056],
      [wrist - 0.03, wx, wz, 0.035, 0.034],
    ])
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function residents(g: Builder, f: number) {
  if (g.lod > 1 || g.economy) return
  const a = angle(f),
    y = elevation(f),
    rand = rng(c.seed + 193 * f)
  function stand(
    b: number,
    x: number,
    z: number,
    turn: number,
    size: number,
    dye: number,
    kind: number,
  ) {
    g.put(
      kind === 1 ? 'porter' : kind === 2 ? 'coat' : 'worker',
      radial(b, z, y + 0.016, x),
      yaw(b + turn),
      vec(size, size, size),
      M.Cloth,
      dye,
      0,
      0,
      rand(),
    )
    g.shadow(b, x, y + 0.014, z, 0.91, 0.66)
    g.shadow(b, x, y + 0.01, z, 1.85, 1.63)
    g.solid(b, x, y + 0.87, z, 0.485, 1.72, 0.434)
  }
  if (f === start || (f % 5 === 1 && !service(f))) {
    // Keep the middle of the span clear for walkers and carts.
    const z = (S + R) * 0.5 - 1.74
    stand(a, 1.14, z + 1.16, Math.PI + 0.42, 1.064, 0x473d34, 0)
    stand(a, 1.02, z - 0.31, 0.24, 0.99, 0x30373b, 2)
    stand(a, -1.17, z - 1.34, -1.16, 1.02, 0x404240, 1)
  }
  if (f % 2 === 0 && !service(f)) {
    for (const j of [1, -2, 5, -5, -3, -1, -4]) {
      if (j > 1 && rand() > 0.55) continue
      const d = a + (j * 4 * Math.PI) / c.radialSegments
      stand(d, 0.66, R + 0.77, Math.PI + 0.17, 1, 0x65625a, 1)
      if (j === -2 || j === 1) stand(d, -0.29, R + 0.85, 1.77, 0.945, 0x82746a, 2)
    }
  }
}
