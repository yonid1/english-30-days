import { useRef, useState, type ChangeEvent } from 'react'
import { clipUrl, usePlayer } from '../lib/player'
import { emptyProgress, RATES, type Theme } from '../lib/progress'
import { readBackup, useStore } from '../lib/store'
import { PageHeader } from './ui'

const THEMES: { value: Theme; label: string }[] = [
  { value: 'auto', label: 'לפי המכשיר' },
  { value: 'light', label: 'בהיר' },
  { value: 'dark', label: 'כהה' },
]

const RATE_LABELS = ['איטית', 'מתונה', 'רגילה']

function OfflineAudio() {
  const { ids } = usePlayer()
  const [saved, setSaved] = useState<number | null>(null)
  const [error, setError] = useState(false)

  if (ids.length === 0) return <p>השמע מגיע מהקול המובנה של הדפדפן.</p>
  if (!navigator.serviceWorker?.controller) return <p>{ids.length} הקלטות זמינות באתר.</p>

  const download = async () => {
    setError(false)
    setSaved(0)
    const queue = [...ids]
    const worker = async () => {
      for (let id = queue.pop(); id; id = queue.pop()) {
        const response = await fetch(clipUrl(id))
        if (!response.ok) throw new Error(String(response.status))
        await response.arrayBuffer()
        setSaved((n) => (n ?? 0) + 1)
      }
    }
    try {
      await Promise.all(Array.from({ length: 6 }, worker))
    } catch {
      queue.length = 0
      setError(true)
      setSaved(null)
    }
  }

  return (
    <>
      <p>כל הקלטה נשמרת במכשיר אחרי ההשמעה הראשונה. אפשר גם לשמור את כולן מראש.</p>
      {saved === null ? (
        <button className="button button-quiet" onClick={download}>
          שמור את כל ההקלטות
        </button>
      ) : (
        <p role="status">{saved < ids.length ? `נשמרו ${saved} מתוך ${ids.length}` : 'כל ההקלטות שמורות במכשיר'}</p>
      )}
      {error && <p role="alert">השמירה נקטעה. בדוק את החיבור לרשת ונסה שוב.</p>}
    </>
  )
}

export function Settings() {
  const { progress, today, update } = useStore()
  const { theme, rate } = progress.settings
  const [message, setMessage] = useState('')
  const file = useRef<HTMLInputElement>(null)

  const setSetting = (patch: Partial<typeof progress.settings>) =>
    update((p) => ({ ...p, settings: { ...p.settings, ...patch } }))

  const exportBackup = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `english-30-days-${today}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10_000)
  }

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0]
    event.target.value = ''
    if (!chosen) return
    const backup = readBackup(await chosen.text())
    if (!backup) return setMessage('הקובץ הזה אינו גיבוי של הקורס. ההתקדמות לא השתנתה.')
    const hasProgress = Object.keys(progress.cards).length > 0
    if (hasProgress && !confirm('הגיבוי יחליף את ההתקדמות שיש עכשיו במכשיר. להמשיך?')) return
    update(() => backup)
    setMessage(`הגיבוי נטען: ${Object.keys(backup.cards).length} מילים.`)
  }

  const reset = () => {
    if (!confirm('למחוק את כל ההתקדמות מהמכשיר? אי אפשר לשחזר בלי קובץ גיבוי.')) return
    update((p) => ({ ...emptyProgress(), settings: p.settings }))
    setMessage('ההתקדמות נמחקה.')
  }

  return (
    <>
      <PageHeader title="הגדרות" />
      <div className="panel settings">
        <fieldset>
          <legend>מהירות ההקראה</legend>
          <div className="choices">
            {RATES.map((value, i) => (
              <label key={value}>
                <input type="radio" name="rate" checked={rate === value} onChange={() => setSetting({ rate: value })} />
                <span>{RATE_LABELS[i]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend>תצוגה</legend>
          <div className="choices">
            {THEMES.map((option) => (
              <label key={option.value}>
                <input
                  type="radio"
                  name="theme"
                  checked={theme === option.value}
                  onChange={() => setSetting({ theme: option.value })}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <section>
          <h2>שמע</h2>
          <OfflineAudio />
        </section>

        <section>
          <h2>גיבוי</h2>
          <p>ההתקדמות שמורה רק במכשיר הזה. ייצא קובץ כדי לשמור עותק או לעבור למכשיר אחר.</p>
          <div className="row">
            <button className="button button-quiet" onClick={exportBackup}>
              ייצא גיבוי
            </button>
            <button className="button button-quiet" onClick={() => file.current?.click()}>
              ייבא גיבוי
            </button>
            <input ref={file} type="file" accept="application/json,.json" hidden onChange={importBackup} />
          </div>
          <p role="status">{message}</p>
        </section>

        <section>
          <h2>התחלה מחדש</h2>
          <button className="button button-again" onClick={reset}>
            מחק את ההתקדמות
          </button>
        </section>
      </div>
    </>
  )
}
