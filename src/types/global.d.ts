export {}

declare global {
  interface Window {
    __SCENE_READY__: boolean
    __seek: (time: number) => void
    __TOVA_STATS__?: {
      points: number
      drawCalls: number
      triangles: number
      fps: number
    }
  }
}
