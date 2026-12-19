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

const FLIP_MS = 720
const AUTO_SWING_VELOCITY = 2.24
const MAX_ANGLE = 1.02
const MAX_STRETCH = 64
const MIN_STRETCH = -14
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
  const drop = useRef<HTMLDivElement>(null)
  const autoSwingTimer = useRef<number | undefined>(undefined)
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
  })
  const base = `${import.meta.env.BASE_URL}media/team/${member.id}`

  const clearAutoSwing = () => {
    if (autoSwingTimer.current === undefined) return
    window.clearTimeout(autoSwingTimer.current)
    autoSwingTimer.current = undefined
  }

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

    const tensionStretch = Math.min(22, current.velocity * current.velocity * 3.2)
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
    const targetTilt = clamp(-current.velocity * 0.085, -0.26, 0.26)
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
      current.velocity * current.velocity * 3.2 < 0.05
    if (settled) {
      current.angle = 0
      current.velocity = 0
      current.stretch = 0
      current.stretchVelocity = 0
      current.tilt = 0
      current.tiltVelocity = 0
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
      applyPose()
      return
    }
    if (!current.frame) {
      current.lastFrame = performance.now()
      current.frame = requestAnimationFrame(tick)
    }
  }

  useEffect(() => {
    if (!reducedMotion) return
    clearAutoSwing()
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
    applyPose()
  }, [reducedMotion])

  useEffect(
    () => () => {
      cancelAnimationFrame(state.current.frame)
      if (autoSwingTimer.current !== undefined) {
        window.clearTimeout(autoSwingTimer.current)
      }
    },
    [],
  )

  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (reducedMotion) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const rig = swing.current
    const stage = rig?.parentElement
    if (!rig || !stage) return
    clearAutoSwing()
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

  const click = () => {
    const current = state.current
    if (current.suppressClick) {
      current.suppressClick = false
      return
    }
    onFlip()
    clearAutoSwing()
    if (reducedMotion) return

    // Wait for the 3D flip to settle, then give the badge a decaying pendulum swing.
    const direction = flipped ? -1 : 1
    autoSwingTimer.current = window.setTimeout(() => {
      autoSwingTimer.current = undefined
      const latest = state.current
      if (latest.dragging) return
      latest.velocity = direction * AUTO_SWING_VELOCITY
      latest.stretchVelocity = 22
      startSwing()
    }, FLIP_MS)
  }

  const name = zh ? member.nameZh : member.nameEn
  const role = zh ? member.roleZh : member.roleEn
  const label = zh
    ? `${name}，${role}。${flipped ? '已显示背面，点击翻回正面' : '点击翻转查看背面'}`
    : `${name}, ${role}. ${flipped ? 'Back shown. Activate to return to the front' : 'Activate to flip the badge'}`

  return (
    <div className={'team-badge' + (flipped ? ' is-flipped' : '')}>
      <div className="team-badge-stage">
        <div className="team-badge-swing" ref={swing}>
          <div className="team-badge-rig">
            <div className="team-badge-ribbon" aria-hidden="true">
              <span className="team-badge-strap">
                <span>TOVA</span>
              </span>
              <span className="team-badge-strap team-badge-strap-back">
                <span>TOVA</span>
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
        {zh ? '拖拽 · 拉伸 · 翻转' : 'Drag · Stretch · Flip'}
      </p>
    </div>
  )
}
