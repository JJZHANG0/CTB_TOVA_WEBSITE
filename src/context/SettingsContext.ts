import { createContext, useContext } from 'react'
import type { Localized } from '../data/content'

export type Language = 'zh' | 'en'
export type FontSize = 'normal' | 'large' | 'xlarge'
export type SettingsValue = {
  language: Language
  setLanguage: (language: Language) => void
  reducedMotion: boolean
  toggleReducedMotion: () => void
  highContrast: boolean
  toggleHighContrast: () => void
  fontSize: FontSize
  setFontSize: (size: FontSize) => void
  t: (copy: Localized) => string
}

export const SettingsContext = createContext<SettingsValue | null>(null)

export function useSettings() {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings must be used inside SettingsProvider')
  return value
}
