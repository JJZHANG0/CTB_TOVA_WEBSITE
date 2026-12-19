import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useSettings } from '../context/SettingsContext'

export default function ScrollProgress() {
  const { pathname } = useLocation()
  const { language } = useSettings()
  const bar = useRef<HTMLElement>(null)
  const [chapter, setChapter] = useState('')
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const root = document.documentElement
      const max = root.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`
      setVisible(progress > 0.015)

      const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-chapter-zh]'))
      const line = window.innerHeight * 0.38
      let active = nodes[0]
      for (const node of nodes) {
        if (node.getBoundingClientRect().top <= line) active = node
        else break
      }
      const label = active
        ? (language === 'zh' ? active.dataset.chapterZh : active.dataset.chapterEn) || ''
        : ''
      setChapter(label)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    const main = document.getElementById('main-content')
    const observer = new MutationObserver(schedule)
    if (main) {
      observer.observe(main, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['data-chapter-zh', 'data-chapter-en'],
      })
    }
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      observer.disconnect()
    }
  }, [pathname, language])

  return (
    <>
      <div className="scroll-progress" aria-hidden="true">
        <i ref={bar} />
      </div>
      <div className={'chapter-indicator' + (visible && chapter ? ' is-visible' : '')} aria-hidden="true">
        {chapter}
      </div>
    </>
  )
}
