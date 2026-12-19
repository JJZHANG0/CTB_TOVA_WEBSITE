import { useEffect, useState, useMemo, type ReactNode } from 'react'
import { SettingsContext, type FontSize, type Language, type SettingsValue } from './SettingsContext'

function saved(key: string) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Storage is optional in a private session. */
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => (saved('tova-language') === 'en' ? 'en' : 'zh'))
  const [manualReduced, setManualReduced] = useState<boolean | undefined>(() => {
    const value = saved('tova-reduced-motion')
    return value === null ? undefined : value === 'true'
  })
  const [systemReduced, setSystemReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [highContrast, setHighContrast] = useState(() => saved('tova-high-contrast') === 'true')
  const [fontSize, setFontSize] = useState<FontSize>(() => {
    const value = saved('tova-font-size')
    return value === 'large' || value === 'xlarge' ? value : 'normal'
  })

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSystemReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en'
    save('tova-language', language)
  }, [language])

  const reducedMotion = manualReduced ?? systemReduced
  useEffect(() => {
    document.documentElement.dataset.reducedMotion = String(reducedMotion)
    if (manualReduced !== undefined) save('tova-reduced-motion', String(manualReduced))
  }, [reducedMotion, manualReduced])

  useEffect(() => {
    document.documentElement.dataset.highContrast = String(highContrast)
    save('tova-high-contrast', String(highContrast))
  }, [highContrast])

  useEffect(() => {
    document.documentElement.dataset.fontSize = fontSize
    save('tova-font-size', fontSize)
  }, [fontSize])

  const value = useMemo<SettingsValue>(
    () => ({
      language,
      setLanguage,
      reducedMotion,
      toggleReducedMotion: () => setManualReduced(!reducedMotion),
      highContrast,
      toggleHighContrast: () => setHighContrast((current) => !current),
      fontSize,
      setFontSize,
      t: (copy) => copy[language],
    }),
    [language, reducedMotion, highContrast, fontSize],
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}
