import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useSettings } from '../context/SettingsContext'
import './phone.css'

export type PhoneView = 'home' | 'depth' | 'safety' | 'settings' | 'walking'
type PhoneProps = { view: PhoneView; className?: string; reveal?: number; priority?: boolean }
type Presentation = { view: PhoneView; reveal: number; still: boolean }

const shots = {
  home: [
    'home',
    '空间助手，语音待命、开始感知与锁屏防误触',
    'Spatial assistant with voice standby, perception and touch protection',
  ],
  depth: [
    'depth',
    '深度相机，画面中心约 1.2 米，距离由彩色色标表示',
    'Depth camera with a colour scale and an example centre reading of about 1.2 metres',
  ],
  safety: [
    'guard',
    '锁屏防误触开启，仍在采集画面和播报环境变化',
    'Touch protection active while the camera and environmental alerts remain on',
  ],
  walking: [
    'walking',
    '首次使用时可选填年龄段、性别和身高，预览步长和门口的估计步数，也可以跳过',
    'Optional first-launch questions about age range, sex and height, with a step length and doorway example',
  ],
  settings: [
    'settings',
    '设置，包含语音、感知、步数估算及隐私选项',
    'Settings for voice, perception, step estimates and privacy',
  ],
}
const shotBase = (view: PhoneView) => `${import.meta.env.BASE_URL}media/app/${shots[view][0]}`
const shotURL = (view: PhoneView, width = 720) => `${shotBase(view)}-${width}.webp`
const shotSrcSet = (view: PhoneView) =>
  [360, 540, 720].map((width) => `${shotURL(view, width)} ${width}w`).join(', ')

// Millimetres. Separate corner and edge radii keep the sidewall straight
// even though the face has much larger, rounded corners.
const width = 71.5,
  height = 149.6,
  corner = 11.7
const displayHeight = 143.9,
  displayWidth = displayHeight * 0.461
const screenZ = 4.16

function outline(w: number, h: number, radius: number) {
  const shape = new THREE.Shape()
  const x = w / 2 - radius,
    y = h / 2 - radius
  shape.absarc(x, y, radius, 0, Math.PI / 2, false)
  shape.absarc(-x, y, radius, Math.PI / 2, Math.PI, false)
  shape.absarc(-x, -y, radius, Math.PI, 1.5 * Math.PI, false)
  shape.absarc(x, -y, radius, 1.5 * Math.PI, 2 * Math.PI, false)
  return shape
}

function face(w: number, h: number, radius: number) {
  const geo = new THREE.ShapeGeometry(outline(w, h, radius), 16)
  const uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5)
  return geo
}

// Loft the frame from analytic quarter circles. Explicit normals keep the
// specular strip continuous through both the chamfer and the corner.
function rail(w: number, h: number, r: number, depth: number, bevel: number) {
  const v: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  const count = 24,
    stride = 4 * (count + 1)
  for (let layer = 0; layer <= 11; layer++) {
    const a = ((layer < 6 ? layer - 5 : layer - 6) * Math.PI) / 10
    const z = (layer < 6 ? -1 : 1) * (depth / 2 - bevel) + bevel * Math.sin(a)
    const radius = r - bevel * (1 - Math.cos(a))
    for (let side = 0; side < 4; side++) {
      const cx = (side === 1 || side === 2 ? -1 : 1) * (w / 2 - r)
      const cy = (side < 2 ? 1 : -1) * (h / 2 - r)
      for (let j = 0; j <= count; j++) {
        const theta = ((side + j / count) * Math.PI) / 2
        const nx = Math.cos(theta),
          ny = Math.sin(theta)
        const i = v.length / 3
        v.push(cx + radius * nx, cy + radius * ny, z)
        normals.push(nx * Math.cos(a), ny * Math.cos(a), Math.sin(a))
        if (layer > 0) {
          const next = i + 1 === (layer + 1) * stride ? layer * stride : i + 1
          indices.push(i - stride, next - stride, i, next - stride, next, i)
        }
      }
    }
  }
  const result = new THREE.BufferGeometry()
  result.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  result.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  result.setIndex(indices)
  return result
}

const studioVertex = `
  varying vec3 vPosition, vNormal;
  varying vec2 vUv;
  void main(){
    vec4 p = modelViewMatrix * vec4(position, 1.);
    vPosition = p.xyz;
    vNormal = normalMatrix * normal;
    vUv = uv;
    gl_Position = projectionMatrix * p;
  }
`

// Analytic studio lights reflected in the brushed metal. The softboxes
// have finite distance, so the highlights slide down the rail as it turns.
function titanium(brightness: number) {
  return new THREE.ShaderMaterial({
    uniforms: { brightness: { value: brightness } },
    vertexShader: studioVertex,
    fragmentShader: `
      varying vec3 vNormal, vPosition;
      uniform float brightness;
      float softbox(float x, float centre, float spread) {
        float q = (x - centre) / spread;
        return exp(-q*q);
      }
      void main(){
        vec3 n = normalize(vNormal), v = normalize(-vPosition);
        vec3 ray = reflect(-v, n);
        vec2 p = ray.xy + vPosition.xy * .008;
        float h = p.y + ray.z * .24 + p.x * .15;
        float strip = softbox(h, .42, .155) + .95 * softbox(h, -.63, .27);
        float bevel = softbox(ray.z, .17, .18) + .62 * softbox(ray.z, .84, .13);
        float rim = pow(1. - abs(dot(n,v)), 4.);
        vec3 light = vec3(.085, .108, .136) + strip * vec3(.66, .75, .84)
                   + bevel * vec3(.88, .94, 1.) + rim * vec3(.31, .44, .53);
        float grain = fract(sin(dot(floor(gl_FragCoord.xy), vec2(33.3, 81.9))) * 597.3);
        gl_FragColor = vec4(light * brightness * (.955 + .09 * grain), 1.);
        #include <colorspace_fragment>
      }
    `,
  })
}

function createDevice() {
  const model = new THREE.Group()
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, z: number, x = 0, y = 0) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    model.add(mesh)
    return mesh
  }
  const metal = titanium(0.85),
    polished = titanium(1.3)
  const bezel = new THREE.MeshBasicMaterial({ color: 0x070a0f })
  const gasket = new THREE.MeshBasicMaterial({ color: 0x262e36 })
  add(rail(width, height, corner, 7.84, 0.91), metal, -0.22)
  add(face(width - 1.72, height - 1.72, corner - 0.86), polished, 3.7)
  add(rail(width - 1.95, height - 1.95, corner - 0.97, 0.59, 0.24), gasket, 3.8)
  add(face(width - 2.33, height - 2.33, corner - 1.165), bezel, 4.11)

  // Left action/volume keys, right side key and insulating antenna seams.
  const keyEdge = rail(3.16, 10.45, 1.57, 0.85, 0.3)
  const keyTop = face(2.6, 9.89, 1.29)
  const recess = face(3.62, 10.94, 1.78)
  for (const [sign, y, len] of [
    [-1, 43, 6.8],
    [-1, 27.8, 10.45],
    [-1, 14.5, 10.45],
    [1, 20, 17.4],
  ]) {
    const key = (geometry: THREE.BufferGeometry, material: THREE.Material, lift: number) => {
      const part = add(geometry, material, -0.22, sign * (width / 2 + lift), y)
      part.rotation.y = (sign * Math.PI) / 2
      part.scale.y = len / 10.45
    }
    key(recess, bezel, 0.025)
    key(keyEdge, polished, 0.31)
    key(keyTop, metal, 0.74)
  }
  const seam = new THREE.BoxGeometry(0.035, 1.07, 6.19)
  for (const sign of [-1, 1]) {
    for (const y of [-60, 60]) add(seam, gasket, -0.22, (sign * width) / 2, y)
  }

  const screen = new THREE.MeshBasicMaterial({ toneMapped: false })
  const display = face(displayWidth, displayHeight, 9.02)
  add(display, screen, screenZ)
  const oldScreen = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
  const outgoing = add(display, oldScreen, screenZ + 0.01)
  outgoing.visible = false
  outgoing.renderOrder = 1

  // Flush camera island and optical coating sit above the original iOS
  // screen texture. Neither the screenshot nor its text is redrawn.
  const islandY = displayHeight / 2 - 5.13
  add(face(20.5, 5.56, 2.77), new THREE.MeshBasicMaterial({ color: 0x030407 }), 4.21, 0, islandY)
  add(new THREE.CircleGeometry(1.78, 32), gasket, 4.22, 7.22, islandY)
  add(
    new THREE.CircleGeometry(1.54, 32),
    new THREE.MeshBasicMaterial({ color: 0x09111f }),
    4.235,
    7.22,
    islandY,
  )
  add(
    new THREE.CircleGeometry(0.66, 24),
    new THREE.MeshBasicMaterial({ color: 0x182541 }),
    4.25,
    7.45,
    islandY + 0.2,
  )
  add(face(10.8, 0.51, 0.25), gasket, 4.15, 0, height * 0.5 - 1.72)

  const glass = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: studioVertex,
    fragmentShader: `
      varying vec3 vPosition, vNormal;
      varying vec2 vUv;
      void main(){
        vec3 ray = reflect(normalize(vPosition), normalize(vNormal));
        float d = vUv.y + .48 * vUv.x + .34 * ray.x - ray.y * .32;
        float stripe = smoothstep(1.15, 1.4, d) * (1. - smoothstep(1.4, 1.87, d));
        float edge = pow(abs(2. * vUv.x - 1.), 18.);
        gl_FragColor = vec4(.89, .97, 1., .048 * stripe + .026 * edge);
      }
    `,
  })
  add(face(width - 2.44, height - 2.44, corner - 1.22), glass, 4.27).renderOrder = 2
  return { model, screen, oldScreen, outgoing }
}

function mountDevice(host: HTMLDivElement, canvas: HTMLCanvasElement, initial: Presentation) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!context) return
  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(19, 1, 100, 2000)
  const { model, screen, oldScreen, outgoing } = createDevice()
  scene.add(model)
  const pointer = new THREE.Vector2(),
    aim = new THREE.Vector2()
  const loader = new THREE.TextureLoader()
  const capture = new URLSearchParams(location.search).has('capture')
  let disposed = false,
    visible = false,
    validSize = false,
    lost = false
  let frame = 0,
    last = 0,
    seconds = 0,
    fade = 0
  let urgent = true
  let current: PhoneView | undefined
  let options = initial

  function paint(now: number) {
    frame = 0
    if (!visible || disposed || document.hidden || lost || !validSize || !screen.map) return
    const moving = !options.still && !capture
    // At rest only a slow breathing motion remains. Reserve full frame rate
    // for scrubbing the reveal, switching views and following the pointer.
    if (
      moving &&
      !urgent &&
      now - last < 31 &&
      !outgoing.visible &&
      aim.distanceToSquared(pointer) < 0.0001
    ) {
      frame = requestAnimationFrame(paint)
      return
    }
    urgent = false
    const dt = last ? Math.min((now - last) / 1000, 0.065) : 0
    last = now
    if (moving) seconds += dt
    const t = moving ? seconds : 0
    aim.lerp(pointer, 1 - Math.exp(-dt * 7))
    const x = moving ? aim.x : 0,
      y = moving ? aim.y : 0
    const r = THREE.MathUtils.smootherstep(options.reveal, 0, 1)
    model.rotation.set(
      r * (0.073 + Math.sin(t * 0.55) * 0.016 + y * 0.102),
      r * (0.313 + Math.sin(t * 0.43) * 0.054 + x * 0.18),
      r * (-0.085 + Math.sin(t * 0.39) * 0.014 - x * 0.021),
      'ZXY',
    )
    model.position.y = r * Math.sin(t * 0.82) * 1.02
    model.scale.setScalar(1 - r * 0.045)
    if (outgoing.visible) {
      fade = moving ? Math.min(1, fade + dt * 5) : 1
      oldScreen.opacity = 1 - THREE.MathUtils.smoothstep(fade, 0, 1)
      if (fade === 1) {
        oldScreen.map?.dispose()
        oldScreen.map = null
        outgoing.visible = false
      }
    }
    renderer.render(scene, camera)
    if (host.dataset.render !== 'webgl') host.dataset.render = 'webgl'
    if (moving && (r > 0 || outgoing.visible)) frame = requestAnimationFrame(paint)
  }

  function requestPaint() {
    urgent = true
    if (frame || disposed || document.hidden || !visible || lost) return
    frame = requestAnimationFrame(paint)
  }

  function update(next: Presentation) {
    options = next
    if (current !== next.view) {
      current = next.view
      loader.load(
        shotURL(current),
        (texture) => {
          if (disposed || current !== next.view) return texture.dispose()
          texture.colorSpace = THREE.SRGBColorSpace
          texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
          oldScreen.map?.dispose()
          oldScreen.map = screen.map
          oldScreen.needsUpdate = true
          outgoing.visible = !!oldScreen.map
          screen.map = texture
          screen.needsUpdate = true
          fade = 0
          requestPaint()
        },
        undefined,
        () => {
          if (current === next.view) delete host.dataset.render
        },
      )
    }
    requestPaint()
  }

  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight
    validSize = !!(w && h)
    if (!validSize) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 460 ? 1.75 : 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    const pixelHeight = Math.min(h * 0.94, w * 1.68)
    camera.position.z =
      screenZ + (h * height) / (2 * pixelHeight * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
    camera.updateProjectionMatrix()
    requestPaint()
  }

  function onPointer(event: PointerEvent) {
    if (event.pointerType === 'touch' || options.still || !visible) return
    const box = host.getBoundingClientRect()
    pointer.set(
      (2 * (event.clientX - box.left)) / box.width - 1,
      (2 * (event.clientY - box.top)) / box.height - 1,
    )
  }
  function centre() {
    pointer.set(0, 0)
  }
  function lostContext(event: Event) {
    event.preventDefault()
    lost = true
    delete host.dataset.render
  }
  function restored() {
    lost = false
    requestPaint()
  }
  const size = new ResizeObserver(resize)
  size.observe(host)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) requestPaint()
  })
  visibility.observe(host)
  host.addEventListener('pointermove', onPointer)
  host.addEventListener('pointerleave', centre)
  canvas.addEventListener('webglcontextlost', lostContext)
  canvas.addEventListener('webglcontextrestored', restored)
  document.addEventListener('visibilitychange', requestPaint)
  resize()
  update(initial)
  return {
    update,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      visibility.disconnect()
      size.disconnect()
      host.removeEventListener('pointermove', onPointer)
      host.removeEventListener('pointerleave', centre)
      canvas.removeEventListener('webglcontextlost', lostContext)
      canvas.removeEventListener('webglcontextrestored', restored)
      document.removeEventListener('visibilitychange', requestPaint)
      delete host.dataset.render
      const materials = new Set<THREE.Material>()
      const geometries = new Set<THREE.BufferGeometry>()
      model.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          geometries.add(object.geometry)
          materials.add(object.material)
        }
      })
      geometries.forEach((geometry) => geometry.dispose())
      materials.forEach((material) => material.dispose())
      screen.map?.dispose()
      oldScreen.map?.dispose()
      renderer.dispose()
    },
  }
}

export default function PhoneCanvas({ view, className = '', reveal = 1, priority = false }: PhoneProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { reducedMotion, language } = useSettings()
  const options = useRef({ view, reveal, still: reducedMotion })
  const device = useRef<ReturnType<typeof mountDevice>>(undefined)
  useEffect(() => {
    options.current = { view, reveal, still: reducedMotion }
    device.current?.update(options.current)
  }, [view, reveal, reducedMotion])

  useEffect(() => {
    const host = hostRef.current,
      canvas = canvasRef.current
    if (!host || !canvas) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        device.current = mountDevice(host, canvas, options.current)
      },
      { rootMargin: '280px' },
    )
    observer.observe(host)
    return () => {
      observer.disconnect()
      device.current?.dispose()
      device.current = undefined
    }
  }, [])

  const alt =
    language === 'zh'
      ? 'TOVA 应用截图。' + shots[view][1]
      : 'TOVA app screenshot in Chinese. ' + shots[view][2]
  return (
    <div className={`phone-canvas ${className}`} ref={hostRef} role="img" aria-label={alt}>
      <div className="device-poster" aria-hidden="true">
        <img
          src={shotURL(view)}
          srcSet={shotSrcSet(view)}
          sizes="(max-width: 760px) 190px, 360px"
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
        />
      </div>
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  )
}
