import type { Word } from './course'
import { QUIZ_SIZE } from './progress'

export interface Question {
  word: Word
  options: Word[]
}

export function shuffle<T>(items: readonly T[], random = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** חמש שאלות. מילים שנשאלו בסיבוב הקודם נדחות לסוף, כך ששני סיבובים מכסים את כל היום. */
export function buildQuiz(words: Word[], previous: string[] = [], random = Math.random): Question[] {
  const mixed = shuffle(words, random)
  const ordered = [
    ...mixed.filter((w) => !previous.includes(w.id)),
    ...mixed.filter((w) => previous.includes(w.id)),
  ]
  return ordered.slice(0, QUIZ_SIZE).map((word) => ({
    word,
    options: shuffle([word, ...shuffle(words.filter((w) => w.id !== word.id), random).slice(0, 3)], random),
  }))
}
