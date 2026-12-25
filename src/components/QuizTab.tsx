import { useState } from 'react'
import type { Day } from '../lib/course'
import { play, SLOW_RATE } from '../lib/player'
import { finishQuiz } from '../lib/progress'
import { buildQuiz, type Question } from '../lib/quiz'
import { useStore } from '../lib/store'
import { En, PlayButton } from './ui'

interface Round {
  questions: Question[]
  answers: string[]
  step: number
}

export function QuizTab({ day }: { day: Day }) {
  const { progress, today, update } = useStore()
  const [round, setRound] = useState<Round | null>(null)

  const playWord = ({ word }: Question, rate = progress.settings.rate) =>
    void play({ id: word.id, text: word.say }, rate)

  const start = () => {
    const questions = buildQuiz(day.words, round?.questions.map((q) => q.word.id))
    setRound({ questions, answers: [], step: 0 })
    playWord(questions[0])
  }

  if (!round) {
    return (
      <div className="panel finished">
        <h2>בוחן שמיעה</h2>
        <p>תשמע חמש מילים מהיום ותבחר את התרגום של כל אחת. מילה שתטעה בה תחזור אליך מחר.</p>
        <button className="button" onClick={start}>
          התחל בוחן
        </button>
      </div>
    )
  }

  const { questions, answers, step } = round
  const missed = questions.filter((q, i) => answers[i] && answers[i] !== q.word.id).map((q) => q.word)

  if (step >= questions.length) {
    const score = questions.length - missed.length
    return (
      <div className="panel finished">
        <h2>
          {score} מתוך {questions.length} נכונות
        </h2>
        {missed.length > 0 && (
          <>
            <p>המילים האלה יחזרו אליך מחר:</p>
            <ul className="missed">
              {missed.map((w) => (
                <li key={w.id}>
                  <PlayButton clip={{ id: w.id, text: w.say }} />
                  <En>{w.en}</En>
                  <span>{w.he}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="row">
          <button className="button" onClick={start}>
            עוד חמש מילים
          </button>
          <a className="button button-quiet" href="#/">
            לכל הימים
          </a>
        </div>
      </div>
    )
  }

  const question = questions[step]
  const answer = answers[step]

  const next = () => {
    if (step + 1 < questions.length) playWord(questions[step + 1])
    else update((p) => finishQuiz(p, day.day, questions.length - missed.length, missed.map((w) => w.id), today))
    setRound({ ...round, step: step + 1 })
  }

  return (
    <div className="panel quiz">
      <div className="card-top">
        <span>מה פירוש המילה ששמעת?</span>
        <span>
          שאלה {step + 1} מתוך {questions.length}
        </span>
      </div>
      <div className="quiz-play">
        {/* השם הנגיש לא מגלה את התשובה, ולכן אין כאן PlayButton */}
        <div className="row">
          <button className="button button-quiet" onClick={() => playWord(question)}>
            השמע שוב
          </button>
          <button className="button button-quiet" onClick={() => playWord(question, SLOW_RATE)}>
            השמע לאט
          </button>
        </div>
        <p className="quiz-word" role="status">
          {answer && (
            <>
              <En>{question.word.en}</En>
              <span className={answer === question.word.id ? 'ok' : 'wrong'}>
                {answer === question.word.id ? 'נכון' : 'לא נכון'}
              </span>
            </>
          )}
        </p>
      </div>
      <ul className="options">
        {question.options.map((option) => {
          const state = !answer
            ? ''
            : option.id === question.word.id
              ? 'option-right'
              : option.id === answer
                ? 'option-wrong'
                : ''
          return (
            <li key={option.id}>
              <button
                className={`option ${state}`}
                disabled={!!answer}
                onClick={() => setRound({ ...round, answers: [...answers, option.id] })}
              >
                {option.he}
              </button>
            </li>
          )
        })}
      </ul>
      <button className="button" disabled={!answer} onClick={next}>
        {step + 1 < questions.length ? 'למילה הבאה' : 'לתוצאות'}
      </button>
    </div>
  )
}
