import { useCallback, useEffect, useRef, useState } from 'react'
import { scenes, helloTranscript, uncertainTranscript } from '../data/content'

export type SpeechState = 'idle' | 'playing' | 'paused' | 'unavailable'
const recordings = new Map<string, string>(scenes.map((s) => [s.transcript.zh, s.id]))
recordings.set(helloTranscript.zh, 'hello')
recordings.set(uncertainTranscript.zh, 'gallery-uncertain')
let current: (() => void) | null = null

export function useSpeech(text: string, language: 'zh' | 'en', file?: string) {
  const [state, setState] = useState<SpeechState>('idle')
  const audio = useRef<HTMLAudioElement | null>(null)
  const speech = useRef<SpeechSynthesisUtterance | null>(null)
  const stop = useCallback(function endPlayback() {
    if (current === endPlayback) current = null
    if (audio.current) {
      const media = audio.current
      media.onended = media.onerror = null
      media.pause()
      audio.current = null
    }
    if (speech.current) {
      speech.current.onend = speech.current.onerror = null
      speech.current = null
      window.speechSynthesis.cancel()
    }
    setState('idle')
  }, [])
  const replay = useCallback(() => {
    current?.()
    current = stop
    const recording = file ?? (language === 'zh' ? recordings.get(text) : undefined)
    const failed = () => {
      stop()
      setState('unavailable')
    }
    if (recording) {
      const player = new Audio(`${import.meta.env.BASE_URL}media/voice/${recording}.mp3`)
      audio.current = player
      player.onended = stop
      player.onerror = failed
      setState('playing')
      player.play().catch((error) => {
        if (audio.current === player && error?.name !== 'AbortError') failed()
      })
    } else if ('speechSynthesis' in window) {
      const line = new SpeechSynthesisUtterance(text)
      line.lang = language === 'zh' ? 'zh-CN' : 'en-US'
      line.rate = 0.95
      line.onend = stop
      line.onerror = failed
      speech.current = line
      setState('playing')
      window.speechSynthesis.resume()
      window.speechSynthesis.speak(line)
    } else failed()
  }, [file, language, text, stop])
  const play = useCallback(() => {
    if (state !== 'paused' || current !== stop) return replay()
    if (audio.current) {
      const player = audio.current
      player.play().catch((error) => {
        if (audio.current === player && error?.name !== 'AbortError') {
          stop()
          setState('unavailable')
        }
      })
    } else if (speech.current) window.speechSynthesis.resume()
    setState('playing')
  }, [state, stop, replay])
  const pause = useCallback(() => {
    if (current !== stop || state !== 'playing') return
    if (audio.current) audio.current.pause()
    else if (speech.current) window.speechSynthesis.pause()
    setState('paused')
  }, [state, stop])
  useEffect(() => {
    const hide = () => {
      if (document.hidden && current === stop) stop()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      document.removeEventListener('visibilitychange', hide)
      stop()
    }
  }, [file, language, text, stop])
  return { state, play, pause, replay, stop, audio }
}
