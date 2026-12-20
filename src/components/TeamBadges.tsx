import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { X } from 'lucide-react'
import { useSettings } from '../context/SettingsContext'
import './team-badges.css'

type Member = {
  id: string
  nameZh: string
  nameEn: string
  roleZh: string
  roleEn: string
  contributionZh: string
  contributionEn: string
}

const team: Member[] = [
  {
    id: 'member-1',
    nameZh: 'Michael',
    nameEn: 'Michael',
    roleZh: 'CTO（首席技术官）',
    roleEn: 'CTO (Chief Technology Officer)',
    contributionZh: 'TOVA App 主要开发',
    contributionEn: 'Lead developer of the TOVA app',
  },
  {
    id: 'member-2',
    nameZh: 'Sally',
    nameEn: 'Sally',
    roleZh: 'CEO 兼队长（首席执行官）',
    roleEn: 'CEO & Team Lead (Chief Executive Officer)',
    contributionZh: '整体项目策划',
    contributionEn: 'Overall project planning',
  },
  {
    id: 'member-3',
    nameZh: 'Lucas',
    nameEn: 'Lucas',
    roleZh: 'CIO（首席信息官）',
    roleEn: 'CIO (Chief Information Officer)',
    contributionZh: '产品网站开发与优化',
    contributionEn: 'Product website development & optimization',
  },
  {
    id: 'member-4',
    nameZh: 'Siri',
    nameEn: 'Siri',
    roleZh: 'CMO（首席营销官）',
    roleEn: 'CMO (Chief Marketing Officer)',
    contributionZh: '项目市场运营',
    contributionEn: 'Project marketing & operations',
  },
  {
    id: 'member-5',
    nameZh: 'David',
    nameEn: 'David',
    roleZh: 'CPO（首席产品官）',
    roleEn: 'CPO (Chief Product Officer)',
    contributionZh: '负责产品战略、产品路线图',
    contributionEn: 'Product strategy & product roadmap',
  },
  {
    id: 'member-6',
    nameZh: 'Kevin',
    nameEn: 'Kevin',
    roleZh: 'COO（首席运营官）',
    roleEn: 'COO (Chief Operating Officer)',
    contributionZh: '产品维护与运营',
    contributionEn: 'Product maintenance & operations',
  },
]

const MAX_ANGLE = 1.02
const STRAP_TEXT = ['T', 'O', 'V', 'A']
const MAX_STRETCH = 64
const MIN_STRETCH = -14
const PULL_TRIGGER = 42
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

type SwingState = {
  angle: number
  velocity: number
  stretch: number
  stretchVelocity: number
  tilt: number
  tiltVelocity: number
  frame: number
  dragging: boolean
  pointerId: number
  startX: number
  startY: number
  startPointerAngle: number
  startAngle: number
  startRadius: number
  startStretch: number
  anchorX: number
  anchorY: number
  lastTime: number
  lastFrame: number
  moved: boolean
  suppressClick: boolean
  pulled: boolean
  flip: number
  flipVelocity: number
  flipTarget: number
}

function Badge({
  member,
  flipped,
  onFlip,
  onPullOut,
  reducedMotion,
}: {
  member: Member
  flipped: boolean
  onFlip: () => void
  onPullOut: () => void
  reducedMotion: boolean
}) {
  const { language } = useSettings()
  const zh = language === 'zh'
  const swing = useRef<HTMLDivElement>(null)
  const drop = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const startSwingRef = useRef<() => void>(() => {})
  const state = useRef<SwingState>({
    angle: 0,
    velocity: 0,
    stretch: 0,
    stretchVelocity: 0,
    tilt: 0,
    tiltVelocity: 0,
    frame: 0,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startPointerAngle: 0,
    startAngle: 0,
    startRadius: 0,
    startStretch: 0,
    anchorX: 0,
    anchorY: 0,
    lastTime: 0,
    lastFrame: 0,
    moved: false,
    suppressClick: false,
    pulled: false,
    flip: 0,
    flipVelocity: 0,
    flipTarget: 0,
  })
  const base = `${import.meta.env.BASE_URL}media/team/${member.id}`

  const applyPose = () => {
    const current = state.current
    if (swing.current) {
      const twist = clamp(Math.abs(current.velocity * 7.5 + current.angle * 10), 0, 18)
      swing.current.style.transform = `rotate(${-current.angle}rad)`
      swing.current.style.setProperty('--team-stretch', `${current.stretch}px`)
      swing.current.style.setProperty(
        '--team-stretch-norm',
        `${clamp(current.stretch / MAX_STRETCH, 0, 1)}`,
      )
      swing.current.style.setProperty('--team-pinch', `${twist / 18}`)
    }
    if (drop.current) drop.current.style.transform = `rotate(${-current.tilt}rad)`
    if (root.current) {
      root.current.style.setProperty('--team-flip-turn', `${-current.flip * 180}deg`)
      root.current.style.setProperty('--team-flip-pinch', `${clamp(current.flip, 0, 1)}`)
    }
  }

  const tick = (now: number) => {
    const current = state.current
    if (current.dragging || !swing.current) {
      current.frame = 0
      return
    }
    const dt = Math.min(Math.max((now - current.lastFrame) / 1000, 0), 0.032)
    current.lastFrame = now

    // Elastic pendulum: gravity pulls the badge back, while the rope stretches
    // from the swinging tension and settles with a damped bounce.
    const angularAcceleration = -14 * Math.sin(current.angle) - 2.1 * current.velocity
    current.velocity += angularAcceleration * dt
    current.angle += current.velocity * dt
    if (Math.abs(current.angle) > MAX_ANGLE) {
      current.angle = Math.sign(current.angle) * MAX_ANGLE
      if (Math.sign(current.velocity) === Math.sign(current.angle)) current.velocity *= -0.3
    }

    const flipAcceleration =
      (current.flipTarget - current.flip) * 42 - current.flipVelocity * 8.2
    current.flipVelocity += flipAcceleration * dt
    current.flip += current.flipVelocity * dt

    const tensionStretch = Math.min(
      22,
      current.velocity * current.velocity * 3.2 + Math.abs(current.flipVelocity) * 0.32,
    )
    const stretchAcceleration =
      -32 * (current.stretch - tensionStretch) - 3.6 * current.stretchVelocity
    current.stretchVelocity += stretchAcceleration * dt
    current.stretch += current.stretchVelocity * dt
    if (current.stretch > MAX_STRETCH + 10) {
      current.stretch = MAX_STRETCH + 10
      if (current.stretchVelocity > 0) current.stretchVelocity *= -0.25
    }
    if (current.stretch < MIN_STRETCH - 4) {
      current.stretch = MIN_STRETCH - 4
      if (current.stretchVelocity < 0) current.stretchVelocity *= -0.25
    }

    // The card lags behind the lanyard on its clip, so it never feels welded on.
    const targetTilt = clamp(
      -current.velocity * 0.085 - current.flipVelocity * 0.028,
      -0.26,
      0.26,
    )
    const tiltAcceleration = -38 * (current.tilt - targetTilt) - 5.2 * current.tiltVelocity
    current.tiltVelocity += tiltAcceleration * dt
    current.tilt += current.tiltVelocity * dt
    if (Math.abs(current.tilt) > 0.4) {
      current.tilt = Math.sign(current.tilt) * 0.4
      current.tiltVelocity *= -0.2
    }

    applyPose()

    const settled =
      Math.abs(current.angle) < 0.004 &&
      Math.abs(current.velocity) < 0.025 &&
      Math.abs(current.stretch) < 0.1 &&
      Math.abs(current.stretchVelocity) < 0.8 &&
      Math.abs(current.tilt) < 0.004 &&
      Math.abs(current.tiltVelocity) < 0.04 &&
      Math.abs(current.flipTarget - current.flip) < 0.0008 &&
      Math.abs(current.flipVelocity) < 0.006 &&
      current.velocity * current.velocity * 3.2 < 0.05
    if (settled) {
      current.angle = 0
      current.velocity = 0
      current.stretch = 0
      current.stretchVelocity = 0
      current.tilt = 0
      current.tiltVelocity = 0
      current.flip = current.flipTarget
      current.flipVelocity = 0
      current.frame = 0
      applyPose()
      return
    }
    current.frame = requestAnimationFrame(tick)
  }

  const startSwing = () => {
    const current = state.current
    if (reducedMotion) {
      current.angle = 0
      current.velocity = 0
      current.stretch = 0
      current.stretchVelocity = 0
      current.tilt = 0
      current.tiltVelocity = 0
      current.flip = current.flipTarget
      current.flipVelocity = 0
      applyPose()
      return
    }
    if (!current.frame) {
      current.lastFrame = performance.now()
      current.frame = requestAnimationFrame(tick)
    }
  }

  useEffect(() => {
    startSwingRef.current = startSwing
  })

  useEffect(() => {
    if (!reducedMotion) return
    const current = state.current
    cancelAnimationFrame(current.frame)
    current.frame = 0
    current.dragging = false
    current.angle = 0
    current.velocity = 0
    current.stretch = 0
    current.stretchVelocity = 0
    current.tilt = 0
    current.tiltVelocity = 0
    current.flip = current.flipTarget
    current.flipVelocity = 0
    applyPose()
  }, [reducedMotion])

  useEffect(() => {
    const current = state.current
    const clearStuckDrag = () => {
      if (!current.dragging) return
      current.dragging = false
      current.pointerId = -1
      current.moved = false
      startSwingRef.current()
    }
    window.addEventListener('blur', clearStuckDrag)
    return () => {
      window.removeEventListener('blur', clearStuckDrag)
      cancelAnimationFrame(current.frame)
    }
  }, [])

  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reducedMotion) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const rig = swing.current
    const stage = rig?.parentElement
    if (!rig || !stage) return
    const current = state.current
    if (current.frame) cancelAnimationFrame(current.frame)
    current.frame = 0

    const box = stage.getBoundingClientRect()
    const anchorX = box.left + box.width / 2
    const anchorY = box.top
    const dx = event.clientX - anchorX
    const dy = Math.max(24, event.clientY - anchorY)

    current.dragging = true
    current.pointerId = event.pointerId
    current.startX = event.clientX
    current.startY = event.clientY
    current.anchorX = anchorX
    current.anchorY = anchorY
    current.startPointerAngle = Math.atan2(dx, dy)
    current.startAngle = current.angle
    current.startRadius = Math.hypot(dx, dy)
    current.startStretch = current.stretch
    current.lastTime = performance.now()
    current.velocity = 0
    current.stretchVelocity = 0
    current.moved = false
    current.suppressClick = false
    current.pulled = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = state.current
    if (!current.dragging || current.pointerId !== event.pointerId) return
    const dxTotal = event.clientX - current.startX
    const dyTotal = event.clientY - current.startY
    if (Math.hypot(dxTotal, dyTotal) > 6) current.moved = true

    const dx = event.clientX - current.anchorX
    const dy = Math.max(24, event.clientY - current.anchorY)
    const pointerAngle = Math.atan2(dx, dy)
    const nextAngle = clamp(
      current.startAngle + pointerAngle - current.startPointerAngle,
      -MAX_ANGLE,
      MAX_ANGLE,
    )
    const radius = Math.hypot(dx, dy)
    const nextStretch = clamp(
      current.startStretch + radius - current.startRadius,
      MIN_STRETCH,
      MAX_STRETCH,
    )
    if (!current.pulled && nextStretch >= PULL_TRIGGER) {
      current.pulled = true
      const pointerId = current.pointerId
      current.dragging = false
      current.pointerId = -1
      if (event.currentTarget.hasPointerCapture(pointerId)) {
        event.currentTarget.releasePointerCapture(pointerId)
      }
      onPullOut()
      startSwing()
    }

    const now = performance.now()
    const dt = Math.max((now - current.lastTime) / 1000, 0.008)
    const instantAngle = clamp((nextAngle - current.angle) / dt, -5.5, 5.5)
    const instantStretch = clamp((nextStretch - current.stretch) / dt, -520, 520)
    current.velocity = current.velocity * 0.55 + instantAngle * 0.45
    current.stretchVelocity = current.stretchVelocity * 0.55 + instantStretch * 0.45
    current.angle = nextAngle
    current.stretch = nextStretch

    const targetTilt = clamp(-current.velocity * 0.085, -0.26, 0.26)
    current.tilt += (targetTilt - current.tilt) * 0.35
    current.lastTime = now
    applyPose()
  }

  const release = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = state.current
    if (!current.dragging || current.pointerId !== event.pointerId) return
    current.dragging = false
    current.pointerId = -1
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (current.moved) {
      current.suppressClick = true
      window.setTimeout(() => {
        current.suppressClick = false
      }, 0)
    }
    const idle = Math.max(0, (performance.now() - current.lastTime) / 1000)
    const decay = Math.exp(-idle * 14)
    current.velocity = clamp(current.velocity * decay, -4.2, 4.2)
    current.stretchVelocity = clamp(current.stretchVelocity * decay, -340, 340)
    startSwing()
  }

  const cancelDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = state.current
    if (!current.dragging || current.pointerId !== event.pointerId) return
    const pointerId = current.pointerId
    current.dragging = false
    current.pointerId = -1
    current.moved = false
    current.suppressClick = false
    if (event.currentTarget.hasPointerCapture(pointerId)) {
      event.currentTarget.releasePointerCapture(pointerId)
    }
    startSwing()
  }

  const click = () => {
    const current = state.current
    if (current.suppressClick) {
      current.suppressClick = false
      return
    }
    onFlip()
    const target = flipped ? 0 : 1
    current.flipTarget = target
    current.dragging = false
    current.pointerId = -1

    if (reducedMotion) {
      current.angle = 0
      current.velocity = 0
      current.stretch = 0
      current.stretchVelocity = 0
      current.tilt = 0
      current.tiltVelocity = 0
      current.flip = target
      current.flipVelocity = 0
      applyPose()
      return
    }

    // Flipping carries momentum into a spring settle, and the clip reacts with
    // a small damped sway so the card never snaps dead on its hinge.
    const direction = target - current.flip
    current.flipVelocity = clamp(
      current.flipVelocity * 0.5 + direction * 1.15,
      -2.2,
      2.2,
    )
    current.velocity = clamp(current.velocity * 0.35 + direction * 0.3, -1.3, 1.3)
    current.angle = clamp(current.angle * 0.4, -0.2, 0.2)
    current.stretchVelocity *= 0.4
    current.tiltVelocity *= 0.4
    applyPose()
    startSwing()
  }

  const name = zh ? member.nameZh : member.nameEn
  const role = zh ? member.roleZh : member.roleEn
  const contribution = zh ? member.contributionZh : member.contributionEn
  const label = zh
    ? `${name}，${role}。${contribution}。${flipped ? '已显示背面，点击翻回正面' : '点击翻转查看背面'}`
    : `${name}, ${role}. ${contribution}. ${flipped ? 'Back shown. Activate to return to the front' : 'Activate to flip the badge'}`

  return (
    <div ref={root} className={'team-badge' + (flipped ? ' is-flipped' : '')}>
      <div className="team-badge-stage">
        <div className="team-badge-swing" ref={swing}>
          <div className="team-badge-rig">
            <div className="team-badge-ribbon" aria-hidden="true">
              <span className="team-badge-strap">
                <span className="team-badge-type">
                  {STRAP_TEXT.map((letter, index) => (
                    <i key={index}>{letter}</i>
                  ))}
                </span>
              </span>
              <span className="team-badge-strap team-badge-strap-back">
                <span className="team-badge-type">
                  {STRAP_TEXT.map((letter, index) => (
                    <i key={index}>{letter}</i>
                  ))}
                </span>
              </span>
            </div>
            <div className="team-badge-clip" aria-hidden="true" />
            <div className="team-badge-drop" ref={drop}>
              <button
              type="button"
              className="team-badge-card"
              aria-label={label}
              aria-describedby="team-badges-hint"
              aria-pressed={flipped}
              onClick={click}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={release}
              onPointerCancel={cancelDrag}
              onLostPointerCapture={cancelDrag}
              draggable={false}
            >
              <span className="team-badge-card-inner" aria-hidden="true">
                <span className="team-badge-face team-badge-front">
                  <span className="team-badge-slot" />
                  <span className="team-badge-photo">
                    <img
                      src={`${base}-540.webp`}
                      srcSet={`${base}-360.webp 360w, ${base}-540.webp 540w`}
                      sizes="(max-width: 760px) 152px, 172px"
                      width={360}
                      height={480}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    <span className="team-badge-photo-name">{member.nameEn}</span>
                  </span>
                </span>
                <span className="team-badge-face team-badge-back">
                  <span className="team-badge-slot" />
                  <span className="team-badge-back-mark">TOVA / TEAM</span>
                  <strong className="team-badge-back-name">{name}</strong>
                  <span className="team-badge-back-line" />
                  <span className="team-badge-back-role">{role}</span>
                  <span className="team-badge-back-note">{contribution}</span>
                </span>
              </span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="team-badge-meta">
        <strong>{name}</strong>
        <span>{role}</span>
      </div>
    </div>
  )
}

export default function TeamBadges() {
  const { language, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const [flipped, setFlipped] = useState<Record<string, boolean>>({})
  const [photoOpen, setPhotoOpen] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  const restoreFocus = () => {
    const opener = openerRef.current
    openerRef.current = null
    const target =
      opener && opener.isConnected
        ? opener
        : document.querySelector<HTMLElement>('.team-badge-card')
    window.setTimeout(() => target?.focus(), 0)
  }

  const openPhoto = () => {
    if (photoOpen) return
    const active = document.activeElement
    openerRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null
    setPhotoOpen(true)
  }

  const closePhoto = () => {
    setPhotoOpen(false)
    restoreFocus()
  }

  useEffect(() => {
    if (!photoOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setPhotoOpen(false)
        const opener = openerRef.current
        openerRef.current = null
        const target =
          opener && opener.isConnected
            ? opener
            : document.querySelector<HTMLElement>('.team-badge-card')
        window.setTimeout(() => target?.focus(), 0)
      } else if (event.key === 'Tab') {
        event.preventDefault()
        closeRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [photoOpen])

  return (
    <div className="team-badges">
      <div className="team-badges-scroll">
        <div className="team-badges-track">
          {team.map((member) => (
            <Badge
              key={member.id}
              member={member}
              flipped={!!flipped[member.id]}
              onFlip={() => setFlipped((open) => ({ ...open, [member.id]: !open[member.id] }))}
              onPullOut={openPhoto}
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>
      <p className="team-badges-hint" id="team-badges-hint">
        {zh
          ? '拖拽 · 拉伸 · 翻转 · 用力拉出合照'
          : 'Drag · Stretch · Flip · Pull hard for the team photo'}
      </p>
      <div
        className={'team-photo-layer' + (photoOpen ? ' is-open' : '')}
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-photo-caption"
        aria-hidden={!photoOpen}
      >
        <div className="team-photo-backdrop" onClick={closePhoto} />
        <figure className="team-photo-print">
          <img
            src={`${import.meta.env.BASE_URL}media/team/group-1448.webp`}
            srcSet={`${import.meta.env.BASE_URL}media/team/group-960.webp 960w, ${import.meta.env.BASE_URL}media/team/group-1448.webp 1448w`}
            sizes="(max-width: 760px) 92vw, min(900px, 86vw)"
            width={1448}
            height={1086}
            alt={
              zh
                ? 'TOVA 小队六位成员的合照'
                : 'Group photo of the six TOVA team members'
            }
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          <figcaption className="team-photo-caption" id="team-photo-caption">
            <span lang="en">TOVA TEAM</span>
            <span>{zh ? '六个人，一个方向。' : 'Six people, one direction.'}</span>
          </figcaption>
        </figure>
        <button
          ref={closeRef}
          type="button"
          className="team-photo-close"
          onClick={closePhoto}
          aria-label={zh ? '收回合照' : 'Close team photo'}
          tabIndex={photoOpen ? 0 : -1}
        >
          <X size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
