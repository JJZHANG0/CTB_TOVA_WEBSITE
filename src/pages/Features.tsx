import { lazy, Suspense, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  Check,
  ChevronDown,
  Eye,
  Layers3,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react'
import { Link } from 'react-router'
import { useSettings } from '../context/SettingsContext'
import { helloTranscript, scenes, uncertainTranscript, type Localized } from '../data/content'
import { useSpeech, type SpeechState } from '../hooks/useSpeech'
import StepTrial from '../components/StepTrial'
import type { MovementMode } from '../components/DynamicsCanvas'
import './features.css'

const DynamicsCanvas = lazy(() => import('../components/DynamicsCanvas'))
const chapters = [
  ['semantics', '空间语义理解', 'Spatial semantics'],
  ['depth', '多模态深度感知', 'Multimodal depth'],
  ['dynamics', '动态环境理解', 'Relative motion'],
  ['proactive', '主动式提醒', 'Proactive alerts'],
  ['voice', '自然语音交互', 'Voice interaction'],
]
const questions = [
  [
    '门口在哪？',
    'Where’s the door?',
    '入口在正前方，指示牌的右边。',
    'Straight ahead, to the right of the sign.',
  ],
  [
    '哪里能坐？',
    'Any seats?',
    '左前方靠窗的位置有一张长椅。',
    'There’s a bench ahead on the left, by the windows.',
  ],
  [
    '指示牌呢？',
    'The sign?',
    '指示牌在入口左侧，箭头朝右。',
    'The sign is left of the entrance. Its arrow points right.',
  ],
]
const range = (count: number) => Array.from({ length: count }, (_, i) => i)

function Chapter({ index, children }: { index: number; children: ReactNode }) {
  const { language } = useSettings()
  return (
    <div className="fc-intro">
      <p className="fc-tag">
        <span>0{index + 1}</span>
        {language === 'zh' ? chapters[index][2] : 'TOVA'}
      </p>
      <h2>{chapters[index][language === 'zh' ? 1 : 2]}</h2>
      <p>{children}</p>
    </div>
  )
}

function Choice({
  labels,
  value,
  onChange,
  name,
}: {
  labels: ReactNode[]
  value: number
  onChange: (i: number) => void
  name: string
}) {
  return (
    <div className="fc-choice" role="group" aria-label={name}>
      {labels.map((label, i) => (
        <button key={i} type="button" aria-pressed={value === i} onClick={() => onChange(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}

// A cutaway of one room. The three local planes share an axonometric projection,
// so a target always stays in the same place when the question changes.
function Gallery({ target, zh }: { target: number; zh: boolean }) {
  const point = [
    [625, 346],
    [310, 359],
    [510, 289],
  ][target]
  const [x, y] = point
  const [labelX, labelY] = [
    [637, 115],
    [188, 172],
    [494, 48],
  ][target]
  return (
    <svg aria-hidden="true" className="fc-gallery" viewBox="0 0 800 642" fill="none">
      <defs>
        <linearGradient id="fc-stone" x1="0" y1="1" x2=".9" y2=".2">
          <stop stopColor="#c1d4e1" />
          <stop offset=".48" stopColor="#fdfefe" />
          <stop offset="1" stopColor="#c6d2db" />
        </linearGradient>
        <linearGradient id="fc-metal" x1="0" y1=".2" x2="1" y2=".8">
          <stop stopColor="#7591aa" />
          <stop offset=".47" stopColor="#d5e6f2" />
          <stop offset="1" stopColor="#456780" />
        </linearGradient>
        <linearGradient id="fc-glass" x1=".1" y1="1" x2=".8" y2=".05">
          <stop stopColor="#a9c7da" />
          <stop offset=".45" stopColor="#e7f6fa" />
          <stop offset=".8" stopColor="#c6dae9" />
          <stop offset="1" stopColor="#aac9de" />
        </linearGradient>
        <linearGradient id="fc-wall" x1="0" x2="1" y1="1" y2=".1">
          <stop stopColor="#7698b1" />
          <stop offset=".65" stopColor="#cadbe6" />
          <stop offset="1" stopColor="#eef3f7" />
        </linearGradient>
        <linearGradient id="fc-portal" x1=".4" x2=".7" y1="0" y2="1">
          <stop stopColor="#193652" />
          <stop offset=".52" stopColor="#214760" />
          <stop offset="1" stopColor="#76aaa9" />
        </linearGradient>
        <linearGradient id="fc-beam" x1=".2" x2=".85" y1="0" y2="1">
          <stop stopColor="#13e2bc" stopOpacity=".42" />
          <stop offset=".85" stopColor="#03cfaf" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fc-fall" x1="0" x2="1" y1=".2" y2=".75">
          <stop stopColor="#395069" stopOpacity=".34" />
          <stop offset="1" stopColor="#65889f" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="fc-fade">
          <stop offset=".42" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="fc-mask">
          <rect x="-30" y="0" width="860" height="642" fill="url(#fc-fade)" />
        </mask>
        <pattern id="fc-tile" width="50" height="50" patternUnits="userSpaceOnUse">
          <path d="M0 50V0H50" stroke="#6e95ad" strokeOpacity=".58" strokeWidth="1.2" />
          <rect x="0" y="0" width="2" height="2" fill="#7998b0" />
        </pattern>
        <pattern id="fc-scan" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle r="1.1" cx="2" cy="2" fill="#62ffe5" />
        </pattern>
        <pattern id="fc-grate" width="5" height="12" patternUnits="userSpaceOnUse">
          <path d="M1 12V0" stroke="#637f97" strokeWidth="1.8" />
          <path d="M2.5 12V0" stroke="#fff" strokeWidth="1.5" />
        </pattern>
        <filter id="fc-shade" x="-.3" y="-.6" width="1.6" height="2.2">
          <feGaussianBlur stdDeviation="19" />
        </filter>
      </defs>
      <g mask="url(#fc-mask)">
        <path d="M392 29V517M61 182V538M741 185V561" stroke="#88a3bc" strokeDasharray="3 5" />
        <g transform="matrix(.87 .43 -.87 .43 392 230)">
          <rect x="-240" y="-240" width="900" height="900" fill="url(#fc-tile)" />
        </g>
      </g>
      <path d="M64 438L385 595 739 434 413 256Z" fill="#547594" opacity=".32" filter="url(#fc-shade)" />
      <g transform="matrix(.87 .43 -.87 .43 392 230)">
        <rect y="31" width="400" height="380" x="31" fill="#7896ac" />
        <rect y="27" width="400" height="380" x="27" fill="#d2dfe8" />
        <rect y="23" width="400" height="380" x="23" fill="#8fa8ba" />
        <rect y="6" width="400" height="380" x="6" fill="#e6eef2" />
        <rect width="400" height="380" fill="url(#fc-stone)" stroke="#6688a0" strokeWidth="1.2" />
        <rect width="400" height="380" fill="url(#fc-tile)" />
        {range(7).map((i) => (
          <path key={i} d={`M2 ${i * 50 + 5}l350 23v7L2 ${i * 50 + 13}Z`} fill="url(#fc-fall)" />
        ))}
        <path d="M0 0H400V80L0 31Z" fill="url(#fc-fall)" />
        <path d="M239 2L335 2 315 197 219 197Z" fill="url(#fc-beam)" opacity={target === 0 ? 1 : 0.2} />
        <rect
          x="51"
          y="141"
          width="158"
          height="65"
          rx="9"
          fill="#2f526b"
          opacity=".42"
          filter="url(#fc-shade)"
        />
      </g>
      {/* Back wall and the passage beyond the aperture. */}
      <g transform="matrix(.87 .43 0 1 392 230)">
        <path d="M0 0V-207H400V0H328V-158H217V0Z" fill="url(#fc-wall)" stroke="#6e8ba3" />
        <path d="M0-207L10-216H410L400-207Z" fill="#fff" stroke="#95afc2" />
        <path d="M400-207L410-216V-9L400 0Z" fill="#6f8aa3" />
        <path d="M0-7H217M328-7H400M0-197H400" stroke="#6a8da4" strokeWidth="3" />
        <path d="M0-193H399M0-10H217M328-10H400" stroke="white" strokeOpacity=".8" />
        <rect x="15" y="-190" width="48" height="179" fill="url(#fc-grate)" />
        <rect x="347" y="-190" width="48" height="179" fill="url(#fc-grate)" />
        <path d="M72-190V-9M197-190V-9" stroke="#81a2b8" strokeWidth=".8" />
        <rect x="211" y="-165" width="123" height="165" fill="#416379" />
        <rect x="217" y="-159" width="111" height="159" fill="url(#fc-portal)" />
        <path d="M217-159L243-182H328V-159Z" fill="#728fa0" opacity=".4" />
        <path d="M217 0L244-25H328V0Z" fill="#bbe6e5" fillOpacity=".68" />
        <path d="M217 0L244-25V-159H217Z" fill="#557e8d" />
        <path
          d="M217-159H328V0M244-159V-25H328M267-159V-45H328M286-159V-63H328"
          stroke="#c2f0f3"
          strokeWidth="1.4"
          strokeOpacity=".58"
        />
        <path d="M253-155H328M272-143H328M295-131H328" stroke="#c5fff8" strokeWidth="2" />
        <g className="fc-highlight" opacity={target === 0 ? 1 : 0}>
          <rect x="217" y="-159" width="111" height="159" fill="url(#fc-scan)" opacity=".65" />
          <path d="M216 0V-160H330V0" stroke="#008a7a" strokeWidth="10" />
          <path d="M216 0V-160H330V0" stroke="#82f7df" strokeWidth="5" />
          <path d="M216-158H330V0H216Z" fill="url(#fc-beam)" />
        </g>
        <rect x="96" y="-142" width="80" height="37" fill="#577085" opacity=".6" />
        <rect
          x="93"
          y="-146"
          width="80"
          height="36"
          fill={target === 2 ? '#007967' : '#254461'}
          stroke={target === 2 ? '#20eac8' : '#ccdbe6'}
          strokeWidth={target === 2 ? 4 : 1}
        />
        <path d="M103-135H131M103-128H126M103-122H118" stroke="white" strokeWidth="2.2" />
        <path
          d="M141-128H163M155-136L163-128 155-120"
          stroke={target === 2 ? '#9dfbea' : '#fff'}
          strokeWidth="3"
        />
      </g>
      {/* Curtain wall, glazing bars and the bench along the window. */}
      <g transform="matrix(-.87 .43 0 1 392 230)">
        <rect y="-207" width="380" height="207" fill="url(#fc-glass)" fillOpacity=".84" stroke="#6f99af" />
        {range(13).map((i) => {
          const h = [105, 80, 22, 54, 93, 40, 65][i % 7]
          return <path key={i} d={`M${i * 29 + 1} -5v-${h}h26v${h}Z`} fill="#fff" opacity=".33" />
        })}
        <path d="M0-207L-9-215H371L380-207Z" fill="white" stroke="#86a7be" />
        <path d="M0-146H380M0-9H380M0-204H380M0-65H380" stroke="#547993" strokeWidth="4" />
        <path d="M0-143H380M0-6H380M0-201H380M0-62H380" stroke="white" strokeWidth="2" />
        {range(9).map((i) => (
          <g key={i} transform={`translate(${i * 47},0)`}>
            <rect y="-207" width="6" height="207" fill="#668ca7" />
            <rect y="-207" width="2.3" height="207" fill="white" />
            <path d="M8-199V-7" stroke="#fff" strokeWidth="1.8" opacity=".8" />
          </g>
        ))}
        <path d="M54-141L104-199H126L76-141ZM196-13L352-199H370L214-13Z" fill="white" opacity=".35" />
      </g>
      <g transform="matrix(.87 .43 0 1 392 230)">
        {range(2).map((i) => (
          <path
            key={i}
            transform={`translate(${i * 111},0)`}
            d="M-129 160v-26h12v26l29-25v-16h8v19l-29 22Z"
            fill="#567991"
            stroke="#4a6a82"
          />
        ))}
        <path d="M-145 127L-101 89H59L15 127Z" fill={target === 1 ? '#77f3d9' : '#eaf4fb'} stroke="#628399" />
        {range(5).map((i) => (
          <path
            key={i}
            d={`M${-139 + i * 8} ${122 - i * 7}h160`}
            stroke={target === 1 ? '#05806b' : '#7396b1'}
            strokeWidth="2.2"
          />
        ))}
        <path d="M-145 127v10H15v-10Z" fill={target === 1 ? '#229f8c' : '#7996aa'} />
        <path d="M15 127L59 89v10L15 137Z" fill="#416478" />
      </g>
      <g className="fc-trace" key={target}>
        <path d={`M339 485L${x - 46} ${y - 16}L${x + 46} ${y + 16}Z`} fill="url(#fc-beam)" />
        <path d={`M339 485L${x} ${y}`} stroke="#027c70" strokeWidth="2.3" strokeDasharray="4 6" />
        <ellipse cx={x} cy={y} rx="15" ry="7.5" fill="none" stroke="#008c76" strokeWidth="2" />
        <ellipse cx={x} cy={y} rx="6" ry="3.5" fill="#008c76" />
      </g>
      <g transform="translate(339,485)">
        <ellipse rx="56" ry="28" stroke="#00897b" opacity=".45" />
        <ellipse rx="35" ry="17.5" fill="#70ecdc" fillOpacity=".5" stroke="#008576" />
        <ellipse rx="17" ry="9" fill="#006860" stroke="white" strokeWidth="3.5" />
      </g>
      <g transform={`translate(${labelX},${labelY})`} className="fc-highlight">
        <path
          d={target === 0 ? 'M0 15V73L-13 92' : target === 1 ? 'M0 15V87L108 157' : 'M0 15V55L14 94'}
          stroke="#0d6868"
          strokeWidth="1.6"
        />
        <circle
          cx={[-13, 108, 14][target]}
          cy={[92, 157, 94][target]}
          r="5.5"
          fill="#006860"
          stroke="white"
          strokeWidth="2.5"
        />
        <rect x="-83" y="-23" width="166" height="46" rx="23" fill="#0b2a40" />
        <circle cx="-57" r="5" fill="#82f7df" />
        <text
          x="10"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={zh ? 19 : 17}
          fontWeight="550"
          fill="white"
        >
          {
            (zh
              ? ['正前方 · 入口', '左前方 · 长椅', '向右 · 指示牌']
              : ['Entrance', 'Bench', 'Direction sign'])[target]
          }
        </text>
      </g>
    </svg>
  )
}

function Semantics() {
  const { language } = useSettings()
  const zh = language === 'zh'
  const [question, setQuestion] = useState(0)
  return (
    <section
      id="semantics"
      className="fc-hero section-light"
      data-chapter-zh="空间语义理解"
      data-chapter-en="Spatial semantics"
    >
      <div className="container">
        <div className="fc-hero-layout">
          <div className="fc-hero-copy">
            <p className="fc-tag">
              <span>01</span>
              {zh ? '空间语义理解' : 'Spatial semantics'}
            </p>
            <h1>
              {zh ? (
                <>
                  想了解什么，
                  <br />
                  <em>直接问。</em>
                </>
              ) : (
                <>
                  What’s here?
                  <br />
                  <em>Just ask.</em>
                </>
              )}
            </h1>
            <p>
              {zh
                ? '同一个展厅，换个问题，TOVA 就会把注意力放到不同的物体上，告诉你它和周围环境的位置关系。'
                : 'In the same gallery, a different question brings a different object into focus. TOVA describes it using the room around you.'}
            </p>
          </div>
          <Gallery target={question} zh={zh} />
          <div className="fc-questions">
            <Choice
              name={zh ? '向 TOVA 提问' : 'Ask TOVA'}
              value={question}
              onChange={setQuestion}
              labels={questions.map((q) => q[zh ? 0 : 1])}
            />
            <p aria-live="polite">
              <AudioLines aria-hidden="true" size={23} />
              {questions[question][zh ? 2 : 3]}
            </p>
          </div>
        </div>
        <nav className="fc-index" aria-label={zh ? '五项核心功能' : 'Five core features'}>
          {chapters.map(([id, cn, en], i) => (
            <a href={`#${id}`} key={id}>
              <small>0{i + 1}</small>
              {zh ? cn : en}
              <ArrowDown size={17} aria-hidden="true" />
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}

const previewWave = range(94).map((i) => {
  const envelope = (n: number, width: number) => Math.exp(-(((n - i) / width) ** 2))
  const amplitude = 0.15 + 0.85 * Math.abs(Math.sin(1.74 * i + Math.sin(i / 5)))
  return 4 + amplitude * (envelope(18, 8) * 72 + envelope(48, 6) * 90 + envelope(65, 10) * 58)
})
const waveCache = new Map<string, Promise<number[]>>()

// Decoding the local recording offline never opens an input device or starts playback.
function readWave(name: string) {
  if (!waveCache.has(name)) {
    waveCache.set(
      name,
      fetch(`${import.meta.env.BASE_URL}media/voice/${name}.mp3`)
        .then(async (response) => {
          if (!response.ok) return previewWave
          const decoder = new OfflineAudioContext(1, 1, 24000)
          const buffer = await decoder.decodeAudioData(await response.arrayBuffer())
          const samples = buffer.getChannelData(0)
          const stride = Math.floor(samples.length / previewWave.length)
          const levels = previewWave.map((_, i) => {
            let power = 0
            for (let j = i * stride; j < (i + 1) * stride; j++) power += samples[j] ** 2
            return Math.sqrt(power / stride)
          })
          const peak = Math.max(...levels, 0.001)
          return levels.map((level) => 4 + Math.pow(level / peak, 0.62) * 86)
        })
        .catch(() => previewWave),
    )
  }
  return waveCache.get(name)!
}

function Waveform({
  transcript,
  audio,
  state,
}: {
  transcript: Localized
  audio: RefObject<HTMLAudioElement | null>
  state: SpeechState
}) {
  const { language, reducedMotion } = useSettings()
  const clip =
    transcript === helloTranscript
      ? 'hello'
      : transcript === uncertainTranscript
        ? 'gallery-uncertain'
        : scenes.find((s) => s.transcript === transcript)?.id
  const [heights, setHeights] = useState(previewWave)
  const wave = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const host = wave.current
    if (!host || !clip || language !== 'zh') return
    let active = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        readWave(clip).then((result) => {
          if (active) setHeights(result)
        })
      },
      { rootMargin: '250px' },
    )
    observer.observe(host)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [clip, language])
  useEffect(() => {
    const svg = wave.current
    if (!svg) return
    if (state === 'idle' || state === 'unavailable' || reducedMotion || language !== 'zh') {
      svg.style.removeProperty('--fc-played')
      return
    }
    let frame = 0
    function tick() {
      const media = audio.current
      if (media?.duration)
        svg?.style.setProperty('--fc-played', `${(100 * media.currentTime) / media.duration}%`)
      if (state === 'playing') frame = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(frame)
  }, [audio, state, reducedMotion, language])
  const path = (language === 'zh' ? heights : previewWave)
    .map((h, i) => `M${2 + 4 * i} ${50 - h / 2}v${h}`)
    .join('')
  return (
    <svg
      className="fc-wave"
      ref={wave}
      viewBox="0 0 376 100"
      preserveAspectRatio="none"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={path} stroke="currentColor" />
      <path d={path} stroke="#00b29d" className="fc-wave-played" />
    </svg>
  )
}

function SpeechSample({ transcript, waveform = false }: { transcript: Localized; waveform?: boolean }) {
  const { t, language } = useSettings()
  const zh = language === 'zh'
  const { state, play, pause, stop, replay, audio } = useSpeech(t(transcript), language)
  const playing = state === 'playing'
  const disabled = state === 'unavailable'
  const label = playing
    ? zh
      ? '暂停'
      : 'Pause'
    : state === 'paused'
      ? zh
        ? '继续播放'
        : 'Resume'
      : zh
        ? '试听原声'
        : 'Play speech'
  return (
    <div className="fc-sample" data-playing={playing}>
      {waveform && <Waveform transcript={transcript} audio={audio} state={state} />}
      <p aria-live="polite">“{t(transcript)}”</p>
      <div className="fc-sample-controls">
        <button className="fc-play" onClick={playing ? pause : play} disabled={disabled} type="button">
          {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
          {label}
        </button>
        <button
          className="fc-round"
          onClick={stop}
          type="button"
          disabled={disabled || state === 'idle'}
          aria-label={zh ? '停止语音' : 'Stop audio'}
          title={zh ? '停止语音' : 'Stop audio'}
        >
          <Square size={15} />
        </button>
        <button
          className="fc-round"
          onClick={replay}
          type="button"
          disabled={disabled}
          aria-label={zh ? '重新播放' : 'Replay'}
          title={zh ? '重新播放' : 'Replay'}
        >
          <RotateCcw size={16} />
        </button>
        <small role="status">
          {disabled
            ? zh
              ? '音频不可用，请阅读文字稿'
              : 'Audio unavailable. See transcript.'
            : state === 'paused'
              ? zh
                ? '已暂停'
                : 'Paused'
              : playing
                ? zh
                  ? '正在播放'
                  : 'Playing'
                : zh
                  ? '应用内原声'
                  : 'Synthesized'}
        </small>
      </div>
    </div>
  )
}

function Portal({ depth, blocked, zh }: { depth: boolean; blocked: boolean; zh: boolean }) {
  const color = (light: string, dark: string) => (depth ? dark : light)
  return (
    <svg aria-hidden="true" viewBox="0 0 720 490" className="fc-portal" fill="none">
      <defs>
        {[
          ['sky', '#a8c2d5', '#e8eff4', '#3770b8', '#3a438d'],
          ['ground', '#829294', '#e2ded3', '#37abc8', '#ffd167'],
          ['jam', '#afae9e', '#f4f1e6', '#35beba', '#35bdbe'],
          ['end', '#687678', '#c2c9c2', '#40468b', '#424783'],
          ['pillar', '#807e76', '#bbb6a5', '#f1a757', '#f7b24d'],
        ].map(([id, a, b, c, d]) => (
          <linearGradient
            key={id}
            id={`fc-${id}`}
            x1="0"
            y1="0"
            x2={id === 'jam' || id === 'pillar' ? '1' : '0'}
            y2={id === 'jam' || id === 'pillar' ? '.2' : '1'}
          >
            <stop stopColor={color(a, c)} />
            <stop offset="1" stopColor={color(b, d)} />
          </linearGradient>
        ))}
        <linearGradient id="fc-side">
          <stop stopColor={color('#53636d', '#ecb557')} />
          <stop offset="1" stopColor={color('#cfdbdd', '#36c1c4')} />
        </linearGradient>
        <pattern id="fc-dots" patternUnits="userSpaceOnUse" width="5.5" height="5.5">
          <circle cx="2" cy="2" r=".8" fill="white" opacity=".68" />
        </pattern>
        <pattern id="fc-ribs" patternUnits="userSpaceOnUse" width="9" height="10">
          <path d="M0 0V10" stroke="#192c36" strokeOpacity=".16" strokeWidth="3" />
        </pattern>
      </defs>
      <rect width="720" height="490" fill="url(#fc-sky)" />
      <path d="M0 0H720L597 78H124Z" fill={color('#d1d7d3', '#39bcbf')} />
      <path
        d="M24 0L144 78M694 0L575 78M221 0L265 78M530 0L480 78"
        stroke={color('#fff', '#eace82')}
        strokeWidth="5"
        strokeOpacity=".85"
      />
      <path d="M0 490V0L146 76V362Z" fill="url(#fc-side)" />
      <path d="M0 490V0L146 76V362Z" transform="translate(720,0) scale(-1,1)" fill="url(#fc-side)" />
      <path d="M0 490L146 362H574L720 490Z" fill="url(#fc-ground)" />
      <rect x="146" y="76" width="428" height="286" fill="url(#fc-jam)" />
      <path d="M146 76H237V362H146ZM483 76H574V362H483Z" fill="url(#fc-ribs)" opacity={depth ? 0 : 1} />
      <path d="M146 82H574M0 10L146 82M720 10L574 82" stroke="black" strokeOpacity=".32" strokeWidth="3" />
      <path d="M0 478L146 356H574L720 478" stroke="#081a2e" strokeOpacity=".36" strokeWidth="5" />
      <rect x="257" y="104" width="206" height="258" fill="url(#fc-end)" />
      <path d="M257 104L302 163H418L463 104Z" fill={color('#4d595b', '#3298c5')} />
      <path
        d="M257 104L302 163V307L257 362ZM463 104L418 163V307L463 362Z"
        fill={color('#657376', '#347cb4')}
      />
      <path d="M257 362L302 307H418L463 362Z" fill={color('#b8beb5', '#357bbe')} />
      <path
        d="M302 162H418M288 145H432M274 126H446"
        stroke="white"
        strokeWidth="4"
        strokeOpacity={depth ? 0 : 0.77}
      />
      {!depth && (
        <>
          <path d="M0 97L118 122V288L0 309Z" fill="#d9edf3" />
          <path d="M0 106L118 133M0 300L118 277M34 92V307M82 101V295" stroke="#617380" strokeWidth="6" />
          <path d="M0 480L376 362H454L239 490H38L416 362H399L0 489Z" fill="#fff9df" opacity=".48" />
          <path d="M607 138L696 117V299L607 278Z" fill="#304353" stroke="#dddcd0" strokeWidth="7" />
          <path d="M611 264L638 176 648 211 695 140V276Z" fill="#8d9e9f" />
          <path d="M158 150H218V176H158Z" fill="#233c4c" />
          <path
            d="M166 158H183M166 166H180M192 163H209L203 157M209 163L203 169"
            stroke="#f7f9fb"
            strokeWidth="2"
          />
          <path
            d="M146 362L0 490M257 362L132 490M463 362L588 490M360 362V490M114 389H605M71 428H650"
            stroke="#516277"
            strokeOpacity=".4"
          />
        </>
      )}
      {depth && <rect width="720" height="490" fill="url(#fc-dots)" opacity=".45" />}
      {!blocked && (
        <path d="M257 363H463V104H257Z" fill="#4bf8d5" fillOpacity=".06" stroke="#096860" strokeWidth="6" />
      )}
      <path
        d={blocked ? 'M257 363V104H321' : 'M257 363H463V104H257Z'}
        stroke={blocked ? '#ffbf66' : '#82f7df'}
        strokeWidth="3"
      />
      {range(blocked ? 2 : 4).map((i) => (
        <circle
          key={i}
          cx={i < 2 ? 257 : 463}
          cy={i % 2 === 0 ? 172 : 284}
          r="6"
          fill="#006860"
          stroke="white"
          strokeWidth="3"
        />
      ))}
      <g className="fc-pillar" transform={blocked ? 'translate(0)' : 'translate(363)'}>
        <path d="M421 0H565V430L421 456Z" fill="url(#fc-pillar)" />
        <path d="M565 0H604V398L565 430Z" fill={color('#515c5c', '#d27937')} />
        <path
          d="M421 442L565 418 604 388M421 12L565 21 604 32"
          stroke="#07172d"
          strokeWidth="5"
          opacity=".25"
        />
      </g>
      {!blocked && (
        <g transform="translate(360 192)">
          <path d="M0 34V72" stroke="white" strokeDasharray="3 4" />
          <circle cy="72" r="4" fill="white" />
          <rect x="-81" y="-12" width="162" height="38" rx="19" fill="#101e38" fillOpacity=".84" />
          <text x="0" y="13" fontSize="17" textAnchor="middle" fill="#fff">
            {zh ? '远墙  4.8 m' : 'Far wall  4.8 m'}
          </text>
        </g>
      )}
      <g transform="translate(360 380)">
        <rect x="-112" width="224" height="47" rx="23.5" fill="#071a31" />
        <text
          textAnchor="middle"
          y="30"
          fontWeight="600"
          fontSize="19"
          fill={blocked ? '#ffd29e' : '#82f7df'}
        >
          {blocked ? (zh ? '门框不完整' : 'Partial frame') : zh ? '入口  2.6 m' : 'Doorway  2.6 m'}
        </text>
      </g>
    </svg>
  )
}

function Depth() {
  const { language } = useSettings()
  const zh = language === 'zh'
  const [view, setView] = useState(0)
  const [condition, setCondition] = useState(0)
  return (
    <section
      className="fc-block section-dark"
      id="depth"
      data-chapter-zh="多模态深度感知"
      data-chapter-en="Multimodal depth"
    >
      <div className="container fc-split fc-depth">
        <div className="fc-model">
          <Choice
            name={zh ? '观察视图' : 'Visualization'}
            value={view}
            onChange={setView}
            labels={[
              <>
                <Eye size={17} />
                {zh ? '真实空间' : 'Visual'}
              </>,
              <>
                <Layers3 size={17} />
                {zh ? '深度视图' : 'Depth'}
              </>,
            ]}
          />
          <Portal depth={!!view} blocked={!!condition} zh={zh} />
          <div className="fc-legend">
            <span>{zh ? '展馆入口 · 场景示意' : 'Gallery entrance · Illustration'}</span>
            {view ? (
              <span>
                {zh ? '近' : 'Near'}
                <i />
                {zh ? '远' : 'Far'}
              </span>
            ) : (
              <span>{zh ? '相机正视图' : 'Camera view'}</span>
            )}
          </div>
        </div>
        <div className="fc-depth-copy">
          <Chapter index={1}>
            {zh
              ? '镜头直对门口，中心点却可能落在 4.8 米外的墙上。TOVA 先找出门框两侧的边缘，再估算入口的水平距离。'
              : 'A camera pointed at a doorway may measure the far wall, 4.8 metres away. TOVA checks both sides of the frame to locate the entrance.'}
          </Chapter>
          <Choice
            name={zh ? '门框状态' : 'Doorway condition'}
            value={condition}
            onChange={setCondition}
            labels={zh ? ['门框完整', '局部遮挡'] : ['Full frame', 'Partially blocked']}
          />
          <div className="fc-result" aria-live="polite">
            <strong>
              {condition
                ? zh
                  ? '距离待确认'
                  : 'Unconfirmed'
                : zh
                  ? '2.6 m · 约 4 步'
                  : '2.6 m · about 4 steps'}
            </strong>
            <p>
              {condition
                ? zh
                  ? '只看到一侧门框时，暂不报告距离。'
                  : 'No distance is reported when only one side is visible.'
                : zh
                  ? '这段原声按每步 65 厘米估算，仅对应水平直线距离。'
                  : 'This audio example uses 65 cm per step over a straight, horizontal distance.'}
            </p>
          </div>
          <SpeechSample key={condition} transcript={condition ? uncertainTranscript : scenes[1].transcript} />
        </div>
        {condition === 0 && <StepTrial zh={zh} />}
      </div>
    </section>
  )
}

const movementOptions: [MovementMode, string, string, string, string][] = [
  [
    'user',
    '使用者向前走',
    'You move forward',
    '相机向前移动，行人留在原地。两人间的距离仍会缩短。',
    'The camera moves forward. The gap closes even though the other person stands still.',
  ],
  [
    'target',
    '行人向你靠近',
    'They approach',
    '相机位置不变，行人的位置持续变化。这时才有依据判断对方正在靠近。',
    'The camera stays still while the other person moves closer. The change can be attributed to them.',
  ],
  [
    'both',
    '双方同时移动',
    'Both move',
    '待验证情形。两边的位置都在变，如何准确区分各自的运动，仍需进一步测试。',
    'Awaiting validation. Separating both contributions when each person moves needs further testing.',
  ],
]

function MotionLab() {
  const { language, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const host = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [mode, setMode] = useState(0)
  const [progress, setProgress] = useState(reducedMotion ? 1 : 0)
  const [running, setRunning] = useState(!reducedMotion)
  const playing = running && !reducedMotion && progress < 1
  const movement = movementOptions[mode][0]
  const user = movement === 'target' ? 0 : 2.5 * progress
  const target = movement === 'user' ? 6 : 6 - 2.5 * progress
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting)
      if (entry.isIntersecting) setLoaded(true)
    })
    if (host.current) observer.observe(host.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!visible || !playing) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setProgress((value) => Math.min(1, value + 1 / 144))
    }, 1000 / 30)
    return () => window.clearInterval(timer)
  }, [playing, visible])
  function choose(i: number) {
    setMode(i)
    setProgress(reducedMotion ? 1 : 0)
    setRunning(!reducedMotion)
  }
  const label =
    progress >= 1 ? (zh ? '重播' : 'Replay') : playing ? (zh ? '暂停' : 'Pause') : zh ? '播放' : 'Play'
  return (
    <section
      className="fc-block section-light"
      id="dynamics"
      data-chapter-zh="动态环境理解"
      data-chapter-en="Relative motion"
    >
      <div className="container fc-motion">
        <Chapter index={2}>
          {zh
            ? '同样是距离缩短，可能是你在往前走，也可能是对方在靠近。选择一种情况，观察相机位置、行人位置和相对距离如何一起变化。'
            : 'A shrinking gap can mean you moved forward or someone else approached. Pick a scenario and compare both positions with the distance between them.'}
        </Chapter>
        <div className="fc-motion-controls">
          <Choice
            name={zh ? '运动情况' : 'Motion scenario'}
            value={mode}
            onChange={choose}
            labels={movementOptions.map((m) => m[zh ? 1 : 2])}
          />
          <p aria-live="polite">{movementOptions[mode][zh ? 3 : 4]}</p>
        </div>
        <div className="fc-demo" ref={host}>
          <div className="fc-tracks">
            {[
              [zh ? '相机位置' : 'Camera position', user],
              [zh ? '相对距离' : 'Distance', target - user],
              [zh ? '行人位置' : 'Person position', target],
            ].map(([name, value]) => (
              <div key={name}>
                <span>{name}</span>
                <strong>
                  {Number(value).toFixed(1)} <small>m</small>
                </strong>
              </div>
            ))}
          </div>
          <div className="fc-stage">
            {loaded && (
              <Suspense fallback={null}>
                <DynamicsCanvas user={user} target={target} />
              </Suspense>
            )}
          </div>
          <div className="fc-scrub">
            {!reducedMotion && (
              <button
                type="button"
                title={label}
                aria-label={label}
                className="fc-round"
                onClick={() => {
                  if (progress >= 1) setProgress(0)
                  setRunning(!playing)
                }}
              >
                {progress >= 1 ? <RotateCcw size={17} /> : playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
            )}
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(progress * 100)}
              aria-label={zh ? '移动演示进度' : 'Motion progress'}
              aria-valuetext={
                zh ? `相距 ${(target - user).toFixed(1)} 米` : `${(target - user).toFixed(1)} metres apart`
              }
              onChange={(event) => {
                setRunning(false)
                setProgress(Number(event.target.value) / 100)
              }}
            />
            <small>{zh ? '运动示意' : 'Simulation'}</small>
          </div>
        </div>
      </div>
    </section>
  )
}

const alertSteps = [
  [
    '环境变化',
    'Change',
    '车站里，前方行人的位置发生变化。',
    'Someone ahead changes position in the station.',
  ],
  [
    '信息识别',
    'Recognition',
    '结合连续画面和相机位置，判断行人是否正在靠近。',
    'Images and camera positions over time help determine if the person is approaching.',
  ],
  [
    '时效校验',
    'Validity check',
    '轮到这条提示时，重新核对行人位置和最近的播报记录。',
    'When the alert reaches the front of the queue, check the person’s position and previous alerts again.',
  ],
  [
    '语音提醒',
    'Voice alert',
    '行人仍在靠近，发出简短提示。“前方有人靠近，请留意。”',
    'Still approaching. TOVA says, “Someone is approaching ahead. Please be aware.”',
  ],
  [
    '重复抑制',
    'Skip duplicate',
    '刚刚已提醒过同一位行人。情况没有明显变化，保留安静。',
    'This person was just announced. As nothing significant changed, TOVA stays quiet.',
  ],
  [
    '过期取消',
    'Cancel alert',
    '对方已转身离开，原先排队的提醒失效，取消播报。',
    'The person has turned away. The pending alert is no longer relevant and is cancelled.',
  ],
]

function AlertLab() {
  const { language, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const [outcome, setOutcome] = useState(0)
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(false)
  const playing = running && step < 3 && !reducedMotion
  function start(next: number) {
    setOutcome(next)
    setStep(reducedMotion ? 3 : 0)
    setRunning(!reducedMotion)
  }
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setStep((s) => Math.min(3, s + 1)), 1550)
    return () => clearTimeout(timer)
  }, [playing, step, outcome])
  const index = step < 3 ? step : 3 + outcome
  return (
    <section
      className="fc-block section-dark"
      id="proactive"
      data-chapter-zh="主动式提醒"
      data-chapter-en="Proactive alerts"
    >
      <div className="container fc-alerts">
        <Chapter index={3}>
          {zh
            ? '一句及时的提醒能帮上忙，重复或过时的提醒却可能盖住重要的环境音。在车站里，同一次识别可能有三种不同的结果。'
            : 'A timely alert helps. Repeated or outdated speech can mask important sounds. One event in a station can have three different outcomes.'}
        </Chapter>
        <Choice
          name={zh ? '提醒情况' : 'Alert scenario'}
          value={outcome}
          onChange={start}
          labels={zh ? ['首次靠近', '刚提醒过', '已经离开'] : ['New approach', 'Already heard', 'Moved away']}
        />
        <ol className="fc-flow">
          {[0, 1, 2, 3 + outcome].map((id, i) => (
            <li key={id} data-current={step === i} data-done={step > i}>
              <button
                type="button"
                onClick={() => {
                  setRunning(false)
                  setStep(i)
                }}
                aria-current={step === i ? 'step' : undefined}
              >
                <span aria-hidden="true">{step > i ? <Check size={19} /> : `0${i + 1}`}</span>
                <b>{alertSteps[id][zh ? 0 : 1]}</b>
              </button>
            </li>
          ))}
        </ol>
        <div className="fc-flow-detail">
          <p role="status">{alertSteps[index][zh ? 2 : 3]}</p>
          <button
            className="fc-play"
            type="button"
            onClick={() => {
              if (reducedMotion) setStep((s) => (s + 1) % 4)
              else if (step === 3) start(outcome)
              else setRunning(!running)
            }}
          >
            {playing ? <Pause size={15} /> : step === 3 ? <RotateCcw size={15} /> : <Play size={15} />}
            {playing
              ? zh
                ? '暂停'
                : 'Pause'
              : step === 3
                ? zh
                  ? '重新演示'
                  : 'Replay'
                : reducedMotion
                  ? zh
                    ? '下一步'
                    : 'Next'
                  : zh
                    ? '演示流程'
                    : 'Play sequence'}
          </button>
        </div>
      </div>
    </section>
  )
}

const samples = [helloTranscript, ...scenes.map((scene) => scene.transcript), uncertainTranscript]
const voiceNotes = [
  [
    '语音唤醒',
    'Voice activation',
    '听到简短的回应，就知道 TOVA 已经准备好接收问题。',
    'A brief reply lets you know that TOVA is ready for a question.',
  ],
  [
    '连续追问',
    'Follow-ups',
    '问完“门在哪里”，可以接着问“还有多远”，不必重新描述目标。',
    'Ask “Where’s the entrance?” and follow up with “How far is it?” without naming it again.',
  ],
  [
    '播报打断',
    'Interruption',
    '需要马上提问时，可以直接打断当前播报。',
    'Interrupt the current response whenever you have a new question.',
  ],
  [
    '安静模式',
    'Quiet mode',
    '暂停非必要的主动提示，留出听取周围声音的空间。',
    'Pause nonessential alerts so you can listen to the world around you.',
  ],
  [
    '防误触',
    'Touch protection',
    '佩戴手机时，减少衣物碰触屏幕造成的误操作。',
    'When wearing the phone, reduce accidental touches from clothing.',
  ],
]

function VoiceLab() {
  const { language } = useSettings()
  const zh = language === 'zh'
  const [sample, setSample] = useState(0)
  return (
    <section
      className="fc-block section-light"
      id="voice"
      data-chapter-zh="自然语音交互"
      data-chapter-en="Voice interaction"
    >
      <div className="container">
        <div className="fc-split fc-audio">
          <div>
            <Chapter index={4}>
              {zh
                ? '从一句“诶，我在”开始。选择一段应用内原声，听听 TOVA 怎样回应。网页不会使用你的麦克风或相机。'
                : 'Start with a simple greeting. English previews use synthesized speech. Switch to Chinese for original app recordings. No microphone or camera is needed.'}
            </Chapter>
            <div className="fc-notes">
              {voiceNotes.map((note) => (
                <details key={note[1]} name="voice-notes">
                  <summary>
                    {note[zh ? 0 : 1]}
                    <ChevronDown size={18} />
                  </summary>
                  <p>{note[zh ? 2 : 3]}</p>
                </details>
              ))}
            </div>
          </div>
          <div className="fc-studio">
            <Choice
              name={zh ? '选择语音片段' : 'Choose a voice sample'}
              value={sample}
              onChange={setSample}
              labels={
                zh
                  ? ['唤醒', '靠近', '测距', '寻物', '站牌', '遮挡']
                  : ['Hello', 'Approach', 'Distance', 'Cup', 'Bus stop', 'Blocked']
              }
            />
            <SpeechSample key={sample} transcript={samples[sample]} waveform />
          </div>
        </div>
        <Link className="fc-next" to="/about">
          {zh ? '是什么让我们开始做 TOVA？' : 'What inspired TOVA?'}
          <span>
            {zh ? '关于我们' : 'About us'}
            <ArrowUpRight size={19} />
          </span>
        </Link>
        <Link className="fc-next" to="/download">
          {zh ? '想在 iPhone 上体验？' : 'Interested in the iPhone prototype?'}
          <span>
            {zh ? '获取体验' : 'Get TOVA'}
            <ArrowRight size={19} />
          </span>
        </Link>
      </div>
    </section>
  )
}

export default function Features() {
  return (
    <div className="fc-page">
      <Semantics />
      <Depth />
      <MotionLab />
      <AlertLab />
      <VoiceLab />
    </div>
  )
}
