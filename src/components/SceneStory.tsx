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
const SCREEN_INTERVAL = 3000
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
  const { language, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const [screen, setScreen] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [cycle, setCycle] = useState(0)
  const visible = reveal >= 0.86
  const pocketOpacity = clamp((reveal - 0.5) / 0.35)
  const copyOpacity = clamp((reveal - 0.58) / 0.32)
  const copyShift = (1 - clamp((reveal - 0.5) / 0.5)) * 48
  useEffect(() => {
    if (!visible || !autoPlay || reducedMotion) return
    const timer = window.setInterval(() => {
      if (document.hidden) return
      setScreen((current) => (current + 1) % screens.length)
    }, SCREEN_INTERVAL)
    return () => window.clearInterval(timer)
  }, [autoPlay, cycle, reducedMotion, visible])
  const choose = (i: number) => {
    setScreen(i)
    setCycle((value) => value + 1)
  }
  return (
    <div className="product-wrap container" inert={reveal < 0.86} aria-hidden={reveal < 0.86}>
      <div className="pocket" style={{ opacity: pocketOpacity }}>
        <Suspense fallback={null}>
          <PhoneCanvas view={screens[screen][0]} reveal={clamp((reveal - 0.5) / 0.4)} />
        </Suspense>
      </div>
      <div
        className="product-copy"
        style={{ opacity: copyOpacity, transform: `translateY(${copyShift}px)` }}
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
            ? '通过一部 iPhone，探索视觉、深度、空间记忆与自然语音共同带来的辅助体验。'
            : 'Explore an iPhone experience that brings together vision, depth, spatial memory and natural speech.'}
        </p>
        <div
          className="shot-switch"
          role="group"
          aria-label={zh ? '浏览 App 截图' : 'Browse app screenshots'}
        >
          {screens.map(([id, cn, en], i) => (
            <button key={id} onClick={() => choose(i)} aria-pressed={i === screen}>
              {zh ? cn : en}
            </button>
          ))}
          {!reducedMotion && (
            <button
              type="button"
              className="shot-auto"
              onClick={() => setAutoPlay((value) => !value)}
              aria-label={
                autoPlay
                  ? zh
                    ? '暂停自动切换屏幕'
                    : 'Pause automatic screen rotation'
                  : zh
                    ? '继续自动切换屏幕'
                    : 'Resume automatic screen rotation'
              }
              title={zh ? (autoPlay ? '暂停自动切换' : '继续自动切换') : autoPlay ? 'Pause auto-switch' : 'Resume auto-switch'}
            >
              {autoPlay ? <Pause size={13} fill="currentColor" aria-hidden="true" /> : <Play size={13} fill="currentColor" aria-hidden="true" />}
              <span>{autoPlay ? (zh ? '暂停' : 'Pause') : zh ? '继续' : 'Play'}</span>
            </button>
          )}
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
  const sceneGone = reveal >= 0.5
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
    if (sceneGone || atPhone) stopVoice()
    if (atPhone && focusPhone.current) {
      stage.current
        ?.querySelector<HTMLButtonElement>('.shot-switch [aria-pressed=true]')
        ?.focus({ preventScroll: true })
      focusPhone.current = false
    }
  }, [atPhone, sceneGone, stopVoice])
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
  const opacity = clamp(1 - reveal / 0.5)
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
    >
      <div className="story-stage" ref={stage} onKeyDown={keydown}>
        <a className="skip-link" href="#spatial-text-version">
          {zh ? '跳过三维体验，阅读文字版' : 'Skip 3D and read transcripts'}
        </a>
        {loadPhone && <Product reveal={reveal} />}
        <div
          className={'art art-' + scene.id}
          style={{ opacity }}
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
