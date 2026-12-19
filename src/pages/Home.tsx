import { ArrowUpRight, Plus } from 'lucide-react'
import { Link } from 'react-router'
import SceneStory from '../components/SceneStory'
import { scenes } from '../data/content'
import { useSettings } from '../context/SettingsContext'
import { useSpeech } from '../hooks/useSpeech'
import { Pause, Play, Square, RotateCcw } from 'lucide-react'

function Transcript({ i }: { i: number }) {
  const { t, language } = useSettings()
  const scene = scenes[i],
    zh = language === 'zh'
  const { play, pause, state, stop, replay } = useSpeech(t(scene.transcript), language)
  return (
    <details
      name="scene-transcripts"
      onToggle={(e) => {
        if (!e.currentTarget.open) stop()
      }}
    >
      <summary>
        <span>{scene.number}</span>
        <strong>{t(scene.name)}</strong>
        <span>{zh ? scene.englishName : ''}</span>
        <Plus size={22} />
      </summary>
      <div className="transcript-in">
        <p>
          {t(scene.description)}{' '}
          {i === 1 &&
            (zh
              ? '每步按 65 厘米估算，步数只对应水平直线距离。'
              : 'The step count uses a 65 cm stride and horizontal distance only.')}
        </p>
        <blockquote>“{t(scene.transcript)}”</blockquote>
        <div className="transcript-buttons">
          <button className="button button--dark" onClick={state === 'playing' ? pause : play}>
            {state === 'playing' ? <Pause size={16} /> : <Play size={16} />}
            {state === 'playing'
              ? zh
                ? '暂停'
                : 'Pause'
              : state === 'paused'
                ? zh
                  ? '继续'
                  : 'Resume'
                : t(scene.voice)}
          </button>
          <button className="round" aria-label={zh ? '停止' : 'Stop'} onClick={stop}>
            <Square size={14} />
          </button>
          <button className="round" aria-label={zh ? '重播' : 'Replay'} onClick={replay}>
            <RotateCcw size={16} />
          </button>
          {state === 'unavailable' && <span>{zh ? '当前无法播放语音' : 'Audio unavailable'}</span>}
        </div>
      </div>
    </details>
  )
}

export default function Home() {
  const { language } = useSettings()
  const zh = language === 'zh'
  return (
    <>
      <SceneStory />
      <section
        className="story-text section-light"
        id="spatial-text-version"
        tabIndex={-1}
        data-chapter-zh="场景文字版"
        data-chapter-en="Scene transcripts"
      >
        <div className="container">
          <div className="question">
            <p className="eyebrow">The question behind TOVA</p>
            <h2>
              {zh ? (
                <>
                  当使用者尚未察觉环境发生了变化，
                  <br />
                  他又该如何向 AI 提问？
                </>
              ) : (
                'How do you ask AI about a change you haven’t noticed yet?'
              )}
            </h2>
            <p>
              {zh
                ? '有人正在靠近，或是你走近了对方？距离都在缩短，含义却不同。TOVA 结合画面、深度和手机的运动信息，尝试判断发生了什么，以及何时值得开口。'
                : 'Is someone approaching, or are you walking toward them? Distance alone cannot tell you. TOVA uses images, depth and phone motion to work out what changed and when to speak.'}
            </p>
            <Link to="/about">
              {zh ? '了解研究的起点' : 'Where it started'}
              <ArrowUpRight size={19} />
            </Link>
          </div>
          <div className="transcript-grid">
            <div>
              <p className="eyebrow">Scene transcripts</p>
              <h2>{zh ? '场景文字版' : 'Scene transcripts'}</h2>
              <p>
                {zh
                  ? '四个场景均为示意，语音来自 TOVA 应用。'
                  : 'Each scene is illustrative. English audio uses browser speech synthesis.'}
              </p>
            </div>
            <div>
              {scenes.map((s, i) => (
                <Transcript key={s.id} i={i} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
