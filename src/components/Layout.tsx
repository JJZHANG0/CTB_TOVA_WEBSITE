import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { Accessibility, ArrowUp, Check, ChevronDown, Globe2, Menu, X } from 'lucide-react'
import Logo from './Logo'
import ScrollProgress from './ScrollProgress'
import { navItems } from '../data/content'
import { useSettings, type FontSize } from '../context/SettingsContext'

const fontOptions: { value: FontSize; zh: string; en: string }[] = [
  { value: 'normal', zh: '标准', en: 'Default' },
  { value: 'large', zh: '大', en: 'Large' },
  { value: 'xlarge', zh: '特大', en: 'XL' },
]

function Header({ path }: { path: string }) {
  const {
    language,
    setLanguage,
    reducedMotion,
    toggleReducedMotion,
    highContrast,
    toggleHighContrast,
    fontSize,
    setFontSize,
    t,
  } = useSettings()
  const [scrolled, setScrolled] = useState(window.scrollY > 24)
  const [panel, setPanel] = useState<'menu' | 'settings' | 'language' | null>(null)
  const header = useRef<HTMLElement>(null)
  const zh = language === 'zh'
  const dark = path === '/' || path === '/download'
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24)
    const dismiss = (e: Event) => {
      if (!header.current?.contains(e.target as Node)) setPanel(null)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        header.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus()
        setPanel(null)
      }
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('scroll', update)
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [])
  const links = navItems.map((item) => (
    <NavLink
      key={item.to}
      to={item.to}
      aria-current={path === item.to ? 'page' : undefined}
      className={path === item.to ? 'selected' : ''}
      onClick={() => setPanel(null)}
    >
      {t(item.label)}
    </NavLink>
  ))
  return (
    <header
      ref={header}
      className={'site-header' + (dark ? ' on-navy' : '') + (scrolled || panel === 'menu' ? ' is-solid' : '')}
    >
      <div className="container header-in">
        <Logo light={dark} />
        <nav className="wide-menu" aria-label={zh ? '主导航' : 'Main'}>
          {links}
        </nav>
        <div className="tools">
          <div className="tool">
            <button
              className="tool-action"
              type="button"
              aria-expanded={panel === 'language'}
              aria-label={zh ? '中文，选择语言' : 'EN, select language'}
              onClick={() => setPanel(panel === 'language' ? null : 'language')}
            >
              <Globe2 size={18} />
              <span>{zh ? '中文' : 'EN'}</span>
              <ChevronDown size={14} />
            </button>
            {panel === 'language' && (
              <div className="popover lang">
                {(['zh', 'en'] as const).map((l, i) => (
                  <button
                    key={l}
                    lang={l}
                    aria-pressed={language === l}
                    onClick={() => {
                      setLanguage(l)
                      setPanel(null)
                      header.current?.querySelector<HTMLButtonElement>('.tool-action')?.focus()
                    }}
                  >
                    {['简体中文', 'English'][i]}
                    {language === l && <Check size={17} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <i />
          <div className="tool">
            <button
              className="tool-action access"
              aria-label={zh ? '无障碍设置' : 'Accessibility settings'}
              title={zh ? '无障碍设置' : 'Accessibility settings'}
              type="button"
              aria-expanded={panel === 'settings'}
              onClick={() => setPanel(panel === 'settings' ? null : 'settings')}
            >
              <Accessibility size={21} />
            </button>
            {panel === 'settings' && (
              <div className="popover prefs">
                <button
                  type="button"
                  role="switch"
                  aria-checked={reducedMotion}
                  onClick={toggleReducedMotion}
                >
                  {zh ? '减少动态效果' : 'Reduce motion'}
                  <span className="setting-switch" />
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={highContrast}
                  onClick={toggleHighContrast}
                >
                  {zh ? '高对比度' : 'High contrast'}
                  <span className="setting-switch" />
                </button>
                <div className="pref-group">
                  <span id="font-size-label">{zh ? '字体大小' : 'Text size'}</span>
                  <div className="size-options" role="group" aria-labelledby="font-size-label">
                    {fontOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={fontSize === option.value}
                        onClick={() => setFontSize(option.value)}
                      >
                        {zh ? option.zh : option.en}
                      </button>
                    ))}
                  </div>
                </div>
                {path === '/' && (
                  <a href="#spatial-text-version" onClick={() => setPanel(null)}>
                    {zh ? '跳过三维体验，阅读文字版' : 'Skip 3D and read transcripts'}
                  </a>
                )}
                <Link to="/download#accessibility" onClick={() => setPanel(null)}>
                  {zh ? '无障碍说明' : 'Accessibility guide'}
                </Link>
              </div>
            )}
          </div>
          <button
            type="button"
            className="tool-action hamburger"
            onClick={() => setPanel(panel === 'menu' ? null : 'menu')}
            aria-label={zh ? '主菜单' : 'Main menu'}
            aria-expanded={panel === 'menu'}
          >
            {panel === 'menu' ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {panel === 'menu' && (
        <nav className="small-menu container" aria-label={zh ? '主导航' : 'Main'}>
          {links}
        </nav>
      )}
    </header>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const { language, t, reducedMotion } = useSettings()
  const zh = language === 'zh'
  const { pathname, hash, key } = useLocation()
  const path = pathname.replace(/(\/index\.html|\/)$/, '') || '/'
  useEffect(() => {
    const item = navItems.find((i) => i.to === path)
    document.title =
      'TOVA ｜ ' +
      (path === '/' ? (zh ? '听见身边的变化。' : 'Hear the world around you.') : item ? t(item.label) : '404')
  }, [path, t, zh])
  useLayoutEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (key !== 'default') document.getElementById('main-content')?.focus({ preventScroll: true })
      return
    }
    const locate = () => {
      const el = document.getElementById(hash.slice(1))
      if (!el) return false
      el.scrollIntoView({ block: 'start', behavior: 'instant' })
      if (!el.hasAttribute('tabindex')) el.tabIndex = -1
      el.focus({ preventScroll: true })
      return true
    }
    if (locate()) return
    const wait = new MutationObserver(() => {
      if (locate()) wait.disconnect()
    })
    wait.observe(document.getElementById('main-content')!, { childList: true, subtree: true })
    return () => wait.disconnect()
  }, [key, hash])
  return (
    <>
      <a className="skip-link" href="#main-content">
        {zh ? '跳到主要内容' : 'Skip to content'}
      </a>
      <ScrollProgress />
      <Header key={key} path={path} />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer section-dark">
        <div className="container">
          <div className="footer-main">
            <div className="foot-logo">
              <Logo light />
              <p>
                {zh
                  ? '面向视障人士的 AI 空间智能感知与环境理解系统'
                  : 'Multimodal spatial intelligence for people with visual impairments'}
              </p>
            </div>
            <div>
              <h2>{zh ? '探索 TOVA' : 'Explore TOVA'}</h2>
              {navItems.slice(1).map((item) => (
                <Link key={item.to} to={item.to}>
                  {t(item.label)}
                </Link>
              ))}
            </div>
            <div>
              <h2>{zh ? '使用须知' : 'Using TOVA'}</h2>
              <Link to="/about#responsible">{zh ? '隐私与数据' : 'Privacy & data'}</Link>
              <Link to="/download#accessibility">{zh ? '无障碍说明' : 'Accessibility'}</Link>
              <Link to="/download#safety">{zh ? '使用安全说明' : 'Safety'}</Link>
            </div>
            <button
              aria-label={zh ? '返回顶部' : 'Back to top'}
              className="round"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
                document.querySelector<HTMLAnchorElement>('.brand')?.focus({ preventScroll: true })
              }}
            >
              <ArrowUp size={19} />
            </button>
          </div>
          <div className="footnote">
            <span>© 2026 TOVA</span>
            <span>
              {zh
                ? 'TOVA 仍处于原型测试阶段，不能替代盲杖、导盲犬或使用者的安全判断。'
                : 'TOVA is a prototype. Keep using your mobility aids and your own judgment.'}
            </span>
          </div>
        </div>
      </footer>
    </>
  )
}
