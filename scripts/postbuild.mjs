import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const dist = resolve('dist')
const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
const routes = {
  features: ['核心功能', '通过交互展厅、门框测距、运动对比和六段应用内原声，了解 TOVA 如何感知和描述空间。'],
  about: ['关于我们', '了解 TOVA 小队的访谈起点、空间智能研究、研发历程与辅助感知的能力边界。'],
  download: ['获取体验', '查看 TOVA 的 iOS 原型界面、设备要求、快速开始和使用安全说明。'],
}
for (const [route, [title, description]] of Object.entries(routes)) {
  mkdirSync(resolve(dist, route), { recursive: true })
  const tagged = html
    .replace(/<title>.*?<\/title>/, '<title>TOVA｜' + title + '</title>')
    .replace(/<meta\s+name="description"[^>]+>/, '<meta name="description" content="' + description + '" />')
  writeFileSync(resolve(dist, route, 'index.html'), tagged)
}
writeFileSync(
  resolve(dist, '404.html'),
  html.replace('<title>', '<meta name="robots" content="noindex"><title>'),
)
