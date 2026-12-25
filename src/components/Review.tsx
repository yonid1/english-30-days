import { useState } from 'react'
import { wordsById, type Word } from '../lib/course'
import { dueWords, type Progress } from '../lib/progress'
import { useStore } from '../lib/store'
import { PageHeader } from './ui'
import { WordCards } from './WordCards'

const BATCH = 20

const nextBatch = (progress: Progress, today: string): Word[] =>
  dueWords(progress, today)
    .slice(0, BATCH)
    .map((id) => wordsById.get(id)!)

export function Review() {
  const { progress, today } = useStore()
  // הרשימה נקבעת בכניסה, כדי שסימון מילה לא יזיז את הכרטיסים
  const [batch, setBatch] = useState(() => ({ id: 0, words: nextBatch(progress, today) }))
  const remaining = dueWords(progress, today).length
  const nextDue = Object.values(progress.cards)
    .map((card) => card.due)
    .sort()[0]

  return (
    <>
      <PageHeader title="חזרה יומית" />
      {batch.words.length === 0 ? (
        <div className="panel finished">
          <h2>אין מילים לחזרה היום</h2>
          <p>
            {nextDue
              ? `המילים הבאות יחזרו ב-${new Date(`${nextDue}T12:00:00`).toLocaleDateString('he-IL', { day: 'numeric', month: 'long' })}.`
              : 'מילים שתסמן בכרטיסיות יופיעו כאן כשיגיע הזמן לחזור עליהן.'}
          </p>
          <a className="button" href="#/">
            לכל הימים
          </a>
        </div>
      ) : (
        <WordCards
          key={batch.id}
          words={batch.words}
          startAtFirst
          finished={
            remaining > 0 ? (
              <>
                <h2>נשארו עוד {remaining} לחזרה</h2>
                <button
                  className="button"
                  onClick={() => setBatch({ id: batch.id + 1, words: nextBatch(progress, today) })}
                >
                  המשך לחזור
                </button>
              </>
            ) : (
              <>
                <h2>סיימת את החזרה להיום</h2>
                <a className="button" href="#/">
                  לכל הימים
                </a>
              </>
            )
          }
        />
      )}
    </>
  )
}
