// A stitched surface model. Each horizontal section describes height, half-width,
// front/back radius and an optional centre offset. Distances are in metres.
import type { Survey } from './pointClouds'
type Section = [number, number, number, number?, number?]
const tau = Math.PI * 2

export function pedestrian(out: Survey, id: number, density: number) {
  const random = out.random
  const near = id === 1
  const emit = (x: number, y: number, z: number, brightness: number, bone: number, s = 1) => {
    const f = brightness * (0.5 + random() * 0.78)
    out.dot(
      x,
      y,
      z,
      near ? [f * 0.35, f, f * 0.87] : [f * 0.34, f * 0.68, f],
      s * (near ? 1.38 : 1.55),
      id,
      bone,
    )
  }
  function loft(rings: Section[], count: number, bone = 0, cloth = 0, level = 1, start = 0, arc = tau) {
    const min = rings[0][0],
      span = rings[rings.length - 1][0] - min
    for (let i = 0; i < count * density; i++) {
      const y = min + random() * span,
        angle = start + random() * arc
      let j = 1
      while (rings[j][0] < y) j++
      const lo = rings[j - 1],
        hi = rings[j],
        frac = (y - lo[0]) / (hi[0] - lo[0])
      const at = (k: number) => (lo[k] || 0) * (1 - frac) + (hi[k] || 0) * frac
      const sn = Math.sin(angle),
        cs = Math.cos(angle)
      const wrinkle =
        cloth *
        (0.0035 * Math.sin(y * 104 + 5 * sn + 3 * cs) +
          0.0045 * Math.sin(y * 52 + 6 * cs) +
          0.003 * Math.sin(angle * 13 + y * 17))
      const x = at(3) + (at(1) + wrinkle) * sn
      let z = at(4) + (at(2) + wrinkle) * cs
      if (y > 1.55 && bone === 0 && cs > 0.6) {
        const nose = Math.exp(-x * x * 2600)
        z += nose * 0.029 * Math.exp(-Math.pow((y - 1.641) / 0.028, 2))
        z +=
          Math.exp(-x * x * 500) *
          (0.008 * Math.exp(-Math.pow((y - 1.609) / 0.007, 2)) -
            0.005 * Math.exp(-Math.pow((y - 1.624) / 0.006, 2)))
        z -= 0.012 * Math.exp(-Math.pow((Math.abs(x) - 0.037) / 0.018, 2) - Math.pow((y - 1.664) / 0.009, 2))
      }
      // Leave the back of the scan in shadow. Grazing angles catch more light.
      const facing = 0.79 * cs + 0.61 * sn
      const edge = Math.pow(1 - Math.abs(facing), 2.7)
      const light = (facing < -0.12 ? 0.11 : 0.36 + 0.32 * Math.max(0, cs - sn * 0.4)) + edge * 0.9
      emit(x, y, z, level * light * (1 + wrinkle * 29), bone, 0.66 + random() * 0.62)
    }
  }
  function piping(points: [number, number, number][], bone: number, intensity: number) {
    if (!near) return
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 156 * density)
      for (let j = 0; j < n; j++) {
        const t = j / n
        emit(
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
          intensity,
          bone,
          0.84,
        )
      }
    }
  }
  // Face, skull, hair, ears, neck, raised collar, jacket and rucksack.
  loft(
    [
      [1.55, 0.026, 0.029, 0, 0.085],
      [1.568, 0.054, 0.073, 0, 0.052],
      [1.611, 0.081, 0.103, 0, 0.025],
      [1.663, 0.087, 0.111, 0, 0.022],
      [1.71, 0.085, 0.105, 0, 0.018],
      [1.76, 0.064, 0.078, 0, 0.01],
      [1.78, 0.02, 0.025],
    ],
    2600,
    0,
    0,
    1.07,
  )
  loft(
    [
      [1.671, 0.088, 0.114, 0, 0.017],
      [1.72, 0.098, 0.121, 0, 0.02],
      [1.772, 0.079, 0.09, 0, 0.026],
      [1.798, 0.047, 0.055, 0, 0.019],
      [1.804, 0.012, 0.014, 0, 0.027],
    ],
    1560,
    0,
    0.87,
    0.88,
    0.93,
    tau - 1.65,
  )
  loft(
    [
      [1.708, 0.086, 0.111, 0, 0.022],
      [1.741, 0.096, 0.124, 0, 0.027],
      [1.777, 0.079, 0.094, 0, 0.023],
      [1.801, 0.039, 0.05, 0, 0.023],
      [1.806, 0.005, 0.004, 0, 0.023],
    ],
    610,
    0,
    1,
    0.9,
    -0.73,
    1.67,
  )
  loft(
    [
      [1.434, 0.085, 0.078],
      [1.564, 0.064, 0.067],
      [1.619, 0.068, 0.072],
    ],
    510,
  )
  loft(
    [
      [0.806, 0.194, 0.134, 0, -0.009],
      [0.835, 0.203, 0.147],
      [0.868, 0.207, 0.146],
      [0.98, 0.195, 0.134],
      [1.07, 0.182, 0.126],
      [1.18, 0.194, 0.139],
      [1.325, 0.217, 0.154],
      [1.395, 0.224, 0.131],
      [1.435, 0.178, 0.106],
      [1.472, 0.082, 0.076],
    ],
    7200,
    0,
    1,
    0.83,
  )
  loft(
    [
      [1.38, 0.169, 0.127, 0, -0.023],
      [1.454, 0.134, 0.103, 0, -0.02],
      [1.51, 0.106, 0.087, 0, -0.009],
    ],
    900,
    0,
    1,
    0.84,
    0.47,
    tau - 0.94,
  )
  loft(
    [
      [0.965, 0.146, 0.053, 0, -0.17],
      [1.01, 0.194, 0.094, 0, -0.188],
      [1.27, 0.19, 0.102, 0, -0.18],
      [1.39, 0.17, 0.073, 0, -0.166],
      [1.434, 0.107, 0.05, 0, -0.136],
    ],
    2100,
    0,
    0.55,
    0.59,
  )
  piping(
    [
      [0, 0.823, 0.15],
      [0, 1.066, 0.131],
      [0, 1.31, 0.162],
      [0, 1.45, 0.09],
    ],
    0,
    1.36,
  )
  for (const side of [-1, 1]) {
    const u = (x: number) => x * side
    loft(
      [
        [1.616, 0.01, 0.009, u(0.084), 0.004],
        [1.647, 0.014, 0.022, u(0.087)],
        [1.669, 0.009, 0.014, u(0.087)],
      ],
      100,
    )
    loft(
      [
        [0.759, 0.029, 0.04, u(0.269), 0.066],
        [0.826, 0.045, 0.058, u(0.269), 0.064],
        [0.933, 0.062, 0.069, u(0.27), 0.03],
        [1.051, 0.064, 0.07, u(0.262), 0.003],
        [1.14, 0.069, 0.076, u(0.254), -0.011],
        [1.31, 0.081, 0.088, u(0.221)],
        [1.382, 0.073, 0.071, u(0.204)],
        [1.42, 0.051, 0.048, u(0.188)],
      ],
      2920,
      side * 2,
      1.15,
      0.85,
    )
    loft(
      [
        [0.646, 0.021, 0.032, u(0.266), 0.097],
        [0.703, 0.033, 0.048, u(0.267), 0.091],
        [0.76, 0.028, 0.037, u(0.268), 0.07],
        [0.8, 0.025, 0.031, u(0.268), 0.06],
      ],
      480,
      side * 2,
      0,
      0.94,
    )
    for (let k = 0; k < 4; k++)
      piping(
        [
          [u(0.287), 0.701, 0.059 + k * 0.02],
          [u(0.28), 0.643, 0.073 + k * 0.017],
          [u(0.259), 0.64, 0.078 + k * 0.018],
        ],
        side * 2,
        0.65,
      )
    loft(
      [
        [0.072, 0.057, 0.067, u(0.104), -0.003],
        [0.103, 0.068, 0.081, u(0.106)],
        [0.15, 0.064, 0.072, u(0.107)],
        [0.265, 0.072, 0.083, u(0.109), -0.004],
        [0.398, 0.081, 0.089, u(0.11)],
        [0.48, 0.078, 0.084, u(0.109), 0.018],
        [0.536, 0.083, 0.096, u(0.108), 0.02],
        [0.728, 0.094, 0.116, u(0.104)],
        [0.807, 0.099, 0.128, u(0.098)],
        [0.916, 0.092, 0.108, u(0.088)],
      ],
      3680,
      side,
      0.95,
      0.83,
    )
    loft(
      [
        [0.008, 0.044, 0.126, u(0.107), 0.063],
        [0.025, 0.057, 0.146, u(0.107), 0.065],
        [0.053, 0.056, 0.149, u(0.107), 0.064],
        [0.084, 0.053, 0.131, u(0.107), 0.054],
        [0.122, 0.052, 0.076, u(0.107)],
        [0.149, 0.044, 0.063, u(0.107)],
      ],
      990,
      side,
      0.3,
      1.05,
    )
    for (let k = 0; k < 4; k++)
      piping(
        [
          [u(0.066), 0.114 - k * 0.009, 0.068 + k * 0.018],
          [u(0.148), 0.119 - k * 0.01, 0.078 + k * 0.018],
        ],
        side,
        1,
      )
    for (let k = 0; k < 6; k++) {
      const dx = k * 0.008
      piping(
        [
          [u(0.16 + dx), 1.145, 0.083],
          [u(0.119 + dx), 1.328, 0.131],
          [u(0.109 + dx), 1.413, 0.1],
          [u(0.101 + dx), 1.468, 0.018],
          [u(0.116 + dx), 1.43, -0.142],
        ],
        0,
        k === 0 || k === 5 ? 1.25 : 0.4,
      )
    }
    piping(
      [
        [u(0.097), 0.916, 0.127],
        [u(0.181), 1.006, 0.05],
      ],
      0,
      1.35,
    )
    piping(
      [
        [u(0.174), 1.143, 0.088],
        [u(0.137), 1.294, 0.124],
      ],
      0,
      1.15,
    )
  }
}
