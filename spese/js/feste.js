/* =========================================================
   🎉 Feste: suoni delle sorprese (compleanno e Capodanno) e auguri di buon anno
   I suoni sono creati dal telefono (Web Audio): nessun file da scaricare.
   ========================================================= */

/* ---------- 🔊 suoni ---------- */
let SND = null, SND_OUT = null;
const sndOn = () => !UI.festMute;
// Safari fa partire l'audio solo dopo un tocco: lo preparo al primo tocco (es. quando scorri per entrare)
function sndUnlock(){
  try{
    if(navigator.audioSession) navigator.audioSession.type = 'ambient';   // non ferma la musica e rispetta il tasto silenzioso
    if(!SND){ const A = window.AudioContext || window.webkitAudioContext; if(!A) return; SND = new A(); }
    if(SND.state === 'suspended') SND.resume();
    const b = SND.createBuffer(1, 1, 22050), s = SND.createBufferSource(); s.buffer = b; s.connect(SND.destination); s.start(0);
  }catch(e){}
}
['touchend', 'pointerup', 'click', 'keydown'].forEach(ev => addEventListener(ev, sndUnlock, { passive: true }));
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
  if(!sndOn() || !SND) return;
  try{
    if(SND.state === 'suspended') SND.resume();
    const out = sndOut(), t = SND.currentTime + .08;
    if(kind === 'bday'){
      horn(out, t); [.05, .2, .32, 1.4, 1.5, 2.9, 3.0].forEach(d => pop(out, t + d, .45));
      melody(out, SONG_BDAY, t + .9, .34, .2);
    } else if(kind === 'ny'){
      [0, .8, 1.6].forEach(d => tick(out, t + d));                      // 3… 2… 1…
      [2.3, 2.75, 3.3, 3.9, 4.6, 5.4].forEach(d => firework(out, t + d - .7));
      [N.C5, N.E5, N.G5, N.C6].forEach((n, i) => bell(out, NOTE(n), t + 2.45 + i * .09, .4, .14));   // brindisi ✨
      melody(out, SONG_NY, t + 3.4, .42, .17);
    } else if(kind === 'thanks'){ pop(out, t, .5); pop(out, t + .12, .4); bell(out, NOTE(N.C6), t + .05, .2, .12); bell(out, NOTE(N.G5), t + .17, .3, .1); }
  }catch(e){}
}
// quando la finestra della sorpresa si chiude, il suono si spegne
new MutationObserver(() => { if(SND_OUT && !document.querySelector('.fest-on')) sndStop(); }).observe(document.body, { childList: true });

/* ---------- 🎆 Capodanno: Spiccio ti fa gli auguri di buon anno ---------- */
const isNewYearWeek = () => { const t = new Date(); return t.getMonth() === 0 && t.getDate() <= 7; };   // se non apri l'app l'1, te li fa nei giorni dopo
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
function nyShow(preview){
  const t = new Date(), Y = t.getMonth() === 0 || !preview ? t.getFullYear() : t.getFullYear() + 1, nm = curProf().name === 'Io' ? '' : ', ' + esc(curProf().name);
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
      <button class="btn pri full" style="margin-top:16px" data-act="fest-ok">Buon anno anche a te, Spiccio! 🎆</button>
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
  NY_TRY = 0; UI.nyShown = y; saveUI();
  nyShow(false);
}
whenUnlocked(nyAsk, 2000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') NY_T = setTimeout(nyAsk, 2300); });

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act^="fest-"]'); if(!b) return;
  const a = b.dataset.act;
  if(a === 'fest-ok'){ sndStop(); closeModal(); setTimeout(() => festSound('thanks'), 40); burst(50, ['💚', '🎉', '✨']); }
  else if(a === 'fest-replay'){ sndUnlock(); festSound(b.dataset.id); if(b.dataset.id === 'ny') setTimeout(() => burst(110, ['🎆', '✨', '🥂']), 2400); else burst(90, ['🎉', '🎂', '🎈']); }
  else if(a === 'fest-try'){ sndUnlock(); if(b.dataset.id === 'ny') nyShow(true); else bdayShow(); }
  else if(a === 'fest-snd'){ UI.festMute = !UI.festMute; if(!UI.festMute){ delete UI.festMute; sndUnlock(); setTimeout(() => festSound('thanks'), 60); } else sndStop(); saveUI(); refreshSettings(); }
});
