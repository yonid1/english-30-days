import { useEffect, useRef, useState } from 'react'
import { stop } from '../lib/player'

const supported = 'MediaRecorder' in window && !!navigator.mediaDevices

/** הקלטה להשוואה עצמית. ההקלטה נשארת בזיכרון הדף בלבד ולא נשמרת או נשלחת. */
export function Recorder() {
  const [status, setStatus] = useState<'idle' | 'recording' | 'blocked'>('idle')
  const [url, setUrl] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (recorder.current?.state === 'recording') recorder.current.stop()
    }
  }, [])

  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  if (!supported) return null

  const start = async () => {
    stop()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const release = () => stream.getTracks().forEach((track) => track.stop())
      if (!mounted.current) return release()
      const chunks: Blob[] = []
      const current = new MediaRecorder(stream)
      current.ondataavailable = (event) => chunks.push(event.data)
      current.onstop = () => {
        release()
        if (!mounted.current) return
        setUrl(URL.createObjectURL(new Blob(chunks, { type: current.mimeType })))
        setStatus('idle')
      }
      recorder.current = current
      current.start()
      setUrl(null)
      setStatus('recording')
    } catch {
      if (mounted.current) setStatus('blocked')
    }
  }

  return (
    <section className="recorder">
      <h3>הקלט את עצמך והשווה</h3>
      <div className="row">
        <button
          className={`button ${status === 'recording' ? 'button-again' : 'button-quiet'}`}
          onClick={() => (status === 'recording' ? recorder.current?.stop() : void start())}
        >
          {status === 'recording' ? 'סיים הקלטה' : url ? 'הקלט שוב' : 'התחל הקלטה'}
        </button>
        {url && <audio controls src={url} aria-label="ההקלטה שלך" />}
      </div>
      {status === 'blocked' && (
        <p role="alert">אין גישה למיקרופון. אפשר אותו בהגדרות האתר בדפדפן ונסה שוב.</p>
      )}
      <p className="muted">ההקלטה נשארת במכשיר ונמחקת כשיוצאים מהמסך.</p>
    </section>
  )
}
