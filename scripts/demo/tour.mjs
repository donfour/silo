// Eight camera paths through the default city. x and z are local to a radial bay.
// Lowercase coordinates place the lens, uppercase coordinates set the focus point.
export const times = [4, 3.75, 3.25, 3.5, 4.75, 3.5, 3.5, 3.75]
export function path(shot, u, time) {
  const { sin, cos, PI, hypot } = Math
  const p = u - (0.38 * sin(2 * PI * u)) / (2 * PI),
    s = p * p * (3 - 2 * p)
  const bob = (walked) => 0.012 * sin(walked * 8.48)
  const base = (f, a, x, y, z, X, Y, Z, lens = 65) => ({ f, a, x, y, z, X, Y, Z, lens })
  const f = (i) => -((2 * PI) / 3) * ((42 - i) % 3)
  switch (shot) {
    case 0: {
      const x = -1.66 + 2.19 * p
      return base(
        42,
        0,
        x,
        1.8 + 0.31 * s,
        Math.sqrt(18.53 ** 2 - x * x),
        3.11 - 4.12 * p,
        0.29 + 0.95 * s,
        0,
        68 - 3 * p,
      )
    }
    case 1: {
      const d = 8.67 * p
      return base(
        42,
        0,
        0.5 - 0.95 * p,
        1.72 + bob(d),
        16.29 - d,
        -0.33 - 1.67 * s,
        1.75 + 0.43 * s,
        3.95,
        65,
      )
    }
    case 2: {
      const a = 0.27 + 1.05 * p,
        r = 5.48,
        h = 1.81 + (4.5 * (a - 1.82 / 6.85)) / ((2 * PI) / 3 - (2 * 1.82) / 6.85)
      return base(42, -a, 0, h + bob(p * 6), r, -4.02, h + 1.27, 4.25 + 0.65 * p, 69)
    }
    case 3: {
      const a = f(41) - 0.287 + 0.355 * p,
        r = 20.05 + 0.24 * s
      return base(41, a, 0, 1.702 + bob(p * 7.11), r, 8.8, 1.25, 18.0 + 2.81 * s, 68)
    }
    case 4: {
      const d = 5.25 * (1 - (1 - u) ** 1.41)
      return base(
        41,
        f(41),
        -0.06 - 0.48 * s,
        1.686 + bob(d) - 0.09 * s,
        19.54 + d,
        0.1 + 0.58 * s,
        1.66 - 0.34 * s,
        28.1,
        67,
      )
    }
    case 5: {
      const d = 6.6 * p
      return base(
        92,
        f(92),
        0.23 - 0.56 * s,
        1.63 + bob(d),
        23.54 + d,
        1.85 - 2.3 * s,
        1.38 + 0.08 * s,
        26.85 + d,
        68,
      )
    }
    case 6: {
      return base(
        92,
        f(92) - PI / 6,
        -0.38 + 0.715 * p,
        1.66 + 0.61 * p,
        17.78 - 2.64 * p,
        -1.21 + 1.37 * p,
        1.06 - 1.12 * s,
        11.8,
        67,
      )
    }
    case 7: {
      const a = -0.8 + 0.15 * p
      return base(
        42,
        a,
        0,
        0.19 + 4.14 * p,
        11.46,
        -0.61 + 0.61 * p,
        12.11 + 13.33 * s,
        2.74 + 6.28 * s,
        78,
      )
    }
  }
}
