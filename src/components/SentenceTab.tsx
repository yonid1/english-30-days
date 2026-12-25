import { useEffect, useRef, useState } from 'react'
import type { Day } from '../lib/course'
import { play, SLOW_RATE, stop } from '../lib/player'
import { markSentence } from '../lib/progress'
import { dayHref, replaceHash } from '../lib/route'
import { useStore } from '../lib/store'
import { Recorder } from './Recorder'
import { En, PlayButton, SlowButton } from './ui'

const PAUSE_SECONDS = 3
const ROUNDS_TO_FINISH = 3

type Phase = { name: 'idle' } | { name: 'listen' } | { name: 'speak'; left: number }

const second = () => new Promise((resolve) => setTimeout(resolve, 1000))

export function SentenceTab({ day }: { day: Day }) {
  const { progress, today, update } = useStore()
  const { sentence } = day
  const clip = { id: sentence.id, text: sentence.en }
  const [phase, setPhase] = useState<Phase>({ name: 'idle' })
  const [rounds, setRounds] = useState(0)
  const run = useRef(0)
  const done = progress.days[day.day]?.sentence === true

  useEffect(
    () => () => {
      run.current++
    },
    [],
  )

  const finish = () => update((p) => markSentence(p, day.day, today))

  const startLoop = async (rate: number) => {
    const id = ++run.current
    setRounds(0)
    for (let round = 1; ; round++) {
      setPhase({ name: 'listen' })
      const result = await play(clip, rate)
      if (run.current !== id) return
      if (result !== 'done') break
      for (let left = PAUSE_SECONDS; left > 0; left--) {
        setPhase({ name: 'speak', left })
        await second()
        if (run.current !== id) return
      }
      setRounds(round)
      if (round === ROUNDS_TO_FINISH) finish()
    }
    setPhase({ name: 'idle' })
  }

  const stopLoop = () => {
    run.current++
    stop()
    setPhase({ name: 'idle' })
  }

  const active = phase.name !== 'idle'

  return (
    <div className="panel sentence">
      <div className="card-word">
        <h2 className="sentence-en">
          <En>{sentence.en}</En>
        </h2>
        {!active && (
          <div className="play-stack">
            <PlayButton clip={clip} large />
            <SlowButton clip={clip} />
          </div>
        )}
      </div>
      <p className="card-he">{sentence.he}</p>

      <section className={`shadow ${phase.name === 'speak' ? 'shadow-speak' : ''}`}>
        <h3>חזרה בקול (Shadowing)</h3>
        <p className="shadow-status" role="status">
          {phase.name === 'idle' && 'המשפט יושמע שוב ושוב, עם הפסקה של 3 שניות כדי שתחזור עליו בקול.'}
          {phase.name === 'listen' && 'הקשב'}
          {phase.name === 'speak' && 'עכשיו אתה'}
          {phase.name === 'speak' && (
            <span className="shadow-count" aria-hidden="true">
              {phase.left}
            </span>
          )}
        </p>
        {active ? (
          <button className="button" onClick={stopLoop}>
            עצור
          </button>
        ) : (
          <div className="row">
            <button className="button" onClick={() => startLoop(progress.settings.rate)}>
              התחל תרגול
            </button>
            <button className="button button-quiet" onClick={() => startLoop(SLOW_RATE)}>
              התחל לאט
            </button>
          </div>
        )}
        {rounds > 0 && <p className="muted">{rounds === 1 ? 'חזרת פעם אחת' : `חזרת ${rounds} פעמים`}</p>}
      </section>

      {!active && <Recorder />}

      <dl className="notes">
        <dt>איך זה נשמע</dt>
        <dd>{sentence.tip}</dd>
        <dt>דקדוק</dt>
        <dd>{sentence.grammar}</dd>
      </dl>

      {done ? (
        <div className="row">
          <span className="ok">המשפט תורגל</span>
          <button className="button button-quiet" onClick={() => replaceHash(dayHref(day.day, 'quiz'))}>
            לבוחן השמיעה
          </button>
        </div>
      ) : (
        <button className="button button-quiet" onClick={finish}>
          סמן שתרגלתי
        </button>
      )}
    </div>
  )
}
