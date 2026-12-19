import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
const base = (process.env.VITE_BASE_PATH || '').replace(/\/+$/, '') + '/'
const inject = (source, links) => (links ? source.replace('</head>', links + '\n  </head>') : source)
const homePreload = [
  `<link rel="preload" as="image" type="image/avif" media="(max-width: 760px)" imagesrcset="${base}media/scenes/station-mobile.avif" fetchpriority="high" />`,
  `<link rel="preload" as="image" type="image/avif" media="(min-width: 761px)" imagesrcset="${base}media/scenes/station-desktop.avif" fetchpriority="high" />`,
].join('\n    ')
const downloadPreload = `<link rel="preload" as="image" imagesrcset="${base}media/app/home-360.webp 360w, ${base}media/app/home-540.webp 540w, ${base}media/app/home-720.webp 720w" imagesizes="(max-width: 760px) 190px, 360px" fetchpriority="high" />`

const routes = {
  features: ['核心功能', '通过交互展厅、门框测距、运动对比和六段应用内原声，了解 TOVA 如何感知和描述空间。', ''],
  about: ['关于我们', '了解 TOVA 小队的访谈起点、空间智能研究、研发历程与辅助感知的能力边界。', ''],
  download: ['获取体验', '查看 TOVA 的 iOS 原型界面、设备要求、快速开始和使用安全说明。', downloadPreload],
}
for (const [route, [title, description, preload]] of Object.entries(routes)) {
  mkdirSync(resolve(dist, route), { recursive: true })
  const tagged = inject(
    html
      .replace(/<title>.*?<\/title>/, '<title>TOVA｜' + title + '</title>')
      .replace(
        /<meta\s+name="description"[^>]+>/,
        '<meta name="description" content="' + description + '" />',
      ),
    preload,
  )
  writeFileSync(resolve(dist, route, 'index.html'), tagged)
}
writeFileSync(resolve(dist, 'index.html'), inject(html, homePreload))
writeFileSync(
  resolve(dist, '404.html'),
  inject(html, '').replace('<title>', '<meta name="robots" content="noindex"><title>'),
)
