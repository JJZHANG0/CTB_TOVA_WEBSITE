import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useSettings } from '../context/SettingsContext'
import './team-badges.css'

type Member = {
  id: string
  nameZh: string
  nameEn: string
  roleZh: string
  roleEn: string
}

// Replace the placeholder names and roles here when final team copy is available.
const team: Member[] = [
  { id: 'member-1', nameZh: '成员 01', nameEn: 'Member 01', roleZh: 'TOVA 小队', roleEn: 'Team TOVA' },
  { id: 'member-2', nameZh: '成员 02', nameEn: 'Member 02', roleZh: 'TOVA 小队', roleEn: 'Team TOVA' },
  { id: 'member-3', nameZh: '成员 03', nameEn: 'Member 03', roleZh: 'TOVA 小队', roleEn: 'Team TOVA' },
  { id: 'member-4', nameZh: '成员 04', nameEn: 'Member 04', roleZh: 'TOVA 小队', roleEn: 'Team TOVA' },
  { id: 'member-5', nameZh: '成员 05', nameEn: 'Member 05', roleZh: 'TOVA 小队', roleEn: 'Team TOVA' },
  { id: 'member-6', nameZh: '成员 06', nameEn: 'Member 06', roleZh: 'TOVA 小队', roleEn: 'Team TOVA' },
]

type SwingState = {
  angle: number
  velocity: number
  frame: number
  dragging: boolean
  pointerId: number
  startX: number
  startAngle: number
  lastX: number
  lastTime: number
  lastFrame: number
  moved: boolean
  suppressClick: boolean
}

function Badge({
  member,
  flipped,
  onFlip,
  reducedMotion,
}: {
  member: Member
  flipped: boolean
  onFlip: () => void
  reducedMotion: boolean
}) {
  const { language } = useSettings()
  const zh = language === 'zh'
  const swing = useRef<HTMLDivElement>(null)
  const state = useRef<SwingState>({
    angle: 0,
    velocity: 0,
    frame: 0,
    dragging: false,
    pointerId: -1,
    startX: 0,
    startAngle: 0,
    lastX: 0,
    lastTime: 0,
    lastFrame: 0,
    moved: false,
    suppressClick: false,
  })
  const base = `${import.meta.env.BASE_URL}media/team/${member.id}`

  const applyAngle = (angle: number) => {
    if (swing.current) swing.current.style.transform = `rotate(${angle}rad)`
  }

  const tick = (now: number) => {
    const current = state.current
    if (current.dragging || !swing.current) {
      current.frame = 0
      return
    }
    const dt = Math.min(Math.max((now - current.lastFrame) / 1000, 0), 0.032)
    current.lastFrame = now
    const acceleration = -5.4 * Math.sin(current.angle) - 0.9 * current.velocity
    current.velocity += acceleration * dt
    current.angle += current.velocity * dt
    if (Math.abs(current.angle) > 0.82) {
      current.angle = Math.sign(current.angle) * 0.82
      current.velocity = 0
    }
    if (Math.abs(current.angle) < 0.002 && Math.abs(current.velocity) < 0.012) {
      current.angle = 0
      current.velocity = 0
      current.frame = 0
      applyAngle(0)
      return
    }
    applyAngle(current.angle)
    current.frame = requestAnimationFrame(tick)
  }

  const startSwing = () => {
    const current = state.current
    if (reducedMotion) {
      current.angle = 0
      current.velocity = 0
      applyAngle(0)
      return
    }
    if (!current.frame) {
      current.lastFrame = performance.now()
      current.frame = requestAnimationFrame(tick)
    }
  }

  useEffect(() => {
    if (!reducedMotion) return
    const current = state.current
    cancelAnimationFrame(current.frame)
    current.frame = 0
    current.angle = 0
    current.velocity = 0
    applyAngle(0)
  }, [reducedMotion])

  useEffect(
    () => () => {
      cancelAnimationFrame(state.current.frame)
    },
    [],
  )

  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reducedMotion) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const current = state.current
    if (current.frame) cancelAnimationFrame(current.frame)
    current.frame = 0
    current.dragging = true
    current.pointerId = event.pointerId
    current.startX = event.clientX
    current.startAngle = current.angle
    current.lastX = event.clientX
    current.lastTime = performance.now()
    current.moved = false
    current.suppressClick = false
    current.velocity = 0
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = state.current
    if (!current.dragging || current.pointerId !== event.pointerId) return
    const dx = event.clientX - current.startX
    if (Math.abs(dx) > 5) current.moved = true
    const next = Math.max(-0.62, Math.min(0.62, current.startAngle + dx / 235))
    const now = performance.now()
    const dt = Math.max((now - current.lastTime) / 1000, 0.008)
    const instant = Math.max(-2.4, Math.min(2.4, (next - current.angle) / dt))
    current.velocity = current.velocity * 0.68 + instant * 0.32
    current.angle = next
    current.lastX = event.clientX
    current.lastTime = now
    applyAngle(next)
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
      current.velocity = Math.max(-2.2, Math.min(2.2, current.velocity))
      window.setTimeout(() => {
        current.suppressClick = false
      }, 0)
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
  }

  const name = zh ? member.nameZh : member.nameEn
  const role = zh ? member.roleZh : member.roleEn
  const label = zh
    ? `${name}，${role}。${flipped ? '已显示背面，点击翻回正面' : '点击翻转查看背面'}`
    : `${name}, ${role}. ${flipped ? 'Back shown. Activate to return to the front' : 'Activate to flip the badge'}`

  return (
    <div className={'team-badge' + (flipped ? ' is-flipped' : '')}>
      <div className="team-badge-swing" ref={swing}>
        <div className="team-badge-strap" aria-hidden="true">
          <span>TOVA</span>
        </div>
        <div className="team-badge-clip" aria-hidden="true" />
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
          onPointerCancel={release}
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
              <span className="team-badge-back-note">
                {zh
                  ? '把空间信息变成清晰、可控的提醒。'
                  : 'Making spatial information clear and controllable.'}
              </span>
            </span>
          </span>
        </button>
        <div className="team-badge-meta">
          <strong>{name}</strong>
          <span>{role}</span>
        </div>
      </div>
    </div>
  )
}

export default function TeamBadges() {
  const { language, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const [flipped, setFlipped] = useState<Record<string, boolean>>({})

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
              reducedMotion={reducedMotion}
            />
          ))}
        </div>
      </div>
      <p className="team-badges-hint" id="team-badges-hint">
        {zh ? '拖拽 · 摆动 · 翻转' : 'Drag · Swing · Flip'}
      </p>
    </div>
  )
}
