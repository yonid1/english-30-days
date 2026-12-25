import { createContext, use, useCallback, useEffect, useState, type ReactNode } from 'react'
import { wordsById } from './course'
import { emptyProgress, parseProgress, toDateKey, type Progress } from './progress'

const KEY = 'english30:v1'

const isKnownWord = (id: string) => wordsById.has(id)

function load(): Progress {
  try {
    const saved = localStorage.getItem(KEY)
    return (saved && parseProgress(saved, isKnownWord)) || emptyProgress()
  } catch {
    return emptyProgress()
  }
}

export const readBackup = (text: string) => parseProgress(text, isKnownWord)

interface Store {
  progress: Progress
  today: string
  saveFailed: boolean
  update: (change: (progress: Progress) => Progress) => void
}

const StoreContext = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(load)
  const [today, setToday] = useState(() => toDateKey())
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    try {
      const text = JSON.stringify(progress)
      if (localStorage.getItem(KEY) !== text) localStorage.setItem(KEY, text)
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
    const { theme } = progress.settings
    if (theme === 'auto') delete document.documentElement.dataset.theme
    else document.documentElement.dataset.theme = theme
  }, [progress])

  useEffect(() => {
    // אפליקציה שנשארה פתוחה ברקע צריכה להתעדכן ביום החדש ובשינויים מלשונית אחרת
    const refreshDay = () => setToday(toDateKey())
    const onStorage = (event: StorageEvent) => {
      if (event.key === KEY || event.key === null) setProgress(load())
    }
    const timer = window.setInterval(refreshDay, 60_000)
    document.addEventListener('visibilitychange', refreshDay)
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshDay)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const update = useCallback((change: (p: Progress) => Progress) => setProgress(change), [])

  return <StoreContext value={{ progress, today, saveFailed, update }}>{children}</StoreContext>
}

export function useStore(): Store {
  const store = use(StoreContext)
  if (!store) throw new Error('StoreProvider is missing')
  return store
}
