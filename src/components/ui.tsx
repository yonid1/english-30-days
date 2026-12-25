import type { ReactNode } from 'react'
import { play, stop, usePlayer, type Clip } from '../lib/player'
import { useStore } from '../lib/store'

const PATHS = {
  play: 'M8 5.5v13l11-6.5z',
  stop: 'M7 7h10v10H7z',
}

function Icon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}

export function PlayButton({ clip, large = false }: { clip: Clip; large?: boolean }) {
  const { playing } = usePlayer()
  const { progress } = useStore()
  const active = playing === clip.id
  return (
    <button
      type="button"
      className={`play ${large ? 'play-large' : ''}`}
      aria-label={active ? 'עצור' : `השמע: ${clip.text}`}
      onClick={() => (active ? stop() : void play(clip, progress.settings.rate))}
    >
      <Icon name={active ? 'stop' : 'play'} />
    </button>
  )
}

export function En({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span lang="en" dir="ltr" className={`en ${className}`}>
      {children}
    </span>
  )
}

export function PageHeader({ title, note }: { title: string; note?: ReactNode }) {
  return (
    <header className="page-header">
      <a className="back" href="#/">
        <span aria-hidden="true">→</span> כל הימים
      </a>
      <h1>{title}</h1>
      {note && <p className="muted">{note}</p>}
    </header>
  )
}
