import { Link } from 'react-router'
import { useSettings } from '../context/SettingsContext'

export default function Logo({ light = false }: { light?: boolean }) {
  const { language } = useSettings()
  return (
    <Link to="/" className="brand" aria-label={language === 'zh' ? 'TOVA 首页' : 'TOVA home'}>
      <img
        src={light ? '/media/brand/tova-white.png' : '/media/brand/tova-navy.png'}
        width="114"
        height="25"
        alt="TOVA"
      />
    </Link>
  )
}
