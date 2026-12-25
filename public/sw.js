// Service Worker: האפליקציה נפתחת גם בלי רשת, וקובצי השמע נשמרים אחרי ההשמעה הראשונה.
const SHELL = 'shell-v1'
const AUDIO = 'audio-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()))
})

async function precache() {
  const cache = await caches.open(SHELL)
  const page = await fetch('./', { cache: 'no-cache' })
  if (!page.ok) throw new Error('shell ' + page.status)
  const html = await page.clone().text()
  await cache.put('./', page)
  // שמות הקבצים כוללים hash, ולכן קוראים אותם מתוך index.html
  const files = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((m) => m[1])
  await Promise.all(files.map((file) => cache.add(file)))
  await cache.add('./audio/index.json').catch(() => {})
}

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== SHELL && key !== AUDIO) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return

  if (request.mode === 'navigate') event.respondWith(networkFirst(request, './'))
  else if (url.pathname.endsWith('.mp3')) event.respondWith(audio(request, url))
  else if (url.pathname.includes('/assets/')) event.respondWith(cacheFirst(request))
  else event.respondWith(networkFirst(request, request))
})

async function networkFirst(request, key) {
  const cache = await caches.open(SHELL)
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(key, response.clone())
    return response
  } catch (error) {
    const saved = await cache.match(key)
    if (saved) return saved
    throw error
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(SHELL)
  const saved = await cache.match(request)
  if (saved) return saved
  const response = await fetch(request)
  if (response.ok) await cache.put(request, response.clone())
  return response
}

async function audio(request, url) {
  const cache = await caches.open(AUDIO)
  let full = await cache.match(url.href)
  if (!full) {
    full = await fetch(url.href)
    if (full.status !== 200) return full
    await cache.put(url.href, full.clone())
    // גרסה חדשה של אותו קובץ מחליפה את הישנה
    for (const old of await cache.keys(url.href, { ignoreSearch: true })) {
      if (old.url !== url.href) await cache.delete(old)
    }
  }

  // Safari מבקש שמע בקטעים (Range) ודורש תשובת 206
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '')
  if (!range) return full
  const body = await full.arrayBuffer()
  const start = Number(range[1])
  const end = Math.min(range[2] ? Number(range[2]) : Infinity, body.byteLength - 1)
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${body.byteLength}` } })
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${body.byteLength}`,
      'Accept-Ranges': 'bytes',
    },
  })
}
