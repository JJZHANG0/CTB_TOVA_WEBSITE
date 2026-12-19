import { useSettings } from '../context/SettingsContext'
import { phoneAlt, shotSrcSet, shotURL, type PhoneView } from './phoneShots'
import './phone.css'

type PhonePosterProps = { view: PhoneView; className?: string; priority?: boolean }

export default function PhonePoster({ view, className = '', priority = false }: PhonePosterProps) {
  const { language } = useSettings()
  return (
    <div className={`phone-canvas ${className}`} role="img" aria-label={phoneAlt(view, language)}>
      <div className="device-poster" aria-hidden="true">
        <img
          src={shotURL(view)}
          srcSet={shotSrcSet(view)}
          sizes="(max-width: 760px) 190px, 360px"
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
        />
      </div>
    </div>
  )
}
