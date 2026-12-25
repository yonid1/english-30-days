import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { loadAudioIndex } from './lib/player'
import { StoreProvider } from './lib/store'
import './styles.css'

loadAudioIndex()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    // בלי Service Worker האפליקציה עובדת כרגיל, רק לא אופליין
  })
}
