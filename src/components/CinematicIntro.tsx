import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SkipForward } from 'lucide-react'
import { useSettings } from '../context/SettingsContext'
import './cinematic-intro.css'

const READY_AT = 1180
const EXIT_AT = 2380
const EXIT_DELAY = 780
const SCAN_START = 760
const SCAN_END = 1900

type Sample = { x: number; y: number }
type Rect = { left: number; top: number; width: number; height: number }
type Particle = {
  sx: number
  sy: number
  tx: number
  ty: number
  dx: number
  dy: number
  delay: number
  dur: number
  size: number
  alpha: number
  rgb: string
  phase: number
  swirl: number
  jitter: number
}
type Dust = { x: number; y: number; r: number; speed: number; phase: number; alpha: number }

function makeRandom(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

function sampleWordmark(image: HTMLImageElement): Sample[] {
  const width = 760
  const height = Math.round((width * 44) / 204)
  const off = document.createElement('canvas')
  off.width = width
  off.height = height
  const ctx = off.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  try {
    if (image.complete && image.naturalWidth > 0) {
      ctx.drawImage(image, 0, 0, width, height)
    }
  } catch {
    /* The text fallback below keeps the intro alive if the SVG cannot be sampled. */
  }
  let data = ctx.getImageData(0, 0, width, height).data
  let filled = 0
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] > 120) filled++
  }
  if (filled < 200) {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#fff'
    ctx.font = "900 150px 'Helvetica Neue', Arial, sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TOVA', width / 2, height / 2 + 6)
    data = ctx.getImageData(0, 0, width, height).data
  }
  const step = 5
  const samples: Sample[] = []
  for (let y = Math.floor(step / 2); y < height; y += step) {
    for (let x = Math.floor(step / 2); x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 120) {
        samples.push({ x: x / width, y: y / height })
      }
    }
  }
  return samples
}

function makeParticles(samples: Sample[], rect: Rect, width: number, height: number): Particle[] {
  const rand = makeRandom(20261219)
  const maxCount = width < 640 ? 900 : 1450
  const stride = Math.max(1, Math.ceil(samples.length / maxCount))
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const spread = Math.max(width, height)
  const particles: Particle[] = []
  for (let i = Math.floor(rand() * stride); i < samples.length; i += stride) {
    const sample = samples[i]
    const tx = rect.left + sample.x * rect.width + (rand() - 0.5) * 1.2
    const ty = rect.top + sample.y * rect.height + (rand() - 0.5) * 1.2
    const angle = rand() * Math.PI * 2
    const radius = (0.28 + rand() * 0.78) * spread * (rand() < 0.18 ? 0.4 : 1)
    const sx = centerX + Math.cos(angle) * radius * 0.96
    const sy = centerY + Math.sin(angle) * radius * 0.64
    const pick = rand()
    const rgb = pick < 0.5 ? '130,247,223' : pick < 0.8 ? '157,226,255' : '236,252,255'
    particles.push({
      sx,
      sy,
      tx,
      ty,
      dx: tx - sx,
      dy: ty - sy,
      delay: rand() * 320,
      dur: 720 + rand() * 420,
      size: 0.9 + rand() * 1.15,
      alpha: 0.55 + rand() * 0.4,
      rgb,
      phase: rand() * Math.PI * 2,
      swirl: (rand() - 0.5) * 0.32,
      jitter: 0.35 + rand() * 0.45,
    })
  }
  return particles
}

function makeDust(): Dust[] {
  const rand = makeRandom(73019)
  return Array.from({ length: 64 }, () => ({
    x: rand(),
    y: rand(),
    r: 0.8 + rand() * 1.2,
    speed: 4 + rand() * 9,
    phase: rand() * Math.PI * 2,
    alpha: 0.08 + rand() * 0.22,
  }))
}

export default function CinematicIntro({ onDone }: { onDone: () => void }) {
  const { language } = useSettings()
  const zh = language === 'zh'
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wordmarkRef = useRef<HTMLDivElement>(null)
  const percentRef = useRef<HTMLSpanElement>(null)
  const finishRef = useRef<() => void>(() => {})
  const [ready, setReady] = useState(false)
  const [leaving, setLeaving] = useState(false)

  useLayoutEffect(() => {
    const html = document.documentElement
    const app = document.getElementById('root')
    html.dataset.intro = 'playing'
    rootRef.current?.focus({ preventScroll: true })
    if (app) {
      app.inert = true
      app.setAttribute('aria-hidden', 'true')
    }
    return () => {
      if (app) {
        app.inert = false
        app.removeAttribute('aria-hidden')
      }
      if (html.dataset.intro === 'playing' || html.dataset.intro === 'pending') {
        html.dataset.intro = 'done'
      }
    }
  }, [])

  useEffect(() => {
    const rootEl = rootRef.current
    const canvas = canvasRef.current
    const wordmark = wordmarkRef.current
    if (!rootEl || !canvas || !wordmark) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let disposed = false
    let leavingNow = false
    let started = false
    let raf = 0
    let exitTimer = 0
    let start = 0
    let readyFlag = false
    let widthCss = 0
    let heightCss = 0
    let dpr = 1
    let rect: Rect = { left: 0, top: 0, width: 0, height: 0 }
    let samples: Sample[] = []
    let particles: Particle[] = []
    let dust: Dust[] = []

    const draw = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, widthCss, heightCss)

      const span = heightCss + 60
      for (const d of dust) {
        const y = (((d.y * heightCss - (t / 1000) * d.speed * 5) % span) + span) % span - 30
        const x = d.x * widthCss + Math.sin(t * 0.00045 + d.phase) * 16
        ctx.fillStyle = `rgba(166,228,246,${d.alpha.toFixed(2)})`
        ctx.fillRect(x, y, d.r, d.r)
      }

      const scanU = (t - SCAN_START) / (SCAN_END - SCAN_START)
      let scanEnv = 0
      let scanX = 0
      if (scanU > 0 && scanU < 1) {
        scanEnv = Math.sin(Math.PI * scanU)
        scanX = rect.left - rect.width * 0.1 + scanU * rect.width * 1.2
      }

      for (const p of particles) {
        const local = (t - p.delay) / p.dur
        const q = local <= 0 ? 0 : local >= 1 ? 1 : local
        const ease = 1 - Math.pow(1 - q, 3)
        const arc = Math.sin(Math.PI * q) * p.swirl
        let x = p.sx + p.dx * ease - p.dy * arc
        let y = p.sy + p.dy * ease + p.dx * arc
        if (q > 0) {
          x += Math.sin(p.phase + t * 0.0017) * p.jitter * q
          y += Math.cos(p.phase * 1.35 + t * 0.0014) * p.jitter * q
        }
        let boost = 0
        if (scanEnv > 0) {
          const delta = Math.abs(x - scanX)
          if (delta < 44) {
            const k = 1 - delta / 44
            boost = k * k * scanEnv
          }
        }
        let alpha =
          p.alpha * (0.35 + 0.65 * ease) + Math.sin(p.phase + t * 0.003) * 0.1 * q + boost * 0.55
        alpha = alpha < 0 ? 0 : alpha > 1 ? 1 : alpha
        const size = p.size * (0.6 + 0.4 * ease) + boost * 0.5
        ctx.fillStyle =
          boost > 0.4
            ? `rgba(242,255,252,${alpha.toFixed(2)})`
            : `rgba(${p.rgb},${alpha.toFixed(2)})`
        ctx.fillRect(x - size / 2, y - size / 2, size, size)
      }

      if (scanEnv > 0) {
        const top = rect.top - rect.height * 0.85
        const bottom = rect.top + rect.height * 1.85
        const slices = 24
        const sliceH = (bottom - top) / slices + 0.75
        const band = ctx.createLinearGradient(scanX - 72, 0, scanX + 72, 0)
        band.addColorStop(0, 'rgba(130,247,223,0)')
        band.addColorStop(0.5, 'rgba(130,247,223,0.2)')
        band.addColorStop(1, 'rgba(130,247,223,0)')
        ctx.save()
        for (let i = 0; i < slices; i++) {
          const env = Math.pow(Math.sin((Math.PI * (i + 0.5)) / slices), 0.85)
          ctx.globalAlpha = env * scanEnv
          const y = top + ((bottom - top) * i) / slices
          ctx.fillStyle = band
          ctx.fillRect(scanX - 72, y, 144, sliceH)
          ctx.fillStyle = 'rgba(228,255,251,0.65)'
          ctx.fillRect(scanX - 0.75, y, 1.5, sliceH)
        }
        ctx.restore()
      }
    }

    const setup = () => {
      const canvasRect = canvas.getBoundingClientRect()
      const wordRect = wordmark.getBoundingClientRect()
      widthCss = Math.max(1, canvasRect.width)
      heightCss = Math.max(1, canvasRect.height)
      dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(widthCss * dpr)
      canvas.height = Math.round(heightCss * dpr)
      rect = {
        left: wordRect.left - canvasRect.left,
        top: wordRect.top - canvasRect.top,
        width: wordRect.width,
        height: wordRect.height,
      }
      particles = makeParticles(samples, rect, widthCss, heightCss)
      dust = makeDust()
    }

    const finish = () => {
      if (leavingNow || disposed) return
      leavingNow = true
      cancelAnimationFrame(raf)
      setLeaving(true)
      rootEl.style.setProperty('--intro-progress', '1')
      if (percentRef.current) percentRef.current.textContent = '100'
      const app = document.getElementById('root')
      if (app) {
        app.inert = false
        app.removeAttribute('aria-hidden')
      }
      document.documentElement.dataset.intro = 'leaving'
      exitTimer = window.setTimeout(() => {
        if (disposed) return
        document.documentElement.dataset.intro = 'done'
        onDone()
      }, EXIT_DELAY)
    }
    finishRef.current = finish

    const tick = (now: number) => {
      if (disposed || leavingNow) return
      const t = Math.max(0, now - start)
      const progress = Math.min(1, t / READY_AT)
      rootEl.style.setProperty('--intro-progress', progress.toFixed(4))
      if (percentRef.current) {
        percentRef.current.textContent = String(Math.round(progress * 100)).padStart(2, '0')
      }
      if (!readyFlag && t >= READY_AT) {
        readyFlag = true
        setReady(true)
      }
      draw(t)
      if (t >= EXIT_AT) {
        finish()
        return
      }
      raf = requestAnimationFrame(tick)
    }

    const begin = () => {
      if (started || disposed) return
      started = true
      samples = sampleWordmark(image)
      if (!samples.length) {
        finish()
        return
      }
      setup()
      start = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const image = new Image()
    image.decoding = 'async'
    image.onload = begin
    image.onerror = begin
    image.src = `${import.meta.env.BASE_URL}media/brand/tova-white.svg`
    if (image.complete) queueMicrotask(begin)

    const onResize = () => {
      if (!started || leavingNow || disposed) return
      setup()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        finish()
      }
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      window.clearTimeout(exitTimer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKeyDown)
      image.onload = null
      image.onerror = null
      finishRef.current = () => {}
    }
  }, [onDone])

  const logoSrc = `${import.meta.env.BASE_URL}media/brand/tova-white.svg`

  return createPortal(
    <div
      ref={rootRef}
      className={`cinematic-intro${ready ? ' is-ready' : ''}${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={zh ? 'TOVA 开场动画' : 'TOVA intro animation'}
      data-lang={language}
      tabIndex={-1}
    >
      <div className="intro-bg" aria-hidden="true" />
      <div className="intro-floor" aria-hidden="true" />
      <div className="intro-rings" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="intro-vignette" aria-hidden="true" />
      <div className="intro-grain" aria-hidden="true" />
      <canvas ref={canvasRef} className="intro-canvas" aria-hidden="true" />

      <div className="intro-hud intro-hud-top">
        <div className="intro-brand" aria-hidden="true">
          <span className="intro-signal">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
          <span>{zh ? 'TOVA 空间智能' : 'TOVA Spatial Intelligence'}</span>
        </div>
        <button type="button" className="intro-skip" onClick={() => finishRef.current()}>
          <span>{zh ? '跳过' : 'Skip'}</span>
          <SkipForward size={13} aria-hidden="true" />
        </button>
      </div>

      <div className="intro-stage" aria-hidden="true">
        <div className="intro-lockup">
          <div className="intro-wordmark" ref={wordmarkRef}>
            <img
              className="intro-logo"
              src={logoSrc}
              width="204"
              height="44"
              alt=""
              draggable={false}
            />
            <span
              className="intro-sheen"
              style={{
                WebkitMaskImage: `url("${logoSrc}")`,
                maskImage: `url("${logoSrc}")`,
              }}
            />
          </div>
          <p className="intro-tagline">
            {zh ? (
              <>
                听见身边的变化<span>。</span>
              </>
            ) : (
              <>
                Hear the world around you<span>.</span>
              </>
            )}
          </p>
          <p className="intro-sub" lang="en">
            {zh ? 'Hear the world around you' : 'Spatial intelligence for everyday life'}
          </p>
        </div>
      </div>

      <div className="intro-hud intro-hud-bottom">
        <div className="intro-progress" aria-hidden="true">
          <i />
        </div>
        <div className="intro-hud-row" aria-hidden="true">
          <div className="intro-status">
            <span className="intro-status-dot" />
            <span key={ready ? 'ready' : 'init'} className="intro-status-text">
              {ready
                ? zh
                  ? '空间感知已就绪'
                  : 'Spatial perception ready'
                : zh
                  ? '正在建立空间感知'
                  : 'Initializing spatial perception'}
            </span>
          </div>
          <div className="intro-count">
            <span ref={percentRef}>00</span>
            <span>%</span>
          </div>
        </div>
      </div>

      <span className="intro-sweep" aria-hidden="true" />
    </div>,
    document.body,
  )
}
