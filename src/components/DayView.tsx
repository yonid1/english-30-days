import { days } from '../lib/course'
import { dayStatus } from '../lib/progress'
import { dayHref, replaceHash, type Tab } from '../lib/route'
import { useStore } from '../lib/store'
import { QuizTab } from './QuizTab'
import { SentenceTab } from './SentenceTab'
import { PageHeader } from './ui'
import { WordCards } from './WordCards'

export function DayView({ number, tab }: { number: number; tab: Tab }) {
  const { progress } = useStore()
  const day = days[number - 1]
  const status = dayStatus(progress, day)

  const tabs: { id: Tab; label: string; state: string }[] = [
    { id: 'words', label: 'מילים', state: `${status.rated}/10` },
    { id: 'sentence', label: 'משפט יומי', state: status.sentence ? '✓' : '' },
    { id: 'quiz', label: 'בוחן', state: status.quiz === null ? '' : `${status.quiz}/5` },
  ]

  return (
    <>
      <PageHeader title={`יום ${day.day}: ${day.titleHe}`} />
      <nav className="tabs" aria-label="חלקי היום">
        {tabs.map((t) => (
          <a
            key={t.id}
            href={dayHref(number, t.id)}
            aria-current={t.id === tab ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              replaceHash(dayHref(number, t.id))
            }}
          >
            {t.label} {t.state && <bdi className="tab-state">{t.state}</bdi>}
          </a>
        ))}
      </nav>
      {tab === 'words' && (
        <WordCards
          words={day.words}
          finished={
            <>
              <h2>עברת על כל המילים של היום</h2>
              <button className="button" onClick={() => replaceHash(dayHref(number, 'sentence'))}>
                למשפט היומי
              </button>
            </>
          }
        />
      )}
      {tab === 'sentence' && <SentenceTab day={day} />}
      {tab === 'quiz' && <QuizTab day={day} />}
    </>
  )
}
