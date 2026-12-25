/** מרווחי החזרה בימים. תיבה 1 חוזרת אחרי יום, תיבה 4 אחרי 21 ימים. */
export const INTERVALS = [1, 3, 7, 21]

export interface Card {
  /** 0 = עדיין לא נזכרה, 1–4 = מספר התיבה */
  box: number
  due: string
  /** היום שבו סומנה לאחרונה, והתיבה שלפני הסימון, כדי שאפשר יהיה לתקן סימון */
  last: string
  from: number
  /** האם המילה הייתה אמורה לחזור באותו יום */
  scheduled: boolean
  prevDue: string
}

export interface DayProgress {
  sentence?: boolean
  quiz?: number
}

export type Theme = 'auto' | 'light' | 'dark'

export interface Progress {
  version: 1
  cards: Record<string, Card>
  days: Record<number, DayProgress>
  activity: string[]
  settings: { theme: Theme; rate: number }
}

export const RATES = [0.7, 0.85, 1]
export const QUIZ_SIZE = 5

export const emptyProgress = (): Progress => ({
  version: 1,
  cards: {},
  days: {},
  activity: [],
  settings: { theme: 'auto', rate: 1 },
})

export function toDateKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function addDays(key: string, amount: number): string {
  const date = new Date(`${key}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function rateCard(card: Card | undefined, known: boolean, today: string): Card {
  const sameDay = card?.last === today
  const from = card ? (sameDay ? card.from : card.box) : 0
  const scheduled = card ? (sameDay ? card.scheduled : card.due <= today) : true
  const prevDue = card ? (sameDay ? card.prevDue : card.due) : today
  const base = { last: today, from, scheduled, prevDue }

  if (!known) return { ...base, box: 0, due: addDays(today, 1) }
  // תרגול לפני הזמן לא מקדם תיבה
  if (!scheduled) return { ...base, box: from, due: prevDue }
  const box = Math.min(from + 1, INTERVALS.length)
  return { ...base, box, due: addDays(today, INTERVALS[box - 1]) }
}

export function withActivity(progress: Progress, today: string): Progress {
  if (progress.activity.includes(today)) return progress
  return { ...progress, activity: [...progress.activity, today].sort() }
}

export function rateWord(progress: Progress, id: string, known: boolean, today: string): Progress {
  const cards = { ...progress.cards, [id]: rateCard(progress.cards[id], known, today) }
  return withActivity({ ...progress, cards }, today)
}

export function markSentence(progress: Progress, day: number, today: string): Progress {
  const days = { ...progress.days, [day]: { ...progress.days[day], sentence: true } }
  return withActivity({ ...progress, days }, today)
}

export function finishQuiz(
  progress: Progress,
  day: number,
  score: number,
  missed: string[],
  today: string,
): Progress {
  const best = Math.max(score, progress.days[day]?.quiz ?? 0)
  const days = { ...progress.days, [day]: { ...progress.days[day], quiz: best } }
  const next = missed.reduce((p, id) => rateWord(p, id, false, today), { ...progress, days })
  return withActivity(next, today)
}

export function dueWords(progress: Progress, today: string): string[] {
  return Object.entries(progress.cards)
    .filter(([, card]) => card.due <= today)
    .sort(([a, x], [b, y]) => x.due.localeCompare(y.due) || a.localeCompare(b))
    .map(([id]) => id)
}

/** רצף ימים. היום עצמו לא שובר את הרצף כל עוד לא נגמר. */
export function streak(activity: string[], today: string): number {
  const seen = new Set(activity)
  let day = seen.has(today) ? today : addDays(today, -1)
  let count = 0
  while (seen.has(day)) {
    count++
    day = addDays(day, -1)
  }
  return count
}

export interface DayStatus {
  rated: number
  sentence: boolean
  quiz: number | null
  done: boolean
}

export function dayStatus(progress: Progress, day: { day: number; words: { id: string }[] }): DayStatus {
  const rated = day.words.filter((w) => progress.cards[w.id]).length
  const { sentence = false, quiz = null } = progress.days[day.day] ?? {}
  return { rated, sentence, quiz, done: rated === day.words.length && sentence && quiz !== null }
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isDateKey = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))

const isBox = (v: unknown): v is number =>
  Number.isInteger(v) && (v as number) >= 0 && (v as number) <= INTERVALS.length

/** קורא גיבוי או נתונים שמורים. שדות פגומים מושמטים, וקובץ שאינו גיבוי נדחה. */
export function parseProgress(text: string, isKnownWord: (id: string) => boolean): Progress | null {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(raw) || raw.version !== 1 || !isObject(raw.cards)) return null

  const result = emptyProgress()
  for (const [id, c] of Object.entries(raw.cards)) {
    if (!isKnownWord(id) || !isObject(c) || !isBox(c.box) || !isDateKey(c.due) || !isDateKey(c.last)) continue
    result.cards[id] = {
      box: c.box,
      due: c.due,
      last: c.last,
      from: isBox(c.from) ? c.from : c.box,
      scheduled: c.scheduled !== false,
      prevDue: isDateKey(c.prevDue) ? c.prevDue : c.due,
    }
  }
  if (isObject(raw.days)) {
    for (const [key, d] of Object.entries(raw.days)) {
      const day = Number(key)
      if (!Number.isInteger(day) || day < 1 || day > 30 || !isObject(d)) continue
      const entry: DayProgress = {}
      if (d.sentence === true) entry.sentence = true
      if (Number.isInteger(d.quiz) && (d.quiz as number) >= 0 && (d.quiz as number) <= QUIZ_SIZE) {
        entry.quiz = d.quiz as number
      }
      result.days[day] = entry
    }
  }
  if (Array.isArray(raw.activity)) result.activity = [...new Set(raw.activity.filter(isDateKey))].sort()
  if (isObject(raw.settings)) {
    const { theme, rate } = raw.settings
    if (theme === 'light' || theme === 'dark') result.settings.theme = theme
    if (RATES.includes(rate as number)) result.settings.rate = rate as number
  }
  return result
}
