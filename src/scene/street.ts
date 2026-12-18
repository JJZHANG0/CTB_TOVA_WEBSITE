import type { Survey } from './pointClouds'

type V = [number, number, number]
type Mask = (x: number, y: number, z: number) => boolean
const tau = Math.PI * 2
const navy: V = [0.063, 0.184, 0.37],
  blue: V = [0.13, 0.395, 0.735],
  ice: V = [0.34, 0.69, 1]
const jade: V = [0.32, 1, 0.83],
  frost: V = [0.56, 1, 0.96],
  amber: V = [1, 0.685, 0.34]
function tint(c: V, k: number): V {
  return [c[0] * k, c[1] * k, c[2] * k]
}

// All furniture, street fixtures and printed symbols are sampled in their own
// local space. Yaw, occlusion and fine scan grain apply to the complete object.
function part(s: Survey, [ox, oy, oz]: V, yaw = 0, masked?: Mask) {
  const c = Math.cos(yaw),
    d = Math.sin(yaw),
    random = s.random
  function dot(x: number, y: number, z: number, color: V, size = 1, kind = 0) {
    const X = ox + x * c - z * d,
      Z = oz + z * c + x * d
    if (!masked?.(X, oy + y, Z)) s.dot(X, oy + y, Z, color, size, kind)
  }
  function line(a: V, b: V, color: V, n: number, size = 1, kind = 0, grain = 0.0014) {
    for (let i = 0; i < n; i++) {
      const f = (i + random()) / n
      dot(
        a[0] + f * (b[0] - a[0]) + grain * (random() - 0.5),
        a[1] + f * (b[1] - a[1]) + grain * (random() - 0.5),
        a[2] + f * (b[2] - a[2]) + grain * (random() - 0.5),
        color,
        size,
        kind,
      )
    }
  }
  function box([x, y, z]: V, [w, h, l]: V, color: V, n: number, size = 1, kind = 0) {
    const xy = w * h,
      xz = w * l,
      yz = l * h
    for (let i = 0; i < n; i++) {
      const f = random() * (xy + xz + yz),
        side = random() < 0.5 ? -0.5 : 0.5
      dot(
        x + w * (f >= xy + xz ? side : random() - 0.5),
        y + h * (f >= xy && f < xy + xz ? side : random() - 0.5),
        z + l * (f < xy ? side : random() - 0.5),
        color,
        size * (0.64 + 0.7 * random()),
        kind,
      )
    }
  }
  function ring(x: number, y: number, z: number, radius: number, color: V, n: number, size = 1, kind = 0) {
    for (let i = 0; i < n; i++) {
      const a = ((i + random()) / n) * tau
      dot(x + radius * Math.cos(a), y, z + radius * Math.sin(a), color, size, kind)
    }
  }
  return { dot, line, box, ring }
}

function behindMug(x: number, y: number, z: number) {
  if (z < 1.245) return false
  const u = (x * 1.2) / z - 0.161,
    v = 1.32 + ((y - 1.32) * 1.2) / z
  return v > 1.055 && v < 1.248 && Math.abs(u) < 0.09 + 0.18 * (v - 1.055)
}

function porcelain(s: Survey) {
  const random = s.random
  const mug = part(s, [0.161, 1.055, 1.2])
  const saucer = part(s, [0.161, 1.055, 1.2], 0, behindMug)
  // The saucer has a recessed well, raised lip and fine cobalt pinstripe.
  for (let i = 0; i < 5400; i++) {
    const a = random() * tau,
      r = Math.sqrt(0.008 + random() * 0.034)
    const h = -0.003 + 0.019 * Math.pow(Math.max(0, (r - 0.129) / 0.076), 1.8)
    if (Math.sin(a) < 0.12 || Math.abs(Math.cos(a) * r) > 0.104)
      mug.dot(Math.cos(a) * r, h, Math.sin(a) * r, tint(ice, 0.39 + 0.37 * random()), 0.7 + 0.45 * random())
  }
  saucer.ring(0, 0.016, 0, 0.205, ice, 840, 1.22)
  saucer.ring(0, 0.012, 0, 0.203, blue, 630, 0.95)
  saucer.ring(0, 0.007, 0, 0.181, ice, 530, 0.86)
  saucer.ring(0, -0.003, 0, 0.13, blue, 380, 0.8)
  // Lathed profile. The grazing edge and glaze reflect the window on the left.
  const profile = (t: number) => 0.084 + 0.025 * Math.sqrt(1 - (1 - t) ** 9) + 0.017 * t
  for (let i = 0; i < 15900; i++) {
    const t = random(),
      a = random() * Math.PI - 0.14
    const r = profile(t),
      x = Math.cos(a),
      z = -Math.sin(a)
    const edge = Math.pow(Math.abs(x), 5)
    const specular = Math.exp(-(((x + 0.58) * 6.5) ** 2))
    const value = (0.38 + 0.37 * edge + 0.47 * specular + 0.18 * t) * (0.48 + 0.9 * random())
    mug.dot(r * x, 0.197 * t, r * z, tint(jade, value), 0.88 + random() * 0.75, 21)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 170; i++) {
      const t = i / 170,
        a = -0.135 + side * 0.09
      mug.dot(side * profile(t) * Math.cos(a), 0.197 * t, side * profile(t) * Math.sin(a), frost, 1.15, 21)
    }
  }
  for (let i = 0; i < 1540; i++) {
    const a = random() * tau,
      b = random() * tau,
      r = 0.123 + 0.0034 * Math.cos(b)
    mug.dot(r * Math.cos(a), 0.197 + Math.sin(b) * 0.0033, r * Math.sin(a), frost, 1.1, 20)
  }
  mug.ring(0, 0.195, 0, 0.117, tint(jade, 0.58), 330, 0.86, 20)
  for (let i = 0; i < 480; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 0.117
    mug.dot(Math.cos(a) * r, 0.193, Math.sin(a) * r, tint(amber, 0.4), 0.91)
  }
  // Elliptical handle with a round cross section and flared attachment points.
  for (let i = 0; i < 3400; i++) {
    const a = -0.53 + random() * (Math.PI + 1.02),
      b = random() * tau
    const tube = 0.0108 + 0.007 * Math.max(0, -Math.sin(a) * 2)
    const x = 0.138 + Math.sin(a) * (0.073 + tube * Math.cos(b))
    const y = 0.105 + Math.cos(a) * (0.061 + tube * Math.cos(b)) + 0.026 * (x - 0.138)
    if (x > 0.113)
      mug.dot(
        x,
        y,
        0.011 - 0.19 * (x - 0.145) + Math.sin(b) * tube,
        tint(jade, 0.45 + 0.47 * Math.abs(Math.cos(b))),
        1.01 + 0.47 * random(),
        22,
      )
  }
  // A few correlated ribbons of vapour, each thinning out as it ascends.
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 470; i++) {
      const t = random(),
        a = 7.8 * t + j * 1.4,
        spread = 0.006 + 0.027 * t
      const x = -0.039 + 0.026 * j + Math.sin(a) * (0.013 + 0.017 * t) + (random() - 0.5) * spread
      const z = 0.021 * Math.cos(a) + (random() - 0.5) * spread
      mug.dot(
        x,
        0.202 + t * (0.223 + j * 0.025),
        z,
        tint(frost, (0.25 + 0.49 * random()) * (1 - t)),
        1.04 + 1.07 * random(),
        23,
      )
    }
}

function notebook(s: Survey) {
  const book = part(s, [-0.244, 1.04, 1.134], -0.46)
  for (const y of [0.001, 0.044]) {
    book.box([0, y, 0], [0.259, 0.005, 0.347], blue, 1350, 0.96)
    for (const side of [-1, 1]) {
      book.line([side * 0.13, y, -0.174], [side * 0.13, y, 0.174], ice, 200, 1.05)
      book.line([-0.13, y, side * 0.174], [0.13, y, side * 0.174], ice, 185, 1.1)
    }
  }
  book.box([-0.125, 0.022, 0], [0.011, 0.044, 0.347], blue, 760, 1)
  for (let i = 0; i < 23; i++) {
    const y = 0.005 + 0.00155 * i
    const paper = tint(ice, 0.38 + 0.52 * s.random())
    book.line([-0.119, y, -0.168], [0.122, y, -0.168], paper, 108, 0.8)
    book.line([0.122, y, -0.168], [0.122, y, 0.167], paper, 64, 0.83)
  }
  // Linen grain, spine crease, foil stamping and a narrow ribbon bookmark.
  for (let i = 0; i < 3300; i++) {
    const x = s.random() - 0.5,
      z = s.random() - 0.5
    book.dot(
      0.255 * x,
      0.047,
      0.343 * z,
      tint(blue, 0.75 + 0.28 * Math.sin(48 * x)),
      0.75 + s.random() * 0.49,
    )
  }
  book.line([-0.108, 0.048, -0.172], [-0.108, 0.048, 0.172], ice, 175, 0.9)
  for (let i = 0; i < 4; i++) {
    const z = 0.08 - i * 0.012
    book.line([-0.085, 0.048, z], [i === 3 ? -0.01 : 0.054, 0.048, z], ice, 75, 0.93)
  }
  book.box([-0.066, 0.026, -0.191], [0.014, 0.002, 0.049], amber, 136, 0.83)
}

function pendant(s: Survey, x: number, y: number, z: number, r: number) {
  const light = part(s, [x, y, z]),
    random = s.random
  light.line([0, 0, 0], [0, 2.9, 0], ice, 510, 1.14)
  light.box([0, r * 0.88, 0], [r * 0.25, r * 0.43, r * 0.25], blue, 260)
  for (let i = 0; i < 2300; i++) {
    const a = random() * tau,
      b = Math.acos(random())
    const dx = Math.sin(b) * Math.cos(a),
      dz = Math.sin(b) * Math.sin(a)
    const side = 0.28 + 0.55 * dx * dx + 0.32 * Math.cos(b)
    light.dot(r * dx, r * 0.81 * Math.cos(b), r * dz, tint(ice, side), 0.83 + 0.53 * random())
  }
  light.ring(0, 0, 0, r, amber, 270, 1.27)
  light.ring(0, 0.021, 0, r * 0.995, ice, 200, 0.92)
  for (let i = 0; i < 360; i++) {
    const a = random() * tau,
      b = Math.sqrt(random())
    light.dot(0.88 * r * b * Math.cos(a), -0.007, 0.88 * r * b * Math.sin(a), amber, 0.96 + random() * 1.13)
  }
  for (let i = 0; i < 17; i++) light.dot((random() - 0.5) * r * 1.37, -0.018, 0, amber, 5.7 + random() * 5.3)
}

export function cafe(s: Survey) {
  const random = s.random
  const room = part(s, [0, 0, 0], 0, behindMug)
  const table = part(s, [0.024, 1.037, 1.279], 0, behindMug)
  const radius = 0.568
  // Quarter-sawn surface, turned edge and a slim inlaid metal band.
  for (let i = 0; i < 23800; i++) {
    const a = random() * tau,
      r = radius * Math.sqrt(random())
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    if (Math.hypot(x - 0.137, z + 0.079) < 0.199) continue
    const u = x + 0.268,
      v = z + 0.145
    if (Math.abs(0.896 * u - 0.444 * v) < 0.128 && Math.abs(0.896 * v + 0.444 * u) < 0.173) continue
    const grain = Math.sin(162 * (z + 0.21 * x) + Math.sin(14 * x + 3 * z))
    table.dot(x, 0, z, tint(blue, 0.48 + 0.22 * grain + 0.41 * random()), 0.76 + random() * 0.83)
  }
  for (let i = 0; i < 5700; i++) {
    const a = -Math.PI * random(),
      t = random()
    table.dot(
      Math.cos(a) * radius,
      -0.05 * t,
      Math.sin(a) * radius,
      tint(blue, 0.39 + 0.51 * t),
      0.85 + random() * 0.55,
    )
  }
  for (const [y, k] of [
    [0, 1.06],
    [-0.006, 0.53],
    [-0.043, 0.7],
    [-0.05, 0.52],
  ]) {
    for (let i = 0; i < 1450; i++) {
      const a = (-Math.PI * (i + random())) / 1450
      table.dot(Math.cos(a) * radius, y, Math.sin(a) * radius, tint(ice, k), 1.14)
    }
  }
  table.ring(0, 0, 0, radius, blue, 1610, 1.08)
  table.box([0, -0.285, 0], [0.109, 0.46, 0.109], navy, 1400)
  notebook(s)
  porcelain(s)

  // A glazed corner with narrow aluminium mullions, a sill and a second
  // storey line. The two elevations meet to the right of the cup.
  const glazing = part(s, [0, 0, 4.36], -0.155, behindMug)
  for (let k = -4; k <= 2; k++) {
    const x = 0.18 + k * 1.14
    glazing.box([x, 1.725, 0], [0.056, 3.45, 0.094], blue, 1230, 1.14)
    for (const dx of [-0.03, 0.03]) glazing.line([x + dx, 0.08, -0.053], [x + dx, 3.45, -0.053], ice, 453, 1)
  }
  for (const y of [0.67, 0.713, 2.58, 2.638, 3.2]) {
    glazing.line([-4.35, y, -0.044], [2.47, y, -0.044], blue, 965, 1.15)
  }
  for (let i = 0; i < 5800; i++) {
    const x = random() * 6.8 - 4.34,
      y = 0.72 + 2.48 * random()
    const v = Math.max(0, Math.sin(7 * x - 4.8 * y))
    glazing.dot(x, y, 0.01, tint(blue, 0.29 + 0.51 * v * v), 0.8 + random() * 0.53)
  }
  for (let i = 0; i < 12; i++) {
    const z = 8.2 + 5.8 * random(),
      x = (i - 6) * 1.23,
      h = 2.02 + random() * 2.33
    room.box([x, h / 2, z], [1.04, h, 1.17], navy, 520, 1.04)
    for (let j = 0; j < 7; j++) {
      const y = 0.45 + 0.44 * j
      if (y > h) break
      room.line([x - 0.51, y, z - 0.61], [x + 0.51, y, z - 0.61], blue, 39, 0.92)
      for (let k = -1; k < 2; k++) {
        const dx = x + 0.31 * k,
          warm = random() < 0.18
        room.box([dx, y + 0.133, z - 0.61], [0.195, 0.165, 0.017], warm ? tint(amber, 0.67) : blue, 16, 0.98)
        if (warm) room.dot(dx, y + 0.14, z - 0.62, amber, 6.7)
      }
    }
  }
  // Curved chair backs and sparse cafe seating beyond the front table.
  for (const x of [-1.22, 1.33]) {
    const chair = part(s, [x, 0, 2.52], x < 0 ? -0.42 : 0.64)
    for (let i = 0; i < 3100; i++) {
      const a = (random() - 0.5) * 2.71
      const h = random() * 0.39
      chair.dot(
        0.38 * Math.sin(a),
        0.73 + h,
        0.34 * Math.cos(a) + h * 0.14,
        tint(blue, 0.6 + random() * 0.68),
        1.14,
      )
    }
    for (let i = 0; i < 470; i++) {
      const a = (i / 470 - 0.5) * 2.71
      chair.dot(0.38 * Math.sin(a), 1.12, 0.34 * Math.cos(a) + 0.0546, ice, 1.11)
    }
    chair.ring(0, 0.72, 0, 0.365, blue, 560)
    for (const sign of [-1, 1])
      chair.line([sign * 0.34, 0.03, -0.18], [sign * 0.215, 0.72, -0.16], blue, 183, 1.09)
  }
  pendant(s, -0.67, 1.848, 2.58, 0.214)
  pendant(s, 1.19, 2.102, 3.24, 0.236)
  pendant(s, 2.11, 1.85, 3.66, 0.2)
}

const signX = 0.51,
  signZ = 3.82,
  signY = 1.72,
  signAngle = -0.21
function behindSign(x: number, y: number, z: number) {
  if (z < 3.68) return false
  const k = (signZ - signX * Math.tan(signAngle)) / (z - x * Math.tan(signAngle))
  const u = Math.abs((x * k - signX) / Math.cos(signAngle))
  const v = 1.32 + (y - 1.32) * k
  return (u < 0.428 && v > 1.297 && v < 2.147) || (u < 0.3 && v > 0.49 && v < 1.204)
}

function transitSign(s: Survey) {
  const sign = part(s, [signX, signY, signZ], signAngle),
    random = s.random
  const kind = 24
  function panel(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    z: number,
    color: V,
    scale = 1,
    size = 1.3,
  ) {
    const rx = w / 2 - r,
      ry = h / 2 - r,
      density = 260 * scale
    for (const i of [-1, 1]) {
      sign.line(
        [x - rx, y + (i * h) / 2, z],
        [x + rx, y + (i * h) / 2, z],
        color,
        2 * rx * density,
        size,
        kind,
      )
      sign.line(
        [x + (i * w) / 2, y - ry, z],
        [x + (i * w) / 2, y + ry, z],
        color,
        2 * ry * density,
        size,
        kind,
      )
    }
    for (let j = 0; j < tau * r * density; j++) {
      const a = j / (r * density),
        u = Math.cos(a),
        v = Math.sin(a)
      sign.dot(x + Math.sign(u || 1) * rx + r * u, y + Math.sign(v || 1) * ry + r * v, z, color, size, kind)
    }
  }
  for (const [a, b] of [
    [-1.7, -1.245],
    [-0.502, -0.435],
  ]) {
    sign.box([0, (a + b) / 2, 0.069], [0.057, b - a, 0.053], blue, (b - a) * 1500, 1.15)
    for (const i of [-1, 1]) sign.line([i * 0.029, a, 0.038], [i * 0.029, b, 0.038], ice, (b - a) * 224, 1.15)
  }
  sign.box([0, -1.677, 0.069], [0.14, 0.086, 0.142], ice, 335)
  panel(0, 0, 0.876, 0.876, 0.066, 0.052, blue, 0.95, 1.16)
  panel(0, 0, 0.876, 0.876, 0.066, 0, jade, 1.53, 1.68)
  panel(0, 0, 0.826, 0.826, 0.049, -0.001, jade, 1.03, 1.19)
  for (let i = 0; i < 3800; i++) {
    const x = random() * 0.81 - 0.405,
      y = random() * 0.81 - 0.405
    if (Math.abs(x) > 0.251 || Math.abs(y) > 0.26) sign.dot(x, y, 0.004, tint(jade, 0.32), 0.91, kind)
  }
  // A raised bus pictogram with open windscreen, destination display,
  // mirrors, inset running lights, wheel wells and tyres.
  panel(0, 0.022, 0.442, 0.488, 0.065, -0.012, frost, 1.52, 1.61)
  panel(0, 0.057, 0.371, 0.214, 0.024, -0.016, jade, 1.17, 1.33)
  panel(0, 0.209, 0.211, 0.034, 0.015, -0.016, jade, 0.98, 1.14)
  sign.line([0, -0.047, -0.018], [0, 0.164, -0.018], jade, 64, 1.24, kind)
  for (let i = 0; i < 3600; i++) {
    const x = random() * 0.422 - 0.211,
      y = 0.022 + (random() - 0.5) * 0.467
    if (Math.abs(x) < 0.188 && y > -0.05 && y < 0.164) continue
    if (Math.abs(x) < 0.108 && y > 0.19 && y < 0.224) continue
    if (
      Math.abs(x) > 0.163 &&
      Math.abs(y - 0.022) > 0.182 &&
      Math.hypot(Math.abs(x) - 0.163, Math.abs(y - 0.022) - 0.182) > 0.049
    )
      continue
    sign.dot(x, y, -0.015, tint(jade, 0.73), 1.26, kind)
  }
  for (const i of [-1, 1]) {
    sign.box([i * 0.144, -0.246, -0.012], [0.068, 0.061, 0.014], jade, 209, 1.19, kind)
    sign.line([i * 0.222, 0.131, -0.01], [i * 0.268, 0.131, -0.01], jade, 27, 1.18, kind)
    sign.box([i * 0.265, 0.092, -0.013], [0.023, 0.092, 0.012], jade, 103, 1.24, kind)
    for (let j = 0; j < 125; j++) {
      const a = random() * tau,
        r = Math.sqrt(random()) * 0.026
      sign.dot(i * 0.141 + r * Math.cos(a), -0.127 + r * Math.sin(a), -0.023, frost, 1.28, kind)
    }
    sign.dot(i * 0.141, -0.127, -0.022, frost, 8, kind)
  }
  // Printed route panel lower on the same pole. Its marks are cartographic
  // symbols, without invented service numbers, departure times or addresses.
  panel(0, -0.875, 0.606, 0.74, 0.024, 0, ice, 0.95, 1.18)
  panel(0, -0.875, 0.574, 0.708, 0.017, -0.009, blue, 0.84, 1.05)
  sign.box([0, -0.57, 0], [0.541, 0.066, 0.013], blue, 428, 1.07)
  sign.line([-0.189, -0.645, -0.014], [-0.189, -1.139, -0.014], jade, 136, 1.04, kind)
  for (let k = 0; k < 8; k++) {
    const y = -0.647 - k * 0.07
    for (let i = 0; i < 19; i++) {
      const a = (i / 19) * tau
      sign.dot(
        -0.189 + 0.014 * Math.cos(a),
        y + 0.014 * Math.sin(a),
        -0.016,
        k === 0 ? frost : jade,
        1.08,
        kind,
      )
    }
    const n = 3 + Math.floor(random() * 5)
    for (let i = 0; i < n; i++)
      sign.line([-0.135 + 0.043 * i, y, -0.019], [-0.106 + 0.043 * i, y, -0.019], ice, 13, 1.22)
    sign.line([0.191, y, -0.019], [0.244, y, -0.019], jade, 19, 1.24, kind)
  }
  sign.ring(0, -1.707, 0.052, 0.36, tint(jade, 0.65), 394, 1.08, kind)
  sign.ring(0, -1.709, 0.052, 0.398, blue, 327, 0.92)
}

function shelter(s: Survey) {
  const p = part(s, [-1.24, 0, 5.68], 0.29, behindSign)
  // The canopy is built from a folded rim, projecting ribs, narrow warm
  // light strips, laminated glass and three structural bays.
  for (const y of [2.455, 2.49, 2.58]) {
    for (const side of [-1, 1]) {
      p.line([-2.13, y, side * 0.88], [2.13, y, side * 0.88], y === 2.455 ? ice : blue, 682, 1.18)
      p.line([side * 2.13, y, -0.88], [side * 2.13, y, 0.88], ice, 252, 1.22)
    }
  }
  p.box([0, 2.52, -0.858], [4.25, 0.109, 0.051], blue, 2310, 1.08)
  p.box([0, 2.566, 0], [4.18, 0.015, 1.71], blue, 4080, 1.01)
  for (let i = 0; i <= 15; i++) {
    const x = -2.08 + (i * 4.16) / 15
    p.line([x, 2.472, -0.865], [x, 2.472, 0.865], ice, 228, 1.09)
    p.line([x + 0.018, 2.529, -0.865], [x + 0.018, 2.529, 0.865], blue, 149, 0.92)
  }
  for (const z of [-0.613, 0.31]) {
    p.line([-1.88, 2.443, z], [1.88, 2.443, z], ice, 609, 1.28)
    for (let i = 0; i < 19; i++) p.dot(-1.88 + i * 0.207, 2.436, z, blue, 6.5)
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.965 + i * 1.31
    p.box([x, 1.234, 0.707], [0.081, 2.469, 0.116], blue, 1230, 1.2)
    for (const dx of [-0.042, 0.042]) p.line([x + dx, 0.02, 0.642], [x + dx, 2.46, 0.642], ice, 305, 1.15)
    p.line([x, 2.088, 0.65], [x, 2.457, -0.423], ice, 141, 1.15)
    p.box([x, 0.087, 0.707], [0.142, 0.174, 0.176], blue, 148, 1.16)
  }
  for (const y of [0.151, 0.186, 1.272, 1.307, 2.367])
    p.line([-1.97, y, 0.686], [1.97, y, 0.686], blue, 581, 1.05)
  for (let i = 0; i < 6900; i++) {
    const x = s.random() * 3.89 - 1.945,
      y = 0.18 + s.random() * 2.16
    const reflection = Math.max(0, Math.sin(6.2 * x + 2.34 * y))
    p.dot(x, y, 0.697, tint(blue, 0.35 + 0.52 * reflection ** 7), 1.07)
  }
  for (let i = 0; i < 85; i++) p.dot(-1.93 + i * 0.046, 1.29, 0.664, ice, 1.47)
  // The waiting bench uses discrete aluminium slats on cantilever brackets.
  for (let i = 0; i < 6; i++) {
    const z = -0.353 + 0.091 * i
    p.box([-0.09, 0.488, z], [2.83, 0.046, 0.076], blue, 534, 1.23)
    p.line([-1.505, 0.511, z - 0.038], [1.325, 0.511, z - 0.038], ice, 463, 1.23)
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.65 + 0.096 * i,
      z = 0.178 + 0.019 * i
    p.box([-0.09, y, z], [2.83, 0.079, 0.04], blue, 693, 1.31)
    p.line([-1.505, y + 0.039, z - 0.025], [1.325, y + 0.039, z - 0.025], ice, 445, 1.23)
  }
  for (const x of [-1.258, 0.02, 1.092]) {
    p.box([x, 0.234, -0.085], [0.072, 0.47, 0.068], ice, 294, 1.18)
    p.line([x, 0.426, -0.354], [x, 0.426, 0.208], ice, 111, 1.13)
    p.line([x, 0.426, 0.207], [x, 1.014, 0.285], ice, 94, 1.23)
    p.line([x, 0.503, -0.296], [x, 0.704, -0.271], ice, 45, 1.2)
    p.line([x, 0.704, -0.271], [x, 0.704, 0.186], ice, 82, 1.18)
  }
}

export function bus(s: Survey) {
  const random = s.random
  const street = part(s, [0, 0, 0], 0, behindSign)
  // Limestone paving and curb, tactile strips, the road and its broken lines.
  for (let i = 0; i < 21700; i++) {
    const x = -4.2 + random() * 9.6,
      z = 2.28 + 15.8 * random() ** 1.9
    const specular = Math.max(0, Math.sin(x * 5.1 + z * 0.15)) ** 7
    const road = x > 1.39
    street.dot(
      x,
      road ? -0.118 : 0,
      z,
      tint(blue, (road ? 0.39 : 0.72) + specular * 0.64),
      0.7 + random() * 0.93,
    )
  }
  for (let i = 0; i < 9; i++) {
    const x = 1.38 - i * 0.71
    street.line([x, 0.008, 2.3], [x, 0.008, 19], blue, 461, 0.93)
  }
  for (let i = 0; i < 12; i++) {
    const z = 2.4 + i * 0.87
    street.line([-4.1, 0.008, z], [1.38, 0.008, z], blue, 386, 0.98)
  }
  for (const x of [1.29, 1.38, 1.62])
    street.line([x, x > 1.4 ? -0.113 : 0.012, 2.15], [x, x > 1.4 ? -0.113 : 0.012, 28], ice, 979, 1.15)
  for (let i = 0; i < 6; i++) {
    street.line([1.38, -0.021 * i, 2.36], [1.38, -0.021 * i, 19], blue, 398, 0.96)
    const z = 3.3 + i * 3.09
    street.box([3.24, -0.114, z], [0.088, 0.008, 1.62], ice, 246, 1.12)
  }
  for (let k = 0; k < 5; k++) {
    const x = -0.358 + k * 0.061
    street.line([x, 0.014, 2.51], [x, 0.014, 10.04], k % 2 ? tint(ice, 0.77) : blue, 486, 1.04)
  }
  // A street canyon beyond the glass. The individual windows retain depth
  // and their warm interiors appear intermittently between the cool mullions.
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? -1 : 1,
      j = Math.floor(i / 2)
    const x = side * (6.57 + 0.78 * random()),
      z = 8.27 + j * 3.59
    const w = 2.18 + 1.06 * random(),
      h = 4.95 + 6.81 * random()
    const block = part(s, [x, 0, z], -0.12 * side, behindSign)
    const floors = Math.floor(h / 0.708)
    block.box([0, h / 2, 0], [w, h, 3.45], navy, 886, 0.91)
    for (const a of [-1, 1]) {
      block.line([(a * w) / 2, 0, -1.725], [(a * w) / 2, h, -1.725], blue, 224, 1.14)
      block.line([(-side * w) / 2, 0, a * 1.725], [(-side * w) / 2, h, a * 1.725], blue, 191, 1.08)
    }
    block.line([-w / 2, h, -1.725], [w / 2, h, -1.725], blue, 100, 1.16)
    for (let k = 0; k < floors; k++) {
      const y = 0.37 + k * 0.708
      block.line([(-side * w) / 2, y, -1.725], [(-side * w) / 2, y, 1.725], blue, 40, 1.01)
      block.line([-w / 2, y, -1.725], [w / 2, y, -1.725], navy, 32, 1.07)
      for (let row = 0; row < 6; row++) {
        const lit = random() < 0.105,
          z = -1.423 + row * 0.566
        const col = lit ? tint(amber, 0.79) : blue
        block.line(
          [(-side * w) / 2, y + 0.35, z - 0.179],
          [(-side * w) / 2, y + 0.35, z + 0.179],
          col,
          9,
          1.03,
        )
        if (lit && random() < 0.37) block.dot((-side * w) / 2, y + 0.35, z, col, 5.7)
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = 5.85 + j * 5.15,
      x = 1.19
    street.box([x, 1.62, z], [0.044, 3.24, 0.044], blue, 627, 1.16)
    street.line([x - 0.023, 0.02, z - 0.023], [x - 0.023, 3.246, z - 0.023], ice, 282, 1.03)
    for (let k = 0; k < 108; k++) {
      const a = (k / 108) * tau * 0.25
      street.dot(x + 0.32 - 0.32 * Math.cos(a), 3.24 + 0.32 * Math.sin(a), z, ice, 1.06)
    }
    street.line([x + 0.32, 3.56, z], [x + 0.93, 3.56, z], ice, 146)
    street.box([x + 0.834, 3.519, z], [0.389, 0.047, 0.184], amber, 187, 1.01)
    for (let k = 0; k < 12; k++)
      street.dot(x + 0.834 + 0.3 * (random() - 0.5), 3.49, z, amber, 5.2 + random() * 4)
  }
  shelter(s)
  transitSign(s)
}
