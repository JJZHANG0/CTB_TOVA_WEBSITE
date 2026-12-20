import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Bike,
  Building2,
  Camera,
  Coffee,
  MapPin,
  Pause,
  PawPrint,
  Pill,
  Play,
  RotateCcw,
  Route,
  Square,
  Store,
  Volume2,
  type LucideIcon,
} from 'lucide-react'
import { useSettings } from '../context/SettingsContext'
import type { Localized } from '../data/content'
import { useSpeech } from '../hooks/useSpeech'
import RouteMemoryGuide from './RouteMemoryGuide'
import './route-memory.css'

type Point = { x: number; y: number }
type Sample = Point & { length: number }
type MemoryPin = {
  id: string
  at: number
  x: number
  y: number
  icon: LucideIcon
  name: Localized
  side: Localized
  prompt: Localized
}
type ViewMode = 'near' | 'all'

const MAP_WIDTH = 600
const MAP_HEIGHT = 450
const PLAY_MS = 14000
const LOOP_HOLD_MS = 1700
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// A schematic neighbourhood walk on a 2D relative map: east gate, shop, pharmacy, café, Building 3.
const ROUTE_POINTS: Point[] = [
  { x: 165, y: 384 },
  { x: 185, y: 384 },
  { x: 185, y: 320 },
  { x: 250, y: 320 },
  { x: 240, y: 285 },
  { x: 240, y: 208 },
  { x: 315, y: 208 },
  { x: 350, y: 198 },
]

function buildRoute(points: Point[]) {
  const samples: Sample[] = [{ ...points[0], length: 0 }]
  const nodeLengths: number[] = [0]
  let path = `M ${points[0].x} ${points[0].y}`
  let length = 0
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]
    const to = points[i]
    const dx = to.x - from.x
    const dy = to.y - from.y
    const segment = Math.hypot(dx, dy)
    const steps = Math.max(4, Math.round(segment / 4))
    for (let step = 1; step <= steps; step++) {
      const t = step / steps
      length += segment / steps
      samples.push({ x: from.x + dx * t, y: from.y + dy * t, length })
    }
    nodeLengths.push(length)
    path += ` L ${to.x} ${to.y}`
  }
  return { path, samples, nodeLengths, total: length }
}

const route = buildRoute(ROUTE_POINTS)

const WALLS: { d: string; at: number }[] = [
  { d: 'M 74 64 H 252 V 112 H 185 V 148', at: 0.72 },
  { d: 'M 405 56 H 555 V 102 H 505 V 132', at: 0.9 },
  { d: 'M 86 154 H 168 V 204 H 112', at: 0.72 },
  { d: 'M 188 182 H 252 V 145', at: 0.68 },
  { d: 'M 508 170 H 580 V 240 H 528 V 210', at: 0.94 },
  { d: 'M 528 270 H 592 V 360 H 520 V 334 H 560', at: 0.93 },
  { d: 'M 215 350 H 365 V 300 H 322', at: 0.34 },
  { d: 'M 70 270 H 158 V 238 H 102', at: 0.24 },
  { d: 'M 400 300 H 460 V 350 H 420', at: 0.9 },
]

const PILLARS = [
  { x: 266, y: 228, width: 17, height: 20, at: 0.77 },
  { x: 292, y: 236, width: 17, height: 21, at: 0.84 },
]

const MINOR_MARKERS: {
  id: string
  x: number
  y: number
  kind: 'dot' | 'paw' | 'bike'
  Icon?: LucideIcon
  at: number
}[] = [
  { id: 'walking-1', x: 390, y: 166, kind: 'dot', at: 0.62 },
  { id: 'walking-2', x: 426, y: 159, kind: 'dot', at: 0.72 },
  { id: 'walking-3', x: 431, y: 205, kind: 'dot', at: 0.84 },
  { id: 'dog', x: 316, y: 156, kind: 'paw', Icon: PawPrint, at: 0.66 },
  { id: 'bike', x: 472, y: 226, kind: 'bike', Icon: Bike, at: 0.9 },
]

const PINS: MemoryPin[] = [
  {
    id: 'store',
    at: 0.38,
    x: 288,
    y: 308,
    icon: Store,
    name: { zh: '便利店店招', en: 'Store sign' },
    side: { zh: '右手边', en: 'On your right' },
    prompt: {
      zh: '到了便利店店招。右手边是 24 小时便利店。',
      en: 'At the store sign. The 24-hour store is on your right.',
    },
  },
  {
    id: 'pharmacy',
    at: 0.68,
    x: 210,
    y: 205,
    icon: Pill,
    name: { zh: '药店灯箱', en: 'Pharmacy lightbox' },
    side: { zh: '左手边', en: 'On your left' },
    prompt: {
      zh: '到了药店灯箱。左手边是药店，灯箱在门楣上方。',
      en: 'At the pharmacy lightbox. The pharmacy is on your left, with the lightbox above the door.',
    },
  },
  {
    id: 'cafe',
    at: 0.82,
    x: 278,
    y: 148,
    icon: Coffee,
    name: { zh: '咖啡店招牌', en: 'Café sign' },
    side: { zh: '右手边', en: 'On your right' },
    prompt: {
      zh: '到了咖啡店招牌。右手边是咖啡店，招牌在门口上方。',
      en: 'At the café sign. The café is on your right, with its sign above the entrance.',
    },
  },
  {
    id: 'building',
    at: 0.93,
    x: 452,
    y: 108,
    icon: Building2,
    name: { zh: '3 号楼门牌', en: 'Building 3 doorplate' },
    side: { zh: '正前方', en: 'Straight ahead' },
    prompt: {
      zh: '到了 3 号楼。正前方是单元门，门牌在门边右侧。',
      en: 'At Building 3. The entrance is straight ahead, and the doorplate is to the right of the door.',
    },
  },
]

const PIN_TIMES = PINS.map((pin) => pin.at)
const STEP_COPY = '04'

const START_PROMPT: Localized = {
  zh: '从小区东门出发。沿记忆里的路线向前走，经过标牌时会告诉你这里有什么。',
  en: 'Setting off from the east gate. Follow the remembered route; at each sign, TOVA tells you what is here.',
}

function pointOnRoute(progress: number) {
  const target = clamp(progress, 0, 1) * route.total
  let low = 0
  let high = route.samples.length - 1
  while (low < high - 1) {
    const middle = Math.floor((low + high) / 2)
    if (route.samples[middle].length <= target) low = middle
    else high = middle
  }
  const from = route.samples[low]
  const to = route.samples[high]
  const span = Math.max(to.length - from.length, 0.0001)
  const ratio = clamp((target - from.length) / span, 0, 1)
  return {
    x: from.x + (to.x - from.x) * ratio,
    y: from.y + (to.y - from.y) * ratio,
    angle: (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90,
  }
}

function viewBoxFor(view: ViewMode, current: Point) {
  if (view === 'all') return { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT }
  const w = 360
  const h = 270
  return {
    x: clamp(current.x - w / 2, 0, MAP_WIDTH - w),
    y: clamp(current.y - h / 2, 0, MAP_HEIGHT - h),
    w,
    h,
  }
}

const STEPS: { icon: LucideIcon; number: string; title: Localized; body: Localized }[] = [
  {
    icon: Camera,
    number: '01',
    title: { zh: '行走中观察', en: 'Observe while walking' },
    body: {
      zh: '摄像头一边看路，一边留意沿途的标牌、店招等有文字信息的线索。',
      en: 'As you walk, the camera watches for signs, shopfronts and other readable cues along the way.',
    },
  },
  {
    icon: MapPin,
    number: '02',
    title: { zh: '把发现留在路线上', en: 'Mark them on the route' },
    body: {
      zh: 'TOVA 记住你走过的路线，并把每处标牌、店招对应到路线上的位置和方向。',
      en: 'TOVA remembers the route you took and ties each sign or shopfront to a place and direction along it.',
    },
  },
  {
    icon: Volume2,
    number: '03',
    title: { zh: '走到这里，就告诉你', en: 'Tell you what is here' },
    body: {
      zh: '当你走到记忆中的位置，它会按当前所在的地方，用语音告诉你这里有什么。',
      en: 'When you reach a remembered spot, it uses your place on the route to tell you what is here.',
    },
  },
]

export default function RouteMemory() {
  const { language, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const [progress, setProgress] = useState(reducedMotion ? 1 : 0)
  const [autoLoop, setAutoLoop] = useState(!reducedMotion)
  const [view, setView] = useState<ViewMode>(reducedMotion ? 'all' : 'near')
  const [inView, setInView] = useState(() => typeof IntersectionObserver === 'undefined')
  const mapRef = useRef<HTMLDivElement | null>(null)
  const progressRef = useRef(reducedMotion ? 1 : 0)
  const inViewRef = useRef(false)

  useEffect(() => {
    inViewRef.current = inView
  }, [inView])

  useEffect(() => {
    if (reducedMotion) {
      progressRef.current = 1
      queueMicrotask(() => {
        setProgress(1)
        setAutoLoop(false)
        setView('all')
      })
    } else {
      progressRef.current = 0
      queueMicrotask(() => {
        setProgress(0)
        setAutoLoop(true)
      })
    }
  }, [reducedMotion])

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === 'undefined') return
    const node = mapRef.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setInView(entry.isIntersecting)
        })
      },
      { threshold: 0.25 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [reducedMotion])

  const playing = !reducedMotion && inView && autoLoop

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let hold = 0
    const timer = window.setInterval(() => {
      const now = performance.now()
      if (document.hidden || !inViewRef.current) {
        last = now
        return
      }
      const delta = Math.min(now - last, 160)
      last = now
      if (hold > 0) {
        hold -= delta
        if (hold <= 0) {
          progressRef.current = 0
          setProgress(0)
        }
        return
      }
      const next = Math.min(1, progressRef.current + delta / PLAY_MS)
      progressRef.current = next
      setProgress(next)
      if (next >= 1) hold = LOOP_HOLD_MS
    }, 40)
    return () => window.clearInterval(timer)
  }, [playing])

  function seek(value: number) {
    const next = clamp(value, 0, 1)
    progressRef.current = next
    setProgress(next)
    setAutoLoop(false)
  }

  let activePin = -1
  for (let i = 0; i < PIN_TIMES.length; i++) {
    if (progress + 0.0001 >= PIN_TIMES[i]) activePin = i
  }
  const nextPin = PIN_TIMES.findIndex((time) => time > progress + 0.001)
  const current = pointOnRoute(progress)
  const viewBox = viewBoxFor(view, current)
  const currentPrompt = activePin < 0 ? START_PROMPT : PINS[activePin].prompt
  const spoken = language === 'zh' ? currentPrompt.zh : currentPrompt.en
  const place: Localized =
    activePin < 0
      ? { zh: '路线起点 · 小区东门', en: 'Route start · East gate' }
      : {
          zh: `${PINS[activePin].name.zh} · ${PINS[activePin].side.zh}`,
          en: `${PINS[activePin].name.en} · ${PINS[activePin].side.en}`,
        }
  const step = activePin < 0 ? (zh ? '起点' : 'Start') : `${String(activePin + 1).padStart(2, '0')} / ${STEP_COPY}`
  const promptKey = activePin < 0 ? 'start' : PINS[activePin].id
  const voiceFile = language === 'zh' ? `memory-${promptKey}` : `memory-${promptKey}-en`
  const voice = useSpeech(spoken, language, voiceFile)
  const voicePlaying = voice.state === 'playing'

  const playLabel = reducedMotion
    ? nextPin === -1
      ? zh
        ? '回到第一处'
        : 'Back to first'
      : zh
        ? '下一处地标'
        : 'Next landmark'
    : playing
      ? zh
        ? '暂停回放'
        : 'Pause playback'
      : progress >= 0.999
        ? zh
          ? '再走一遍'
          : 'Walk it again'
        : progress > 0.001
          ? zh
            ? '继续回放'
            : 'Resume playback'
          : zh
            ? '沿路线走一遍'
            : 'Walk the route'

  function togglePlayback() {
    if (reducedMotion) {
      const target = nextPin === -1 ? PIN_TIMES[0] : PIN_TIMES[nextPin]
      seek(target + 0.0001)
      return
    }
    if (playing) {
      setAutoLoop(false)
      return
    }
    if (progressRef.current >= 0.999 || Math.abs(progressRef.current - PIN_TIMES[0]) < 0.001) {
      progressRef.current = 0
      setProgress(0)
    }
    setAutoLoop(true)
  }

  const sliderText =
    activePin < 0
      ? zh
        ? '路线起点'
        : 'Start of route'
      : zh
        ? `第 ${activePin + 1} 处：${PINS[activePin].name.zh}`
        : `Landmark ${activePin + 1}: ${PINS[activePin].name.en}`

  const position = (x: number, y: number) => ({
    left: `${((x - viewBox.x) / viewBox.w) * 100}%`,
    top: `${((y - viewBox.y) / viewBox.h) * 100}%`,
  })

  const visiblePins = PINS.map((pin, index) => {
    const left = ((pin.x - viewBox.x) / viewBox.w) * 100
    const top = ((pin.y - viewBox.y) / viewBox.h) * 100
    return {
      pin,
      index,
      left,
      top,
      visible: left > -3 && left < 103 && top > -5 && top < 105,
      revealed: progress + 0.0001 >= PIN_TIMES[index],
    }
  }).filter((item) => item.visible)

  const walkerStyle = position(current.x, current.y)

  return (
    <section
      id="memory"
      className="fc-block fc-memory section-light"
    >
      <div className="container">
        <div className="fc-memory-layout">
          <div className="fc-memory-head fc-intro">
            <p className="fc-tag">
              <span>05</span>
              {zh ? '空间记忆' : 'Route memory'}
            </p>
            <h2>
              {zh ? (
                <>
                  走过的路，
                  <br />
                  <em>它会记得。</em>
                </>
              ) : (
                <>
                  Walk it once.
                  <br />
                  <em>Recall what’s here.</em>
                </>
              )}
            </h2>
            <p>
              {zh
                ? '这个功能来自一位视障使用者的亲身出行经历：看不见屏幕上的地图，却想知道走过的路边有什么。TOVA 在行走时用摄像头观察，记住你走过的路线，并把沿途的标牌、店招标在二维相对地图上：蓝线记录走过的路线，虚线只表示仅知的方向；附近看身边的几米，全程看整段路。走到相应位置时，它会按这份记忆告诉你这里有什么。'
                : 'This feature comes from a visually impaired user’s own experience of getting around: the map on screen is out of sight, but what lies along the route can still be useful to hear. While you walk, TOVA uses the camera to observe and remember the route you take, drawing a 2D relative map: a blue line records the route walked, dashed lines show direction only, Nearby shows a few metres around you and Full route shows the whole walk. It then uses that memory to tell you what is here as you reach each place.'}
            </p>
          </div>

          <div className="fc-memory-model">
            <div className="fc-mem-card">
              <div className="fc-mem-top">
                <h3>
                  <Route size={20} aria-hidden="true" />
                  {zh ? '本次路线' : 'This route'}
                </h3>
                <div
                  className="fc-mem-view"
                  role="group"
                  aria-label={zh ? '地图范围' : 'Map range'}
                >
                  <button
                    type="button"
                    aria-pressed={view === 'near'}
                    onClick={() => setView('near')}
                  >
                    {zh ? '附近' : 'Nearby'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={view === 'all'}
                    onClick={() => setView('all')}
                  >
                    {zh ? '全程' : 'Full route'}
                  </button>
                </div>
              </div>

              <div
                ref={mapRef}
                className="fc-mem-viewport"
                data-view={view}
                role="group"
                aria-label={
                  zh
                    ? '二维相对地图示意：行人沿蓝线走过路线，沿途的标牌与地标会依次在附近出现'
                    : 'Illustrative 2D relative map: a walker follows the blue route and nearby signs and landmarks appear along the way'
                }
              >
                <svg
                  className="fc-mem-map"
                  viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
                  aria-hidden="true"
                  focusable="false"
                >
                  <defs>
                    <pattern
                      id="mem-dots"
                      width="20"
                      height="20"
                      patternUnits="userSpaceOnUse"
                    >
                      <circle
                        cx="1"
                        cy="1"
                        r="0.8"
                        fill="#dbe6ef"
                      />
                    </pattern>
                  </defs>
                  <rect
                    width={MAP_WIDTH}
                    height={MAP_HEIGHT}
                    fill="#f8fafc"
                  />
                  <rect
                    width={MAP_WIDTH}
                    height={MAP_HEIGHT}
                    fill="url(#mem-dots)"
                    opacity="0.65"
                  />

                  {WALLS.map((wall) => (
                    <g
                      key={wall.d}
                      className="fc-mem-wall"
                      data-visible={progress + 0.0001 >= wall.at}
                      fill="none"
                      strokeLinecap="square"
                      strokeLinejoin="miter"
                    >
                      <path
                        d={wall.d}
                        stroke="#9cafc2"
                        strokeWidth="18"
                      />
                      <path
                        d={wall.d}
                        stroke="#dce6ef"
                        strokeWidth="14"
                      />
                    </g>
                  ))}

                  {PILLARS.map((pillar) => (
                    <rect
                      key={`${pillar.x}-${pillar.y}`}
                      className="fc-mem-pillar"
                      data-visible={progress + 0.0001 >= pillar.at}
                      x={pillar.x}
                      y={pillar.y}
                      width={pillar.width}
                      height={pillar.height}
                      rx="3"
                      fill="#edf2f7"
                      stroke="#8ea2b5"
                      strokeWidth="1.4"
                      strokeDasharray="3 2.4"
                    />
                  ))}

                  <path
                    d={route.path}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={Math.max(0, 1 - progress)}
                  />
                  <path
                    d={route.path}
                    fill="none"
                    stroke="#2468df"
                    strokeWidth="4.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={Math.max(0, 1 - progress)}
                  />
                  <circle
                    cx={ROUTE_POINTS[0].x}
                    cy={ROUTE_POINTS[0].y}
                    r="5"
                    fill="#fff"
                    stroke="#2468df"
                    strokeWidth="2.6"
                  />

                  <g
                    className="fc-mem-direction"
                    data-visible={progress >= 0.78}
                  >
                    <path
                      d="M 357 192 L 402 141"
                      fill="none"
                      stroke="#94a3b8"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeDasharray="4 6"
                    />
                    <circle
                      cx="403"
                      cy="140"
                      r="3.2"
                      fill="#94a3b8"
                    />
                  </g>
                </svg>

                {MINOR_MARKERS.map((item) => {
                  const Icon = item.Icon
                  return (
                    <span
                      key={item.id}
                      className={`fc-mem-minor fc-mem-minor--${item.kind}`}
                      style={position(item.x, item.y)}
                      data-visible={progress + 0.0001 >= item.at}
                      aria-hidden="true"
                    >
                      {Icon && <Icon size={13} />}
                    </span>
                  )
                })}

                {visiblePins.map(({ pin, index, left, top, revealed }) => {
                  const Icon = pin.icon
                  const active = activePin === index
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      className="fc-mem-pin"
                      data-id={pin.id}
                      data-active={active}
                      data-visible={revealed}
                      tabIndex={revealed ? 0 : -1}
                      aria-hidden={revealed ? undefined : true}
                      aria-pressed={active}
                      aria-label={
                        zh
                          ? `${pin.name.zh}，${pin.side.zh}。走到这里，查看记忆中的位置。`
                          : `${pin.name.en}, ${pin.side.en}. Jump here to recall this landmark.`
                      }
                      style={{
                        left: `${left}%`,
                        top: `${top}%`,
                      }}
                      onClick={() => seek(PIN_TIMES[index] + 0.0001)}
                    >
                      <span
                        className="fc-mem-pin-mark"
                        aria-hidden="true"
                      >
                        <Icon size={15} />
                      </span>
                      {active && revealed && (
                        <span
                          className="fc-mem-pin-label"
                          aria-hidden="true"
                        >
                          <small>{zh ? pin.side.zh : pin.side.en}</small>
                          <strong>{zh ? pin.name.zh : pin.name.en}</strong>
                        </span>
                      )}
                    </button>
                  )
                })}

                <div
                  className="fc-mem-walker"
                  style={walkerStyle}
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    style={{ transform: `rotate(${current.angle}deg)` }}
                  >
                    <path
                      d="M12 2.8 19 20.4 12 16.8 5 20.4Z"
                      fill="currentColor"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>

                <span
                  className="fc-mem-north"
                  aria-hidden="true"
                >
                  {zh ? '↑ 北 · 朝向 28°' : '↑ N · Heading 28°'}
                </span>
                <span
                  className="fc-mem-scale"
                  aria-hidden="true"
                >
                  <small>{view === 'near' ? (zh ? '2 米' : '2 m') : zh ? '5 米' : '5 m'}</small>
                  <i />
                </span>
              </div>

              <div className="fc-mem-transport">
                <button
                  type="button"
                  className="fc-play fc-mem-play"
                  aria-label={playLabel}
                  title={playLabel}
                  onClick={togglePlayback}
                >
                  {playing && !reducedMotion ? (
                    <Pause
                      size={15}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  ) : (reducedMotion && nextPin === -1) || progress >= 0.999 ? (
                    <RotateCcw
                      size={15}
                      aria-hidden="true"
                    />
                  ) : (
                    <Play
                      size={15}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  )}
                  {playLabel}
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(progress * 100)}
                  aria-label={zh ? '路线回放进度' : 'Route playback progress'}
                  aria-valuetext={sliderText}
                  onChange={(event) => seek(Number(event.target.value) / 100)}
                />
              </div>

              <div className="fc-mem-meta">
                <span>
                  <MapPin
                    size={15}
                    aria-hidden="true"
                  />
                  {zh ? '地标与标牌 4' : 'Landmarks & signs 4'}
                </span>
                <span>{zh ? '位置为估算 · 路线为示意' : 'Estimated position · route illustration'}</span>
              </div>
              <p className="fc-mem-hint">
                {zh
                  ? '路线会自动回放：走过一处，就标出一处记忆。点图钉可跳转查看；暂停、结束或退到后台时，本次路线即清空。空白处不代表可通行。'
                  : 'The route plays automatically and marks each memory as it is passed. Select a pin to jump there; the current route clears when you pause, end or leave the app. Empty areas do not mean the way is clear.'}
              </p>
            </div>
          </div>

          <div className="fc-memory-copy">
            <div className="fc-mem-recall">
              <div className="fc-mem-recall-head">
                <span>
                  <AudioLines
                    size={17}
                    aria-hidden="true"
                  />
                  {zh ? '沿途回忆' : 'Along the route'}
                </span>
                <strong>{step}</strong>
              </div>
              <p
                className="fc-mem-say"
                aria-live={playing && !reducedMotion ? 'off' : 'polite'}
                aria-atomic="true"
              >
                “{spoken}”
              </p>
              <p className="fc-mem-place">
                <MapPin
                  size={15}
                  aria-hidden="true"
                />
                {zh ? place.zh : place.en}
              </p>
              <div className="fc-mem-voice">
                <button
                  type="button"
                  className="fc-play"
                  disabled={voice.state === 'unavailable'}
                  onClick={voicePlaying ? voice.pause : voice.play}
                >
                  {voicePlaying ? (
                    <Pause
                      size={15}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  ) : (
                    <Play
                      size={15}
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  )}
                  {voicePlaying
                    ? zh
                      ? '暂停'
                      : 'Pause'
                    : voice.state === 'paused'
                      ? zh
                        ? '继续播放'
                        : 'Resume'
                      : zh
                        ? '试听这段播报'
                        : 'Play this prompt'}
                </button>
                <button
                  type="button"
                  className="fc-round"
                  disabled={voice.state === 'idle' || voice.state === 'unavailable'}
                  aria-label={zh ? '停止语音' : 'Stop audio'}
                  title={zh ? '停止语音' : 'Stop audio'}
                  onClick={voice.stop}
                >
                  <Square size={15} />
                </button>
                <button
                  type="button"
                  className="fc-round"
                  disabled={voice.state === 'unavailable'}
                  aria-label={zh ? '重新播放' : 'Replay'}
                  title={zh ? '重新播放' : 'Replay'}
                  onClick={voice.replay}
                >
                  <RotateCcw size={16} />
                </button>
                <small role="status">
                  {voice.state === 'playing'
                    ? zh
                      ? '正在播放示例语音'
                      : 'Playing sample speech'
                    : voice.state === 'paused'
                      ? zh
                        ? '已暂停'
                        : 'Paused'
                      : voice.state === 'unavailable'
                        ? zh
                          ? '语音不可用，请阅读上方文字'
                          : 'Speech unavailable. Read the text above.'
                        : zh
                          ? '火山引擎豆包语音合成示例'
                          : 'Sample speech synthesized with Doubao TTS (Volcengine)'}
                </small>
              </div>
            </div>
          </div>
        </div>

        <div className="fc-mem-steps">
          {STEPS.map(({ icon: Icon, number, title, body }) => (
            <article key={number}>
              <div className="fc-mem-step-head">
                <span aria-hidden="true">
                  <Icon size={19} />
                </span>
                <small>{number}</small>
              </div>
              <h3>{zh ? title.zh : title.en}</h3>
              <p>{zh ? body.zh : body.en}</p>
            </article>
          ))}
        </div>
        <RouteMemoryGuide zh={zh} />
        <p className="fc-mem-note">
          {zh
            ? '空间记忆是辅助提示：演示中的路线、位置与标记为示意，实际位置为估算，空白处不代表可以通行。它只复述实际观察并记录过的标牌与店招，不能替代盲杖、导盲犬或独立导航。'
            : 'Spatial memory is an assistive prompt. The route, positions and markers in this demo are illustrative; real positions are estimates, and empty areas do not mean the way is clear. It only recalls signs and shopfronts actually observed and recorded, and does not replace a cane, guide dog or independent navigation.'}
        </p>
      </div>
    </section>
  )
}
