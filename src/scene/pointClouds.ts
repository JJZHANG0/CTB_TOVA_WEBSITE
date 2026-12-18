import { pedestrian } from './people'
import { cafe, bus } from './street'

export type Vec = [number, number, number]
export type RGB = Vec
const TAU = Math.PI * 2
const steel: Vec = [0.14, 0.41, 0.8],
  sky: Vec = [0.34, 0.72, 1],
  dim: Vec = [0.063, 0.215, 0.47],
  ice: Vec = [0.61, 0.91, 1],
  mint: Vec = [0.32, 1, 0.82]

export function mulberry32(seed: number) {
  return () => {
    let v = (seed += 0x6d2b79f5)
    v = Math.imul(v ^ (v >>> 15), v | 1)
    v ^= v + Math.imul(v ^ (v >>> 7), v | 61)
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
}

// Local coordinates use positive Z into the scanned space, positive Y upwards.
// XYZ, radiance, footprint, object id, articulation, and a stable noise seed.
export class Survey {
  random: () => number
  private density: number
  private buffer: Float32Array
  private cursor = 0
  constructor(seed: number, compact: boolean) {
    this.random = mulberry32(seed)
    this.density = compact ? 0.51 : 1
    this.buffer = new Float32Array((compact ? 136000 : 260000) * 10)
  }
  get data() {
    return this.buffer.subarray(0, this.cursor)
  }
  dot(x: number, y: number, z: number, color: Vec, size = 1, kind = 0, phase = 0) {
    if (this.density < 1 && this.random() > this.density) return
    if (this.cursor >= this.buffer.length) {
      const next = new Float32Array(this.buffer.length * 1.5)
      next.set(this.buffer)
      this.buffer = next
    }
    const b = this.buffer,
      i = this.cursor
    const r = this.random(),
      flux = 0.36 + 1.04 * r
    b[i] = x
    b[i + 1] = y
    b[i + 2] = z
    b[i + 3] = color[0] * flux
    b[i + 4] = color[1] * flux
    b[i + 5] = color[2] * flux
    b[i + 6] = size * (0.75 + this.random() * 0.51)
    b[i + 7] = kind
    b[i + 8] = phase
    b[i + 9] = r
    this.cursor += 10
  }
  line(a: Vec, b: Vec, color: Vec, count = 100, size = 1, kind = 0, jitter = 0.002) {
    for (let i = 0; i < count; i++) {
      const t = (i + this.random() * 0.8) / count
      this.dot(
        a[0] + (b[0] - a[0]) * t + (this.random() - 0.5) * jitter,
        a[1] + (b[1] - a[1]) * t + (this.random() - 0.5) * jitter,
        a[2] + (b[2] - a[2]) * t + (this.random() - 0.5) * jitter,
        color,
        size,
        kind,
      )
    }
  }
  box(c: Vec, d: Vec, color: Vec, count: number, size = 1, kind = 0) {
    const xy = d[0] * d[1],
      xz = d[0] * d[2],
      yz = d[1] * d[2]
    for (let i = 0; i < count; i++) {
      const axis = this.random() * (xy + xz + yz),
        fixed = this.random() < 0.5 ? -0.5 : 0.5
      const a = this.random() - 0.5,
        b = this.random() - 0.5
      const [x, y, z] = axis < xy ? [a, b, fixed] : axis < xy + xz ? [a, fixed, b] : [fixed, a, b]
      this.dot(c[0] + x * d[0], c[1] + y * d[1], c[2] + z * d[2], color, size, kind)
    }
  }
  frame(c: Vec, d: Vec, color: Vec, dpm = 40, size = 1, kind = 0) {
    for (let k = 0; k < 3; k++)
      for (const i of [-0.5, 0.5])
        for (const j of [-0.5, 0.5]) {
          const a: Vec = [...c],
            b: Vec = [...c]
          a[(k + 1) % 3] += i * d[(k + 1) % 3]
          a[(k + 2) % 3] += j * d[(k + 2) % 3]
          a[k] -= d[k] * 0.5
          b[(k + 1) % 3] = a[(k + 1) % 3]
          b[(k + 2) % 3] = a[(k + 2) % 3]
          b[k] += d[k] * 0.5
          this.line(a, b, color, dpm * d[k], size, kind)
        }
  }
  ring(c: Vec, rx: number, rz: number, color: Vec, count: number, size = 1, kind = 0) {
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + this.random() * 0.7)) / count
      this.dot(c[0] + Math.cos(a) * rx, c[1], c[2] + Math.sin(a) * rz, color, size, kind)
    }
  }
}

function floor(s: Survey) {
  const r = s.random
  for (let i = 0; i < 37600; i++) {
    const x = (r() - 0.5) * 17,
      z = 1.72 + Math.pow(r(), 1.65) * 24
    const caustic = Math.pow(Math.abs(Math.sin(x * 2.8 + Math.sin(z * 0.4)) * Math.cos(x * 1.4 + 0.6)), 8)
    s.dot(x, 0, z, r() < caustic * 0.8 ? sky : steel, 0.68 + r() ** 5 * 1.42, 11)
  }
  for (let j = -14; j < 14; j++) {
    const x = j * 0.85 - 0.27
    s.line([x, 0.004, 1.8], [x, 0.004, 32], steel, 450, 0.86, 11, 0.012)
    if (j === -2 || j === 3)
      for (let i = 1; i <= 5; i++)
        s.line(
          [x + i * 0.053, 0.005, 1.8],
          [x + i * 0.053, 0.005, 28],
          i % 2 === 0 ? dim : sky,
          750,
          0.92,
          11,
          0.016,
        )
  }
  for (let z = 2.3; z < 30; z += 1.22) s.line([-12, 0, z], [11, 0, z], steel, 600, 0.88, 11, 0.016)
}

function bench(s: Survey, x: number, z: number, sign: number) {
  for (let j = 0; j < 5; j++) {
    const cz = z + j * 0.63
    for (let k = 0; k < 3; k++) {
      const y = 0.54 + k * 0.136,
        bx = x + sign * (0.2 + k * 0.04)
      s.box([bx, y, cz], [0.053, 0.125, 0.58], steel, 95, 1.12)
      s.line([bx, y + 0.062, cz - 0.29], [bx, y + 0.062, cz + 0.29], sky, 36, 1.21)
    }
    s.box([x, 0.455, cz], [0.53, 0.064, 0.575], steel, 190, 1.28)
    s.frame([x, 0.455, cz], [0.53, 0.064, 0.575], sky, 51, 1.12)
    if (j % 2 === 0) {
      s.box([x, 0.22, cz], [0.105, 0.43, 0.1], steel, 140, 1.2)
      s.frame([x, 0.24, cz], [0.105, 0.43, 0.1], sky, 32)
      s.frame([x, 0.566, cz - 0.29], [0.44, 0.23, 0.023], sky, 42)
    }
  }
}

// Suspended wayfinding panel, sampled from an offscreen type stencil.
function sign(s: Survey, x: number, y: number, z: number, words: string, w: number) {
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 144
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const h = w * 0.225
  s.frame([x, y, z], [w, h, 0.13], sky, 72, 1.12)
  for (const side of [-1, 1]) {
    const xx = x + side * w * 0.335
    s.line([xx, y + h * 0.5, z], [xx, 5.8, z], sky, 120, 1.14)
  }
  ctx.fillStyle = 'white'
  ctx.font = '600 86px system-ui'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(words, 320, 71, 585)
  const mask = ctx.getImageData(0, 0, 640, 144).data
  for (let i = 0; i < 14000; i++) {
    const u = s.random(),
      v = s.random()
    if (mask[4 * (Math.floor(u * 640) + 640 * Math.floor(v * 144)) + 3] > 120)
      s.dot(x + (u - 0.5) * w, y + (0.5 - v) * h, z - 0.075, ice, 0.98)
  }
}

function station(s: Survey) {
  const r = s.random
  floor(s)
  const roof = (a: number, z: number, d = 0): Vec => [
    0.6 + (5.6 + d) * Math.cos(a),
    2.97 + (3.54 + d) * Math.sin(a),
    z,
  ]
  for (let n = 0; n < 15; n++) {
    const z = 5.5 + n * 2.65,
      dens = Math.min(1, 14 / z)
    for (let j = 0; j < 4; j++) {
      const offset = [0, 0.075, 0.29, 0.34][j]
      const samples = 1390 * dens
      for (let i = 0; i < samples; i++) {
        const a = ((i + r() * 0.6) / samples) * Math.PI
        const [x, y] = roof(a, z, offset)
        s.dot(x, y, z + r() * 0.033, j === 0 ? sky : steel, j === 0 ? 1.38 : 1.12)
      }
    }
    for (let k = 0; k < 44; k++) {
      const a = (k * Math.PI) / 44,
        next = a + Math.PI / 44
      s.line(roof(a, z), roof(next, z, 0.31), steel, 24 * dens, 1.12)
      s.line(roof(a, z), roof(a, z, 0.33), sky, 9 * dens)
      if (n % 2 === 0) s.line(roof(a, z, 0.12), roof(next, z + 2.65, 0.12), dim, 34 * dens, 0.93)
    }
    for (const side of [1, -1]) {
      const x = 0.6 + 5.6 * side,
        c: Vec = [x, 1.5, z]
      s.frame(c, [0.33, 3, 0.32], steel, 26 * dens, 1.2)
      s.box(c, [0.33, 3, 0.32], steel, 570 * dens, 1.21)
      for (const d of [0, 0.19, 0.38])
        s.line([x - side * 0.14, 1.82, z + d], [x - side * 1.08, 4.82, z + d], sky, 95 * dens, 1.14)
      s.line([x, 2.9, z], [x, 2.9, z + 2.65], ice, 180 * dens, 1.5)
      s.line([x, 0.06, z], [x, 0.06, z + 2.65], sky, 125 * dens, 1.23)
      for (let i = 0; i < 4; i++) {
        const t = z + i * 0.6625
        s.line([x, 0.08, t], [x, 2.94, t], steel, 72 * dens, 0.95)
        s.line([x, i * 0.61 + 0.45, z], [x, i * 0.61 + 0.45, z + 2.65], dim, 70 * dens)
      }
      for (let i = 0; i < 450 * dens; i++) {
        const a = r() * Math.PI
        const p = roof(a, z + r() * 2.65, 0.17)
        s.dot(...p, steel, 0.92 + r() * 0.44)
        s.dot(x + r() * 0.18, r() * 3, z + r() * 2.65, steel, 0.92 + r() * 0.55)
      }
    }
  }
  for (let n = 0; n <= 40; n++) {
    const a = (n * Math.PI) / 40,
      lamp = n % 7 === 2
    s.line(roof(a, 3.8, 0.13), roof(a, 44, 0.13), lamp ? sky : steel, lamp ? 1280 : 430, lamp ? 1.37 : 1)
    if (lamp)
      for (let j = 0; j < 13; j++) {
        const z = 6 + j * 2.65
        s.line(roof(a, z), roof(a, z + 1.55), ice, 145, 1.52)
        s.line(roof(a, z), roof(a, z + 1.56), sky, 50, 8)
      }
  }
  // End wall fanlight and columns disappearing into the blue haze.
  for (let k = 0; k < 37; k++) {
    const a = (Math.PI * k) / 36
    s.line([0.6, 2.8, 42], roof(a, 42), sky, 94, 1.1)
  }
  for (let i = -17; i <= 17; i++) s.line([i * 0.32, 0, 41], [i * 0.32, 3, 41], sky, 106, 1.25)
  for (let i = 0; i < 6300; i++) s.dot(r() * 11 - 5, r() * 3, 41, sky, 1.34)
  for (let i = 0; i < 3; i++) {
    bench(s, -3.38, 7.1 + i * 6, -1)
    bench(s, 3.69, 6 + i * 6, 1)
  }
  sign(s, -1.54, 3.03, 11.4, '↑   01 – 04', 2.45)
  sign(s, 3.78, 3.12, 10.5, '05 – 08   ↗', 2.19)
  sign(s, -1.28, 2.9, 19.35, '↑  出口  Exit', 2.56)
  for (let i = 2; i <= 9; i++) pedestrian(s, i, 0.079)
  pedestrian(s, 1, 0.96)
  // Horizontal ripples, sparse diffraction and a contact reflection.
  for (const k of [0.52, 0.557, 0.89])
    s.ring([0, 0.008, 0], k, k, mint, k === 0.89 ? 480 : 790, k === 0.52 ? 1.52 : 0.94, 10)
  for (let j = 0; j < 3100; j++) {
    const a = r() * TAU,
      d = Math.pow(r(), 1.8) * 0.88
    s.dot(Math.sin(a) * d, 0.015, Math.cos(a) * d, mint, 0.76 + r() * 0.79, 10)
  }
  for (let j = 0; j < 1750; j++) {
    const z = r() ** 1.8
    s.dot((r() - 0.5) * (0.45 + z * 0.3), 0.009, -z * 1.78, [0.09, 0.51, 0.51], 1 + r() * 0.7, 12)
  }
}

function gallery(s: Survey) {
  floor(s)
  const r = s.random,
    x = 0.595,
    z = 4.72,
    w = 1.87,
    h = 2.57
  for (let i = 0; i < 9; i++) {
    const zz = z + i * 2.24,
      width = i ? 2.35 : 1.57
    for (const side of [-1, 1]) {
      const cx = x + (side * (w + width)) / 2
      s.box([cx, h / 2, zz], [width, h, 0.28], dim, 2700, 1.06)
      s.frame([cx, h / 2, zz], [width, h, 0.28], sky, 76, 1.08)
      for (let j = 0; j < 23; j++) {
        const xx = cx + (j / 22 - 0.5) * width
        s.line([xx, 0, zz - 0.14], [xx, h, zz - 0.14], j % 5 === 0 ? sky : steel, 86, 0.92)
      }
      s.line([x + side * 0.916, 0, zz], [x + side * 0.916, 0, zz + 2.22], sky, 180, 1.37)
    }
    s.box([x, h + 0.4, zz], [6.57, 0.8, 0.28], steel, 2300, 0.89)
    s.frame([x, h + 0.4, zz], [6.57, 0.8, 0.28], sky, 64, 1.25)
    s.line([x - 1.19, 2.47, zz + 0.51], [x + 1.19, 2.47, zz + 0.51], ice, 450, 1.47)
    s.line([x - 1.19, 2.47, zz + 0.51], [x + 1.19, 2.47, zz + 0.51], sky, 120, 9)
  }
  for (let k = 0; k < 5200; k++) s.dot(x + (r() - 0.5) * w, r() * 2.6, 19, steel, 1.3)
  for (const side of [-1, 1]) {
    const cx = x + (side * w) / 2
    s.frame([cx, h / 2, z - 0.1], [0.098, h, 0.36], mint, 142, 1.47, 13)
    s.box([cx, h / 2, z - 0.1], [0.098, h, 0.36], mint, 3960, 1.3, 13)
    s.line([cx, 0, z - 0.25], [cx, h, z - 0.25], mint, 345, 10, 13)
    s.line([cx, 0.012, z], [cx, 0.012, 2.19], mint, 560, 1.19, 13)
    for (let n = 1; n < 5; n++) {
      const zz = z - n * 0.52
      s.line([x + side * 0.045, 0, zz], [x + side * 0.14, 0, zz], mint, 32, 1.45, 13)
    }
  }
  s.box([x, h, z - 0.1], [w, 0.092, 0.36], mint, 3150, 1.24, 13)
  s.frame([x, h, z - 0.1], [w, 0.092, 0.36], mint, 169, 1.57, 13)
  s.line([x, 0.008, z], [x, 0.008, 2.19], mint, 330, 1.14, 13)
  s.line([x - w * 0.5, 0, z], [x + w * 0.5, 0, z], mint, 560, 1.49, 13)
  for (let j = 0; j < 6; j++) s.frame([-2.21, 1.46, 4.9 + j * 2.3], [0.12, 1.37, 1.16], sky, 84, 1.18)
}

export function scan(index: number, compact: boolean) {
  const s = new Survey(307 + index * 127, compact)
  ;[station, gallery, cafe, bus][index](s)
  return s.data
}
