import { useEffect } from 'react'
import { DayView } from './components/DayView'
import { Home } from './components/Home'
import { Review } from './components/Review'
import { Settings } from './components/Settings'
import { stop, usePlayer } from './lib/player'
import { parseRoute, useHash } from './lib/route'
import { useStore } from './lib/store'

export function App() {
  const hash = useHash()
  const route = parseRoute(hash)
  const { saveFailed } = useStore()
  const { failed } = usePlayer()

  useEffect(() => {
    window.scrollTo(0, 0)
    return stop
  }, [hash])

  return (
    <div className="app">
      {saveFailed && (
        <p className="notice" role="alert">
          הדפדפן חוסם שמירה, ולכן ההתקדמות תימחק כשתסגור את הדף.
        </p>
      )}
      {route.page === 'home' && <Home />}
      {route.page === 'day' && <DayView key={route.day} number={route.day} tab={route.tab} />}
      {route.page === 'review' && <Review />}
      {route.page === 'settings' && <Settings />}
      <div aria-live="polite">
        {failed && <p className="toast">אין בדפדפן הזה קול באנגלית. נסה Chrome או Safari.</p>}
      </div>
    </div>
  )
}
