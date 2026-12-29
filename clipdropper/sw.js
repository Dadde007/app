// Uso offline. Su GitHub Pages lo stesso indirizzo può ospitare altre app:
// qui si toccano solo le cache che iniziano per "clipdropper-".
const CACHE = 'clipdropper-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './manifest.json'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((n) => n.startsWith('clipdropper-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  // I file in assets/ hanno un nome diverso a ogni versione e il motore ha la versione
  // nell'indirizzo: la copia salvata va sempre bene. Per il resto si prova prima la rete.
  const fisso = /\/(assets|ffmpeg)\//.test(request.url)
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      const salvato = await cache.match(request, { ignoreVary: true })
      if (fisso && salvato) return salvato
      try {
        const r = await fetch(request)
        if (r.ok) e.waitUntil(cache.put(request, r.clone()).catch(() => {}))
        return r
      } catch (errore) {
        const riserva = salvato ?? (request.mode === 'navigate' ? await cache.match('./') : undefined)
        if (riserva) return riserva
        throw errore
      }
    })(),
  )
})
