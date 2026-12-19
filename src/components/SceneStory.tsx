import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowRight, ArrowDown, Pause, Play, RotateCcw, ScanSearch, Square, ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { scenes } from '../data/content'
import { useSettings } from '../context/SettingsContext'
import { useSpeech } from '../hooks/useSpeech'
import type { PhoneView } from './phoneShots'
import './story.css'

const SpatialCanvas = lazy(() => import('./SpatialCanvas'))
const PhoneCanvas = lazy(() => import('./PhoneCanvas'))
const screens: [PhoneView, string, string][] = [
  ['home', '空间助手', 'Assistant'],
  ['depth', '深度相机', 'Depth camera'],
  ['safety', '防误触感知', 'Touch protection'],
  ['settings', '设置', 'Settings'],
]
const clamp = (n: number) => Math.min(1, Math.max(0, n))
function Signal({ playing = false }: { playing?: boolean }) {
  return (
    <span className={'signal' + (playing ? ' playing' : '')} aria-hidden="true">
      {[5, 12, 20, 10, 25, 17, 8, 14, 5].map((v, i) => (
        <i key={i} style={{ height: v, animationDelay: -i * 0.13 + 's' }} />
      ))}
    </span>
  )
}

function Product({ reveal }: { reveal: number }) {
  const { language } = useSettings()
  const zh = language === 'zh'
  const [screen, setScreen] = useState(0)
  return (
    <div className="product-wrap container" inert={reveal < 0.86} aria-hidden={reveal < 0.86}>
      <div className="pocket" style={{ opacity: clamp((reveal - 0.14) * 2) }}>
        <Suspense fallback={null}>
          <PhoneCanvas view={screens[screen][0]} reveal={clamp((reveal - 0.74) * 4)} />
        </Suspense>
      </div>
      <div
        className="product-copy"
        style={{ opacity: clamp((reveal - 0.66) * 3), transform: 'translateY(' + (1 - reveal) * 65 + 'px)' }}
      >
        <div className="kicker">
          <Signal /> TOVA <span>/</span> iOS
        </div>
        <h2>
          {zh ? (
            <>
              空间智能，
              <br />
              就在你的口袋里。
            </>
          ) : (
            <>
              Spatial intelligence,
              <br />
              right in your pocket.
            </>
          )}
        </h2>
        <p>
          {zh
            ? '通过一部 iPhone，探索视觉、深度与自然语音共同带来的辅助体验。'
            : 'Explore an iPhone experience that brings together vision, depth and natural speech.'}
        </p>
        <div
          className="shot-switch"
          role="group"
          aria-label={zh ? '浏览 App 截图' : 'Browse app screenshots'}
        >
          {screens.map(([id, cn, en], i) => (
            <button key={id} onClick={() => setScreen(i)} aria-pressed={i === screen}>
              {zh ? cn : en}
            </button>
          ))}
        </div>
        <div className="actions">
          <Link className="button button--mint" to="/features">
            {zh ? '探索核心功能' : 'Explore features'} <ArrowRight size={18} />
          </Link>
          <Link className="button button--ghost" to="/download">
            {zh ? '获取体验' : 'Get TOVA'}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function SceneStory() {
  const { language, t, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const focusPhone = useRef(false)
  const root = useRef<HTMLElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [reveal, setReveal] = useState(0)
  const [finding, setFinding] = useState(false)
  const [exploring, setExploring] = useState(false)
  const [loadPhone, setLoadPhone] = useState(false)
  const scene = scenes[index]
  const voice = useSpeech(t(scene.transcript), language)
  const playing = voice.state === 'playing',
    busy = playing || voice.state === 'paused'
  const opening = index === 0 && !exploring
  const atPhone = reveal >= 0.86
  const move = (n: number) => {
    focusPhone.current = n === 4 && !!stage.current?.contains(document.activeElement)
    const section = root.current,
      sticky = stage.current
    if (!section || !sticky) return
    const span = section.offsetHeight - sticky.offsetHeight
    window.scrollTo({
      top: section.getBoundingClientRect().top + scrollY + span * (n === 4 ? 1 : (n + 0.22) / 5),
      behavior: n === 4 && !reducedMotion ? 'smooth' : 'instant',
    })
  }
  useEffect(() => {
    const track = root.current!,
      viewer = stage.current!
    let frame = 0
    const read = () => {
      frame = 0
      const span = Math.max(1, track.offsetHeight - viewer.offsetHeight)
      const now = 5 * clamp(-track.getBoundingClientRect().top / span)
      const step = Math.min(3, Math.floor(now + 0.001))
      setIndex(step)
      if (now > 0.45) setExploring(true)
      if (now < 0.075) setExploring(false)
      if (now > 2.6) setLoadPhone(true)
      const exit = clamp((now - 3.9) / 0.98)
      const progress = reducedMotion ? Number(exit >= 0.5) : exit * exit * (3 - 2 * exit)
      setReveal(progress)
      // Project the actual front glass into the local bounds of the scan.
      const device = viewer.querySelector<HTMLElement>('.pocket')
      if (art.current && device && progress > 0) {
        const rect = device.getBoundingClientRect(),
          canvas = art.current.getBoundingClientRect()
        const h = Math.min(rect.height * 0.94, rect.width * 1.68) * 0.962
        const w = h * 0.461,
          x = rect.left + rect.width / 2 - canvas.left,
          y = rect.top + rect.height / 2 - canvas.top
        const amount = clamp(progress / 0.74)
        const inset = [y - h / 2, canvas.width - x - w / 2, canvas.height - y - h / 2, x - w / 2]
          .map((n) => n * amount + 'px')
          .join(' ')
        art.current.style.clipPath = 'inset(' + inset + ' round ' + w * 0.136 * amount + 'px)'
      } else if (art.current) art.current.style.clipPath = 'none'
      if (step !== 2) setFinding(false)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', schedule, { passive: true })
    const resize = new ResizeObserver(schedule)
    resize.observe(viewer)
    const phone = viewer.querySelector('.pocket')
    if (phone) resize.observe(phone)
    return () => {
      resize.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
    }
  }, [reducedMotion, loadPhone])
  const stopVoice = voice.stop
  useEffect(() => {
    if (atPhone) {
      stopVoice()
      if (focusPhone.current) {
        stage.current
          ?.querySelector<HTMLButtonElement>('.shot-switch [aria-pressed=true]')
          ?.focus({ preventScroll: true })
        focusPhone.current = false
      }
    }
  }, [atPhone, stopVoice])
  const select = (i: number) => {
    if (i === index && !opening && !atPhone) return
    setExploring(true)
    move(i)
  }
  function keydown(e: KeyboardEvent<HTMLDivElement>) {
    if (atPhone || e.altKey || e.ctrlKey || e.metaKey) return
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? 3 : (index + (e.key === 'ArrowRight' ? 1 : 3)) % 4
    select(i)
    stage.current?.querySelectorAll<HTMLButtonElement>('.scene-nav button')[i]?.focus({ preventScroll: true })
  }
  const demo = () => {
    if (index === 2) setFinding(true)
    if (playing) voice.pause()
    else voice.play()
  }
  const next = () => {
    if (opening) {
      setExploring(true)
      move(0)
      voice.replay()
    } else if (index === 2 && !finding) {
      setFinding(true)
      voice.replay()
    } else move(index + 1)
  }
  const opacity = clamp(1 - reveal * 2.15)
  const chapterZh = atPhone ? '空间助手' : opening ? '开场' : `${scene.number} · ${scene.name.zh}`
  const chapterEn = atPhone ? 'Spatial assistant' : opening ? 'Opening' : `${scene.number} · ${scene.name.en}`
  const spokenLine = index === 1 ? t(scene.status) : t(scene.transcript)
  const playbackLabel = playing
    ? zh
      ? '暂停语音'
      : 'Pause voice'
    : busy
      ? zh
        ? '继续语音'
        : 'Resume voice'
      : t(scene.voice)

  return (
    <section
      className="story section-dark"
      ref={root}
      id="experience"
      aria-label={zh ? 'TOVA 空间体验' : 'TOVA spatial experience'}
      data-chapter-zh={chapterZh}
      data-chapter-en={chapterEn}
    >
      <div className="story-stage" ref={stage} onKeyDown={keydown}>
        <a className="skip-link" href="#spatial-text-version">
          {zh ? '跳过三维体验，阅读文字版' : 'Skip 3D and read transcripts'}
        </a>
        {loadPhone && <Product reveal={reveal} />}
        <div
          ref={art}
          className={'art art-' + scene.id}
          style={{ opacity: clamp((1 - reveal) * 4.1) }}
          aria-hidden="true"
        >
          <picture className="poster">
            <source
              media="(max-width: 760px)"
              type="image/avif"
              srcSet={`${import.meta.env.BASE_URL}media/scenes/${scene.id}-mobile.avif`}
            />
            <source
              media="(max-width: 760px)"
              type="image/webp"
              srcSet={`${import.meta.env.BASE_URL}media/scenes/${scene.id}-mobile.webp`}
            />
            <source
              type="image/avif"
              srcSet={`${import.meta.env.BASE_URL}media/scenes/${scene.id}-desktop.avif`}
            />
            <img
              src={`${import.meta.env.BASE_URL}media/scenes/${scene.id}-desktop.webp`}
              alt=""
              decoding="async"
              fetchPriority={index === 0 ? 'high' : undefined}
            />
          </picture>
          <Suspense fallback={null}>
            <SpatialCanvas scene={index} findActive={finding} active={busy} retreat={reveal} />
          </Suspense>
          <div className="haze" />
        </div>
        <div className="scene-body container" style={{ opacity }} inert={opacity === 0}>
          <div className={'hero-text' + (opening ? '' : ' entered')}>
            <div className="kicker">
              <Signal playing={playing} />
              {opening
                ? zh
                  ? '视障人士的 AI 空间助手'
                  : 'AI spatial assistance for people with vision loss'
                : scene.number + '　/　' + t(scene.name)}
            </div>
            {opening ? (
              <>
                <h1>
                  {zh ? (
                    <>
                      听见身边的变化<span>。</span>
                    </>
                  ) : (
                    <>
                      Hear the world
                      <br />
                      around you<span>.</span>
                    </>
                  )}
                </h1>
                {zh && (
                  <p className="tagline" lang="en">
                    Hear the world around you.
                  </p>
                )}
                <p className="lead">
                  {zh ? (
                    <>
                      通过 iPhone 了解周围物体的方位和距离。
                      <br className="wide-break" />
                      当环境出现值得关注的变化时，
                      <br className="slim-break" />
                      TOVA 也可以主动提醒你。
                    </>
                  ) : (
                    'Use your iPhone to understand where things are and how far away they are. TOVA can also speak up when something important changes.'
                  )}
                </p>
              </>
            ) : (
              <>
                <h1 className="chapter-title" key={index}>
                  {zh ? (
                    <>
                      {scene.title.zh.split('，')[0]}，<br />
                      {scene.title.zh.split('，')[1].slice(0, -1)}
                      <span>。</span>
                    </>
                  ) : (
                    scene.title.en
                  )}
                </h1>
                <p className="lead" key={scene.id}>
                  {t(scene.description)}
                </p>
                {index === 1 && (
                  <p className="measure">
                    {zh
                      ? '每步按 65 厘米估算，步数只对应水平直线距离。'
                      : 'Steps assume a 65 cm stride and refer only to horizontal distance.'}
                  </p>
                )}
              </>
            )}
            <div className="actions">
              <button
                onClick={next}
                type="button"
                className="button button--mint"
                aria-description={
                  opening || (index === 2 && !finding)
                    ? zh
                      ? '播放当前场景的应用内原声'
                      : 'Play the current spoken example'
                    : undefined
                }
              >
                {opening ? (
                  <>
                    <Play size={16} fill="currentColor" aria-hidden="true" />
                    {zh ? '体验空间智能' : 'Start demo'}
                  </>
                ) : index === 2 && !finding ? (
                  <>
                    <ScanSearch size={19} />
                    {zh ? '寻找咖啡杯' : 'Find the cup'}
                  </>
                ) : (
                  <>
                    {index === 3 ? (zh ? '查看真实界面' : 'View the app') : zh ? '下一个场景' : 'Next scene'}{' '}
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
              <Link to="/features" className="button button--ghost">
                {zh ? '了解核心功能' : 'Features'}
                <ChevronRight size={17} />
              </Link>
            </div>
          </div>
          <div className="spatial-player">
            <div className="sound-line">
              <button
                type="button"
                onClick={demo}
                aria-label={`${playbackLabel}${zh ? '：' : ': '}${spokenLine}`}
              >
                {busy ? (
                  playing ? (
                    <Pause size={16} fill="currentColor" />
                  ) : (
                    <Play size={16} fill="currentColor" />
                  )
                ) : (
                  <Signal />
                )}
                <span>{spokenLine}</span>
                {!busy && <Play className="mini-play" size={13} fill="currentColor" />}
              </button>
              {busy && (
                <>
                  <button type="button" aria-label={zh ? '停止语音' : 'Stop voice'} onClick={voice.stop}>
                    <Square size={14} fill="currentColor" />
                  </button>
                  <button type="button" aria-label={zh ? '重新播放' : 'Replay'} onClick={voice.replay}>
                    <RotateCcw size={16} />
                  </button>
                </>
              )}
            </div>
            <span className="sound-note">
              {voice.state === 'unavailable'
                ? zh
                  ? '播放失败，可阅读文字稿'
                  : 'Audio unavailable · read transcript'
                : zh
                  ? '场景示意，应用内原声'
                  : 'Illustration · English speech synthesis'}
            </span>
          </div>
          <div className="scene-controls">
            <nav className="scene-nav" aria-label={zh ? '选择空间场景' : 'Choose a scene'}>
              {scenes.map((item, i) => (
                <button
                  type="button"
                  key={item.id}
                  aria-current={index === i ? 'step' : undefined}
                  onClick={() => select(i)}
                >
                  <span className="scene-no">{item.number}</span>
                  <span>{t(item.name)}</span>
                </button>
              ))}
            </nav>
            <button className="scroll-cue" type="button" onClick={() => move(index + 1)}>
              {zh ? '向下探索' : 'Explore'} <ArrowDown size={17} />
            </button>
          </div>
          <span className="screen-reader" aria-live="polite" aria-atomic>
            {t(scene.name)}。{t(scene.transcript)}
          </span>
        </div>
      </div>
      <span id="product-demo" className="product-marker" tabIndex={-1} />
    </section>
  )
}
