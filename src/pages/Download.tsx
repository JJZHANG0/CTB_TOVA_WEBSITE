import { lazy, Suspense, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, ChevronLeft, ChevronRight, Plus, AudioLines } from 'lucide-react'
import { Link } from 'react-router'
import type { PhoneView } from '../components/phoneShots'
import PhonePoster from '../components/PhonePoster'
import { DOWNLOAD_URL } from '../config'
import { useSettings } from '../context/SettingsContext'
import './editorial.css'
const PhoneCanvas = lazy(() => import('../components/PhoneCanvas'))
const screens: { id: PhoneView; zh: string; en: string }[] = [
  { id: 'home', zh: '空间助手', en: 'Spatial assistant' },
  { id: 'walking', zh: '首次步长设置', en: 'Step length setup' },
  { id: 'depth', zh: '深度相机', en: 'Depth camera' },
  { id: 'safety', zh: '防误触感知', en: 'Touch protection' },
  { id: 'settings', zh: '设置', en: 'Settings' },
]
function PhonePreview() {
  const { language } = useSettings()
  const zh = language === 'zh'
  const [active, setActive] = useState(0)
  const [show3d, setShow3d] = useState(false)
  const select = (delta: number) => setActive((p) => (p + delta + screens.length) % screens.length)
  const current = screens[active]
  return (
    <figure
      className="ed-device"
      id="demo"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setShow3d(true)
      }}
    >
      <div className="ed-render">
        <svg className="ed-wave" viewBox="0 0 800 400" fill="none" stroke="#76e6dd" aria-hidden="true">
          {Array.from({ length: 44 }, (_, i) => (
            <ellipse
              key={i}
              cx="400"
              cy="200"
              rx={194 + i * 4.8}
              ry={100 + i * 1.9}
              strokeWidth="1.5"
              strokeDasharray="0.3 6"
              strokeLinecap="round"
              transform={`rotate(${-12 - i * 0.48} 400 200)`}
              opacity={0.48 * (1 - i / 44)}
            />
          ))}
        </svg>
        {show3d ? (
          <Suspense fallback={<PhonePoster view={current.id} priority />}>
            <PhoneCanvas view={current.id} priority />
          </Suspense>
        ) : (
          <PhonePoster view={current.id} priority />
        )}
      </div>
      <figcaption>
        <button
          type="button"
          aria-label={zh ? '上一张应用截图' : 'Previous app screenshot'}
          onClick={() => select(-1)}
        >
          <ChevronLeft size={19} aria-hidden="true" />
        </button>
        <span aria-live="polite" aria-atomic="true">
          <span className="ed-sr">{zh ? '应用截图' : 'App screenshot'}</span>
          <span className="ed-num">
            0{active + 1} / 0{screens.length}
          </span>
          {current[language]}
        </span>
        <button
          type="button"
          aria-label={zh ? '下一张应用截图' : 'Next app screenshot'}
          onClick={() => select(1)}
        >
          <ChevronRight size={19} aria-hidden="true" />
        </button>
      </figcaption>
    </figure>
  )
}
export default function Download() {
  const { language } = useSettings()
  const zh = language === 'zh'
  const faq = [
    [
      zh ? '现在可以安装 TOVA 吗？' : 'Can I install TOVA now?',
      DOWNLOAD_URL
        ? zh
          ? '请从本页顶部的下载入口进入，按发布页面的说明确认设备条件和参与资格。'
          : 'Follow the download link at the top of this page to check device requirements and eligibility.'
        : zh
          ? 'iPhone 版仍在原型测试中，暂未开放公开下载。你可以直接在网站上切换四个空间场景，试听应用内的普通话提示。'
          : 'The iPhone prototype is still in testing. Public downloads are not open yet. Try the four scenes on this website and listen to sample prompts.',
    ],
    [
      zh ? '语音演示会打开我的麦克风吗？' : 'Does the voice demo use my microphone?',
      zh
        ? '不会。网页只在你主动点击后播放示例语音，不需要麦克风、相机或定位权限。'
        : 'No. The web demo plays sample speech only when you request it. It needs no microphone, camera or location permissions.',
    ],
    [
      zh ? '为什么有时听不到距离？' : 'Why might a distance be unavailable?',
      zh
        ? '手机没有兼容的深度传感器、入口被遮挡或测量结果已经过期时，TOVA 可能无法给出可靠的距离。没有提示不代表前方可以通行。'
        : 'An incompatible depth sensor, an obscured entrance or an outdated reading can prevent a reliable estimate. Silence does not mean the path is clear.',
    ],
    [
      zh ? '「空间记忆」能做什么？' : 'What does spatial memory do?',
      zh
        ? '行走时，TOVA 会用摄像头观察，记住走过的路线，并把沿途的标牌、店招标在二维相对地图上：蓝线记录走过的路线，虚线只表示仅知的方向，可切换「附近」与「全程」查看范围。走到相应位置时，它会告诉你这里有什么。位置为估算，暂停、结束或退到后台时本次路线即清空，空白处不代表可通行。它只是辅助提示，不能替代盲杖、导盲犬或独立导航。'
        : 'As you walk, TOVA uses the camera to observe and remember your route, drawing a 2D relative map: a blue line records the route walked, dashed lines show direction only, and Nearby and Full route set the range. When you reach a marked place, it tells you what is here. Positions are estimates; the current route clears when you pause, end or leave the app, and empty areas do not mean the way is clear. It is an assistive prompt and does not replace a cane, guide dog or independent navigation.',
    ],
    [
      zh ? 'TOVA 能判断什么时候可以过街吗？' : 'Can TOVA tell me when to cross a street?',
      zh
        ? '不能。即使识别到交通标识，也无法由此确定车辆、路况和其他人的动向。请继续使用原有出行辅助工具，必要时寻求他人帮助。'
        : 'No. Recognising a sign cannot establish the road conditions or predict what vehicles and other people will do. Keep using your usual mobility aids and ask for assistance when needed.',
    ],
  ]
  return (
    <div className="ed-page">
      <section className="ed-get ed-ink">
        <div className="container ed-get-grid">
          <div className="ed-get-copy">
            <div className="ed-identity">
              <img
                src={`${import.meta.env.BASE_URL}media/brand/app-icon-192.webp`}
                width="66"
                height="66"
                alt=""
              />
              <div>
                <strong>TOVA</strong>
                <span>{zh ? 'AI 空间助手' : 'AI spatial assistant'}</span>
              </div>
            </div>
            <h1>{zh ? '体验 TOVA。' : 'Try TOVA.'}</h1>
            <p className="ed-lead">{zh ? '用声音，了解你身边的空间。' : 'Hear the space around you.'}</p>
            <p className="ed-status">
              {zh ? 'iPhone 版正在原型测试中' : 'The iPhone prototype is in testing'}
            </p>
            <div className="ed-actions">
              {DOWNLOAD_URL && (
                <a className="button button--mint" href={DOWNLOAD_URL}>
                  {zh ? '前往下载' : 'Download'}
                  <ArrowUpRight size={19} aria-hidden="true" />
                </a>
              )}
              <Link className={`button ${DOWNLOAD_URL ? 'button--ghost' : 'button--mint'}`} to="/#experience">
                <AudioLines size={20} aria-hidden="true" />
                {zh ? '体验产品演示' : 'Try the demo'}
              </Link>
              <a href="#requirements" className="ed-link">
                {zh ? '查看使用条件' : 'Requirements'}
                <ArrowDown size={17} aria-hidden="true" />
              </a>
            </div>
          </div>
          <PhonePreview />
        </div>
      </section>
      <section
        className="ed-band ed-light"
        id="requirements"
      >
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Requirements
            </p>
            <h2>{zh ? '试用前的准备。' : 'Before you begin.'}</h2>
          </div>
          <div className="ed-lines">
            <article>
              <h3>{zh ? '运行 iOS 17 及以上版本的 iPhone' : 'iPhone running iOS 17 or later'}</h3>
              <p>
                {zh
                  ? '测距还需要兼容的深度感知硬件。仅有普通摄像头的机型可能无法使用深度功能。具体支持机型以测试版本说明为准。'
                  : 'Distance estimates also require compatible depth-sensing hardware. A camera alone may be insufficient. Check the test release notes for supported models.'}
              </p>
            </article>
            <article>
              <h3>{zh ? '普通话语音交互' : 'Mandarin voice interaction'}</h3>
              <p>
                {zh
                  ? '原型支持用普通话提问和收听回答。请将音量调到既能听清提示，也能听见身边人声和环境声的程度。'
                  : 'Ask questions and hear responses in Mandarin. Set the volume so that you can still hear nearby voices and other sounds around you.'}
              </p>
            </article>
            <article>
              <h3>{zh ? '佩戴与取景' : 'Positioning your phone'}</h3>
              <p>
                {zh
                  ? '将手机稳固佩戴在胸前，让后置摄像头朝向前方。检查衣物和挂绳是否遮挡镜头，确保佩戴方式不影响行动和辅助工具的使用。'
                  : 'Secure the phone at your chest with the rear camera facing forward. Keep clothing and straps clear of the lens, leaving your movement and mobility aids unrestricted.'}
              </p>
            </article>
          </div>
        </div>
      </section>
      <section className="ed-band ed-paper">
        <div className="container">
          <p className="ed-kicker" lang="en">
            Quick start
          </p>
          <h2>{zh ? '三步快速开始。' : 'Get started in three steps.'}</h2>
          <ol className="ed-steps">
            <li>
              <h3>{zh ? '选一个熟悉的地方' : 'Choose a familiar place'}</h3>
              <p>
                {zh
                  ? '拿到测试版后，先在熟悉、安全、有人能提供协助的环境里试用。'
                  : 'Once you have a test build, begin in familiar, safe surroundings with someone nearby to help.'}
              </p>
            </li>
            <li>
              <h3>{zh ? '设置步长和语音' : 'Set up steps and speech'}</h3>
              <p>
                {zh
                  ? '首次打开可估算步长，也可以跳过，之后在「设置 → 步数估算」里修改。阅读权限说明，再试试打断播报或打开安静模式。'
                  : 'Estimate your step length at first launch or skip it and adjust it later in Settings. Review permissions, then try interrupting speech or switching to quiet mode.'}
              </p>
            </li>
            <li>
              <h3>{zh ? '问一个身边的问题' : 'Ask about something nearby'}</h3>
              <p>
                {zh
                  ? '站稳后，试着问一句“我的杯子在哪里？”听听 TOVA 如何描述方位，再核对结果。'
                  : 'Stay still and ask “Where is my cup?” in Mandarin. Listen to how TOVA describes its position and check the answer.'}
              </p>
            </li>
          </ol>
        </div>
      </section>
      <section className="ed-band ed-light">
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              FAQ
            </p>
            <h2>{zh ? '常见问题。' : 'Common questions.'}</h2>
          </div>
          <div className="ed-disclosures ed-faq">
            {faq.map(([question, answer]) => (
              <details key={question} name="faq">
                <summary>
                  <span>{question}</span>
                  <Plus size={22} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section
        className="ed-band ed-ink"
        id="safety"
        tabIndex={-1}
      >
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Privacy &amp; safety
            </p>
            <h2>{zh ? '隐私与使用安全。' : 'Privacy and safety.'}</h2>
          </div>
          <div className="ed-copy">
            <p>
              {zh
                ? 'TOVA 仍是辅助感知原型，不承担独立导航、避障控制和过街放行判断。'
                : 'TOVA is an assistive perception prototype. It cannot navigate independently, control obstacle avoidance or decide when it is safe to cross.'}
            </p>
            <p>
              {zh
                ? '遮挡、反光、弱光和快速移动都可能影响结果。请继续使用原有的出行辅助工具。试用前，请查看测试版本的权限用途、数据处理与保留说明。'
                : 'Occlusion, reflections, dim light and rapid motion may affect results. Keep using your usual mobility aids. Before a trial, check the test build’s notice on permissions, data processing and retention.'}
            </p>
            <Link to="/about#responsible" className="ed-link">
              {zh ? '了解隐私与数据' : 'About privacy and data'}
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
      <section
        className="ed-band ed-paper"
        id="accessibility"
        tabIndex={-1}
      >
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Accessibility
            </p>
            <h2>{zh ? '无障碍说明。' : 'Accessibility.'}</h2>
          </div>
          <div className="ed-copy">
            <p>
              {zh
                ? '可以用键盘浏览页面、切换场景和操作语音播放器。每条语音都有文字稿，所有试听都由你主动开启。'
                : 'Use the keyboard to navigate, switch scenes and control playback. Each spoken example includes a transcript and plays only on request.'}
            </p>
            <p>
              {zh
                ? '网站会遵循系统的减少动态效果偏好，也可以通过导航栏调整动态效果、高对比度和字体大小。你可以跳过三维体验。设备不支持 WebGL 时，仍可阅读场景说明和试听语音。'
                : 'The site respects system preferences for reduced motion. You can also adjust motion, high contrast and text size in the navigation or skip the 3D experience. Scene descriptions and audio remain available without WebGL.'}
            </p>
            <a className="ed-link" href="#main-content">
              {zh ? '返回顶部' : 'Back to top'}
              <ArrowUp size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
