import { useState, type ReactNode } from 'react'
import { exampleId, POS_LABEL, type Word } from '../lib/course'
import { stop } from '../lib/player'
import { addDays, rateWord, type Card } from '../lib/progress'
import { useStore } from '../lib/store'
import { En, PlayButton, SlowButton } from './ui'

function returnText(card: Card, today: string): string {
  if (card.due <= today) return 'מחכה לחזרה היום'
  if (card.due === addDays(today, 1)) return 'תחזור מחר'
  const gap = Math.round((Date.parse(card.due) - Date.parse(today)) / 86_400_000)
  return gap === 2 ? 'תחזור בעוד יומיים' : `תחזור בעוד ${gap} ימים`
}

interface Props {
  words: Word[]
  finished: ReactNode
  /** ברירת המחדל היא להתחיל במילה הראשונה שעוד לא סומנה */
  startAtFirst?: boolean
}

export function WordCards({ words, finished, startAtFirst = false }: Props) {
  const { progress, today, update } = useStore()
  const [index, setIndex] = useState(() =>
    startAtFirst ? 0 : Math.max(0, words.findIndex((w) => !progress.cards[w.id])),
  )
  const [revealed, setRevealed] = useState(false)

  const go = (next: number) => {
    stop()
    setIndex(next)
    setRevealed(false)
  }

  if (index >= words.length) {
    return (
      <div className="panel finished">
        {finished}
        <button className="button button-quiet" onClick={() => go(0)}>
          לעבור שוב על המילים
        </button>
      </div>
    )
  }

  const word = words[index]
  const card = progress.cards[word.id]
  const wordClip = { id: word.id, text: word.say }
  const exampleClip = { id: exampleId(word), text: word.example }

  const rate = (known: boolean) => {
    update((p) => rateWord(p, word.id, known, today))
    go(index + 1)
  }

  return (
    <article className="panel card">
      <div className="card-top">
        <span>{POS_LABEL[word.pos]}</span>
        <span>
          מילה {index + 1} מתוך {words.length}
        </span>
      </div>

      <div className="card-word">
        <h2>
          <En>{word.en}</En>
        </h2>
        <div className="play-stack">
          <PlayButton clip={wordClip} large />
          <SlowButton clip={wordClip} />
        </div>
      </div>

      <div className="card-example">
        <div className="play-pair">
          <PlayButton clip={exampleClip} />
          <SlowButton clip={exampleClip} />
        </div>
        <En>{word.example}</En>
      </div>

      <div className="card-answer">
        {revealed ? (
          <>
            <p className="card-he">{word.he}</p>
            <p>{word.exampleHe}</p>
            <p className="tip">{word.tip}</p>
          </>
        ) : (
          <button className="button button-quiet" onClick={() => setRevealed(true)}>
            הצג תרגום
          </button>
        )}
      </div>

      <div className="card-actions">
        <button className="button button-again" onClick={() => rate(false)}>
          לחזור שוב
        </button>
        <button className="button" onClick={() => rate(true)}>
          שולט בזה
        </button>
      </div>

      <div className="card-nav">
        <button className="text-link" disabled={index === 0} onClick={() => go(index - 1)}>
          הקודמת
        </button>
        <span className="muted">{card ? returnText(card, today) : 'מילה חדשה'}</span>
        <button className="text-link" onClick={() => go(index + 1)}>
          דלג
        </button>
      </div>
    </article>
  )
}
