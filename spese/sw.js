// Resto: cache per funzionare anche offline (rete prima, ma dopo 3 secondi senza risposta uso la copia salvata)
const C = 'resto-v59';
const FILES = ['./', './index.html', './css/style.css', './js/base.js', './js/spiccio.js', './js/extra.js', './js/money.js', './js/photos.js', './js/tour.js', './js/import.js', './js/feste.js', './js/trasferisci.js', './manifest.json', './img/resto-180.png', './img/resto-512.jpg', './img/resto-word.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // file di altri siti: li gestisce il browser, non li salvo
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  // salvo solo le risposte andate bene (niente pagine di errore); «no-cache»: chiedo sempre a GitHub se il file è cambiato, così non mescolo file vecchi e nuovi
  const net = (e.request.mode === 'navigate' ? fetch(e.request) : fetch(e.request.url, { cache: 'no-cache' })).then(r => { if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(e.request, copy)); } return r; });
  const late = new Promise(res => setTimeout(res, 3000)).then(cached).then(c => c || net).catch(() => Response.error());
  e.respondWith(Promise.race([net.catch(() => cached().then(c => c || Response.error())), late]));
});
