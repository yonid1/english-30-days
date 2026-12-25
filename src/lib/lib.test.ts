import { describe, expect, it } from 'vitest'
import { days, wordsById } from './course'
import {
  addDays,
  dayStatus,
  dueWords,
  emptyProgress,
  finishQuiz,
  markSentence,
  parseProgress,
  rateCard,
  rateWord,
  streak,
  toDateKey,
  type Card,
} from './progress'
import { buildQuiz } from './quiz'
import { parseRoute } from './route'

const known = (id: string) => wordsById.has(id)

describe('course content', () => {
  it('has 30 days of 10 words, 300 of them unique', () => {
    expect(days.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    expect(days.every((d) => d.words.length === 10)).toBe(true)
    expect(new Set(days.flatMap((d) => d.words.map((w) => w.en.toLowerCase()))).size).toBe(300)
    expect(new Set(days.map((d) => d.sentence.en)).size).toBe(30)
  })

  it('has every field filled, in the right language', () => {
    const hebrew = /[א-ת]/
    for (const d of days) {
      expect(d.sentence.en).not.toMatch(hebrew)
      for (const text of [d.titleHe, d.sentence.he, d.sentence.tip, d.sentence.grammar]) expect(text).toMatch(hebrew)
      for (const w of d.words) {
        for (const text of [w.en, w.example, w.say]) {
          expect(text).toMatch(/[a-z]/i)
          expect(text).not.toMatch(hebrew)
        }
        for (const text of [w.he, w.tip, w.exampleHe]) expect(text, w.en).toMatch(hebrew)
      }
    }
  })

  it('never offers two identical translations within a day', () => {
    for (const d of days) expect(new Set(d.words.map((w) => w.he)).size).toBe(10)
  })
})

describe('spaced repetition', () => {
  it('spaces a known word 1, 3, 7, 21 and then every 21 days', () => {
    let today = '2027-01-01'
    let card: Card | undefined
    const gaps = []
    for (let i = 0; i < 5; i++) {
      card = rateCard(card, true, today)
      gaps.push((Date.parse(card.due) - Date.parse(today)) / 86_400_000)
      today = card.due
    }
    expect(gaps).toEqual([1, 3, 7, 21, 21])
  })

  it('returns a forgotten word tomorrow, from the start', () => {
    const card: Card = { box: 3, due: '2027-01-10', last: '2027-01-03', from: 2, scheduled: true, prevDue: '2027-01-03' }
    const missed = rateCard(card, false, '2027-01-10')
    expect(missed).toMatchObject({ box: 0, due: '2027-01-11' })
    expect(rateCard(missed, true, '2027-01-11')).toMatchObject({ box: 1, due: '2027-01-12' })
  })

  it('does not climb when a word is marked repeatedly on one day, and allows a correction', () => {
    const once = rateCard(undefined, true, '2027-01-01')
    expect(rateCard(once, true, '2027-01-01')).toEqual(once)
    const wrong = rateCard(once, false, '2027-01-01')
    expect(rateCard(wrong, true, '2027-01-01')).toEqual(once)
  })

  it('keeps the schedule when a word is practised early', () => {
    const card: Card = { box: 3, due: '2027-01-10', last: '2027-01-03', from: 2, scheduled: true, prevDue: '2027-01-03' }
    const early = rateCard(card, true, '2027-01-05')
    expect(early).toMatchObject({ box: 3, due: '2027-01-10' })
    expect(rateCard(early, true, '2027-01-05')).toEqual(early)
  })

  it('lists due words, oldest first', () => {
    let p = rateWord(emptyProgress(), 'd01-w02', true, '2027-01-02')
    p = rateWord(p, 'd01-w01', true, '2027-01-01')
    expect(dueWords(p, '2027-01-01')).toEqual([])
    expect(dueWords(p, '2027-01-03')).toEqual(['d01-w01', 'd01-w02'])
  })
})

describe('dates and streak', () => {
  it('uses the local date and crosses months', () => {
    expect(toDateKey(new Date(2027, 0, 5, 0, 30))).toBe('2027-01-05')
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
  })

  it('keeps the streak until the day is over', () => {
    const activity = ['2027-01-01', '2027-01-03', '2027-01-04']
    expect(streak(activity, '2027-01-04')).toBe(2)
    expect(streak(activity, '2027-01-05')).toBe(2)
    expect(streak(activity, '2027-01-06')).toBe(0)
  })
})

describe('day progress', () => {
  it('is done after all words, the sentence and a quiz', () => {
    let p = emptyProgress()
    for (const w of days[0].words) p = rateWord(p, w.id, true, '2027-01-01')
    p = markSentence(p, 1, '2027-01-01')
    expect(dayStatus(p, days[0]).done).toBe(false)
    p = finishQuiz(p, 1, 4, ['d01-w03'], '2027-01-01')
    expect(dayStatus(p, days[0])).toMatchObject({ done: true, quiz: 4 })
    expect(p.cards['d01-w03'].box).toBe(0)
    expect(finishQuiz(p, 1, 2, [], '2027-01-01').days[1].quiz).toBe(4)
  })
})

describe('backup', () => {
  it('survives a round trip', () => {
    let p = rateWord(emptyProgress(), 'd01-w01', true, '2027-01-01')
    p = markSentence(p, 1, '2027-01-01')
    expect(parseProgress(JSON.stringify(p), known)).toEqual(p)
  })

  it('rejects other files and drops broken entries', () => {
    expect(parseProgress('not json', known)).toBeNull()
    expect(parseProgress('{"name":"x"}', known)).toBeNull()
    const text = JSON.stringify({
      version: 1,
      cards: { 'd01-w01': { box: 9, due: 'x', last: 1 }, nope: { box: 1, due: '2027-01-01', last: '2027-01-01' } },
      days: { 99: { sentence: true }, 2: { quiz: 50 } },
      activity: ['2027-01-01', 5, 'abc'],
      settings: { theme: 'pink', rate: 9 },
    })
    expect(parseProgress(text, known)).toEqual({ ...emptyProgress(), days: { 2: {} }, activity: ['2027-01-01'] })
  })
})

describe('quiz', () => {
  it('asks five words with four different options, and covers the day in two rounds', () => {
    const first = buildQuiz(days[4].words)
    const second = buildQuiz(days[4].words, first.map((q) => q.word.id))
    expect(new Set([...first, ...second].map((q) => q.word.id)).size).toBe(10)
    for (const q of first) {
      expect(new Set(q.options.map((o) => o.id)).size).toBe(4)
      expect(q.options).toContain(q.word)
    }
  })
})

describe('routes', () => {
  it('parses pages and falls back to home', () => {
    expect(parseRoute('#/day/7/quiz')).toEqual({ page: 'day', day: 7, tab: 'quiz' })
    expect(parseRoute('#/day/7')).toEqual({ page: 'day', day: 7, tab: 'words' })
    expect(parseRoute('#/day/31')).toEqual({ page: 'home' })
    expect(parseRoute('')).toEqual({ page: 'home' })
  })
})
