export type Localized = { zh: string; en: string }

export type SceneContent = {
  id: string
  number: string
  name: Localized
  englishName: string
  title: Localized
  description: Localized
  voice: Localized
  transcript: Localized
  status: Localized
}

export const scenes: SceneContent[] = [
  {
    id: 'station',
    number: '01',
    name: { zh: '车站大厅', en: 'Transit Hall' },
    englishName: 'Transit Hall',
    title: { zh: '有些变化，值得提前告诉你。', en: 'Some changes are worth knowing before you ask.' },
    description: {
      zh: '当行人逐渐靠近，TOVA 持续理解相对距离的变化，并在合适的时机提供提醒。',
      en: 'As someone approaches, TOVA tracks the changing relationship and finds a useful moment to speak.',
    },
    voice: { zh: '试听靠近提醒', en: 'Hear approach alert' },
    transcript: { zh: '前方有人靠近，请留意。', en: 'Someone is approaching ahead. Please be aware.' },
    status: { zh: '相对距离 · 持续更新', en: 'Relative distance · updating' },
  },
  {
    id: 'gallery',
    number: '02',
    name: { zh: '展馆入口', en: 'Architectural Space' },
    englishName: 'Architectural Space',
    title: { zh: '理解距离，从确认目标开始。', en: 'Understanding distance starts with the right target.' },
    description: {
      zh: '先确认门框的几何边界，再估计入口的水平直线距离，而不是把远端墙面误认为目标。',
      en: 'TOVA confirms the doorway geometry first, separating the entrance from the wall beyond it.',
    },
    voice: { zh: '试听距离描述', en: 'Hear distance description' },
    transcript: {
      zh: '前方的门口，水平直线距离约 2.6 米。暂按每步 65 厘米估算，约 4 步。',
      en: 'The doorway ahead is about 2.6 metres away in a straight horizontal line. At 65 centimetres per step, that is about 4 steps.',
    },
    status: { zh: '2.6 m · 约 4 步', en: '2.6 m · about 4 steps' },
  },
  {
    id: 'cafe',
    number: '03',
    name: { zh: '窗边咖啡桌', en: 'Everyday Objects' },
    englishName: 'Everyday Objects',
    title: { zh: '一句话，找到你关注的物品。', en: 'Find what matters with a simple request.' },
    description: {
      zh: '从桌面环境中辨认杯沿、杯身与把手，用相对方位回应“我的杯子在哪里”。',
      en: 'TOVA distinguishes the rim, body and handle, then responds with a useful relative direction.',
    },
    voice: { zh: '试听寻物回应', en: 'Hear object response' },
    transcript: { zh: '右边可能有杯子。', en: 'There may be a cup on your right.' },
    status: { zh: '杯子 · 右侧候选目标', en: 'Cup · candidate on the right' },
  },
  {
    id: 'bus',
    number: '04',
    name: { zh: '街边站台', en: 'Urban Environment' },
    englishName: 'Urban Environment',
    title: { zh: '让周围的信息，更容易获取。', en: 'Make the information around you easier to reach.' },
    description: {
      zh: '在街道、站棚与建筑轮廓之间，识别具有公共信息价值的公交站牌。',
      en: 'Among the street, shelter and buildings, TOVA picks out the public bus stop sign.',
    },
    voice: { zh: '试听标识提示', en: 'Hear sign description' },
    transcript: { zh: '画面里有公交站牌。', en: 'There is a bus stop sign in view.' },
    status: { zh: '公交站牌 · 轮廓已确认', en: 'Bus stop sign · outline confirmed' },
  },
]

export const navItems = [
  { to: '/', label: { zh: '首页', en: 'Home' } },
  { to: '/features', label: { zh: '核心功能', en: 'Features' } },
  { to: '/about', label: { zh: '关于我们', en: 'About' } },
  { to: '/download', label: { zh: '获取体验', en: 'Download' } },
]

export const helloTranscript: Localized = { zh: '诶，我在。', en: 'Yes, I’m here.' }
export const uncertainTranscript: Localized = {
  zh: '还没可靠测到门口的距离。请把镜头对准整扇门和两侧门框。',
  en: 'I can’t confirm the distance yet. Aim the camera at the whole doorway, including both sides of the frame.',
}
