import { ArrowDown, ArrowRight, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { useSettings } from '../context/SettingsContext'
import './editorial.css'

const research = [
  [
    '计算机视觉',
    'Computer Vision',
    '从画面中分辨门框、行人和指示牌，再确认哪一个与当下的问题有关。',
    'Find door frames, people and signs in a scene, then identify which one matters to the question at hand.',
  ],
  [
    '空间计算',
    'Spatial Computing',
    '门后的墙可能离你很远。我们研究怎样找到门框所在的平面，估计你与入口之间的水平距离。',
    'A wall behind a door can be much farther away. We study how to locate the plane of the door frame and estimate the horizontal distance to the entrance.',
  ],
  [
    '多模态人工智能',
    'Multimodal AI',
    '把相机画面、深度信息和设备运动放在一起，区分行人靠近与使用者自己向前移动。',
    'Combine camera images, depth and device motion to distinguish someone approaching from the user moving forward.',
  ],
  [
    '人机交互',
    'Human-Computer Interaction',
    '在连续对话中保留上一个问题的语境，让人可以追问、打断播报，或随时回到安静模式。',
    'Keep context across questions so a person can follow up, interrupt a response or switch to quiet mode.',
  ],
  [
    '无障碍技术',
    'Accessible Technology',
    '和使用者一起梳理哪些信息值得及时提醒，哪些声音可以省略，让环境中的声音依然听得清。',
    'Explore with users which updates need to arrive quickly and which can be left unsaid, keeping surrounding sounds audible.',
  ],
]

const journey = [
  [
    '用户需求访谈',
    'User interviews',
    '从视障受访者的出行经历中，梳理方位、距离和提醒时机等需求。',
    'Identify needs around direction, distance and timing from accounts of everyday travel.',
    0,
  ],
  [
    '初代产品设计',
    'Initial design',
    '确定以语音为主的交互方式，保留主动提问和随时打断的选择。',
    'Design a voice-first experience with room to ask questions and interrupt at will.',
    0,
  ],
  [
    'iOS 原型开发',
    'iOS prototype',
    '在 iPhone 上搭建可运行的原型，连接相机、深度感知和语音交互。',
    'Build a working iPhone prototype that connects the camera, depth sensing and voice interaction.',
    0,
  ],
  [
    '空间感知与语音系统',
    'Perception and speech',
    '调整目标跟踪、距离估算和语音播报之间的配合。',
    'Refine how tracking, distance estimates and spoken responses work together.',
    1,
  ],
  [
    '受控工程测试',
    'Controlled engineering tests',
    '在设定的条件下检查遮挡、相对运动和提示过期等情况。',
    'Check occlusion, relative motion and expired alerts under controlled conditions.',
    1,
  ],
  [
    '后续用户试用',
    'User trials',
    '计划在知情同意、可随时退出的条件下，邀请视障使用者参与试用。',
    'Invite people with visual impairments to try the prototype with informed consent and the option to withdraw at any time.',
    2,
  ],
] as const

// A line drawing of listening. Each contour moves from the outside profile toward
// the ear, gradually trading the shape of the jaw and neck for a simple waveform.
function ListeningStudy() {
  return (
    <svg className="ed-listening" viewBox="0 0 720 640" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="listening-ink" x1="0" y1=".85" x2="1" y2=".05">
          <stop stopColor="#168e83" />
          <stop offset=".5" stopColor="#174b7c" />
          <stop offset="1" stopColor="#247bc8" />
        </linearGradient>
        <linearGradient id="listening-wash" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="white" />
          <stop offset=".73" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="listening-fade">
          <rect width="720" height="640" fill="url(#listening-wash)" />
        </mask>
        <path
          id="listening-profile"
          vectorEffect="non-scaling-stroke"
          d="M32 671C92 577 230 618 251 525C260 489 257 463 232 467C191 475 154 476 156 447C160 421 165 423 149 413C144 409 149 399 155 395C140 389 141 383 147 376C153 365 150 352 136 352C117 350 105 346 113 331C120 317 173 266 161 252C135 231 172 126 214 86C279 18 425 1 514 68C602 135 611 259 561 334C493 434 417 464 490 536C534 586 652 581 686 657C752 801 -20 765 32 671Z"
        />
      </defs>
      <g mask="url(#listening-fade)">
        {Array.from({ length: 79 }, (_, i) => {
          const u = i / 79
          const s = 1 - u
          const x = 373 + 25 * Math.sin(u * Math.PI * 1.35)
          const y = 293 + 53 * Math.sin(u * Math.PI * 0.85)
          return (
            <use
              key={i}
              href="#listening-profile"
              stroke="url(#listening-ink)"
              strokeWidth={i % 6 === 0 ? 1.35 : 1}
              opacity={0.7 + 0.22 * Math.sin(13 * u + 0.2)}
              transform={`translate(${x} ${y}) rotate(${u * -58}) scale(${s} ${s ** 1.55}) translate(-373 -293)`}
            />
          )
        })}
      </g>
      <g className="ed-ripple" stroke="#02887c">
        {[28, 56, 84, 112].map((r, i) => (
          <circle key={r} cx="355" cy="318" r={r} opacity={0.65 - i * 0.12} />
        ))}
      </g>
      <circle cx="355" cy="318" r="13" fill="#f3f6fa" />
      <circle cx="355" cy="318" r="7" fill="#00766e" />
    </svg>
  )
}

function FieldSketch({ bike = false }: { bike?: boolean }) {
  return (
    <svg
      className="ed-sketch"
      viewBox="0 0 480 180"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {bike ? (
        <>
          <g stroke="#7499c5" strokeWidth="1.35">
            {[138, 323].map((cx) => (
              <g key={cx}>
                <circle cx={cx} cy="123" r="40" />
                <circle cx={cx} cy="123" r="35" />
                <circle cx={cx} cy="123" r="8" />
                {Array.from({ length: 12 }, (_, i) => (
                  <path key={i} d={`M${cx} 115v-27`} transform={`rotate(${i * 30} ${cx} 123)`} />
                ))}
              </g>
            ))}
            <path d="M47 164h386M138 123l24-59h38l12 52h63l15-71-4-19m37 97-33-78M137 123h76m-70-68h56q16 0 15 8l-3 3h-67q-6 0-6-7zM90 95q15-21 47-21h39m102 32q24-47 76-17M180 68l-10 42 40 6m79-61 7 28-11 42h-78" />
          </g>
          <path stroke="#82f7df" strokeWidth="2.6" d="M268 22h19l8 5h16m-2-1 8 10h-19" />
          <circle cx="286" cy="27" r="19" stroke="#82f7df" strokeDasharray="1 4" strokeWidth="2" />
          <path stroke="#82f7df" strokeDasharray="3 6" d="M286 48v92" />
          <path stroke="#82f7df" strokeWidth="2" d="M27 54l224 98" />
          <path stroke="#82f7df" strokeWidth="5" d="M27 54l40 17m172 76 12 5" />
        </>
      ) : (
        <>
          <g stroke="#6485b1" strokeWidth="1.1">
            <path d="M-6 46h96l46-40M-6 59h113l56-56h72v19h-64l-55 56H-6M8 107h84l61 66M8 119h79l49 54M189 171l-34-37 65-65h73l21 21-82 81M259 171l70-70 68 70m-31 0-40-40-40 40M245 1v32h62l72 72h101M257 1v19h55l72 71h94M327 0l68 67h83M344 0l55 54h79M365 119l52 53m-36-53 55 53m-45-54h86m-71 11h71M26 0v34h54l33-34M42 0v18h34L94 0" />
            <path d="M222 81l-49 52 27 29 86-81zM43 93h71m26-5 36-37" />
          </g>
          <path
            className="ed-route"
            stroke="#82f7df"
            strokeWidth="2"
            strokeDasharray="2 5"
            d="M108 112l75-75h30l17 16h67l55 55"
          />
          {[
            [108, 112, 'B'],
            [352, 108, 'A'],
          ].map(([x, y, label]) => (
            <g key={label} transform={`translate(${x} ${y})`}>
              <circle r="24" fill="#07172d" stroke="#82f7df" strokeOpacity=".48" />
              <circle r="16" fill="#82f7df" />
              <text x="0" y="6" textAnchor="middle" fill="#07172d" fontSize="17" fontWeight="650">
                {label}
              </text>
            </g>
          ))}
        </>
      )}
    </svg>
  )
}

export default function About() {
  const { language } = useSettings()
  const zh = language === 'zh'
  const status = zh ? ['已完成', '持续验证', '计划中'] : ['Completed', 'In progress', 'Planned']

  return (
    <div className="ed-page">
      <section
        className="ed-intro section-light"
        id="mission"
        data-chapter-zh="关于 TOVA"
        data-chapter-en="About TOVA"
      >
        <div className="container ed-intro-wrap">
          <div className="ed-intro-text">
            <p className="ed-kicker" lang="en">
              About TOVA
            </p>
            <h1>
              {zh ? (
                <>
                  人很难主动询问
                  <br />
                  自己<em>尚未察觉</em>的变化。
                </>
              ) : (
                <>
                  It’s hard to ask about a change you <em>haven’t noticed.</em>
                </>
              )}
            </h1>
            <p>
              {zh
                ? '我们希望通过空间智能，为视障人士提供更加及时、清晰、能够自主控制的环境信息。'
                : 'We want people with visual impairments to get clear, timely information about their surroundings and to choose how and when they hear it.'}
            </p>
            <a className="ed-link" href="#origins">
              {zh ? '从两段访谈读起' : 'Read the interviews'}
              <ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>
          <ListeningStudy />
        </div>
      </section>

      <section
        className="ed-band ed-ink"
        id="origins"
        data-chapter-zh="研究起点"
        data-chapter-en="Where it started"
      >
        <div className="container">
          <p className="ed-kicker" lang="en">
            Where it started
          </p>
          <h2>{zh ? '从两段出行经历说起。' : 'Two journeys that shaped TOVA.'}</h2>
          <div className="ed-pair">
            <article>
              <FieldSketch />
              <h3>{zh ? '从 B 口到 A 口，一个多小时。' : 'More than an hour from B to A.'}</h3>
              <p>
                {zh
                  ? '一位受访者误从地铁 B 口出站，却不知道 A 口在哪个方向、离自己多远。受访者和同行者花了一个多小时，才找到正确的出口。'
                  : 'One interviewee left the subway through exit B by mistake. They knew they needed exit A but had no sense of its direction or distance. Finding it took them and a companion more than an hour.'}
              </p>
            </article>
            <article>
              <FieldSketch bike />
              <h3>{zh ? '盲杖探过了，车把还在身前。' : 'A cane can pass under a handlebar.'}</h3>
              <p>
                {zh
                  ? '另一位受访者提到，遇到违停的电动车时，盲杖可能恰好从两个车轮之间穿过。地面似乎没有阻碍，身体却仍可能碰到上方突出的车把。'
                  : 'Another interviewee described how a cane could pass right between the wheels of an illegally parked e-bike. The ground might seem clear while a handlebar still projects into the person’s path.'}
              </p>
            </article>
          </div>
          <p className="ed-source">
            {zh
              ? '内容整理自两位视障受访者的匿名需求访谈。插图仅作示意，访谈不涉及产品实测。'
              : 'Adapted from anonymous needs interviews with two visually impaired people. Illustrations are schematic. These were not product tests.'}
          </p>
        </div>
      </section>

      <section className="ed-band ed-paper" data-chapter-zh="研究方向" data-chapter-en="Our research">
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Our research
            </p>
            <h2>{zh ? '我们研究什么？' : 'What we study'}</h2>
            <Link to="/features" className="ed-link">
              {zh ? '探索核心功能' : 'Explore features'}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="ed-disclosures">
            {research.map(([cn, en, body, detail], i) => (
              <details key={en} name="research" open={i === 0}>
                <summary>
                  <span>
                    {zh ? cn : en}
                    {zh && <small lang="en">{en}</small>}
                  </span>
                  <Plus size={22} aria-hidden="true" />
                </summary>
                <p>{zh ? body : detail}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="ed-band ed-light" data-chapter-zh="开发历程" data-chapter-en="Development journey">
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Development journey
            </p>
            <h2>{zh ? '从访谈到原型。' : 'From interviews to a prototype.'}</h2>
          </div>
          <ol className="ed-journey">
            {journey.map(([cn, en, body, detail, progress]) => (
              <li key={en} data-stage={progress}>
                <div>
                  <h3>{zh ? cn : en}</h3>
                  <span>{status[progress]}</span>
                </div>
                <p>{zh ? body : detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ed-band ed-ink" data-chapter-zh="TOVA 小队" data-chapter-en="Team TOVA">
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Our team
            </p>
            <h2>{zh ? 'TOVA 小队' : 'Team TOVA'}</h2>
          </div>
          <div className="ed-copy">
            <p>
              {zh
                ? '我们一起做用户研究、产品设计和工程开发。每一次迭代，都从一个具体的使用场景开始。'
                : 'We work together across user research, product design and engineering. Each iteration starts with a specific situation in daily life.'}
            </p>
            <p>
              {zh
                ? '研究与设计成员负责访谈、无障碍体验和语音对话。工程成员在 iPhone 上实现视觉识别、深度感知与语音反馈。我们共同设计受控测试，记录哪些情况仍然会让系统判断出错。'
                : 'Researchers and designers lead interviews and shape the accessible voice experience. Engineers connect vision, depth and speech on iPhone. Together, we design controlled tests and document where the system still gets things wrong.'}
            </p>
          </div>
        </div>
      </section>

      <section
        className="ed-band ed-paper"
        id="responsible"
        tabIndex={-1}
        data-chapter-zh="负责任的 AI"
        data-chapter-en="Responsible AI"
      >
        <div className="container ed-columns">
          <div>
            <p className="ed-kicker" lang="en">
              Responsible AI
            </p>
            <h2>{zh ? '把决定留给使用者。' : 'The choice stays with you.'}</h2>
            <Link to="/download" className="ed-link">
              {zh ? '获取体验' : 'Try TOVA'}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <div className="ed-lines">
            <article>
              <h3>{zh ? '隐私与数据' : 'Privacy and data'}</h3>
              <p>
                {zh
                  ? '网站演示不需要相机、麦克风和定位权限。语言、动态效果、高对比度和字体大小偏好保存在当前浏览器中。参与原型试用前，请先阅读随测试版本提供的说明，了解数据用途、处理方式和保留期限。'
                  : 'Web demos need no camera, microphone or location permissions. Language, motion, contrast and text-size preferences stay in this browser. Before trying the prototype, check the test notice for how data is used, processed and retained.'}
              </p>
            </article>
            <article>
              <h3>{zh ? '保留不确定性' : 'Making uncertainty clear'}</h3>
              <p>
                {zh
                  ? '遮挡、逆光和移动都可能干扰识别。门框不完整时，TOVA 可能无法确认距离。即使有结果，距离和步数也只是估计。'
                  : 'Occlusion, backlighting and motion can all affect recognition. An obscured door frame can prevent a distance reading. Even when available, distances and step counts are estimates.'}
              </p>
            </article>
            <article>
              <h3>{zh ? '使用者自主判断' : 'Deciding for yourself'}</h3>
              <p>
                {zh
                  ? '使用者可以选择何时提问、打断播报或保持安静。TOVA 只提供辅助信息，不能代替盲杖、导盲犬、他人协助或个人判断。'
                  : 'You decide when to ask a question, interrupt speech or keep things quiet. TOVA provides supplementary information. Keep using your cane, guide dog, human assistance and personal judgement.'}
              </p>
            </article>
          </div>
        </div>
      </section>
    </div>
  )
}
