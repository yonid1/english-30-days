import data from '../data/course.json'

export type Pos = 'n' | 'v' | 'adj' | 'adv' | 'prep' | 'phr'

export interface Word {
  id: string
  en: string
  he: string
  pos: Pos
  tip: string
  example: string
  exampleHe: string
  /** מה להקריא, כשהמילה לבדה נקראת בכמה דרכים (live, close) */
  say: string
}

export interface Sentence {
  id: string
  en: string
  he: string
  tip: string
  grammar?: string
}

export interface Day {
  day: number
  titleHe: string
  titleEn: string
  sentence: Sentence
  words: Word[]
}

export const POS_LABEL: Record<Pos, string> = {
  n: 'שם עצם',
  v: 'פועל',
  adj: 'שם תואר',
  adv: 'תואר הפועל',
  prep: 'מילת יחס',
  phr: 'ביטוי',
}

const two = (n: number) => String(n).padStart(2, '0')

// המזהים הם גם שמות קובצי השמע. scripts/generate_audio.py יוצר את אותם שמות.
export const days: Day[] = data.days.map((d) => ({
  ...d,
  sentence: { ...d.sentence, id: `d${two(d.day)}-s` },
  words: d.words.map((w, i) => ({
    ...w,
    pos: w.pos as Pos,
    say: 'say' in w && w.say ? w.say : w.en,
    id: `d${two(d.day)}-w${two(i + 1)}`,
  })),
}))

export const starters: Sentence[] = data.starters.map((s, i) => ({ ...s, id: `starter-${i + 1}` }))

export const wordsById = new Map(days.flatMap((d) => d.words).map((w) => [w.id, w]))

export const exampleId = (word: Word) => `${word.id}-ex`
