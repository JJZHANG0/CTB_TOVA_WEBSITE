import { useEffect, useRef, useState } from 'react'
import {
  AudioLines,
  Building2,
  Camera,
  Coffee,
  MapPin,
  Pause,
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
  node: number
  x: number
  y: number
  icon: LucideIcon
  name: Localized
  side: Localized
  prompt: Localized
}
type ViewMode = 'near' | 'all'

const MAP_WIDTH = 700
const MAP_HEIGHT = 440
const PLAY_MS = 18000
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

// A schematic neighbourhood walk: east gate, corner shop, pharmacy, café, Building 3.
const NODES: Point[] = [
  { x: 88, y: 356 },
  { x: 150, y: 322 },
  { x: 182, y: 270 },
  { x: 250, y: 250 },
  { x: 292, y: 190 },
  { x: 355, y: 170 },
  { x: 405, y: 215 },
  { x: 470, y: 205 },
  { x: 530, y: 140 },
  { x: 600, y: 108 },
]

function buildRoute(points: Point[]) {
  const at = (index: number) => points[Math.max(0, Math.min(points.length - 1, index))]
  const samples: Sample[] = [{ ...points[0], length: 0 }]
  const nodeLengths: number[] = [0]
  let path = `M ${points[0].x} ${points[0].y}`
  let length = 0
  const steps = 24
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
    path += ` C ${c1.x.toFixed(2)} ${c1.y.toFixed(2)}, ${c2.x.toFixed(2)} ${c2.y.toFixed(2)}, ${p2.x} ${p2.y}`
    for (let step = 1; step <= steps; step++) {
      const t = step / steps
      const u = 1 - t
      const x = u ** 3 * p1.x + 3 * u ** 2 * t * c1.x + 3 * u * t ** 2 * c2.x + t ** 3 * p2.x
      const y = u ** 3 * p1.y + 3 * u ** 2 * t * c1.y + 3 * u * t ** 2 * c2.y + t ** 3 * p2.y
      const previous = samples[samples.length - 1]
      length += Math.hypot(x - previous.x, y - previous.y)
      samples.push({ x, y, length })
    }
    nodeLengths.push(length)
  }
  return { path, samples, nodeLengths, total: length }
}

const route = buildRoute(NODES)

const PINS: MemoryPin[] = [
  {
    id: 'store',
    node: 2,
    x: 232,
    y: 270,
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
    node: 4,
    x: 258,
    y: 166,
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
    node: 6,
    x: 434,
    y: 246,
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
    node: 8,
    x: 560,
    y: 122,
    icon: Building2,
    name: { zh: '3 号楼门牌', en: 'Building 3 doorplate' },
    side: { zh: '正前方', en: 'Straight ahead' },
    prompt: {
      zh: '到了 3 号楼。正前方是单元门，门牌在门边右侧。',
      en: 'At Building 3. The entrance is straight ahead, and the doorplate is to the right of the door.',
    },
  },
]

const PIN_TIMES = PINS.map((pin) => route.nodeLengths[pin.node] / route.total)
const INITIAL_PROGRESS = Math.min(1, PIN_TIMES[0] + 0.0001)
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
  const w = 340
  const h = (w * MAP_HEIGHT) / MAP_WIDTH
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
  const [progress, setProgress] = useState(INITIAL_PROGRESS)
  const [playing, setPlaying] = useState(false)
  const [view, setView] = useState<ViewMode>('all')
  const progressRef = useRef(INITIAL_PROGRESS)

  function seek(value: number) {
    const next = clamp(value, 0, 1)
    progressRef.current = next
    setProgress(next)
    setPlaying(false)
  }

  useEffect(() => {
    if (!playing || reducedMotion) return
    const from = progressRef.current >= 1 ? 0 : progressRef.current
    const started = performance.now()
    const timer = window.setInterval(() => {
      if (document.hidden) return
      const next = Math.min(1, from + (performance.now() - started) / PLAY_MS)
      progressRef.current = next
      setProgress(next)
      if (next >= 1) {
        window.clearInterval(timer)
        setPlaying(false)
      }
    }, 50)
    return () => window.clearInterval(timer)
  }, [playing, reducedMotion])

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
      setPlaying(false)
      return
    }
    if (progressRef.current >= 0.999 || Math.abs(progressRef.current - PIN_TIMES[0]) < 0.001) seek(0)
    setPlaying(true)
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
    return { pin, index, left, top, visible: left > -3 && left < 103 && top > -5 && top < 105 }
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
                className="fc-mem-viewport"
                role="group"
                aria-label={
                  zh
                    ? '路线记忆示意地图，包含四个可查看的标牌与地标标记'
                    : 'Illustrative route-memory map with four selectable signs and landmarks'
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
                      width="22"
                      height="22"
                      patternUnits="userSpaceOnUse"
                    >
                      <circle
                        cx="1.5"
                        cy="1.5"
                        r="0.85"
                        fill="#c3d5e1"
                      />
                    </pattern>
                  </defs>
                  <rect
                    width={MAP_WIDTH}
                    height={MAP_HEIGHT}
                    fill="#f1f6fa"
                  />
                  <rect
                    width={MAP_WIDTH}
                    height={MAP_HEIGHT}
                    fill="url(#mem-dots)"
                    opacity="0.72"
                  />

                  {/* Green spaces and tree canopies. */}
                  <g fill="#d9ede4">
                    <rect
                      x="202"
                      y="25"
                      width="145"
                      height="84"
                      rx="16"
                    />
                    <rect
                      x="186"
                      y="320"
                      width="154"
                      height="96"
                      rx="18"
                    />
                    <rect
                      x="560"
                      y="286"
                      width="104"
                      height="34"
                      rx="12"
                    />
                  </g>
                  <g fill="#b6dccb">
                    {[
                      [230, 48, 10],
                      [260, 78, 8],
                      [298, 45, 13],
                      [320, 76, 7],
                      [215, 345, 11],
                      [268, 382, 9],
                      [308, 341, 12],
                      [250, 360, 7],
                      [325, 388, 8],
                      [590, 303, 6],
                      [625, 303, 8],
                      [644, 303, 5],
                    ].map(([cx, cy, r]) => (
                      <circle
                        key={`${cx}-${cy}`}
                        cx={cx}
                        cy={cy}
                        r={r}
                      />
                    ))}
                  </g>
                  <path
                    d="M212 277 229 63M238 276 255 68M264 276 281 73M290 276 307 78M207 338C223 358 237 383 246 407M340 338C326 356 316 382 311 411"
                    fill="none"
                    stroke="#f0f8f4"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Building footprints. */}
                  <g
                    fill="#e4edf4"
                    stroke="#cddde8"
                    strokeWidth="1.3"
                  >
                    <rect
                      x="26"
                      y="44"
                      width="148"
                      height="122"
                      rx="10"
                    />
                    <rect
                      x="388"
                      y="32"
                      width="114"
                      height="72"
                      rx="10"
                    />
                    <rect
                      x="146"
                      y="126"
                      width="86"
                      height="82"
                      rx="9"
                    />
                    <rect
                      x="570"
                      y="164"
                      width="104"
                      height="86"
                      rx="9"
                    />
                    <rect
                      x="360"
                      y="288"
                      width="116"
                      height="68"
                      rx="9"
                    />
                    <rect
                      x="514"
                      y="270"
                      width="158"
                      height="132"
                      rx="12"
                    />
                    <rect
                      x="22"
                      y="248"
                      width="92"
                      height="52"
                      rx="8"
                    />
                  </g>
                  <g
                    fill="none"
                    stroke="#d3e2ec"
                    strokeWidth="1.2"
                    strokeDasharray="3 4"
                  >
                    <rect
                      x="39"
                      y="57"
                      width="122"
                      height="96"
                      rx="5"
                    />
                    <path d="M100 57v96M39 105h122" />
                    <rect
                      x="400"
                      y="44"
                      width="90"
                      height="48"
                      rx="4"
                    />
                    <rect
                      x="158"
                      y="138"
                      width="62"
                      height="58"
                      rx="4"
                    />
                    <rect
                      x="582"
                      y="176"
                      width="80"
                      height="62"
                      rx="4"
                    />
                    <rect
                      x="372"
                      y="300"
                      width="92"
                      height="44"
                      rx="4"
                    />
                    <rect
                      x="528"
                      y="284"
                      width="130"
                      height="104"
                      rx="5"
                    />
                    <path d="M593 284v104M528 336h130" />
                  </g>

                  {/* The walkable street, then the remembered route. */}
                  <path
                    d={route.path}
                    fill="none"
                    stroke="#dce8f0"
                    strokeWidth="58"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={route.path}
                    fill="none"
                    stroke="#fcfefe"
                    strokeWidth="46"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={route.path}
                    fill="none"
                    stroke="#9fbfd7"
                    strokeWidth="6"
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="0.012 0.017"
                  />
                  <path
                    d={route.path}
                    fill="none"
                    stroke="#067a6e"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    pathLength={1}
                    strokeDasharray="1"
                    strokeDashoffset={Math.max(0, 1 - progress)}
                  />
                  <circle
                    cx={NODES[0].x}
                    cy={NODES[0].y}
                    r="7"
                    fill="#fff"
                    stroke="#7b9ab0"
                    strokeWidth="2.4"
                  />
                  <circle
                    cx={NODES[NODES.length - 1].x}
                    cy={NODES[NODES.length - 1].y}
                    r="7"
                    fill="#fff"
                    stroke="#7b9ab0"
                    strokeWidth="2.4"
                  />
                  <circle
                    cx={NODES[NODES.length - 1].x}
                    cy={NODES[NODES.length - 1].y}
                    r="2.4"
                    fill="#7b9ab0"
                  />
                </svg>

                {visiblePins.map(({ pin, index, left, top }) => {
                  const Icon = pin.icon
                  const active = activePin === index
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      className="fc-mem-pin"
                      data-id={pin.id}
                      data-active={active}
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
                        <Icon size={16} />
                      </span>
                      {active && (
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
                    width="18"
                    height="18"
                    style={{ transform: `rotate(${current.angle}deg)` }}
                  >
                    <path
                      d="M12 2.8 19 20.4 12 16.8 5 20.4Z"
                      fill="currentColor"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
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
                  ? '点图钉查看这处记忆；暂停、结束或退到后台时，本次路线即清空。空白处不代表可通行。'
                  : 'Select a pin to recall that landmark. The current route clears when you pause, end or leave the app. Empty areas do not mean the way is clear.'}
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
                aria-live="polite"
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
