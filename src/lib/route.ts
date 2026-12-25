import { useSyncExternalStore } from 'react'

export const TABS = ['words', 'sentence', 'quiz'] as const
export type Tab = (typeof TABS)[number]

export type Route =
  | { page: 'home' }
  | { page: 'review' }
  | { page: 'settings' }
  | { page: 'day'; day: number; tab: Tab }

export function parseRoute(hash: string): Route {
  const [page, day, tab] = hash.replace(/^#\/?/, '').split('/')
  if (page === 'review' || page === 'settings') return { page }
  const number = Number(day)
  if (page === 'day' && Number.isInteger(number) && number >= 1 && number <= 30) {
    return { page, day: number, tab: TABS.find((t) => t === tab) ?? 'words' }
  }
  return { page: 'home' }
}

export const dayHref = (day: number, tab: Tab = 'words') => `#/day/${day}/${tab}`

export function useHash(): string {
  return useSyncExternalStore(
    (listener) => {
      window.addEventListener('hashchange', listener)
      return () => window.removeEventListener('hashchange', listener)
    },
    () => window.location.hash,
  )
}

/** מעבר בין לשוניות של אותו יום לא מוסיף שלב לכפתור "חזרה" */
export function replaceHash(hash: string) {
  window.location.replace(hash)
}
