export type PhoneView = 'home' | 'depth' | 'safety' | 'settings' | 'walking'

export const shots: Record<PhoneView, [string, string, string]> = {
  home: [
    'home',
    '空间助手，语音待命、开始感知与锁屏防误触',
    'Spatial assistant with voice standby, perception and touch protection',
  ],
  depth: [
    'depth',
    '深度相机，画面中心约 1.2 米，距离由彩色色标表示',
    'Depth camera with a colour scale and an example centre reading of about 1.2 metres',
  ],
  safety: [
    'guard',
    '锁屏防误触开启，仍在采集画面和播报环境变化',
    'Touch protection active while the camera and environmental alerts remain on',
  ],
  walking: [
    'walking',
    '首次使用时可选填年龄段、性别和身高，预览步长和门口的估计步数，也可以跳过',
    'Optional first-launch questions about age range, sex and height, with a step length and doorway example',
  ],
  settings: [
    'settings',
    '设置，包含语音、感知、步数估算及隐私选项',
    'Settings for voice, perception, step estimates and privacy',
  ],
}

const shotBase = (view: PhoneView) => `${import.meta.env.BASE_URL}media/app/${shots[view][0]}`

export const shotURL = (view: PhoneView, width = 720) => `${shotBase(view)}-${width}.webp`

export const shotSrcSet = (view: PhoneView) =>
  [360, 540, 720].map((width) => `${shotURL(view, width)} ${width}w`).join(', ')

export const phoneAlt = (view: PhoneView, language: string) =>
  language === 'zh'
    ? 'TOVA 应用截图。' + shots[view][1]
    : 'TOVA app screenshot in Chinese. ' + shots[view][2]
