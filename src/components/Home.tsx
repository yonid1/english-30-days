import { days, starters } from '../lib/course'
import { dayStatus, dueWords, streak } from '../lib/progress'
import { dayHref } from '../lib/route'
import { useStore } from '../lib/store'
import { En, PlayButton, SlowButton } from './ui'

const streakText = (count: number) =>
  count === 0 ? 'עוד אין רצף' : count === 1 ? 'יום אחד ברצף' : `${count} ימים ברצף`

export function Home() {
  const { progress, today } = useStore()
  const statuses = days.map((day) => dayStatus(progress, day))
  const current = days.find((_, i) => !statuses[i].done)
  const doneCount = statuses.filter((s) => s.done).length
  const started = progress.activity.length > 0
  const due = dueWords(progress, today).length

  return (
    <>
      <header className="home-header">
        <h1>אנגלית ב-30 יום</h1>
        <a className="text-link" href="#/settings">
          הגדרות
        </a>
      </header>

      <section className="hero">
        {current ? (
          <>
            <p className="hero-day">יום {current.day}</p>
            <h2>{current.titleHe}</h2>
            <p className="hero-sentence">
              <En>{current.sentence.en}</En>
            </p>
            <a className="button button-hero" href={dayHref(current.day)}>
              {started ? 'המשך ללמוד' : 'התחל ללמוד'}
            </a>
          </>
        ) : (
          <>
            <h2>סיימת את כל 30 הימים</h2>
            <p>המילים ימשיכו לחזור אליך לפי לוח החזרות, עד שיישבו לך בראש.</p>
          </>
        )}
      </section>

      <dl className="stats">
        <div>
          <dt>רצף</dt>
          <dd>{streakText(streak(progress.activity, today))}</dd>
        </div>
        <div>
          <dt>ימים שהושלמו</dt>
          <dd>{doneCount} מתוך 30</dd>
        </div>
        <div>
          <dt>לחזרה היום</dt>
          <dd>
            {due ? (
              <a className="text-link" href="#/review">
                {due === 1 ? 'מילה אחת' : `${due} מילים`}
              </a>
            ) : (
              'אין מילים'
            )}
          </dd>
        </div>
      </dl>

      <section>
        <h2 className="section-title">הימים בקורס</h2>
        <ol className="days">
          {days.map((day, i) => {
            const status = statuses[i]
            const steps = status.rated + (status.sentence ? 5 : 0) + (status.quiz !== null ? 5 : 0)
            return (
              <li key={day.day}>
                <a
                  href={dayHref(day.day)}
                  className={`day ${status.done ? 'day-done' : ''}`}
                  aria-current={day === current ? 'step' : undefined}
                >
                  <span className="day-number">{day.day}</span>
                  <span className="day-title">{day.titleHe}</span>
                  <span className="day-state">
                    {status.done ? 'הושלם' : steps > 0 ? 'באמצע' : ''}
                  </span>
                  <span className="day-bar" style={{ inlineSize: `${steps * 5}%` }} />
                </a>
              </li>
            )
          })}
        </ol>
      </section>

      <section>
        <h2 className="section-title">שישה משפטים לחימום</h2>
        <ul className="starters">
          {starters.map((s) => (
            <li key={s.id}>
              <div className="play-stack">
                <PlayButton clip={{ id: s.id, text: s.en }} />
                <SlowButton clip={{ id: s.id, text: s.en }} />
              </div>
              <div>
                <p>
                  <En>{s.en}</En>
                </p>
                <p>{s.he}</p>
                <p className="muted">{s.tip}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
