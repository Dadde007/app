/* =========================================================
   🎉 Suoni ed effetti (azioni importanti e sorprese), auguri di buon anno e riepilogo dell'anno
   I suoni sono creati dal telefono (Web Audio): nessun file da scaricare.
   ========================================================= */

/* ---------- 🔊 suoni ---------- */
let SND = null, SND_OUT = null;
if(UI.festMute){ UI.sndOff = true; delete UI.festMute; saveUI(); }   // prima c'era solo «Suoni nelle sorprese»: ora vale per tutti i suoni
const sndOn = () => !UI.sndOff;
try{ if(navigator.audioSession) navigator.audioSession.type = 'ambient'; }catch(e){}   // una volta sola: non ferma la musica e rispetta il tasto silenzioso
// l'audio del telefono: se manca o è stato chiuso lo rifaccio
function sndCtx(){
  if(!SND || SND.state === 'closed'){ const A = window.AudioContext || window.webkitAudioContext; if(!A) return null; SND = new A(); SND_OUT = null; }
  return SND;
}
// Safari fa partire l'audio solo dopo un tocco: lo preparo a ogni tocco.
// Dopo una chiamata o tornando nell'app l'iPhone lo mette in pausa («interrupted»): lo riattivo
function sndUnlock(){
  try{
    const c = sndCtx(); if(!c) return;
    if(c.state !== 'running'){ const p = c.resume(); if(p && p.catch) p.catch(() => {}); }
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  }catch(e){}
}
// «capture»: preparo l'audio prima che il tocco arrivi ai pulsanti, così il suono parte già al primo tocco
['touchend', 'pointerup', 'click', 'keydown'].forEach(ev => addEventListener(ev, sndUnlock, { passive: true, capture: true }));
function sndOut(){   // uscita nuova per ogni sorpresa: così posso spegnerla tutta insieme
  sndStop();
  const g = SND.createGain(), c = SND.createDynamicsCompressor(); g.gain.value = .55; g.connect(c); c.connect(SND.destination);
  return SND_OUT = g;
}
function sndStop(){
  if(!SND_OUT || !SND) return;
  const g = SND_OUT; SND_OUT = null;
  try{ g.gain.setTargetAtTime(0, SND.currentTime, .05); setTimeout(() => { try{ g.disconnect(); }catch(e){} }, 400); }catch(e){}
}
const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);   // numero MIDI → frequenza
const N = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83, C6: 84, D6: 86 };
// carillon: due onde dolci, suono che si spegne piano
function bell(out, f, t, d, v){
  [[1, v], [2.01, v * .28], [3.02, v * .08]].forEach(([k, vol]) => {
    const o = SND.createOscillator(), g = SND.createGain(); o.type = 'sine'; o.frequency.value = f * k;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d + .5);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .6);
  });
}
function noise(out, t, d, v, type, freq, q){
  const len = Math.ceil(SND.sampleRate * d), b = SND.createBuffer(1, len, SND.sampleRate), ch = b.getChannelData(0);
  for(let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
  const s = SND.createBufferSource(), f = SND.createBiquadFilter(), g = SND.createGain();
  s.buffer = b; f.type = type || 'bandpass'; f.frequency.value = freq || 1800; f.Q.value = q || 1;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + d);
}
const pop = (out, t, v) => { noise(out, t, .09, v || .5, 'bandpass', 1400 + Math.random() * 900, 2.5); };
// trombetta da festa
function horn(out, t){
  const o = SND.createOscillator(), o2 = SND.createOscillator(), f = SND.createBiquadFilter(), g = SND.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 1600;
  [o, o2].forEach((x, i) => { x.frequency.setValueAtTime(i ? 349 : 350, t); x.frequency.linearRampToValueAtTime(i ? 418 : 420, t + .12); x.frequency.setValueAtTime(i ? 418 : 420, t + .55); x.frequency.linearRampToValueAtTime(i ? 395 : 396, t + .7); x.connect(f); x.start(t); x.stop(t + .75); });
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .04); g.gain.setValueAtTime(.16, t + .6); g.gain.linearRampToValueAtTime(0, t + .74);
  f.connect(g); g.connect(out);
}
// fuoco d'artificio: fischio che sale, poi lo scoppio con gli scintillii
function firework(out, t){
  const o = SND.createOscillator(), g = SND.createGain(), up = .7 + Math.random() * .35;
  o.type = 'sine'; o.frequency.setValueAtTime(500 + Math.random() * 200, t); o.frequency.exponentialRampToValueAtTime(1700 + Math.random() * 600, t + up);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .1); g.gain.linearRampToValueAtTime(0, t + up);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + up + .05);
  const b = t + up;
  noise(out, b, .9, .9, 'lowpass', 900, .7);            // il botto
  noise(out, b, .25, .5, 'bandpass', 3000, 1);
  for(let i = 0; i < 14; i++) noise(out, b + .12 + Math.random() * .9, .035, .14 + Math.random() * .12, 'highpass', 5000, 1);   // scintille
}
const tick = (out, t) => bell(out, NOTE(N.A5), t, .05, .16);
// le melodie: [nota, durata in battiti]
const SONG_BDAY = [['G4',.75],['G4',.25],['A4',1],['G4',1],['C5',1],['B4',2], ['G4',.75],['G4',.25],['A4',1],['G4',1],['D5',1],['C5',2],
  ['G4',.75],['G4',.25],['G5',1],['E5',1],['C5',1],['B4',1],['A4',2], ['F5',.75],['F5',.25],['E5',1],['C5',1],['D5',1],['C5',3]];
const SONG_NY = [['C5',1],['F5',1.5],['F5',.5],['F5',1],['A5',1],['G5',1.5],['F5',.5],['G5',1],['A5',.5],['G5',.5],['F5',1.5],['F5',.5],['A5',1],['C6',1],['D6',3]];
function melody(out, song, t, beat, v){ for(const [n, d] of song){ bell(out, NOTE(N[n]), t, d * beat, v); t += d * beat; } return t; }
function festSound(kind){
  if(!sndOn()) return;
  const c = sndCtx(); if(!c) return;
  if(c.state === 'running') return festPlay(kind);
  // audio in pausa: lo riattivo e suono appena riparte (se non riparte c'è il tasto «Risenti»)
  let done = false; const go = () => { if(done) return; done = true; if(c.state === 'running') festPlay(kind); };
  try{ const p = c.resume(); if(p && p.then) p.then(go, () => {}); }catch(e){}
  setTimeout(go, 350);
}
function festPlay(kind){
  try{
    const out = sndOut(), t = SND.currentTime + .08;
    if(kind === 'bday'){
      horn(out, t); [.05, .2, .32, 1.4, 1.5, 2.9, 3.0].forEach(d => pop(out, t + d, .45));
      melody(out, SONG_BDAY, t + .9, .34, .2);
    } else if(kind === 'ny'){
      [0, .8, 1.6].forEach(d => tick(out, t + d));                      // 3… 2… 1…
      [2.3, 2.75, 3.3, 3.9, 4.6, 5.4].forEach(d => firework(out, t + d - .7));
      [N.C5, N.E5, N.G5, N.C6].forEach((n, i) => bell(out, NOTE(n), t + 2.45 + i * .09, .4, .14));   // brindisi ✨
      melody(out, SONG_NY, t + 3.4, .42, .17);
    } else if(kind === 'yr'){ yrMusic(out, t, 0); }
    else if(kind === 'thanks'){ pop(out, t, .5); pop(out, t + .12, .4); bell(out, NOTE(N.C6), t + .05, .2, .12); bell(out, NOTE(N.G5), t + .17, .3, .1); }
  }catch(e){}
}
// musichetta leggera del riepilogo dell'anno: carillon su quattro accordi, la preparo un giro alla volta (al massimo 8 giri, circa un minuto e mezzo)
const YR_CH = [['C4', ['C5', 'E5', 'G5', 'C6', 'G5', 'E5', 'G5', 'E5']], ['A4', ['A4', 'C5', 'E5', 'A5', 'E5', 'C5', 'E5', 'C5']], ['F4', ['F4', 'A4', 'C5', 'F5', 'C5', 'A4', 'C5', 'A4']], ['G4', ['G4', 'B4', 'D5', 'G5', 'D5', 'B4', 'D5', 'B4']]];
function yrMusic(out, t, k){
  if(out !== SND_OUT || k >= 8) return;
  const st = .3;
  YR_CH.forEach(([root, arp], c) => {
    const t0 = t + c * st * 8;
    bell(out, NOTE(N[root]) / 2, t0, st * 7, .07);
    arp.forEach((n, j) => bell(out, NOTE(N[n]), t0 + j * st, st * 1.4, j % 4 === 0 ? .075 : .05));
  });
  const len = st * 8 * YR_CH.length;
  setTimeout(() => yrMusic(out, t + len, k + 1), Math.max(0, (t + len - SND.currentTime - 1.5) * 1000));
}
// il «tic» quando passi alla pagina dopo, e la festa sull'ultima
function yrTick(fin){
  if(!sndOn() || !SND || !SND_OUT || SND.state !== 'running') return;
  try{
    const out = SND_OUT, t = SND.currentTime + .02;
    if(fin){ [N.C5, N.E5, N.G5, N.C6].forEach((n, i) => bell(out, NOTE(n), t + .25 + i * .08, .6, .11)); [.25, .4, .55, 1.5, 1.62].forEach(d => pop(out, t + d, .35)); }
    else { bell(out, NOTE(N.G5), t, .06, .06); bell(out, NOTE(N.C6), t + .06, .1, .07); noise(out, t, .05, .08, 'highpass', 4000, 1); }
  }catch(e){}
}
// «Effetti» spenti: niente coriandoli né animazioni (le finestre si aprono subito)
function applyFx(){ document.body.classList.toggle('nofx', !!UI.fxOff); }
applyFx();
/* ---------- 🔔 effetti sonori delle azioni importanti: salvi, elimini, ricevi soldi, obiettivi… ---------- */
let SFX_OUT = null, SFX_LAST = 0;
function sfxOut(){
  if(!SFX_OUT || SFX_OUT.context !== SND){ const g = SND.createGain(), c = SND.createDynamicsCompressor(); g.gain.value = .5; g.connect(c); c.connect(SND.destination); SFX_OUT = g; }
  return SFX_OUT;
}
function sweep(out, t, f0, f1, d, v, type){   // un suono che sale o scende
  const o = SND.createOscillator(), g = SND.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .03);
}
const SFX = {
  ok:    (o, t) => { pop(o, t, .16); bell(o, NOTE(N.G5), t, .08, .1); bell(o, NOTE(N.C6), t + .07, .25, .11); },                              // salvato
  money: (o, t) => { [1319, 1760, 2093].forEach((f, i) => bell(o, f, t + i * .06, .12, .07)); bell(o, 2637, t + .2, .4, .045); noise(o, t + .16, .35, .05, 'highpass', 6000, .7); },   // soldi in arrivo: «cling»
  party: (o, t) => { pop(o, t, .4); pop(o, t + .1, .3); [N.C5, N.E5, N.G5, N.C6].forEach((n, i) => bell(o, NOTE(n), t + .05 + i * .07, .3, .09)); },
  goal:  (o, t) => { [N.C5, N.E5, N.G5].forEach((n, i) => bell(o, NOTE(n), t + i * .12, .15, .1)); bell(o, NOTE(N.C6), t + .36, .8, .13); bell(o, NOTE(N.E5), t + .36, .8, .07); [.36, .5, .62].forEach(d => pop(o, t + d, .35)); },   // obiettivo raggiunto
  del:   (o, t) => { sweep(o, t, 520, 160, .22, .09); noise(o, t, .16, .05, 'lowpass', 1200, .7); },   // eliminato: «fiuu» che scende
  undo:  (o, t) => { sweep(o, t, 240, 640, .2, .08); },
  err:   (o, t) => { sweep(o, t, 330, 300, .14, .07, 'triangle'); sweep(o, t + .15, 262, 240, .2, .07, 'triangle'); },
  scan:  (o, t) => { sweep(o, t, 1760, 1760, .08, .04, 'square'); bell(o, NOTE(N.C6), t + .11, .2, .08); },   // «bip» della cassa
  tick:  (o, t) => { noise(o, t, .03, .1, 'highpass', 3000, 1); bell(o, NOTE(N.A5), t + .02, .12, .08); },
  msg:   (o, t) => { sweep(o, t, 600, 900, .07, .05); bell(o, NOTE(N.E5) * 2, t + .05, .08, .03); },   // messaggio di Spiccio
};
function sfx(kind){
  if(!sndOn() || !SFX[kind]) return;
  const now = Date.now(); if(now - SFX_LAST < 120) return; SFX_LAST = now;   // mai due suoni uno sopra l'altro
  const c = sndCtx(); if(!c) return;
  const play = () => { if(c.state !== 'running') return; try{ SFX[kind](sfxOut(), c.currentTime + .02); }catch(e){} };
  if(c.state === 'running') play(); else { try{ const p = c.resume(); if(p && p.then) p.then(play, () => {}); }catch(e){} }
}
// quando la finestra della sorpresa si chiude, il suono si spegne
new MutationObserver(() => { if(SND_OUT && !document.querySelector('.fest-on')) sndStop(); }).observe(document.body, { childList: true });

/* ---------- 🎆 Capodanno: Spiccio ti fa gli auguri di buon anno ---------- */
const isNewYearWeek = () => { const t = new Date(); return t.getMonth() === 0 && t.getDate() <= 4; };   // dal 1° gennaio a mezzanotte; se non apri l'app l'1, te li fa fino al 4
const isNewYearDay = () => { const t = new Date(); return t.getMonth() === 0 && t.getDate() === 1; };
const NY_JOKES = [
  'Buoni propositi per l\'anno nuovo: palestra, dieta e… segnare tutte le spese. Almeno l\'ultimo te lo controllo io 😏',
  'Il mio portafoglio è come una cipolla: quando lo apro mi viene da piangere 🧅😂 Il tuo, con me, un po\' meno.',
  'Gli abbonamenti sono come i buoni propositi: se ne fanno tanti a gennaio e a febbraio non si usano più 👀',
  'L\'anno è appena iniziato e il conto è ancora pieno di speranza. Cerchiamo di tenerlo così fino a dicembre 😄',
  'Dicono che i soldi non fanno la felicità. Però pagano le pizze, e le pizze sì 🍕',
  'Quest\'anno punta in alto: tipo arrivare a fine mese senza guardare il saldo con un occhio solo 🙈',
];
const NY_TIPS = [
  'Prima metti da parte, poi spendi quello che resta. Non il contrario.',
  'Prova la regola delle 24 ore: se vuoi una cosa che non ti serve, aspetta un giorno. Se la vuoi ancora, è amore vero 💚',
  'Anche 2 € al giorno, in un anno, fanno 730 €. Sono i piccoli risparmi che fanno la differenza 🐷',
  'Crea un obiettivo in «Obiettivi» per una cosa che desideri: con una meta è molto più facile risparmiare 🎯',
  'A gennaio dai un\'occhiata alle spese fisse: c\'è sempre un abbonamento che non usi più ✂️',
  'Tieni da parte un piccolo fondo per gli imprevisti: la macchina, il telefono rotto… così non ti rovinano il mese 🛟',
];
function nyRecap(y){
  const sp = S.items.filter(it => isExtra(it) && it.active !== false && String(it.date || '').slice(0, 4) === String(y));
  const saved = (S.deposits || []).filter(d => String(d.date || '').slice(0, 4) === String(y)).reduce((s, d) => s + num(d.amount), 0);
  if(!sp.length && saved <= 0) return '';
  return `<div class="ny-recap">📊 Nel ${y} hai segnato <b>${sp.length} ${sp.length === 1 ? 'spesa' : 'spese'}</b>${saved > 0 ? ` e hai messo da parte <b>${eur(saved)}</b> per i tuoi obiettivi 🐷` : ''}. Ottimo lavoro!</div>`;
}
function nyShow(){
  const t = new Date(), Y = t.getFullYear(), nm = curProf().name === 'Io' ? '' : ', ' + esc(curProf().name);
  const fw = [[14, 22, 0, '#ffc94d'], [78, 16, .7, '#19e3a1'], [48, 8, 1.3, '#0bb5ff'], [26, 40, 1.9, '#ff5c7a'], [70, 38, 2.5, '#ffffff']]
    .map(([x, y, d, c]) => `<i class="fw" style="left:${x}%;top:${y}%;--c:${c};animation-delay:${d + 2.2}s">${Array.from({ length: 12 }, (_, k) => `<b style="--a:${k * 30}deg"></b>`).join('')}</i>`).join('');
  openModal(`<div class="ny fest-on"><div class="ny-sky">${fw}</div>
    <div class="ny-count"><span>3</span><span>2</span><span>1</span><b class="ny-year">${Y}</b></div>
    <div class="ny-body">
      <div class="bd-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div><span class="bd-hat">🥳</span></div>
      <h3>Buon ${Y}${nm}! 🥂</h3>
      ${nyRecap(Y - 1)}
      <div class="ny-box"><span>😂</span><div>${NY_JOKES[Y % NY_JOKES.length]}</div></div>
      <div class="ny-box"><span>💡</span><div><b>Il consiglio di Spiccio per il ${Y}:</b> ${NY_TIPS[(Y + 3) % NY_TIPS.length]}</div></div>
      <button class="btn pri full" style="margin-top:16px" data-act="fest-ok" data-id="${Y - 1}">Buon anno anche a te, Spiccio! 🎆</button>
      ${sndOn() ? '<button class="btn ghost full sm" style="margin-top:6px" data-act="fest-replay" data-id="ny">🔊 Risenti i fuochi</button>' : ''}
    </div></div>`);
  festSound('ny');
  setTimeout(() => { if(document.querySelector('.ny')) burst(130, ['🎆', '🥂', '✨', '🎉', '🍾']); }, 2400);
  setTimeout(() => { if(document.querySelector('.ny')) burst(90, ['✨', '🎆', '💚']); }, 3900);
  setTimeout(() => { if(document.querySelector('.ny')) burst(70, ['🥂', '🎉']); }, 5400);
}
let NY_TRY = 0, NY_T = 0;
function nyAsk(){
  clearTimeout(NY_T);
  const y = new Date().getFullYear();
  if(!isNewYearWeek() || UI.nyShown === y || FRESH) return;   // chi installa l'app a gennaio non la vede il primo giorno
  if(TOUR || document.getElementById('splash') || $('#modal') || RESTORING){ if(NY_TRY++ < 60) NY_T = setTimeout(nyAsk, 2500); return; }
  NY_TRY = 0; UI.nyShown = y; if(yrLastDay()) UI.yrLast = y; saveUI();   // il 4 gennaio la domanda dopo gli auguri dice già che è l'ultimo giorno
  if(typeof render === 'function'){ ANIM = ''; render(); }   // il Riepilogo si aggiorna (🎆 e riquadro del riepilogo dell'anno)
  nyShow(false);
}
whenUnlocked(nyAsk, 2000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible'){ NY_T = setTimeout(nyAsk, 2300); setTimeout(yrLastAsk, 4000); } });
// con l'app aperta: a mezzanotte del 1° gennaio arrivano gli auguri, e quando cambia il giorno il riquadro del riepilogo compare o sparisce
let YR_W = null;
setInterval(() => {
  if(document.visibilityState !== 'visible') return;
  const w = yrWin();
  if(YR_W !== null && w !== YR_W && !$('#modal') && !$('#yr') && typeof render === 'function'){ ANIM = ''; render(); }
  YR_W = w;
  if(isNewYearWeek() && UI.nyShown !== new Date().getFullYear()) nyAsk(); else yrLastAsk();
}, 3000);   // ogni 3 secondi: così gli auguri arrivano proprio allo scoccare della mezzanotte

/* ---------- 📊 Il tuo anno: il riepilogo a pagine, come le storie (dopo gli auguri o da ⚙️) ---------- */
// solo i mesi in cui usavi l'app: da quando hai iniziato (S.since) fino a dicembre, o fino a oggi se l'anno non è finito
function yrData(y){
  const cur = ym(new Date()), since = S.since || cur;
  let a = `${y}-01`, b = `${y}-12`;
  if(ymIdx(since) > ymIdx(a)) a = since;
  if(ymIdx(cur) < ymIdx(b)) b = cur;
  if(ymIdx(a) > ymIdx(b)) return null;
  const ms = []; for(let m = a; ymIdx(m) <= ymIdx(b); m = addM(m, 1)) ms.push(m);
  const mon = ms.map(m => { const f = fixedIn(m), e = extraIn(m); return { m, i: incomeIn(m), f, e, o: f + e }; });
  const sum = k => mon.reduce((s, x) => s + x[k], 0);
  const ex = ms.flatMap(extrasOf);
  const cats = {};
  for(const it of S.items) for(const m of ms){ const v = chargeIn(it, m); if(v > 0){ const c = cat(it.cat)[0]; cats[c] = (cats[c] || 0) + v; } }
  const sh = {};
  for(const it of ex){ const k = String(it.name || '').trim().toLowerCase(); if(!k) continue; const o = sh[k] = sh[k] || { n: 0, v: 0, name: String(it.name).trim(), cat: it.cat }; o.n++; o.v += myAmt(it); }
  const fixed = S.items.filter(it => !isExtra(it)).map(it => ({ it, v: ms.reduce((s, m) => s + chargeIn(it, m), 0) })).filter(x => x.v > 0).sort((p, q) => q.v - p.v);
  const inMs = d => ms.includes(String(d || '').slice(0, 7));
  const deps = (S.deposits || []).filter(d => inMs(d.date));
  const days = {}, wd = [0, 0, 0, 0, 0, 0, 0];
  for(const it of ex){ const d = String(it.date || ''); if(d.length < 10) continue; days[d] = (days[d] || 0) + myAmt(it); wd[new Date(d + 'T12:00:00').getDay()]++; }
  const rec = Object.entries(days).sort((p, q) => q[1] - p[1])[0];
  return { y, ms, mon, full: ms.length === 12, now: y === new Date().getFullYear(),
    tin: sum('i'), tout: sum('o'), tf: sum('f'), te: sum('e'), ex, nEx: ex.length,
    cats: Object.entries(cats).map(([c, v]) => ({ c: cat(c), v })).sort((p, q) => q.v - p.v),
    shops: Object.values(sh).sort((p, q) => q.n - p.n || q.v - p.v), fixed,
    saved: deps.reduce((s, d) => s + num(d.amount), 0), nDep: deps.length,
    goals: goalList().map(g => Object.assign(goalOne(g), { yv: deps.filter(d => (d.goalId || 'g1') === g.id).reduce((s, d) => s + num(d.amount), 0) })),
    big: ex.slice().sort((p, q) => myAmt(q) - myAmt(p))[0], rec, wd };
}
// il tasto compare solo con almeno un mese di dati veri
const yrOk = y => { const D = yrData(y); return !!D && (D.ms.length >= 2 || D.nEx >= 10) && (D.nEx > 0 || D.tf > 0); };
// si può rivedere solo dal 1° al 4 gennaio (fino alle 23:59), e solo l'anno appena finito
const yrWin = () => { const t = new Date(); return t.getMonth() === 0 && t.getDate() <= 4 ? t.getFullYear() - 1 : 0; };
const yrLastDay = () => { const t = new Date(); return t.getMonth() === 0 && t.getDate() === 4; };
// riquadro in cima al Riepilogo, solo in quei giorni
function yrHomeCard(){
  const y = yrWin(); if(!y || !yrOk(y)) return '';
  const last = yrLastDay();
  return `<button class="yr-home ${last ? 'last' : ''}" data-act="yr-open" data-id="${y}"><span class="yr-home-e">📊</span><span class="grow"><b>Il tuo ${y} con Resto</b><small>${last ? '⏳ Ultimo giorno: lo puoi vedere fino alle 23:59 di stasera' : 'Rivedilo quante volte vuoi, fino al 4 gennaio'}</small></span><span class="mut" style="font-size:24px">›</span></button>`;
}
// il 4 gennaio, all'apertura: avviso che da domani il riepilogo non c'è più (una volta sola)
function yrLastAsk(){
  const y = new Date().getFullYear();
  if(!yrLastDay() || UI.yrLast === y || UI.nyShown !== y || FRESH || document.visibilityState !== 'visible') return;
  if(TOUR || document.getElementById('splash') || $('#modal') || $('#yr') || RESTORING || !yrOk(y - 1)) return;   // ci riprovo tra poco
  UI.yrLast = y; saveUI();
  openModal(`<div class="yr-ask"><div class="bd-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div><span class="bd-hat">⏳</span></div>
    <h3>Ultimo giorno per il tuo ${y - 1}!</h3>
    <div class="sm mut" style="line-height:1.5;margin-top:6px">Il riepilogo del tuo anno si può rivedere solo fino alle <b style="color:var(--txt)">23:59 di stasera</b>. Da domani non ci sarà più: se vuoi dargli un'ultima occhiata, questo è il momento 😉</div>
    <button class="btn pri full" style="margin-top:18px" data-act="yr-open" data-id="${y - 1}">📊 Rivedilo ora</button>
    <button class="btn ghost full sm" style="margin-top:6px" data-act="close-modal">Va bene, grazie</button></div>`);
}
whenUnlocked(yrLastAsk, 3500);
// dal 29 al 31 dicembre, una volta sola: Spiccio spiega come vedere il riepilogo dell'anno, così non te lo scordi
let YS_TRY = 0, YS_T = 0;
function yrSoonAsk(){
  clearTimeout(YS_T);
  const t = new Date(), y = t.getFullYear();
  if(!(t.getMonth() === 11 && t.getDate() >= 29) || UI.yrSoon === y || FRESH || document.visibilityState !== 'visible') return;
  if(TOUR || document.getElementById('splash') || $('#modal') || $('#yr') || RESTORING){ if(YS_TRY++ < 60) YS_T = setTimeout(yrSoonAsk, 2500); return; }
  if(!yrOk(y)) return;   // pochi dati: il riepilogo non ci sarà, quindi non lo annuncio
  YS_TRY = 0; UI.yrSoon = y; saveUI();
  openModal(`<div class="yr-ask"><div class="bd-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div><span class="bd-hat">📊</span></div>
    <h3>Sta arrivando il riepilogo del tuo ${y}!</h3>
    <div class="sm mut" style="line-height:1.5;margin-top:6px">A mezzanotte del <b style="color:var(--txt)">1° gennaio</b> ti faccio gli auguri e subito dopo ti chiedo se vuoi vedere com'è andato il tuo anno.<br><br>Se lo salti, nessun problema: <b style="color:var(--txt)">dal 1° al 4 gennaio</b> lo trovi in cima al <b style="color:var(--txt)">Riepilogo</b> o in ⚙️ → «🎉 Compleanno e Capodanno». Dal 5 gennaio non c'è più.</div>
    <button class="btn pri full" style="margin-top:18px" data-act="close-modal">Ok, ci vediamo a Capodanno 🎆</button></div>`);
}
whenUnlocked(yrSoonAsk, 3000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') YS_T = setTimeout(yrSoonAsk, 4500); });
const mNome = m => MESI[ymParse(m).m - 1].toLowerCase();
function yrRange(D){
  const a = D.ms[0], b = D.ms[D.ms.length - 1], fin = D.now ? ' (fino a oggi)' : '';
  return a === b ? `Solo ${mNome(a)} ${D.y}${fin}` : `Da ${mNome(a)} a ${mNome(b)} ${D.y}${fin}`;
}
const yc = (v, n) => `<span data-yc="${v}"${n ? ' data-n="1"' : ''}>${n ? Math.round(v) : eur(v)}</span>`;
const yrDay = d => { const x = new Date(d + 'T12:00:00'); return `${WDL[x.getDay()]} ${x.getDate()} ${MESI[x.getMonth()].toLowerCase()}`; };
function yrPages(D){
  const P = [], Y = D.y, nm = curProf().name === 'Io' ? '' : ', ' + esc(curProf().name), avgM = D.tout / D.ms.length, rest = D.tin - D.tout;
  // 1. inizio
  P.push({ bg: '#0f2a22', html: `<div class="yr-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div></div>
    <div class="yr-k">${yrRange(D)}</div>
    <div class="yr-t">Ecco com'è andato<br>il tuo <span class="grad-txt">${Y}</span>${nm}! 📊</div>
    <div class="yr-s" style="margin-top:12px">${D.nEx ? `Hai segnato <b>${yc(D.nEx, 1)} ${D.nEx === 1 ? 'spesa' : 'spese'}</b> in <b>${D.ms.length} ${D.ms.length === 1 ? 'mese' : 'mesi'}</b>.` : `Hai tenuto d'occhio i tuoi soldi per <b>${D.ms.length} ${D.ms.length === 1 ? 'mese' : 'mesi'}</b>.`} Vediamo dove sono andati i tuoi soldi 👀</div>` });
  // 2. entrate e uscite
  P.push({ bg: '#0b2620', html: `<div class="yr-e">💶</div><div class="yr-k">Entrate e uscite</div>
    ${D.tin > 0 ? `<div class="yr-3">
      <div class="yr-card"><span class="e">📥</span><span class="grow">Ti sono entrati</span><b style="color:var(--a1)">${yc(D.tin)}</b></div>
      <div class="yr-card"><span class="e">📤</span><span class="grow">Hai speso</span><b style="color:var(--red)">${yc(D.tout)}</b></div>
      <div class="yr-card hl"><span class="e">${rest >= 0 ? '🏆' : '😬'}</span><span class="grow">${rest >= 0 ? 'Ti sono rimasti' : 'Hai chiuso sotto di'}</span><b style="color:${rest >= 0 ? 'var(--a1)' : 'var(--red)'}">${yc(Math.abs(rest))}</b></div></div>
      <div class="yr-s" style="margin-top:14px">${rest >= 0 ? `Hai speso il <b>${Math.round(D.tout / D.tin * 100)}%</b> di quello che ti è entrato. ${D.tout / D.tin < .8 ? 'Ottimo lavoro! 💚' : 'Il conto ha tenuto: bene così.'}` : 'Hai speso più di quello che ti è entrato: l\'anno prossimo lo sistemiamo insieme 💪'}</div>`
    : `<div class="yr-big" style="color:var(--red)">${yc(D.tout)}</div><div class="yr-s">è quanto hai speso in tutto: spese fisse <b>${eur(D.tf)}</b> e spese extra <b>${eur(D.te)}</b>.</div>`}
    <div class="yr-s xs-t">In media <b>${eur(avgM)}</b> al mese.</div>` });
  // 3. mese per mese
  if(D.ms.length >= 2 && D.tout > 0){
    const full = D.now && D.mon.length > 2 ? D.mon.slice(0, -1) : D.mon;   // il mese in corso non è finito: non può essere «il più tranquillo»
    const mx = D.mon.reduce((p, q) => q.o > p.o ? q : p), mn = full.reduce((p, q) => q.o < p.o ? q : p), top = Math.max(1, mx.o);
    P.push({ bg: '#161c1a', html: `<div class="yr-e">📅</div><div class="yr-k">Mese per mese</div>
      <div class="yr-ch">${D.mon.map((x, k) => `<div class="yr-col ${x === mx ? 'hi' : x === mn ? 'lo' : ''}"><i style="height:${Math.max(4, x.o / top * 150)}px;animation-delay:${.35 + k * .07}s"></i><span>${MESI[ymParse(x.m).m - 1].slice(0, D.ms.length > 8 ? 1 : 3)}</span></div>`).join('')}</div>
      <div class="yr-3">
        <div class="yr-card"><span class="e">🔥</span><span class="grow">Il mese più caro<small>${MESI[ymParse(mx.m).m - 1]}</small></span><b style="color:var(--red)">${eur(mx.o)}</b></div>
        <div class="yr-card"><span class="e">😌</span><span class="grow">Il più tranquillo<small>${MESI[ymParse(mn.m).m - 1]}</small></span><b style="color:var(--a1)">${eur(mn.o)}</b></div></div>` });
  }
  // 4. categorie
  if(D.cats.length){
    const c0 = D.cats[0], tot = D.cats.reduce((s, x) => s + x.v, 0) || 1;
    P.push({ bg: '#2a0f16', html: `<div class="yr-e">${c0.c[1]}</div><div class="yr-k">Dove sono andati i soldi</div>
      <div class="yr-t" style="font-size:22px">Al primo posto:<br>${esc(catShort(c0.c))}</div>
      <div class="yr-cats">${D.cats.slice(0, 4).map((x, k) => `<div class="yr-cat"><span class="e">${x.c[1]}</span><span class="grow">${k + 1}. ${esc(catShort(x.c))}</span><b>${eur(x.v)}</b><div class="bar"><i style="width:${Math.max(3, x.v / tot * 100)}%;animation-delay:${.4 + k * .12}s"></i></div><small>${Math.round(x.v / tot * 100)}% di tutto</small></div>`).join('')}</div>` });
  }
  // 5. negozi preferiti
  if(D.shops.length && D.shops[0].n >= 2){
    const bySum = D.shops.slice().sort((p, q) => q.v - p.v)[0], med = ['🥇', '🥈', '🥉'];
    P.push({ bg: '#0f2a22', html: `<div class="yr-e">🏪</div><div class="yr-k">I tuoi posti preferiti</div>
      <div class="yr-3">${D.shops.slice(0, 3).filter(x => x.n >= 2).map((x, k) => `<div class="yr-card"><span class="e">${med[k]}</span><span class="grow"><b class="nm">${esc(x.name)}</b><small>${x.n} volte</small></span><b>${eur(x.v)}</b></div>`).join('')}</div>
      <div class="yr-s" style="margin-top:14px">${bySum.name.toLowerCase() === D.shops[0].name.toLowerCase() ? `<b>${esc(D.shops[0].name)}</b> è il posto dove vai più spesso: ormai ti conoscono per nome? 😄` : `Dove hai speso di più in tutto: <b>${esc(bySum.name)}</b>, con <b>${eur(bySum.v)}</b>.`}</div>` });
  }
  // 6. spese fisse e abbonamenti
  if(D.fixed.length){
    P.push({ bg: '#161c1a', html: `<div class="yr-e">🔁</div><div class="yr-k">Spese fisse e abbonamenti</div>
      <div class="yr-big">${yc(D.tf)}</div><div class="yr-s">per <b>${D.fixed.length} ${D.fixed.length === 1 ? 'spesa fissa' : 'spese fisse'}</b>, circa <b>${eur(D.tf / D.ms.length)}</b> al mese.</div>
      <div class="yr-3">${D.fixed.slice(0, 3).map(x => `<div class="yr-card"><span class="e">${cat(x.it.cat)[1]}</span><span class="grow"><b class="nm">${esc(x.it.name)}</b></span><b>${eur(x.v)}</b></div>`).join('')}</div>
      ${D.fixed.length > 1 ? `<div class="yr-s xs-t">Un abbonamento che non usi più? Questo è il momento giusto per disdirlo ✂️</div>` : ''}` });
  }
  // 7. obiettivi
  if(D.saved > 0 || D.goals.length){
    P.push({ bg: '#0b2620', html: `<div class="yr-e">🐷</div><div class="yr-k">I tuoi obiettivi</div>
      ${D.saved > 0 ? `<div class="yr-s">Quest'anno hai messo da parte</div><div class="yr-big" style="color:var(--a1)">${yc(D.saved)}</div>` : `<div class="yr-s">Quest'anno non hai ancora messo da parte niente: nessun problema, si comincia quando vuoi.</div>`}
      <div class="yr-3">${D.goals.slice(0, 3).map((x, k) => `<div class="yr-card col"><div class="row" style="width:100%"><span class="e">${esc(x.g.emoji || '🎯')}</span><span class="grow"><b class="nm">${esc(x.g.name)}</b><small>${x.left <= 0 ? '🏁 Raggiunto!' : `${eur(x.saved)} su ${eur(num(x.g.target))}`}${x.yv > 0 ? ` · +${eur(x.yv)} quest'anno` : ''}</small></span><b>${Math.round(x.pct)}%</b></div><div class="bar"><i style="width:${Math.max(2, x.pct)}%;animation-delay:${.5 + k * .15}s"></i></div></div>`).join('')}</div>` });
  }
  // 8. curiosità
  if(D.nEx >= 3){
    const w = D.wd.indexOf(Math.max(...D.wd)), L = [];
    if(D.big) L.push(['💸', 'La spesa più grande', `${esc(D.big.name)} · ${dMon(D.big.date || D.big.start + '-01')}`, eur(myAmt(D.big))]);
    if(D.rec) L.push(['📆', 'Il giorno in cui hai speso di più', yrDay(D.rec[0]), eur(D.rec[1])]);
    L.push(['🗓️', 'Il giorno della settimana in cui compri di più', (w ? 'il ' : 'la ') + WDL[w], `${D.wd[w]} spese`]);
    L.push(['🧾', 'Una spesa in media', `su ${D.nEx} spese segnate`, eur(D.te / Math.max(1, D.nEx))]);
    P.push({ bg: '#2a0f16', html: `<div class="yr-e">🏆</div><div class="yr-k">Qualche curiosità</div>
      <div class="yr-3">${L.map(([e, t, s, v]) => `<div class="yr-card"><span class="e">${e}</span><span class="grow">${t}<small>${s}</small></span><b>${v}</b></div>`).join('')}</div>` });
  }
  // 9. la frase di Spiccio e il consiglio per l'anno nuovo
  const ex0 = D.cats.find(x => D.ex.some(it => cat(it.cat)[0] === x.c[0])), exCat = ex0 ? D.ex.filter(it => cat(it.cat)[0] === ex0.c[0]).reduce((s, it) => s + myAmt(it), 0) : 0;
  const perY = exCat / D.ms.length * 12 * .1;
  const msg = D.tin > 0 ? (rest >= 0 ? (D.saved > 0 ? `Che anno! Hai chiuso con <b>${eur(rest)}</b> in più e ne hai messi da parte <b>${eur(D.saved)}</b>. Sono fiero di te 💚` : `Hai chiuso in positivo: ti sono rimasti <b>${eur(rest)}</b>. Ottimo lavoro! 💚`) : `Hai chiuso sotto di <b>${eur(-rest)}</b>. Niente drammi: il ${Y + 1} lo sistemiamo insieme 💪`)
    : `Hai segnato ${D.nEx} spese: ora sai esattamente dove vanno i tuoi soldi. È già metà del lavoro! 💚`;
  const tip = perY >= 20 ? `Se nel ${Y + 1} spendi il 10% in meno in <b>${esc(catShort(ex0.c))}</b>, metti da parte circa <b>${eur(perY)}</b> senza quasi accorgertene.` : NY_TIPS[(Y + 1) % NY_TIPS.length];
  P.push({ bg: '#0f2a22', fin: true, html: `<div class="yr-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div><span class="bd-hat">🎉</span></div>
    <div class="yr-t" style="font-size:24px">${D.now ? 'Per ora, il tuo' : 'Questo è stato il tuo'} ${Y}!</div>
    <div class="yr-s" style="margin-top:10px">${msg}</div>
    <div class="ny-box" style="margin-top:16px"><span>💡</span><div><b>Il consiglio di Spiccio per il ${Y + 1}:</b> ${tip}</div></div>
    <button class="btn pri full" style="margin-top:20px" data-act="yr-close">Grazie Spiccio! 🎉</button>
    <button class="btn ghost full sm" style="margin-top:6px" data-act="yr-again">🔁 Rivedi dall'inizio</button>` });
  return P;
}
let YR = null;
function yrOpen(y){
  if(yrWin() !== y){ closeModal(); return toast('📊 Il riepilogo dell\'anno si può rivedere solo dal 1° al 4 gennaio', 3200); }
  const D = yrData(y); if(!D) return toast('Per quest\'anno non ci sono ancora abbastanza dati');
  closeModal(); const old = $('#yr'); if(old) old.remove();
  YR = { P: yrPages(D), i: 0, y };
  const el = document.createElement('div'); el.id = 'yr'; el.className = 'yr fest-on'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = `<div class="yr-bg"></div><div class="yr-bar">${YR.P.map(() => '<i><b></b></i>').join('')}</div>
    <div class="yr-top"><span class="xs mut">📊 Il tuo ${y} con Resto</span><button class="yr-x" data-act="yr-close" aria-label="Chiudi">✕</button></div>
    <div class="yr-pg"></div><div class="yr-hint">Tocca per andare avanti ›</div>`;
  el.addEventListener('click', e => {
    if(e.target.closest('button')) return;   // i tasti li gestisce il click qui sotto
    yrGo(YR.i + (e.clientX < innerWidth * .3 ? -1 : 1));
  });
  document.body.appendChild(el);
  festSound('yr'); yrGo(0);
}
function yrGo(i){
  const el = $('#yr'); if(!el || !YR) return;
  if(i < 0) i = 0;
  if(i >= YR.P.length) return;   // sull'ultima pagina si chiude con il tasto
  const back = i < YR.i; YR.i = i;
  const p = YR.P[i], pg = el.querySelector('.yr-pg');
  el.querySelector('.yr-bg').style.background = `radial-gradient(120% 80% at 50% 18%, ${p.bg} 0%, #070a09 70%)`;
  el.querySelectorAll('.yr-bar i').forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'on' : ''; });
  pg.className = 'yr-pg'; pg.innerHTML = p.html; pg.scrollTop = 0; void pg.offsetWidth; pg.classList.add('in');
  el.querySelector('.yr-hint').style.visibility = p.fin ? 'hidden' : '';
  if(i > 0 && !back) yrTick(p.fin);
  yrCount(pg);
  if(p.fin){ setTimeout(() => burst(130, ['🎉', '💚', '✨', '🎆']), 250); setTimeout(() => burst(80, ['🎊', '💶', '🐷']), 1500); }
}
function yrCount(root){
  root.querySelectorAll('[data-yc]').forEach(el => {
    if(S.privacy) return;
    const to = Number(el.dataset.yc) || 0, n = !!el.dataset.n, t0 = performance.now() + 350, d = 1000;
    const f = v => n ? String(Math.round(v)) : eur(v);
    el.textContent = f(0);
    const step = t => { const k = Math.max(0, Math.min(1, (t - t0) / d)), e = 1 - Math.pow(1 - k, 3); el.textContent = f(to * e); if(k < 1 && el.isConnected) requestAnimationFrame(step); else el.textContent = f(to); };
    requestAnimationFrame(step);
  });
}
function yrClose(){ const el = $('#yr'); YR = null; if(!el) return; el.classList.add('out'); sndStop(); setTimeout(() => el.remove(), 260); }
// la domanda dopo gli auguri di buon anno
function yrAsk(y){
  openModal(`<div class="yr-ask fest-on"><div class="bd-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div><span class="bd-hat">📊</span></div>
    <h3>Vuoi rivedere com'è andato il tuo ${y}?</h3>
    <div class="sm mut" style="line-height:1.5;margin-top:6px">Ti faccio vedere quanto hai speso, il mese più caro, le categorie, i posti dove vai più spesso e i tuoi obiettivi. Una pagina alla volta 😉<br>${yrLastDay() ? '<b style="color:var(--warn)">⏳ Oggi è l\'ultimo giorno per vederlo.</b>' : 'Lo puoi rivedere quante volte vuoi fino al 4 gennaio, dal Riepilogo.'}</div>
    <button class="btn pri full" style="margin-top:18px" data-act="yr-open" data-id="${y}">📊 Sì, fammi vedere</button>
    <button class="btn ghost full sm" style="margin-top:6px" data-act="close-modal">No, grazie</button></div>`);
}

document.addEventListener('click', e => {
  const y = e.target.closest('[data-act^="yr-"]');
  if(y){ const a = y.dataset.act; if(a === 'yr-open'){ sndUnlock(); yrOpen(+y.dataset.id); } else if(a === 'yr-close') yrClose(); else if(a === 'yr-again'){ festSound('yr'); yrGo(0); } return; }
  const b = e.target.closest('[data-act^="fest-"]'); if(!b) return;
  const a = b.dataset.act;
  if(a === 'fest-ok'){ sndStop(); const y = +b.dataset.id; if(y && yrOk(y)) yrAsk(y); else closeModal(); setTimeout(() => festSound('thanks'), 40); burst(50, ['💚', '🎉', '✨']); }
  else if(a === 'fest-replay'){ sndUnlock(); festSound(b.dataset.id); if(b.dataset.id === 'ny') setTimeout(() => burst(110, ['🎆', '✨', '🥂']), 2400); else burst(90, ['🎉', '🎂', '🎈']); }
  else if(a === 'fest-snd'){ UI.sndOff = !UI.sndOff; if(!UI.sndOff){ delete UI.sndOff; sndUnlock(); setTimeout(() => sfx('ok'), 60); } else sndStop(); saveUI(); refreshSettings(); }
  else if(a === 'fest-fx'){ UI.fxOff = !UI.fxOff; if(!UI.fxOff) delete UI.fxOff; saveUI(); applyFx(); refreshSettings(); if(!UI.fxOff) burst(60, ['✨', '🎉']); }
});
