import { Link } from 'react-router'
import { useSettings } from '../context/SettingsContext'

export default function Logo({ light = false }: { light?: boolean }) {
  const { language } = useSettings()
  return (
    <Link to="/" className="brand" aria-label={language === 'zh' ? 'TOVA 首页' : 'TOVA home'}>
      <img
        src={`${import.meta.env.BASE_URL}media/brand/${light ? 'tova-white' : 'tova'}.svg`}
        width="114"
        height="25"
        alt="TOVA"
      />
    </Link>
  )
}
