import { useSyncExternalStore } from 'react'

/** done = הושמע עד הסוף, stopped = נעצר בידי המשתמש, failed = אין דרך להשמיע */
export type PlayResult = 'done' | 'stopped' | 'failed'

export interface Clip {
  id: string
  text: string
}

/** מהירות הכפתור "לאט". איטית יותר מכל מהירות שאפשר לבחור בהגדרות */
export const SLOW_RATE = 0.65

interface State {
  playing: string | null
  slow: boolean
  failed: boolean
  /** כמה קובצי MP3 זמינים. אפס אומר שמשתמשים בקול של הדפדפן */
  ids: string[]
}

let state: State = { playing: null, slow: false, failed: false, ids: [] }
let version = ''
let available = new Set<string>()
const listeners = new Set<() => void>()

function setState(patch: Partial<State>) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export function usePlayer(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )
}

export const clipUrl = (id: string) => `./audio/${id}.mp3?v=${version}`

export async function loadAudioIndex() {
  try {
    const response = await fetch('./audio/index.json')
    const index: { version: string; ids: string[] } = await response.json()
    version = index.version
    available = new Set(index.ids)
    setState({ ids: index.ids })
  } catch {
    // בלי הרשימה פשוט משתמשים בקול של הדפדפן
  }
}

// נגן אחד לכל האפליקציה: iOS מאפשר השמעות המשך רק בנגן שהופעל בנגיעה
const element = new Audio()
element.preload = 'auto'

const synth: SpeechSynthesis | undefined = window.speechSynthesis
synth?.getVoices()

let finishCurrent: ((result: PlayResult) => void) | null = null

export function stop() {
  finishCurrent?.('stopped')
}

export function play(clip: Clip, rate: number): Promise<PlayResult> {
  stop()
  return new Promise((resolve) => {
    let release = () => {}
    const finish = (result: PlayResult) => {
      if (finishCurrent !== finish) return
      finishCurrent = null
      release()
      setState({ playing: null, failed: result === 'failed' })
      resolve(result)
    }
    finishCurrent = finish
    setState({ playing: clip.id, slow: rate === SLOW_RATE, failed: false })

    const speak = () => {
      release()
      release = playSpeech(clip.text, rate, finish)
    }
    if (available.has(clip.id)) release = playFile(clip.id, rate, finish, speak)
    else speak()
  })
}

function playFile(id: string, rate: number, finish: (r: PlayResult) => void, fallback: () => void) {
  let active = true
  const fail = () => {
    if (active) fallback()
  }
  element.onended = () => finish('done')
  element.onerror = fail
  element.src = clipUrl(id)
  element.preservesPitch = true
  element.defaultPlaybackRate = rate
  element.playbackRate = rate
  element.play().catch(fail)
  return () => {
    active = false
    element.onended = null
    element.onerror = null
    element.pause()
  }
}

function playSpeech(text: string, rate: number, finish: (r: PlayResult) => void) {
  if (!synth) {
    queueMicrotask(() => finish('failed'))
    return () => {}
  }
  const utterance = new SpeechSynthesisUtterance(text)
  const voice = pickVoice(synth.getVoices())
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? 'en-US'
  utterance.rate = rate
  utterance.onend = () => finish('done')
  utterance.onerror = () => finish('failed')
  synth.speak(utterance)
  // יש דפדפנים בלי קולות שלא מדווחים על סיום או על שגיאה
  const timeout = window.setTimeout(() => finish('failed'), 5000 + (text.length * 120) / rate)
  return () => {
    clearTimeout(timeout)
    utterance.onend = null
    utterance.onerror = null
    synth.cancel()
  }
}

function pickVoice(voices: SpeechSynthesisVoice[]) {
  const american = voices.filter((v) => v.lang.replace('_', '-') === 'en-US')
  return (
    american.find((v) => /natural|premium|enhanced|google|samantha/i.test(v.name)) ??
    american.find((v) => v.default) ??
    american[0] ??
    voices.find((v) => v.lang.startsWith('en'))
  )
}
