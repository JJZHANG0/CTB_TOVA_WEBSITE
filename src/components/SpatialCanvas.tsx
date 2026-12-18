import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { lens } from '../scene/lens'
import { scan } from '../scene/pointClouds'
import vertexShader from '../scene/scan.vert.glsl?raw'
import fragmentShader from '../scene/scan.frag.glsl?raw'
import { useSettings } from '../context/SettingsContext'

type SpatialProps = { scene: number; findActive: boolean; retreat?: number; active?: boolean }
type Settings = Required<SpatialProps> & { still: boolean }
function mount(host: HTMLDivElement, initial: Settings) {
  let options = initial
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  if (!context) return
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: false, antialias: false })
  renderer.setClearColor(0, 1)
  host.appendChild(canvas)
  const world = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(53, 1, 0.05, 80)
  const small = matchMedia('(max-width: 760px), (max-height: 540px)').matches
  const optics = small ? null : lens(renderer)
  let width = 1,
    height = 1,
    visible = true,
    frame = 0,
    lost = false
  let pointerX = 0,
    pointerY = 0,
    px = 0,
    py = 0
  let resolution = Math.min(devicePixelRatio, small ? 1.35 : 1.65)
  let elapsed = 0.02,
    last = 0,
    wTime = 0,
    frames = 0,
    launch = 0.02,
    found = 0,
    fps = 0
  const capture = new URLSearchParams(location.search)
  const frozen = capture.has('capture')
  const store = new Map<number, THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>>()
  const getScan = (index: number) => {
    const known = store.get(index)
    if (known) return known
    const data = new THREE.InterleavedBuffer(scan(index, small), 10)
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.InterleavedBufferAttribute(data, 3, 0))
    geo.setAttribute('radiance', new THREE.InterleavedBufferAttribute(data, 3, 3))
    geo.setAttribute('params', new THREE.InterleavedBufferAttribute(data, 4, 6))
    const uniforms = {
      time: { value: 0 },
      intro: { value: 0 },
      pixel: { value: resolution },
      compact: { value: Number(small) },
      exposure: { value: 1 },
      stage: { value: index },
      shift: { value: 0 },
      find: { value: 0 },
      retreat: { value: 0 },
      target: { value: 0 },
    }
    const points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      }),
    )
    points.frustumCulled = false
    store.set(index, points)
    if (store.size > 3) {
      const oldest = Array.from(store.keys()).find((key) => key !== index && !store.get(key)?.parent)
      if (oldest !== undefined) {
        const expired = store.get(oldest)!
        expired.geometry.dispose()
        expired.material.dispose()
        store.delete(oldest)
      }
    }
    return points
  }
  let current = getScan(initial.scene),
    previous: typeof current | undefined,
    dir = 1
  world.add(current)
  const queue = () => {
    if (!frame && visible && !document.hidden && !lost && options.retreat < 1)
      frame = requestAnimationFrame(draw)
  }
  function resize() {
    width = Math.max(1, host.clientWidth)
    height = Math.max(1, host.clientHeight)
    renderer.setPixelRatio(resolution)
    renderer.setSize(width, height, false)
    optics?.resize()
    camera.aspect = width / height
    camera.fov = width / height < 0.83 ? 60 : 53
    queue()
  }
  function draw(now: number) {
    frame = 0
    if (!visible || document.hidden || lost || options.retreat >= 1) return
    const dt = Math.min(0.08, Math.max(0, (now - last) / 1000))
    last = now
    const still = options.still || frozen
    if (!still) elapsed += dt
    const t = still ? Number(capture.get('t') || 0.05) : elapsed
    const age = still ? 5 : elapsed - launch
    const blend = Math.min(1, age / 0.96)
    if (previous && blend >= 1) {
      world.remove(previous)
      previous = undefined
    }
    const ease = 1 - Math.exp(-5 * dt)
    px = still ? 0 : THREE.MathUtils.lerp(px, pointerX, ease)
    py = still ? 0 : THREE.MathUtils.lerp(py, pointerY, ease)
    found = still
      ? Number(options.findActive)
      : THREE.MathUtils.clamp(found + (options.findActive ? 1 : -1) * dt * 1.06, 0, 1)
    const portrait = matchMedia('(max-width:760px) and (min-height:541px), (max-width:559px)').matches
    camera.position.set(0.085 * px + (still ? 0 : Math.sin(t * 0.22) * 0.037), 1.32 - py * 0.047, 0)
    camera.rotation.set(-py * 0.012, px * 0.019, 0)
    camera.updateProjectionMatrix()
    // Move the point of interest toward the centre of the phone during pull-back.
    const offset = portrait ? 0.27 : -0.32
    camera.projectionMatrix.elements[8] = offset + options.retreat * (portrait ? -0.025 : 0.084)
    camera.projectionMatrix.elements[9] = portrait ? -0.14 : -0.18
    const exposure = Math.min(1, Math.pow(height / (small ? 418 : 760), 1.35))
    const paint = (obj: typeof current, shift: number) => {
      const u = obj.material.uniforms
      u.time.value = t
      u.intro.value = age
      u.find.value = found
      u.shift.value = shift
      u.pixel.value = resolution
      u.exposure.value = exposure
      u.retreat.value = options.retreat
      u.target.value = options.active ? 1 : 0
    }
    paint(current, previous ? dir * (1 - blend) ** 2 : 0)
    if (previous) paint(previous, -dir * blend ** 2)
    const points = optics
      ? optics.draw(world, camera)
      : (renderer.render(world, camera), renderer.info.render.points)
    frames++
    if (now - wTime > 1500) {
      fps = Math.round((frames * 1000) / (now - wTime))
      if (wTime && fps < 27 && frames > 10 && resolution > 1 && !still) {
        resolution = Math.max(1, resolution - 0.25)
        resize()
      }
      wTime = now
      frames = 0
    }
    window.__TOVA_STATS__ = {
      points,
      drawCalls: world.children.length + Number(!!optics),
      triangles: optics ? 2 : 0,
      fps,
    }
    window.__SCENE_READY__ = true
    host.dataset.ready = 'true'
    if (!still) queue()
  }
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || options.still) return
    pointerX = (e.clientX / innerWidth) * 2 - 1
    pointerY = (e.clientY / innerHeight) * 2 - 1
  }
  const leave = () => {
    pointerX = 0
    pointerY = 0
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    queue()
  })
  const dimensions = new ResizeObserver(resize)
  const lose = (e: Event) => {
    e.preventDefault()
    lost = true
    host.dataset.ready = 'false'
  }
  const restore = () => {
    lost = false
    queue()
  }
  observer.observe(host)
  dimensions.observe(host)
  window.addEventListener('pointermove', move, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)
  document.addEventListener('visibilitychange', queue)
  canvas.addEventListener('webglcontextlost', lose)
  canvas.addEventListener('webglcontextrestored', restore)
  window.__seek = (time: number) => {
    elapsed = time
    capture.set('t', String(time))
    queue()
  }
  resize()
  return {
    update(next: Settings) {
      if (next.scene !== options.scene) {
        if (previous) world.remove(previous)
        previous = current
        dir = next.scene > options.scene ? 1 : -1
        current = getScan(next.scene)
        world.add(current)
        launch = elapsed
        found = 0
      }
      options = next
      queue()
    },
    dispose() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      dimensions.disconnect()
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
      document.removeEventListener('visibilitychange', queue)
      canvas.removeEventListener('webglcontextlost', lose)
      canvas.removeEventListener('webglcontextrestored', restore)
      store.forEach((obj) => {
        obj.material.dispose()
        obj.geometry.dispose()
      })
      store.clear()
      optics?.dispose()
      renderer.dispose()
      canvas.remove()
      window.__SCENE_READY__ = false
      Reflect.deleteProperty(window, '__seek')
    },
  }
}

export default function SpatialCanvas({ scene, findActive, retreat = 0, active = false }: SpatialProps) {
  const host = useRef<HTMLDivElement>(null)
  const { reducedMotion: still } = useSettings()
  const settings = useRef({ scene, findActive, retreat, active, still })
  const engine = useRef<ReturnType<typeof mount>>(undefined)
  useEffect(() => {
    settings.current = { scene, findActive, retreat, active, still }
    engine.current?.update(settings.current)
  }, [scene, findActive, retreat, active, still])
  useEffect(() => {
    const element = host.current!
    const id = requestAnimationFrame(() => {
      engine.current = mount(element, settings.current)
    })
    return () => {
      cancelAnimationFrame(id)
      engine.current?.dispose()
      engine.current = undefined
    }
  }, [])
  return <div className="spatial-canvas" ref={host} aria-hidden="true" />
}
