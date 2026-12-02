/* =========================================================
   GymFire — app personale per la palestra
   Dati salvati solo sul telefono (localStorage)
   ========================================================= */
const KEY = 'gymfire_v1';
const REBIBBIA = { lat: 41.92583, lng: 12.57306 };
// Scheda del PT (da Technogym), caricata in automatico la prima volta
const PT_PLAN = [{"id": "pt1", "name": "Seduta 1 · Gambe, schiena e tricipiti", "exercises": [{"id": "pt1e0", "name": "Leg press · distensioni gambe", "sets": "3", "reps": "10", "weight": "140", "rest": "90", "notes": "Leg press Elt+"}, {"id": "pt1e1", "name": "Leg extension · estensioni gambe", "sets": "2", "reps": "10", "weight": "50", "rest": "60", "notes": "Leg extension Elt+"}, {"id": "pt1e2", "name": "Leg curl · flessioni gambe", "sets": "2", "reps": "10", "weight": "60", "rest": "60", "notes": "Leg curl Elt+"}, {"id": "pt1e3", "name": "Abduzioni", "sets": "3", "reps": "15", "weight": "70", "rest": "60", "notes": "Abductor Elt+"}, {"id": "pt1e4", "name": "Adduzioni", "sets": "3", "reps": "12", "weight": "70", "rest": "60", "notes": "Adductor Elt+"}, {"id": "pt1e5", "name": "Rematore con triangolo · busto eretto", "sets": "3", "reps": "8", "weight": "20", "rest": "90", "notes": "Pulley Sel"}, {"id": "pt1e6", "name": "Trazioni con triangolo", "sets": "3", "reps": "10", "weight": "30", "rest": "90", "notes": "Lat machine Elt+"}, {"id": "pt1e7", "name": "Distensioni tricipiti ai cavi", "sets": "3", "reps": "8", "weight": "15", "rest": "60", "notes": "Cable Stations 4"}, {"id": "pt1e8", "name": "French press · panca piana", "sets": "3", "reps": "8", "weight": "15", "rest": "60", "notes": "Bilanciere kambered"}, {"id": "pt1e9", "name": "Dead bug", "sets": "2", "reps": "10", "weight": "", "rest": "45", "notes": "Corpo libero"}, {"id": "pt1e10", "name": "Hollow · braccia distese in alto", "sets": "2", "reps": "30", "weight": "", "rest": "45", "notes": "Corpo libero · 30 secondi"}]}, {"id": "pt2", "name": "Seduta 2 · Gambe, petto e spalle", "exercises": [{"id": "pt2e0", "name": "Squat · gancio medio", "sets": "3", "reps": "8", "weight": "42.5", "rest": "90", "notes": "Belt Squat Pure"}, {"id": "pt2e1", "name": "Standing abductor", "sets": "3", "reps": "10", "weight": "7.5", "rest": "60", "notes": "Bilanciere"}, {"id": "pt2e2", "name": "Affondi avanti", "sets": "3", "reps": "12", "weight": "20", "rest": "90", "notes": "Multipower"}, {"id": "pt2e3", "name": "Distensioni manubri · panca piana", "sets": "3", "reps": "8", "weight": "26", "rest": "90", "notes": "Manubri"}, {"id": "pt2e4", "name": "Chest press · distensioni braccia", "sets": "3", "reps": "8", "weight": "42.5", "rest": "90", "notes": "Chest press Elt+ · 40-45 kg"}, {"id": "pt2e5", "name": "Croci al cavo basso · panca piana", "sets": "2", "reps": "12", "weight": "15", "rest": "60", "notes": "Cable Crossover"}, {"id": "pt2e6", "name": "Shoulder press · distensioni braccia", "sets": "3", "reps": "8-12", "weight": "45", "rest": "90", "notes": "Shoulder press Pure · 40-50 kg"}, {"id": "pt2e7", "name": "Alzate laterali · braccio singolo", "sets": "3", "reps": "12", "weight": "5", "rest": "60", "notes": "Cable Crossover"}, {"id": "pt2e8", "name": "Croci inverse · busto flesso", "sets": "3", "reps": "10", "weight": "2.5", "rest": "60", "notes": "Cable Crossover"}, {"id": "pt2e9", "name": "Plank laterale sul gomito · gamba sollevata", "sets": "3", "reps": "30", "weight": "", "rest": "45", "notes": "Corpo libero · 30 secondi"}]}, {"id": "pt3", "name": "Seduta 3 · Schiena, petto e braccia", "exercises": [{"id": "pt3e0", "name": "Trazioni", "sets": "3", "reps": "6", "weight": "55", "rest": "90", "notes": "Lat machine Elt+"}, {"id": "pt3e1", "name": "Rematore · presa stretta", "sets": "2", "reps": "8", "weight": "70", "rest": "90", "notes": "Row Pure"}, {"id": "pt3e2", "name": "Rematore manubrio · braccio singolo", "sets": "3", "reps": "8", "weight": "", "rest": "90", "notes": "Manubri · su Technogym c'è 0,25 kg: metti il peso vero"}, {"id": "pt3e3", "name": "Distensioni bilanciere · panca declinata", "sets": "3", "reps": "8", "weight": "82.5", "rest": "120", "notes": "Bilanciere"}, {"id": "pt3e4", "name": "Croci manubri · panca piana", "sets": "3", "reps": "8", "weight": "", "rest": "60", "notes": "Manubri · su Technogym c'è 0,25 kg: metti il peso vero"}, {"id": "pt3e5", "name": "Lento manubri · seduto su panca", "sets": "4", "reps": "8", "weight": "18.5", "rest": "90", "notes": "Manubri"}, {"id": "pt3e6", "name": "Croci inverse · panca inclinata", "sets": "3", "reps": "8", "weight": "2.5", "rest": "60", "notes": "Manubri"}, {"id": "pt3e7", "name": "Curl alternato · seduto", "sets": "3", "reps": "8", "weight": "10", "rest": "60", "notes": "Manubri (flessioni alternate delle braccia)"}, {"id": "pt3e8", "name": "Curl al cavo con barra", "sets": "3", "reps": "8", "weight": "22.5", "rest": "60", "notes": "Cavi incrociati Elt+"}, {"id": "pt3e9", "name": "Plank sui gomiti", "sets": "3", "reps": "30", "weight": "", "rest": "45", "notes": "Corpo libero · 30 secondi"}]}];
const DEF = {
  settings: { name: 'Maresciá', goal: 4, gym: { lat: REBIBBIA.lat, lng: REBIBBIA.lng, radius: 400, label: 'Metro Rebibbia' }, autoCheck: true, autoFrom: 17 },
  checkins: [],      // {date:'YYYY-MM-DD', ts, gps:bool, dist:number|null, crowd:1|2|3|null}
  plan: { days: [] },// {id, name, exercises:[{id,name,sets,reps,weight,rest,notes}]}
  logs: [],          // {id, date, dayId, dayName, duration, notes, entries:[{name, notes, sets:[{reps,weight,done}]}]}
  seenBadges: [],
  cal: {},          // {'YYYY-MM-DD': [{id, kcal, note, ts}]}
  draft: null
};

let S = load();
let TAB = 'home';
let calMonth = new Date(); calMonth.setDate(1);
let kcalDay = null;      // giorno selezionato nella sezione Calorie
let kcalMonth = null;    // mese mostrato nella sezione Calorie ('YYYY-MM')

function clone(o){ return JSON.parse(JSON.stringify(o)); }
function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw){ const d = clone(DEF); d.plan.days = clone(PT_PLAN); d.settings.goalV2 = true; d.settings.ptPlanV1 = true; return d; }
    const s = JSON.parse(raw);
    const out = Object.assign(clone(DEF), s);
    out.settings = Object.assign(clone(DEF.settings), s.settings || {});
    out.settings.gym = Object.assign(clone(DEF.settings.gym), (s.settings||{}).gym || {});
    if(!out.settings.goalV2){ out.settings.goal = 4; out.settings.goalV2 = true; } // obiettivo 4 a settimana
    if(!out.settings.ptPlanV1){ out.plan.days = clone(PT_PLAN).concat(out.plan.days.filter(d => !String(d.id).startsWith('pt'))); out.settings.ptPlanV1 = true; }
    out.plan = s.plan && Array.isArray(s.plan.days) ? s.plan : { days: [] };
    out.cal = s.cal && typeof s.cal === 'object' && !Array.isArray(s.cal) ? s.cal : {};
    return out;
  }catch(e){ return clone(DEF); }
}
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ toast('⚠️ Impossibile salvare i dati'); } }

/* ---------- utilità date ---------- */
const pad = n => String(n).padStart(2,'0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseD = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay()+6)%7)); return x; };
const dayDiff = (a,b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const today = () => ymd(new Date());
const MESI = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const GIORNI = ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
const GIORNI_L = ['lunedì','martedì','mercoledì','giovedì','venerdì','sabato','domenica'];
const wd = s => (parseD(s).getDay()+6)%7; // 0 = lunedì
const uid = () => Math.random().toString(36).slice(2,10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
const fmtDate = s => { const d = parseD(s); return `${GIORNI_L[wd(s)]} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}`; };
const num = v => { const n = parseFloat(String(v).replace(',','.')); return isNaN(n) ? 0 : n; };

function rng(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- gamification ---------- */
const RANKS = ['Recluta','Soldato','Caporale','Sergente','Maresciallo','Tenente','Capitano','Maggiore','Colonnello','Generale','Leggenda'];
const xpFor = l => 125 * l * (l-1);
function levelOf(xp){ let l = 1; while(xpFor(l+1) <= xp) l++; return l; }
function rankOf(l){ if(l <= RANKS.length) return RANKS[l-1]; const r = ['','II','III','IV','V','VI','VII','VIII','IX','X']; return 'Leggenda ' + (r[l-RANKS.length] || (l-RANKS.length+1)); }

const CHALLENGES = [
  { id:'doppietta', icon:'⚡', t:'Doppietta: allenati 2 giorni di fila', test:w => w.consec },
  { id:'lunedi',    icon:'🦍', t:'Lunedì da bestia: apri la settimana in palestra', test:w => w.days.includes(0) },
  { id:'mercoledi', icon:'🎯', t:'Metà settimana: allenati di mercoledì', test:w => w.days.includes(2) },
  { id:'venerdi',   icon:'🔥', t:'Venerdì di fuoco: niente aperitivo, prima la palestra', test:w => w.days.includes(4) },
  { id:'weekend',   icon:'😎', t:'Weekend warrior: allenati sabato o domenica (palestra vuota!)', test:w => w.days.includes(5) || w.days.includes(6) },
  { id:'annota',    icon:'📝', t:'Scrivi tutto: registra 2 allenamenti con i pesi', test:w => w.logs >= 2 },
  { id:'record',    icon:'🏆', t:'Nuovo record: batti un tuo massimale', test:w => w.prs >= 1 },
  { id:'gps',       icon:'📍', t:'Presenza certificata: 2 check-in col GPS', test:w => w.gps >= 2 },
  { id:'extra',     icon:'🚀', t:'Oltre il limite: un allenamento in più dell\'obiettivo', test:(w,g) => w.count >= g+1 },
];
function weekChallenges(monKey){
  const idx = Math.floor((parseD(monKey) - new Date(2024,0,1)) / (7*864e5));
  const r = rng(idx * 9973 + 7);
  const pool = CHALLENGES.slice();
  for(let i = pool.length-1; i > 0; i--){ const j = Math.floor(r()*(i+1)); [pool[i],pool[j]] = [pool[j],pool[i]]; }
  return pool.slice(0,3);
}

const BADGES = [
  { id:'first',  icon:'🎬', name:'Si comincia', desc:'Primo check-in',            test:s => s.total >= 1 },
  { id:'c5',     icon:'🥉', name:'Costante',    desc:'5 allenamenti',             test:s => s.total >= 5 },
  { id:'c10',    icon:'🥈', name:'Abitudine',   desc:'10 allenamenti',            test:s => s.total >= 10 },
  { id:'c25',    icon:'🥇', name:'Fisso in sala', desc:'25 allenamenti',          test:s => s.total >= 25 },
  { id:'c50',    icon:'💎', name:'Mezzo secolo', desc:'50 allenamenti',           test:s => s.total >= 50 },
  { id:'c100',   icon:'👑', name:'Centurione',  desc:'100 allenamenti',           test:s => s.total >= 100 },
  { id:'c200',   icon:'🐐', name:'GOAT',        desc:'200 allenamenti',           test:s => s.total >= 200 },
  { id:'s2',     icon:'⚡', name:'Doppietta',   desc:'2 giorni di fila',          test:s => s.bestStreak >= 2 },
  { id:'s3',     icon:'🔥', name:'Tripletta',   desc:'3 giorni di fila',          test:s => s.bestStreak >= 3 },
  { id:'s5',     icon:'☄️', name:'Inarrestabile', desc:'5 giorni di fila',        test:s => s.bestStreak >= 5 },
  { id:'w1',     icon:'✅', name:'Missione compiuta', desc:'Prima settimana a obiettivo', test:s => s.weeksDone >= 1 },
  { id:'w4',     icon:'📆', name:'Un mese serio', desc:'4 settimane di fila a obiettivo', test:s => s.bestWeekStreak >= 4 },
  { id:'w12',    icon:'🛡️', name:'Disciplina',  desc:'12 settimane di fila a obiettivo', test:s => s.bestWeekStreak >= 12 },
  { id:'log1',   icon:'📝', name:'Taccuino',    desc:'Primo allenamento registrato', test:s => s.logs >= 1 },
  { id:'log20',  icon:'📚', name:'Archivista',  desc:'20 allenamenti registrati', test:s => s.logs >= 20 },
  { id:'pr1',    icon:'🏋️', name:'Più forte',   desc:'Primo record personale',    test:s => s.prs >= 1 },
  { id:'pr10',   icon:'🦾', name:'Macchina',    desc:'10 record personali',       test:s => s.prs >= 10 },
  { id:'gps10',  icon:'📍', name:'Certificato', desc:'10 check-in col GPS',       test:s => s.gps >= 10 },
  { id:'wknd5',  icon:'😎', name:'Weekend warrior', desc:'5 allenamenti nel weekend', test:s => s.weekend >= 5 },
  { id:'month',  icon:'🌋', name:'Mese da bestia', desc:'Completa una sfida mensile', test:s => s.monthsDone >= 1 },
];

function maxWeight(entry){
  let m = 0;
  for(const st of entry.sets || []) if(st.done !== false && num(st.weight) > m) m = num(st.weight);
  return m;
}

function computeAll(){
  const g = Math.max(1, S.settings.goal|0);
  const byDate = {};
  for(const c of S.checkins) byDate[c.date] = c;
  const dates = Object.keys(byDate).sort();
  const td = today();

  // serie di giorni
  const streakAt = {}; let prev = null, run = 0, bestStreak = 0;
  for(const d of dates){ run = (prev && dayDiff(prev,d) === 1) ? run+1 : 1; streakAt[d] = run; bestStreak = Math.max(bestStreak, run); prev = d; }
  const last = dates[dates.length-1];
  const curStreak = last && dayDiff(last, td) <= 1 ? streakAt[last] : 0;

  // record personali
  const logs = S.logs.slice().sort((a,b) => (a.date+a.id).localeCompare(b.date+b.id));
  const best = {}; const prList = [];
  for(const l of logs) for(const e of l.entries || []){
    const k = norm(e.name), w = maxWeight(e);
    if(!k || !w) continue;
    if(best[k] !== undefined && w > best[k]) prList.push({ date:l.date, name:e.name, weight:w, prev:best[k] });
    if(best[k] === undefined || w > best[k]) best[k] = w;
  }

  // settimane
  const weekMap = {};
  const curMon = ymd(mondayOf(new Date()));
  const firstMon = dates.length ? ymd(mondayOf(parseD(dates[0]))) : curMon;
  for(let m = parseD(firstMon); ymd(m) <= curMon; m = addDays(m,7)){
    const k = ymd(m);
    weekMap[k] = { key:k, count:0, days:[], gps:0, logs:0, prs:0, consec:false };
  }
  for(const d of dates){ const w = weekMap[ymd(mondayOf(parseD(d)))]; if(!w) continue; w.count++; w.days.push(wd(d)); if(byDate[d].gps) w.gps++; if(streakAt[d] >= 2 && wd(d) > 0) w.consec = true; }
  for(const l of logs){ const w = weekMap[ymd(mondayOf(parseD(l.date)))]; if(w && (l.entries||[]).some(e => (e.sets||[]).some(s => s.done))) w.logs++; }
  for(const p of prList){ const w = weekMap[ymd(mondayOf(parseD(p.date)))]; if(w) w.prs++; }
  const weekKeys = Object.keys(weekMap).sort();
  let weeksDone = 0, bestWeekStreak = 0, wrun = 0, chalDone = 0;
  for(const k of weekKeys){
    const w = weekMap[k];
    w.done = w.count >= g;
    if(w.done){ weeksDone++; wrun++; bestWeekStreak = Math.max(bestWeekStreak, wrun); }
    else if(k !== curMon) wrun = 0;
    w.chal = weekChallenges(k).map(c => ({ ...c, ok: !!c.test(w, g) }));
    chalDone += w.chal.filter(c => c.ok).length;
  }
  // serie settimane attuale
  let curWeekStreak = 0;
  for(let i = weekKeys.length-1; i >= 0; i--){
    const w = weekMap[weekKeys[i]];
    if(w.done) curWeekStreak++;
    else if(weekKeys[i] === curMon) continue;
    else break;
  }

  // mesi
  const monthTarget = g * 4;
  const monthCount = {};
  for(const d of dates){ const k = d.slice(0,7); monthCount[k] = (monthCount[k]||0) + 1; }
  const monthsDone = Object.values(monthCount).filter(c => c >= monthTarget).length;

  const loggedCount = logs.filter(l => (l.entries||[]).some(e => (e.sets||[]).some(s => s.done))).length;
  const gpsCount = S.checkins.filter(c => c.gps).length;

  // XP
  let xp = 0;
  for(const d of dates){ xp += 100; if(byDate[d].gps) xp += 25; if(streakAt[d] >= 2) xp += 25; }
  xp += loggedCount * 50 + prList.length * 75 + weeksDone * 200 + chalDone * 150 + monthsDone * 500;
  const level = levelOf(xp);

  const st = {
    g, dates, byDate, streakAt, curStreak, bestStreak, total: dates.length,
    weekMap, curWeek: weekMap[curMon], curMon, weeksDone, bestWeekStreak, curWeekStreak,
    monthTarget, monthCount, monthsDone, logs: loggedCount, prs: prList.length, prList, best,
    gps: gpsCount, weekend: dates.filter(d => wd(d) >= 5).length,
    xp, level, rank: rankOf(level), lvlFrom: xpFor(level), lvlTo: xpFor(level+1)
  };
  st.badges = BADGES.filter(b => b.test(st)).map(b => b.id);
  return st;
}

/* ---------- frasi motivazionali ---------- */
const HYPE = [
  'La folla delle 18 non ti ferma. Tu sei la folla.',
  'Otto ore di lavoro e un\'ora di traffico. E vai lo stesso. Questo è carattere.',
  'Nessuno si è mai pentito di un allenamento fatto.',
  'Il divano non ti darà mai una medaglia.',
  'Stanco? Pure il bilanciere. Ma lui non si lamenta.',
  'Ogni ripetizione è un mattone. Stai costruendo qualcosa.',
  'Oggi fa male, domani fa figo.',
  'La motivazione va e viene. La disciplina timbra il cartellino.',
  'Tra un anno vorrai aver iniziato oggi.',
  'Non serve essere il più forte in sala. Serve esserci.',
  'Il te di domani ti ringrazia già.',
  'La panca non si scalda da sola.',
  'Maresciá, il dovere chiama. Rapporto in palestra.',
  'Pochi minuti di pigrizia contro un\'ora che ti cambia la giornata. Scegli bene.',
  'Gli altri guardano il telefono in fila al macchinario. Tu fai la tua serie.',
  'Hai fatto turni più duri di questo. Vai.',
  'Il peso non sa che giorno è. Alzalo comunque.',
  'Corpo stanco, testa forte. Si entra.',
];
function hype(seed){ return HYPE[Math.abs(seed) % HYPE.length]; }

function contextLine(st){
  const td = today();
  const last = st.dates[st.dates.length-1];
  const w = st.curWeek, left = Math.max(0, st.g - w.count);
  const daysLeft = 7 - wd(td);
  if(st.byDate[td]) return left === 0 ? '🎉 Obiettivo settimanale centrato. Ogni allenamento in più è un bonus.' : `💪 Ancora ${left} per chiudere la settimana. Ci sei.`;
  if(!last) return '🚀 Primo check-in = primo trofeo. Tutto parte da qui.';
  const gap = dayDiff(last, td);
  if(left > daysLeft) return `😬 Servono ${left} allenamenti in ${daysLeft} giorni. Si stringono i denti.`;
  if(left > 0 && left === daysLeft) return `⏰ Ti servono ${left} allenamenti in ${daysLeft} giorni: da oggi non si salta più.`;
  if(gap >= 4) return `👀 Sono ${gap} giorni che non ti si vede. La panca chiede di te.`;
  if(gap === 1 && st.curStreak >= 1) return `🔥 Ieri ci sei andato. Oggi fai doppietta e prendi il bonus serie.`;
  if(left === 0) return '✅ Settimana già fatta. Vuoi rubare XP extra?';
  return `🎯 Ancora ${left} allenamenti questa settimana. Ne hai ${daysLeft} di giorni.`;
}

/* ---------- UI helpers ---------- */
function toast(msg, ms = 2600){
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
function openModal(html){
  closeModal();
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal">${html}</div>`;
  bg.addEventListener('click', e => { if(e.target === bg) closeModal(); });
  document.body.appendChild(bg);
}
function closeModal(){ const m = document.getElementById('modal'); if(m) m.remove(); }
const $ = s => document.querySelector(s);

/* ---------- confetti ---------- */
function confetti(){
  const c = $('#conf'), x = c.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; x.scale(dpr, dpr);
  const cols = ['#ff7a00','#ff2d55','#ffcc00','#2ee59d','#ffffff','#7a5cff'];
  const P = Array.from({ length: 160 }, () => ({ x: innerWidth/2 + (Math.random()-.5)*80, y: innerHeight*.35, vx: (Math.random()-.5)*14, vy: -Math.random()*16-4, s: Math.random()*7+4, r: Math.random()*6, vr: (Math.random()-.5)*.4, c: cols[Math.random()*cols.length|0] }));
  const t0 = performance.now();
  (function f(t){
    x.clearRect(0,0,innerWidth,innerHeight);
    for(const p of P){ p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x,p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s/2,-p.s/3,p.s,p.s*.6); x.restore(); }
    if(t - t0 < 3200) requestAnimationFrame(f); else x.clearRect(0,0,innerWidth,innerHeight);
  })(t0);
}

/* ---------- audio (fine recupero) ---------- */
let AC = null;
function ensureAudio(){ try{ if(!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if(AC.state === 'suspended') AC.resume(); }catch(e){} }
function beep(n = 3){
  if(!AC) return;
  for(let i = 0; i < n; i++){
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(AC.destination);
    const t = AC.currentTime + i*0.35;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t+0.25);
    o.start(t); o.stop(t+0.3);
  }
}

/* ---------- GPS ---------- */
function getPos(timeout = 9000){
  return new Promise((res, rej) => {
    if(!navigator.geolocation) return rej(new Error('no geo'));
    navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout, maximumAge: 60000 });
  });
}
function distM(a, b){
  const R = 6371000, toR = x => x*Math.PI/180;
  const dLat = toR(b.lat-a.lat), dLng = toR(b.lng-a.lng);
  const h = Math.sin(dLat/2)**2 + Math.cos(toR(a.lat))*Math.cos(toR(b.lat))*Math.sin(dLng/2)**2;
  return 2*R*Math.asin(Math.sqrt(h));
}
const fmtDist = m => m >= 1000 ? (m/1000).toFixed(1).replace('.',',') + ' km' : Math.round(m) + ' m';

/* ---------- check-in ---------- */
let checking = false;
async function doCheckin(opts = {}){
  const date = opts.date || today();
  if(S.checkins.some(c => c.date === date)){ if(!opts.silent) toast('✅ Check-in già fatto per questo giorno'); return; }
  if(checking) return; checking = true;
  let gps = false, dist = null;
  if(date === today()){
    if(!opts.silent) toast('📍 Controllo la posizione…', 2000);
    try{
      const p = await getPos();
      dist = distM({ lat: p.coords.latitude, lng: p.coords.longitude }, S.settings.gym);
      gps = dist <= S.settings.gym.radius;
    }catch(e){ dist = null; }
  }
  checking = false;
  if(opts.auto && !gps) return;
  const before = computeAll();
  S.checkins.push({ date, ts: Date.now(), gps, dist: dist === null ? null : Math.round(dist), crowd: null, manual: !!opts.past });
  save();
  const after = computeAll();
  if(opts.past){ toast(`✅ Check-in aggiunto per ${fmtDate(date)} · +${after.xp - before.xp} XP`); render(); checkNewBadges(); return; }
  celebrate(before, after, gps, dist, opts.auto);
}

function celebrate(before, after, gps, dist, auto){
  const gain = after.xp - before.xp;
  const lines = [];
  if(auto) lines.push('🤖 Check-in automatico: sei arrivato in zona palestra');
  lines.push(gps ? `📍 Posizione verificata · ${esc(S.settings.gym.label)}` : (dist !== null ? `📍 Fuori zona (${fmtDist(dist)}) · check-in manuale` : '✋ Check-in manuale (GPS non disponibile)'));
  if(after.curStreak >= 2) lines.push(`🔥 ${after.curStreak} giorni di fila!`);
  const w = after.curWeek;
  lines.push(w.count >= after.g ? (before.curWeek.count < after.g ? `🎯 OBIETTIVO SETTIMANA CENTRATO (${w.count}/${after.g})` : `🚀 ${w.count} allenamenti questa settimana, oltre l'obiettivo`) : `🎯 Settimana: ${w.count}/${after.g}`);
  const newCh = w.chal.filter((c,i) => c.ok && !before.curWeek.chal[i].ok);
  for(const c of newCh) lines.push(`${c.icon} Sfida completata: ${esc(c.t.split(':')[0])}`);
  const lvlUp = after.level > before.level;
  const el = document.createElement('div'); el.className = 'cele'; el.id = 'cele';
  el.innerHTML = `
    <div class="big">${lvlUp ? '🎖️' : '🔥'}</div>
    <h1>${lvlUp ? 'PROMOZIONE!' : esc(['SEI DENTRO!','BESTIA!','PRESENTE!','SI VA!'][after.total % 4])}</h1>
    ${lvlUp ? `<div class="grad-txt" style="font-size:22px;font-weight:900">Livello ${after.level} · ${esc(after.rank)}</div>` : `<div class="mut">Allenamento n° ${after.total}</div>`}
    <div class="xpgain">+${gain} XP</div>
    <div class="lines">${lines.map(l => `<div>${l}</div>`).join('')}</div>
    <div class="sm mut" style="margin-bottom:8px">Quanto è piena la palestra?</div>
    <div class="crowd">
      <button data-crowd="1">😌 Vuota</button><button data-crowd="2">😐 Normale</button><button data-crowd="3">😤 Piena</button>
    </div>
    <button class="btn pri full" style="max-width:340px" data-act="cele-workout">🏋️ Inizia allenamento</button>
    <button class="btn ghost full" style="max-width:340px;margin-top:6px" data-act="cele-close">Chiudi</button>`;
  document.body.appendChild(el);
  confetti();
  render();
}

function checkNewBadges(){
  const st = computeAll();
  const fresh = st.badges.filter(b => !S.seenBadges.includes(b));
  if(!fresh.length) return;
  S.seenBadges.push(...fresh); save();
  fresh.forEach((id, i) => {
    const b = BADGES.find(x => x.id === id);
    setTimeout(() => { toast(`<div class="row"><span style="font-size:30px">${b.icon}</span><div><div class="xs mut">NUOVO TROFEO SBLOCCATO</div>${esc(b.name)} · <span class="mut">${esc(b.desc)}</span></div></div>`, 3200); }, 600 + i*3400);
  });
}

/* ---------- viste ---------- */
function vHome(st){
  const td = today(), s = S.settings;
  const done = !!st.byDate[td];
  const w = st.curWeek;
  const pctLvl = Math.min(100, (st.xp - st.lvlFrom) / (st.lvlTo - st.lvlFrom) * 100);
  const mKey = td.slice(0,7), mCount = st.monthCount[mKey] || 0;
  const seed = parseD(td).getTime()/864e5|0;
  return `
  <div class="row between" style="margin-bottom:14px">
    <div><div class="mut sm">${esc(fmtDate(td))}</div><h1>Forza, ${esc(s.name)} 👊</h1></div>
  </div>
  <div class="card" style="padding:14px 16px">
    <div class="row between sm" style="margin-bottom:8px"><b>Lv ${st.level} · <span class="grad-txt">${esc(st.rank)}</span></b><span class="mut">${st.xp - st.lvlFrom} / ${st.lvlTo - st.lvlFrom} XP</span></div>
    <div class="bar"><i style="width:${pctLvl}%"></i></div>
  </div>
  <div class="card hero">
    ${done ? `
      <div class="done-badge">✅</div>
      <h3 style="font-size:22px">Oggi presente. Rispetto.</h3>
      <p class="mut sm" style="margin:6px 0 16px">${esc(hype(seed+3))}</p>
      <button class="btn pri full" data-act="start-workout">${S.draft ? '▶️ Continua allenamento' : '🏋️ Registra allenamento'}</button>`
    : `
      <button class="bigbtn" data-act="checkin"><span class="e">🔥</span>SONO IN<br>PALESTRA</button>
      <p style="margin:0 0 4px;font-weight:700">${esc(hype(seed))}</p>
      <p class="mut xs" style="margin:0">Tocca quando arrivi: verifico la posizione (${esc(s.gym.label)})</p>`}
  </div>
  <div class="card" style="padding:12px 16px"><div class="sm" style="font-weight:700">${contextLine(st)}</div></div>
  ${calCard()}
  <div class="stats3">
    <div class="stat"><b class="${w.count >= st.g ? '' : 'grad-txt'}" style="${w.count >= st.g ? 'color:var(--ok)' : ''}">${w.count}/${st.g}</b><span>Settimana</span></div>
    <div class="stat"><b>${st.curStreak}🔥</b><span>Giorni di fila</span></div>
    <div class="stat"><b>${st.curWeekStreak}📆</b><span>Settimane ok</span></div>
  </div>
  <h2>⚔️ Sfide della settimana</h2>
  <div class="card">
    <div class="chal ${w.done ? 'ok' : ''}"><div class="ic">${w.done ? '✅' : '🎯'}</div><div class="grow"><div class="t" style="font-weight:700">Missione: ${st.g} allenamenti</div><div class="bar ${w.done ? 'okb' : ''}" style="margin-top:6px;height:6px"><i style="width:${Math.min(100, w.count/st.g*100)}%"></i></div></div><div class="xp">+200</div></div>
    ${w.chal.map(c => `<div class="chal ${c.ok ? 'ok' : ''}"><div class="ic">${c.ok ? '✅' : c.icon}</div><div class="grow t sm" style="font-weight:600">${esc(c.t)}</div><div class="xp">+150</div></div>`).join('')}
  </div>
  <div class="card">
    <div class="row between" style="margin-bottom:8px"><b>🌋 Sfida di ${MESI[new Date().getMonth()]}</b><span class="xp">+500</span></div>
    <div class="sm mut" style="margin-bottom:8px">${mCount >= st.monthTarget ? 'Completata! Sei una bestia.' : `${mCount} / ${st.monthTarget} allenamenti questo mese`}</div>
    <div class="bar ${mCount >= st.monthTarget ? 'okb' : ''}"><i style="width:${Math.min(100, mCount/st.monthTarget*100)}%"></i></div>
  </div>`;
}

function vStorico(st){
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1), startPad = (first.getDay()+6)%7;
  const nDays = new Date(y, m+1, 0).getDate();
  const td = today();
  let cells = GIORNI.map(g => `<div class="h">${g}</div>`).join('');
  for(let i = 0; i < startPad; i++) cells += '<div class="d e"></div>';
  for(let d = 1; d <= nDays; d++){
    const k = ymd(new Date(y, m, d)); const c = st.byDate[k];
    const hasLog = S.logs.some(l => l.date === k);
    cells += `<button class="d ${c ? 'x' : ''} ${c && !c.gps ? 'm' : ''} ${k === td ? 't' : ''} ${k > td ? 'f' : ''}" data-day="${k}">${d}${hasLog ? '<span class="w">📝</span>' : ''}</button>`;
  }
  const mCount = st.monthCount[`${y}-${pad(m+1)}`] || 0;
  // affollamento per giorno della settimana
  const crowd = Array.from({ length: 7 }, () => ({ s: 0, n: 0 }));
  for(const c of S.checkins) if(c.crowd){ const i = wd(c.date); crowd[i].s += c.crowd; crowd[i].n++; }
  const crowdRated = crowd.some(c => c.n);
  const perWeek = st.dates.length ? (st.total / Math.max(1, Object.keys(st.weekMap).length)).toFixed(1).replace('.',',') : '0';
  const favCount = Array(7).fill(0); st.dates.forEach(d => favCount[wd(d)]++);
  const fav = st.total ? GIORNI_L[favCount.indexOf(Math.max(...favCount))] : '—';
  const recent = S.logs.slice().sort((a,b) => b.date.localeCompare(a.date)).slice(0, 10);
  return `
  <h1>Storico</h1>
  <div class="card" style="margin-top:14px">
    <div class="row between" style="margin-bottom:12px">
      <button class="btn sm" data-act="cal-prev">‹</button>
      <h3>${MESI[m]} ${y} <span class="mut sm">· ${mCount} allenamenti</span></h3>
      <button class="btn sm" data-act="cal-next">›</button>
    </div>
    <div class="cal">${cells}</div>
    <div class="row wrap xs mut" style="margin-top:12px;gap:12px"><span>🟧 con GPS</span><span>🟫 manuale</span><span>📝 allenamento registrato</span><span>Tocca un giorno per dettagli</span></div>
  </div>
  <div class="grid2">
    <div class="mini"><b>${st.total}</b><span>Allenamenti totali</span></div>
    <div class="mini"><b>${perWeek}</b><span>Media a settimana</span></div>
    <div class="mini"><b>${st.bestStreak}🔥</b><span>Record giorni di fila</span></div>
    <div class="mini"><b>${st.bestWeekStreak}📆</b><span>Record settimane ok</span></div>
    <div class="mini"><b>${st.weeksDone}</b><span>Settimane a obiettivo</span></div>
    <div class="mini"><b style="font-size:16px;padding:3px 0">${fav}</b><span>Giorno preferito</span></div>
  </div>
  <h2>👥 Quando è meno piena</h2>
  <div class="card">
    ${crowdRated ? crowd.map((c,i) => c.n ? `<div class="row" style="margin:6px 0"><span style="width:34px" class="sm"><b>${GIORNI[i]}</b></span><div class="bar grow" style="height:8px"><i style="width:${c.s/c.n/3*100}%;background:${c.s/c.n < 1.7 ? 'var(--ok)' : c.s/c.n < 2.4 ? 'var(--warn)' : 'var(--a2)'}"></i></div><span class="sm" style="width:26px;text-align:right">${c.s/c.n < 1.7 ? '😌' : c.s/c.n < 2.4 ? '😐' : '😤'}</span></div>` : '').join('') + '<div class="xs mut" style="margin-top:8px">Basato su quanto era piena quando hai fatto check-in.</div>'
      : '<div class="sm mut">Dopo ogni check-in indica quanto è piena la palestra: qui vedrai i giorni più tranquilli per andarci.</div>'}
  </div>
  <h2>📝 Ultimi allenamenti</h2>
  <div class="card">
    ${recent.length ? recent.map(l => `<button class="list-item" style="width:100%;text-align:left" data-log="${l.id}"><div class="grow"><b>${esc(l.dayName || 'Allenamento')}</b><div class="xs mut">${esc(fmtDate(l.date))} · ${(l.entries||[]).length} esercizi${l.duration ? ' · ' + l.duration + ' min' : ''}</div></div><span class="mut">›</span></button>`).join('')
      : '<div class="empty"><div class="e">📝</div>Nessun allenamento registrato. Dopo il check-in premi "Registra allenamento".</div>'}
  </div>`;
}

function vScheda(){
  const days = S.plan.days;
  return `
  <div class="row between"><h1>La mia scheda</h1></div>
  <p class="mut sm" style="margin:4px 0 14px">Copia qui la scheda del PT (dall'app Technogym). Durante l'allenamento i pesi si compilano da soli con l'ultima volta.</p>
  ${S.draft ? `<button class="btn pri full" style="margin-bottom:12px" data-act="go-workout">▶️ Allenamento in corso: ${esc(S.draft.dayName)}</button>` : ''}
  ${days.length ? days.map((d, di) => `
    <div class="card">
      <div class="row between" style="margin-bottom:6px">
        <h3 class="grow">${esc(d.name)}</h3>
        <button class="btn sm" data-act="edit-day" data-id="${d.id}">✏️</button>
        <button class="btn sm pri" data-act="start-day" data-id="${d.id}">▶ Inizia</button>
      </div>
      ${d.exercises.length ? d.exercises.map((e, ei) => `
        <div class="ex row">
          <div class="grow" data-act="edit-ex" data-day="${d.id}" data-id="${e.id}" style="cursor:pointer">
            <b>${esc(e.name)}</b>
            <div class="row wrap" style="gap:6px;margin-top:6px">
              <span class="tag">${esc(e.sets || '?')} × ${esc(e.reps || '?')}</span>
              ${e.weight ? `<span class="tag">${esc(e.weight)} kg</span>` : ''}
              ${e.rest ? `<span class="tag">⏱ ${esc(e.rest)}s</span>` : ''}
            </div>
            ${e.notes ? `<div class="xs mut" style="margin-top:6px">${esc(e.notes)}</div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px">
            <button class="btn sm" data-act="ex-up" data-day="${d.id}" data-i="${ei}" ${ei === 0 ? 'disabled style="opacity:.3"' : ''}>↑</button>
            <button class="btn sm" data-act="ex-down" data-day="${d.id}" data-i="${ei}" ${ei === d.exercises.length-1 ? 'disabled style="opacity:.3"' : ''}>↓</button>
          </div>
        </div>`).join('') : '<div class="sm mut" style="padding:8px 0">Nessun esercizio.</div>'}
      <button class="btn sm full" style="margin-top:10px" data-act="add-ex" data-day="${d.id}">＋ Esercizio</button>
    </div>`).join('') : `<div class="card empty"><div class="e">🏋️</div>Nessun giorno ancora.<br>Crea "Giorno A", "Giorno B"… come nella scheda del PT.</div>`}
  <div class="row" style="gap:10px">
    <button class="btn pri grow" data-act="add-day">＋ Nuovo giorno</button>
    <button class="btn grow" data-act="import-text">📋 Incolla testo</button>
  </div>
  ${!days.length ? '<button class="btn ghost full sm" style="margin-top:8px" data-act="example">Carica una scheda di esempio</button>' : ''}`;
}

function lastFor(name){
  const k = norm(name);
  const logs = S.logs.slice().sort((a,b) => b.date.localeCompare(a.date));
  for(const l of logs) for(const e of l.entries || []) if(norm(e.name) === k && (e.sets||[]).some(s => s.done)) return { date: l.date, sets: e.sets.filter(s => s.done) };
  return null;
}

function vWorkout(st){
  const d = S.draft;
  if(!d) return vScheda();
  const mins = Math.floor((Date.now() - d.start) / 60000);
  return `
  <div class="row between" style="margin-bottom:4px">
    <div><div class="mut sm">Allenamento in corso · ${mins} min</div><h1 style="font-size:26px">${esc(d.dayName)}</h1></div>
  </div>
  <p class="mut xs" style="margin:2px 0 12px">Premi ✓ a fine serie: parte il timer di recupero.</p>
  ${d.entries.map((e, ei) => {
    const lf = lastFor(e.name), pr = st.best[norm(e.name)];
    return `
    <div class="card">
      <div class="row between"><h3 class="grow">${esc(e.name)}</h3>${e.rest ? `<span class="tag">⏱ ${e.rest}s</span>` : ''}</div>
      <div class="xs mut" style="margin-top:4px">${e.target ? 'Scheda: ' + esc(e.target) + ' · ' : ''}${lf ? `Ultima volta: ${lf.sets.map(s => `${s.reps}×${s.weight || 0}`).join(', ')}` : 'Prima volta'}${pr ? ` · Record: ${pr} kg` : ''}</div>
      ${e.planNotes ? `<div class="xs" style="margin-top:4px;color:#ffb27a">📌 ${esc(e.planNotes)}</div>` : ''}
      <div class="sets"><span class="xs mut" style="text-align:center">#</span><span class="xs mut" style="text-align:center">Ripetizioni</span><span class="xs mut" style="text-align:center">Kg</span><span></span>
      ${e.sets.map((s, si) => `
        <span class="n">${si+1}</span>
        <input inputmode="numeric" value="${esc(s.reps)}" data-in="reps" data-e="${ei}" data-s="${si}">
        <input inputmode="decimal" value="${esc(s.weight)}" data-in="weight" data-e="${ei}" data-s="${si}">
        <button class="tick ${s.done ? 'on' : ''}" data-act="set-done" data-e="${ei}" data-s="${si}">✓</button>`).join('')}
      </div>
      <div class="row" style="margin-top:10px;gap:8px">
        <button class="btn sm grow" data-act="set-add" data-e="${ei}">＋ Serie</button>
        <button class="btn sm grow" data-act="set-del" data-e="${ei}">− Serie</button>
        <button class="btn sm" data-act="ex-note" data-e="${ei}">📝</button>
      </div>
      ${e.notes ? `<div class="xs mut" style="margin-top:8px">Nota: ${esc(e.notes)}</div>` : ''}
    </div>`; }).join('')}
  <button class="btn full" style="margin-bottom:10px" data-act="w-add-ex">＋ Aggiungi esercizio extra</button>
  <label>Note sull'allenamento</label>
  <textarea data-in="wnotes" placeholder="Come ti sei sentito, cosa cambiare la prossima volta…">${esc(d.notes || '')}</textarea>
  <button class="btn ok full" style="margin-top:14px" data-act="w-finish">🏁 Termina e salva</button>
  <button class="btn ghost full danger" style="margin-top:6px" data-act="w-cancel">Annulla allenamento</button>`;
}

function vTrofei(st){
  const pctLvl = Math.min(100, (st.xp - st.lvlFrom) / (st.lvlTo - st.lvlFrom) * 100);
  const exNames = {};
  for(const l of S.logs) for(const e of l.entries || []) if(maxWeight(e)) exNames[norm(e.name)] = e.name;
  const exList = Object.entries(exNames).sort((a,b) => a[1].localeCompare(b[1]));
  return `
  <h1>Trofei</h1>
  <div class="card" style="margin-top:14px">
    <div class="lvl"><div class="ring">${st.level}</div><div class="grow"><div class="mut xs">GRADO ATTUALE</div><h3 style="font-size:22px" class="grad-txt">${esc(st.rank)}</h3><div class="xs mut">${st.xp} XP totali · mancano ${st.lvlTo - st.xp} XP al prossimo grado</div></div></div>
    <div class="bar" style="margin:12px 0"><i style="width:${pctLvl}%"></i></div>
    <div class="ladder">${RANKS.map((r,i) => `<div class="${i+1 === st.level ? 'on' : i+1 < st.level ? 'past' : ''}">${i+1}. ${r}</div>`).join('')}</div>
  </div>
  <div class="card sm mut">
    <b style="color:var(--txt)">Come guadagni XP</b><br>
    Check-in +100 · con GPS +25 · giorno di fila +25 · allenamento registrato +50 · record personale +75 · settimana a obiettivo +200 · sfida +150 · sfida mensile +500
  </div>
  <h2>🏅 Trofei (${st.badges.length}/${BADGES.length})</h2>
  <div class="badges">
    ${BADGES.map(b => `<div class="bdg ${st.badges.includes(b.id) ? '' : 'lock'}"><div class="e">${b.icon}</div><b>${esc(b.name)}</b><span>${esc(b.desc)}</span></div>`).join('')}
  </div>
  <h2>📈 Progressi esercizi</h2>
  <div class="card">
    ${exList.length ? exList.map(([k, n]) => `<button class="list-item" style="width:100%;text-align:left" data-prog="${esc(k)}"><div class="grow"><b>${esc(n)}</b><div class="xs mut">Record: ${st.best[k] || 0} kg</div></div><span class="mut">›</span></button>`).join('')
      : '<div class="empty"><div class="e">📈</div>Registra qualche allenamento con i pesi e qui vedrai i tuoi progressi.</div>'}
  </div>
  ${st.prList.length ? `<h2>🏆 Ultimi record</h2><div class="card">${st.prList.slice(-6).reverse().map(p => `<div class="list-item"><span style="font-size:22px">🏆</span><div class="grow"><b>${esc(p.name)}</b> ${p.weight} kg<div class="xs mut">${esc(fmtDate(p.date))} · prima ${p.prev} kg</div></div></div>`).join('')}</div>` : ''}`;
}


/* ---------- calorie ---------- */
const kcalOf = d => (S.cal[d] || []).reduce((s,e) => s + (+e.kcal || 0), 0);
const fmtK = n => Math.round(n).toLocaleString('it-IT');
function addKcal(date, kcal, note){
  kcal = Math.round(num(kcal));
  if(!kcal || kcal < 0 || kcal > 20000){ toast('Scrivi un numero di calorie valido'); return false; }
  (S.cal[date] = S.cal[date] || []).push({ id: uid(), kcal, note: (note || '').trim().slice(0,40), ts: Date.now() });
  save(); return true;
}
function weekKcal(mon){
  const days = Array.from({ length: 7 }, (_, i) => { const k = ymd(addDays(mon, i)); return { k, v: kcalOf(k) }; });
  const logged = days.filter(d => d.v > 0);
  const tot = logged.reduce((s,d) => s + d.v, 0);
  return { days, tot, n: logged.length, avg: logged.length ? tot / logged.length : 0 };
}
function calCard(){
  const td = today(), w = weekKcal(mondayOf(new Date()));
  return `<div class="card">
    <div class="row between"><b>🍽️ Calorie di oggi</b><button class="btn sm" data-act="go-cal">Riepilogo ›</button></div>
    <div class="row" style="margin-top:10px;gap:8px">
      <input id="kcal-home" inputmode="numeric" placeholder="Quante kcal? Es. 650" enterkeyhint="done">
      <button class="btn pri" style="flex-shrink:0" data-act="kcal-home-add">＋ Aggiungi</button>
    </div>
    <div class="row between sm" style="margin-top:10px"><span>Oggi: <b>${fmtK(kcalOf(td))} kcal</b></span><span class="mut">Settimana: ${fmtK(w.tot)} kcal</span></div>
  </div>`;
}
function vCalorie(){
  const td = today();
  if(!kcalDay) kcalDay = td;
  if(!kcalMonth) kcalMonth = td.slice(0,7);
  const entries = S.cal[kcalDay] || [];
  const w = weekKcal(mondayOf(parseD(kcalDay)));
  const wMax = Math.max(1, ...w.days.map(d => d.v));
  const wEnd = addDays(mondayOf(parseD(kcalDay)), 6);
  const wLabel = `${parseD(w.days[0].k).getDate()} ${MESI[parseD(w.days[0].k).getMonth()].slice(0,3).toLowerCase()} – ${wEnd.getDate()} ${MESI[wEnd.getMonth()].slice(0,3).toLowerCase()}`;
  // mese: settimane (lun-dom) che toccano il mese, contando solo i giorni del mese
  const [y, m] = kcalMonth.split('-').map(Number);
  const first = new Date(y, m-1, 1), last = new Date(y, m, 0);
  const weeks = [];
  for(let mon = mondayOf(first); mon <= last; mon = addDays(mon, 7)){
    let tot = 0, n = 0;
    const from = mon < first ? first : mon, toD = addDays(mon, 6) > last ? last : addDays(mon, 6);
    for(let d = new Date(from); d <= toD; d = addDays(d, 1)){ const v = kcalOf(ymd(d)); if(v){ tot += v; n++; } }
    weeks.push({ label: `${from.getDate() === toD.getDate() ? from.getDate() : from.getDate() + '–' + toD.getDate()} ${MESI[m-1].slice(0,3).toLowerCase()}`, tot, n, cur: ymd(mondayOf(new Date())) === ymd(mon) });
  }
  const mTot = weeks.reduce((s,x) => s + x.tot, 0), mN = weeks.reduce((s,x) => s + x.n, 0);
  const wkMax = Math.max(1, ...weeks.map(x => x.tot));
  return `
  <h1>Calorie</h1>
  <p class="mut sm" style="margin:4px 0 14px">Segna quello che mangi quando ti va: puoi aggiungere più volte nello stesso giorno (colazione, pranzo…), si sommano da sole.</p>
  <div class="card">
    <div class="row between" style="margin-bottom:10px">
      <button class="btn sm" data-act="kd-prev">‹</button>
      <div style="text-align:center"><b style="text-transform:capitalize">${kcalDay === td ? 'Oggi' : esc(fmtDate(kcalDay))}</b><div class="xs mut">${kcalDay === td ? esc(fmtDate(td)) : ''}</div></div>
      <button class="btn sm" data-act="kd-next" ${kcalDay >= td ? 'disabled style="opacity:.3"' : ''}>›</button>
    </div>
    <div style="text-align:center;margin:6px 0 12px"><span style="font-size:40px;font-weight:900">${fmtK(kcalOf(kcalDay))}</span> <span class="mut">kcal</span></div>
    <div class="row" style="gap:8px">
      <input id="kcal-in" inputmode="numeric" placeholder="kcal" style="flex:1" enterkeyhint="done">
      <input id="kcal-note" placeholder="Nota (es. pranzo)" style="flex:1.4">
    </div>
    <button class="btn pri full" style="margin-top:8px" data-act="kcal-add">＋ Aggiungi a ${kcalDay === td ? 'oggi' : 'questo giorno'}</button>
    ${entries.length ? `<div style="margin-top:10px">${entries.map(e => `<div class="list-item"><div class="grow"><b>${fmtK(e.kcal)} kcal</b>${e.note ? ` <span class="mut sm">· ${esc(e.note)}</span>` : ''}<div class="xs mut">${new Date(e.ts).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'})}</div></div><button class="btn sm danger" data-act="kcal-del" data-id="${e.id}">✕</button></div>`).join('')}</div>` : ''}
  </div>
  <h2>📅 Settimana ${wLabel}</h2>
  <div class="card">
    ${w.days.map((d,i) => `<button class="row" style="width:100%;margin:7px 0" data-act="kd-pick" data-date="${d.k}"><span class="sm" style="width:34px;text-align:left;${d.k === kcalDay ? 'color:var(--a1)' : ''}"><b>${GIORNI[i]}</b></span><div class="bar grow" style="height:8px"><i style="width:${d.v/wMax*100}%"></i></div><span class="sm" style="width:72px;text-align:right">${d.v ? fmtK(d.v) : (d.k > td ? '' : '—')}</span></button>`).join('')}
    <div class="grid2" style="margin-top:12px">
      <div class="mini"><b>${fmtK(w.tot)}</b><span>Totale settimana (kcal)</span></div>
      <div class="mini"><b>${fmtK(w.avg)}</b><span>Media al giorno (${w.n} ${w.n === 1 ? 'giorno segnato' : 'giorni segnati'})</span></div>
    </div>
  </div>
  <h2>🗓️ Mese</h2>
  <div class="card">
    <div class="row between" style="margin-bottom:10px">
      <button class="btn sm" data-act="km-prev">‹</button><h3>${MESI[m-1]} ${y}</h3><button class="btn sm" data-act="km-next" ${kcalMonth >= td.slice(0,7) ? 'disabled style="opacity:.3"' : ''}>›</button>
    </div>
    ${weeks.map(x => `<div style="margin:10px 0"><div class="row between sm" style="margin-bottom:5px"><span>${x.cur ? '👉 ' : ''}Settimana ${x.label}</span><b>${x.tot ? fmtK(x.tot) + ' kcal' : '—'}</b></div><div class="bar" style="height:7px"><i style="width:${x.tot/wkMax*100}%"></i></div></div>`).join('')}
    <div class="grid2" style="margin-top:14px">
      <div class="mini"><b>${fmtK(mTot)}</b><span>Totale del mese (kcal)</span></div>
      <div class="mini"><b>${fmtK(mN ? mTot/mN : 0)}</b><span>Media al giorno (${mN} giorni segnati)</span></div>
    </div>
  </div>`;
}

function vSettings(){
  const s = S.settings;
  return `
  <h1>Impostazioni</h1>
  <div class="card" style="margin-top:14px">
    <label style="margin-top:0">Come ti chiamo</label>
    <input id="set-name" value="${esc(s.name)}">
    <label>Obiettivo allenamenti a settimana</label>
    <div class="seg" id="set-goal">${[2,3,4,5,6].map(n => `<button class="${s.goal === n ? 'on' : ''}" data-goal="${n}">${n}</button>`).join('')}</div>
  </div>
  <h2>📍 Posizione palestra</h2>
  <div class="card">
    <label style="margin-top:0">Nome del posto</label>
    <input id="set-label" value="${esc(s.gym.label)}">
    <div class="xs mut" style="margin-top:8px">Coordinate: ${s.gym.lat.toFixed(5)}, ${s.gym.lng.toFixed(5)}</div>
    <button class="btn full sm" style="margin-top:10px" data-act="gym-here">📍 Usa la mia posizione attuale</button>
    <button class="btn full sm ghost" style="margin-top:6px" data-act="gym-reset">Ripristina Metro Rebibbia</button>
    <label>Raggio di tolleranza: <b id="rad-v">${s.gym.radius} m</b></label>
    <input type="range" min="100" max="1500" step="50" value="${s.gym.radius}" id="set-radius" style="padding:0;background:none;border:0">
    <div class="list-item" style="margin-top:8px">
      <div class="grow"><b>Check-in automatico</b><div class="xs mut">Quando apri l'app ed entri nel raggio, il check-in parte da solo</div></div>
      <button class="toggle ${s.autoCheck ? 'on' : ''}" data-act="toggle-auto"></button>
    </div>
    <label>Check-in automatico solo dalle ore</label>
    <select id="set-from">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${s.autoFrom === h ? 'selected' : ''}>${pad(h)}:00</option>`).join('')}</select>
    <div class="xs mut" style="margin-top:6px">Utile se la mattina passi da Rebibbia per andare a lavoro.</div>
  </div>
  <h2>💾 Backup dati</h2>
  <div class="card">
    <p class="sm mut" style="margin-top:0">I dati stanno solo su questo iPhone. Fai un backup ogni tanto (salvalo su File/iCloud).</p>
    <div class="row" style="gap:10px"><button class="btn grow" data-act="export">⬇️ Esporta</button><button class="btn grow" data-act="import">⬆️ Importa</button></div>
    <input type="file" id="imp-file" accept="application/json,.json" style="display:none">
    <button class="btn ghost full danger sm" style="margin-top:12px" data-act="reset-all">Cancella tutti i dati</button>
  </div>
  <p class="xs mut" style="text-align:center">GymFire · app personale di ${esc(s.name)}</p>`;
}

/* ---------- render ---------- */
function render(){
  const st = computeAll();
  const views = { home: vHome, storico: vStorico, scheda: vScheda, workout: vWorkout, calorie: vCalorie, trofei: vTrofei, settings: vSettings };
  if(TAB === 'workout' && !S.draft) TAB = 'scheda';
  $('#app').innerHTML = (views[TAB] || vHome)(st);
  const tabs = [['home','🔥','Home'],['storico','📅','Storico'],[S.draft ? 'workout' : 'scheda','🏋️',S.draft ? 'In corso' : 'Scheda'],['calorie','🍽️','Calorie'],['trofei','🏆','Trofei'],['settings','⚙️','Altro']];
  $('#nav').innerHTML = tabs.map(([k,e,l]) => `<button class="${TAB === k || (k === 'scheda' && TAB === 'workout') ? 'on' : ''}" data-tab="${k}"><span class="e">${e}</span>${l}</button>`).join('');
  bindInputs();
}

const TAB_ORDER = ['home','storico','scheda','calorie','trofei','settings'];
const tabPos = t => TAB_ORDER.indexOf(t === 'workout' ? 'scheda' : t);
function go(tab){
  const d = tabPos(tab) - tabPos(TAB); TAB = tab; render(); window.scrollTo(0,0);
  const app = $('#app'); app.classList.remove('in-r', 'in-l');
  if(d){ void app.offsetWidth; app.classList.add(d > 0 ? 'in-r' : 'in-l'); }
}

/* ---------- allenamento ---------- */
function startWorkout(dayId){
  if(S.draft && !confirm('C\'è già un allenamento in corso. Lo sostituisco?')) { go('workout'); return; }
  const day = S.plan.days.find(d => d.id === dayId);
  const entries = (day ? day.exercises : []).map(e => {
    const lf = lastFor(e.name);
    const n = Math.max(1, parseInt(e.sets) || (lf ? lf.sets.length : 3));
    const sets = Array.from({ length: n }, (_, i) => {
      const prev = lf && (lf.sets[i] || lf.sets[lf.sets.length-1]);
      return { reps: prev ? prev.reps : (String(e.reps||'').match(/\d+/)||[''])[0], weight: prev ? prev.weight : (e.weight || ''), done: false };
    });
    return { name: e.name, target: `${e.sets || '?'}×${e.reps || '?'}${e.weight ? ' · ' + e.weight + 'kg' : ''}`, rest: parseInt(e.rest) || 0, planNotes: e.notes || '', notes: '', sets };
  });
  S.draft = { id: uid(), dayId: day ? day.id : null, dayName: day ? day.name : 'Allenamento libero', start: Date.now(), date: today(), entries, notes: '' };
  save(); go('workout'); keepAwake();
}

async function finishWorkout(){
  const d = S.draft; if(!d) return;
  const anyDone = d.entries.some(e => e.sets.some(s => s.done));
  if(!anyDone && !confirm('Non hai spuntato nessuna serie. Salvo lo stesso?')) return;
  const before = computeAll();
  const log = { id: d.id, date: d.date, dayId: d.dayId, dayName: d.dayName, duration: Math.round((Date.now() - d.start)/60000), notes: d.notes,
    entries: d.entries.map(e => ({ name: e.name, notes: e.notes, sets: e.sets.map(s => ({ reps: s.reps, weight: s.weight, done: !!s.done })) })) };
  S.logs.push(log);
  // se non c'era check-in per quel giorno, lo aggiungo (manuale)
  if(!S.checkins.some(c => c.date === d.date)) S.checkins.push({ date: d.date, ts: Date.now(), gps: false, dist: null, crowd: null, manual: true });
  S.draft = null; stopTimer(); save();
  const after = computeAll();
  const newPR = after.prList.slice(before.prList.length);
  TAB = 'home'; render(); window.scrollTo(0,0);
  if(newPR.length) confetti();
  toast(`🏁 Allenamento salvato · +${after.xp - before.xp} XP${newPR.length ? `<br>🏆 Nuovi record: ${newPR.map(p => esc(p.name) + ' ' + p.weight + 'kg').join(', ')}` : ''}`, 4200);
  checkNewBadges();
}

let wakeLock = null;
async function keepAwake(){ try{ if('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } }catch(e){} }

/* ---------- timer recupero ---------- */
let TM = null;
function startTimer(sec, name){
  if(!sec) return;
  stopTimer();
  TM = { end: Date.now() + sec*1000, total: sec, name, fired: false, iv: setInterval(drawTimer, 250) };
  drawTimer();
}
function stopTimer(){ if(TM){ clearInterval(TM.iv); TM = null; } $('#timer-slot').innerHTML = ''; }
function drawTimer(){
  if(!TM) return;
  const left = Math.ceil((TM.end - Date.now())/1000);
  if(left <= 0 && !TM.fired){ TM.fired = true; beep(3); try{ navigator.vibrate && navigator.vibrate([300,100,300]); }catch(e){} }
  const l = Math.max(0, left);
  // il riquadro si crea una volta sola: poi si aggiornano solo testo e barra (niente sfarfallio)
  let box = document.getElementById('timer-box');
  if(!box){
    $('#timer-slot').innerHTML = `<div class="timer" id="timer-box">
    <div class="row between"><div><div class="xs mut" id="t-name"></div><div class="t" id="t-time"></div></div>
    <div class="row" style="gap:6px"><button class="btn sm" data-act="t-add">+15s</button><button class="btn sm pri" data-act="t-stop" id="t-btn">Salta</button></div></div>
    <div class="bar" style="margin-top:8px;height:6px"><i id="t-bar" style="transition:none"></i></div></div>`;
    box = document.getElementById('timer-box');
  }
  const set = (id, v) => { const el = document.getElementById(id); if(el && el.textContent !== v) el.textContent = v; };
  set('t-name', 'RECUPERO · ' + TM.name);
  set('t-time', left <= 0 ? 'VAI! 💥' : `${Math.floor(l/60)}:${pad(l%60)}`);
  set('t-btn', left <= 0 ? 'OK' : 'Salta');
  box.classList.toggle('end', left <= 0);
  const bar = document.getElementById('t-bar'); if(bar) bar.style.width = Math.max(0, l/TM.total*100) + '%';
  if(left < -20) stopTimer();
}

/* ---------- form modali ---------- */
function exForm(dayId, exId){
  const day = S.plan.days.find(d => d.id === dayId);
  const e = exId ? day.exercises.find(x => x.id === exId) : { name:'', sets:'3', reps:'10', weight:'', rest:'90', notes:'' };
  openModal(`
    <h3 style="font-size:20px">${exId ? 'Modifica esercizio' : 'Nuovo esercizio'}</h3>
    <label>Esercizio</label><input id="f-name" value="${esc(e.name)}" placeholder="Es. Panca piana">
    <div class="grid2">
      <div><label>Serie</label><input id="f-sets" inputmode="numeric" value="${esc(e.sets)}"></div>
      <div><label>Ripetizioni</label><input id="f-reps" value="${esc(e.reps)}" placeholder="10 o 8-12"></div>
      <div><label>Peso (kg)</label><input id="f-weight" inputmode="decimal" value="${esc(e.weight)}"></div>
      <div><label>Recupero (sec)</label><input id="f-rest" inputmode="numeric" value="${esc(e.rest)}"></div>
    </div>
    <label>Note (macchinario, regolazioni, tecnica…)</label><textarea id="f-notes">${esc(e.notes)}</textarea>
    <button class="btn pri full" style="margin-top:14px" data-act="ex-save" data-day="${dayId}" data-id="${exId || ''}">Salva</button>
    ${exId ? `<button class="btn ghost full danger" style="margin-top:6px" data-act="ex-del" data-day="${dayId}" data-id="${exId}">Elimina esercizio</button>` : ''}`);
  setTimeout(() => !exId && $('#f-name') && $('#f-name').focus(), 250);
}
function dayForm(dayId){
  const d = dayId ? S.plan.days.find(x => x.id === dayId) : { name: `Giorno ${String.fromCharCode(65 + S.plan.days.length)}` };
  openModal(`
    <h3 style="font-size:20px">${dayId ? 'Modifica giorno' : 'Nuovo giorno'}</h3>
    <label>Nome</label><input id="f-dname" value="${esc(d.name)}" placeholder="Es. Giorno A · Petto e tricipiti">
    <button class="btn pri full" style="margin-top:14px" data-act="day-save" data-id="${dayId || ''}">Salva</button>
    ${dayId ? `<button class="btn ghost full danger" style="margin-top:6px" data-act="day-del" data-id="${dayId}">Elimina giorno</button>` : ''}`);
}

function parseText(txt){
  // Formato libero, una riga per esercizio. Es: "Panca piana 4x10 60kg 90s"
  // Le righe che finiscono con ":" o iniziano con "#" diventano un nuovo giorno.
  const days = []; let cur = null;
  for(let raw of txt.split(/\r?\n/)){
    const line = raw.trim(); if(!line) continue;
    if(/^#/.test(line) || /:$/.test(line) || /^giorno\b/i.test(line)){ cur = { id: uid(), name: line.replace(/^#+\s*/,'').replace(/:$/,''), exercises: [] }; days.push(cur); continue; }
    if(!cur){ cur = { id: uid(), name: 'Giorno ' + String.fromCharCode(65 + S.plan.days.length), exercises: [] }; days.push(cur); }
    let rest = line, sets = '', reps = '', weight = '', restS = '';
    let m = rest.match(/(\d+)\s*[x×]\s*(\d+(?:\s*-\s*\d+)?)/i); if(m){ sets = m[1]; reps = m[2].replace(/\s/g,''); rest = rest.replace(m[0], ' '); }
    m = rest.match(/(\d+(?:[.,]\d+)?)\s*kg/i); if(m){ weight = m[1].replace(',','.'); rest = rest.replace(m[0], ' '); }
    m = rest.match(/(\d+)\s*(?:s|sec|")\b/i) || rest.match(/rec(?:upero)?\.?\s*(\d+)/i); if(m){ restS = m[1]; rest = rest.replace(m[0], ' '); }
    m = rest.match(/(\d+)\s*(?:'|min)/i); if(m && !restS){ restS = String(parseInt(m[1])*60); rest = rest.replace(m[0], ' '); }
    const name = rest.replace(/[-–|,;]+/g,' ').replace(/\s+/g,' ').trim();
    if(name) cur.exercises.push({ id: uid(), name, sets, reps, weight, rest: restS, notes: '' });
  }
  return days;
}

/* ---------- eventi ---------- */
document.addEventListener('click', async e => {
  ensureAudio();
  const t = e.target.closest('[data-act],[data-tab],[data-day],[data-crowd],[data-log],[data-prog],[data-goal]');
  if(!t) return;
  if(t.dataset.tab){ go(t.dataset.tab); return; }
  if(t.dataset.crowd){
    const c = S.checkins.find(x => x.date === today()); if(c){ c.crowd = +t.dataset.crowd; save(); }
    document.querySelectorAll('.crowd button').forEach(b => b.classList.toggle('on', b === t)); return;
  }
  if(t.dataset.goal){ S.settings.goal = +t.dataset.goal; save(); render(); return; }
  if(t.dataset.log){ showLog(t.dataset.log); return; }
  if(t.dataset.prog){ showProgress(t.dataset.prog); return; }
  if(t.dataset.day && !t.dataset.act){ showDay(t.dataset.day); return; }
  const a = t.dataset.act, D = t.dataset;
  const day = D.day ? S.plan.days.find(x => x.id === D.day) : null;
  switch(a){
    case 'checkin': doCheckin(); break;
    case 'go-cal': kcalDay = today(); kcalMonth = null; go('calorie'); break;
    case 'kcal-home-add': { const i = $('#kcal-home'); if(addKcal(today(), i.value, '')){ render(); toast(`🍽️ Aggiunte ${fmtK(num(i.value))} kcal · oggi ${fmtK(kcalOf(today()))} kcal`); } break; }
    case 'kcal-add': if(addKcal(kcalDay, $('#kcal-in').value, $('#kcal-note').value)) render(); break;
    case 'kcal-del': S.cal[kcalDay] = (S.cal[kcalDay] || []).filter(e => e.id !== D.id); if(!S.cal[kcalDay].length) delete S.cal[kcalDay]; save(); render(); break;
    case 'kd-prev': kcalDay = ymd(addDays(parseD(kcalDay), -1)); kcalMonth = kcalDay.slice(0,7); render(); break;
    case 'kd-next': if(kcalDay < today()){ kcalDay = ymd(addDays(parseD(kcalDay), 1)); kcalMonth = kcalDay.slice(0,7); render(); } break;
    case 'kd-pick': if(D.date <= today()){ kcalDay = D.date; render(); } break;
    case 'km-prev': case 'km-next': { const [yy, mm] = kcalMonth.split('-').map(Number); const nd = new Date(yy, mm - 1 + (a === 'km-prev' ? -1 : 1), 1); kcalMonth = ymd(nd).slice(0,7); render(); break; }
    case 'cele-close': $('#cele') && $('#cele').remove(); checkNewBadges(); break;
    case 'cele-workout': $('#cele') && $('#cele').remove(); checkNewBadges(); pickDay(); break;
    case 'start-workout': if(S.draft) go('workout'); else pickDay(); break;
    case 'go-workout': go('workout'); break;
    case 'start-day': closeModal(); startWorkout(D.id); break;
    case 'free-workout': closeModal(); startWorkout(null); break;
    case 'cal-prev': calMonth.setMonth(calMonth.getMonth()-1); render(); break;
    case 'cal-next': calMonth.setMonth(calMonth.getMonth()+1); render(); break;
    case 'add-day': dayForm(); break;
    case 'edit-day': dayForm(D.id); break;
    case 'day-save': {
      const name = $('#f-dname').value.trim() || 'Giorno';
      if(D.id){ S.plan.days.find(x => x.id === D.id).name = name; } else S.plan.days.push({ id: uid(), name, exercises: [] });
      save(); closeModal(); render(); break; }
    case 'day-del': if(confirm('Eliminare questo giorno e i suoi esercizi?')){ S.plan.days = S.plan.days.filter(x => x.id !== D.id); save(); closeModal(); render(); } break;
    case 'add-ex': exForm(D.day); break;
    case 'edit-ex': exForm(D.day, D.id); break;
    case 'ex-save': {
      const v = id => $(id).value.trim();
      const data = { name: v('#f-name') || 'Esercizio', sets: v('#f-sets'), reps: v('#f-reps'), weight: v('#f-weight').replace(',','.'), rest: v('#f-rest'), notes: v('#f-notes') };
      if(D.id) Object.assign(day.exercises.find(x => x.id === D.id), data); else day.exercises.push({ id: uid(), ...data });
      save(); closeModal(); render(); break; }
    case 'ex-del': day.exercises = day.exercises.filter(x => x.id !== D.id); save(); closeModal(); render(); break;
    case 'ex-up': case 'ex-down': {
      const i = +D.i, j = a === 'ex-up' ? i-1 : i+1;
      [day.exercises[i], day.exercises[j]] = [day.exercises[j], day.exercises[i]]; save(); render(); break; }
    case 'import-text': openModal(`
      <h3 style="font-size:20px">Incolla la scheda</h3>
      <p class="sm mut">Una riga per esercizio. Le righe che finiscono con ":" diventano un nuovo giorno. Esempio:</p>
      <pre class="sm" style="background:var(--card2);padding:10px;border-radius:12px;white-space:pre-wrap;margin:0">Giorno A - Petto:
Panca piana 4x10 60kg 90s
Croci ai cavi 3x12 15kg 60s
Giorno B - Gambe:
Leg press 4x12 120kg 2min</pre>
      <textarea id="f-txt" style="min-height:180px;margin-top:12px" placeholder="Incolla qui…"></textarea>
      <button class="btn pri full" style="margin-top:12px" data-act="import-go">Importa</button>`); break;
    case 'import-go': {
      const days = parseText($('#f-txt').value);
      const n = days.reduce((s,d) => s + d.exercises.length, 0);
      if(!n){ toast('Non ho trovato esercizi nel testo'); break; }
      S.plan.days.push(...days); save(); closeModal(); render(); toast(`✅ Importati ${days.length} giorni e ${n} esercizi`); break; }
    case 'example':
      S.plan.days.push(...parseText(`Giorno A · Petto e tricipiti:\nPanca piana bilanciere 4x8-10 60kg 120s\nSpinte manubri inclinata 3x10 22kg 90s\nCroci ai cavi 3x12 15kg 60s\nPushdown tricipiti 3x12 25kg 60s\nGiorno B · Schiena e bicipiti:\nLat machine 4x10 55kg 90s\nRematore manubrio 3x10 26kg 90s\nPulley basso 3x12 50kg 60s\nCurl bilanciere 3x10 25kg 60s\nGiorno C · Gambe e spalle:\nLeg press 4x12 140kg 120s\nLeg extension 3x12 45kg 60s\nLento avanti manubri 3x10 18kg 90s\nAlzate laterali 3x15 8kg 45s`));
      save(); render(); toast('Scheda di esempio caricata: modificala come vuoi'); break;
    case 'set-done': {
      const ent = S.draft.entries[+D.e], s = ent.sets[+D.s];
      s.done = !s.done; save(); render();
      if(s.done){ keepAwake(); startTimer(ent.rest, ent.name); }
      break; }
    case 'set-add': { const ent = S.draft.entries[+D.e]; const l = ent.sets[ent.sets.length-1] || { reps:'', weight:'' }; ent.sets.push({ reps: l.reps, weight: l.weight, done: false }); save(); render(); break; }
    case 'set-del': { const ent = S.draft.entries[+D.e]; if(ent.sets.length > 1){ ent.sets.pop(); save(); render(); } break; }
    case 'ex-note': {
      const ent = S.draft.entries[+D.e];
      openModal(`<h3 style="font-size:20px">Nota · ${esc(ent.name)}</h3><textarea id="f-enote" style="margin-top:12px">${esc(ent.notes)}</textarea><button class="btn pri full" style="margin-top:12px" data-act="ex-note-save" data-e="${D.e}">Salva</button>`);
      break; }
    case 'ex-note-save': S.draft.entries[+D.e].notes = $('#f-enote').value.trim(); save(); closeModal(); render(); break;
    case 'w-add-ex': openModal(`<h3 style="font-size:20px">Esercizio extra</h3><label>Nome</label><input id="f-xname" placeholder="Es. Plank"><div class="grid2"><div><label>Serie</label><input id="f-xsets" inputmode="numeric" value="3"></div><div><label>Recupero (sec)</label><input id="f-xrest" inputmode="numeric" value="60"></div></div><button class="btn pri full" style="margin-top:14px" data-act="w-add-go">Aggiungi</button>`); break;
    case 'w-add-go': {
      const name = $('#f-xname').value.trim(); if(!name) break;
      const n = Math.max(1, parseInt($('#f-xsets').value) || 3); const lf = lastFor(name);
      S.draft.entries.push({ name, target: '', rest: parseInt($('#f-xrest').value) || 0, planNotes: '', notes: '', sets: Array.from({ length: n }, (_, i) => { const p = lf && (lf.sets[i] || lf.sets[lf.sets.length-1]); return { reps: p ? p.reps : '', weight: p ? p.weight : '', done: false }; }) });
      save(); closeModal(); render(); break; }
    case 'w-finish': finishWorkout(); break;
    case 'w-cancel': if(confirm('Annullare? Le serie segnate andranno perse.')){ S.draft = null; stopTimer(); save(); go('scheda'); } break;
    case 't-add': if(TM){ TM.end = Math.max(TM.end, Date.now()) + 15000; TM.total += 15; TM.fired = false; drawTimer(); } break;
    case 't-stop': stopTimer(); break;
    case 'day-checkin': closeModal(); doCheckin({ date: D.date, past: D.date !== today() }); break;
    case 'day-uncheck': if(confirm('Rimuovere il check-in di questo giorno?')){ S.checkins = S.checkins.filter(c => c.date !== D.date); save(); closeModal(); render(); } break;
    case 'log-del': if(confirm('Eliminare questo allenamento registrato?')){ S.logs = S.logs.filter(l => l.id !== D.id); save(); closeModal(); render(); } break;
    case 'gym-here': try{ toast('📍 Rilevo la posizione…'); const p = await getPos(12000); S.settings.gym.lat = p.coords.latitude; S.settings.gym.lng = p.coords.longitude; if(S.settings.gym.label === 'Metro Rebibbia') S.settings.gym.label = 'La mia palestra'; save(); render(); toast('✅ Posizione palestra salvata'); }catch(err){ toast('⚠️ Posizione non disponibile. Controlla i permessi in Impostazioni › Privacy › Localizzazione.'); } break;
    case 'gym-reset': Object.assign(S.settings.gym, { lat: REBIBBIA.lat, lng: REBIBBIA.lng, label: 'Metro Rebibbia' }); save(); render(); break;
    case 'toggle-auto': S.settings.autoCheck = !S.settings.autoCheck; save(); render(); break;
    case 'export': exportData(); break;
    case 'import': $('#imp-file').click(); break;
    case 'reset-all': if(confirm('Cancellare TUTTI i dati? Non si torna indietro.') && confirm('Sicuro sicuro?')){ S = clone(DEF); save(); go('home'); } break;
  }
});

function bindInputs(){
  [['#kcal-home','kcal-home-add'],['#kcal-in','kcal-add'],['#kcal-note','kcal-add']].forEach(([sel, act]) => { const el = $(sel); if(el) el.addEventListener('keydown', ev => { if(ev.key === 'Enter'){ ev.preventDefault(); const b = document.querySelector(`[data-act="${act}"]`); if(b) b.click(); } }); });
  document.querySelectorAll('[data-in]').forEach(el => {
    el.addEventListener('input', () => {
      if(!S.draft) return;
      if(el.dataset.in === 'wnotes') S.draft.notes = el.value;
      else S.draft.entries[+el.dataset.e].sets[+el.dataset.s][el.dataset.in] = el.value.replace(',','.');
      save();
    });
  });
  const n = $('#set-name'); if(n) n.addEventListener('change', () => { S.settings.name = n.value.trim() || 'Campione'; save(); });
  const lb = $('#set-label'); if(lb) lb.addEventListener('change', () => { S.settings.gym.label = lb.value.trim() || 'Palestra'; save(); });
  const r = $('#set-radius'); if(r) r.addEventListener('input', () => { S.settings.gym.radius = +r.value; $('#rad-v').textContent = r.value + ' m'; save(); });
  const f = $('#set-from'); if(f) f.addEventListener('change', () => { S.settings.autoFrom = +f.value; save(); });
  const imp = $('#imp-file'); if(imp) imp.addEventListener('change', importData);
}

function pickDay(){
  const days = S.plan.days;
  openModal(`<h3 style="font-size:20px">Che allenamento fai oggi?</h3>
    <div style="margin-top:12px;display:flex;flex-direction:column;gap:8px">
      ${days.map(d => `<button class="btn full" style="justify-content:space-between" data-act="start-day" data-id="${d.id}"><span>${esc(d.name)}</span><span class="mut sm">${d.exercises.length} esercizi ›</span></button>`).join('')}
      <button class="btn full ghost" data-act="free-workout">Allenamento libero (senza scheda)</button>
    </div>
    ${!days.length ? '<p class="sm mut">Suggerimento: inserisci la scheda del PT nella sezione Scheda, così i pesi si compilano da soli.</p>' : ''}`);
}

function showDay(k){
  const c = S.checkins.find(x => x.date === k);
  const logs = S.logs.filter(l => l.date === k);
  const future = k > today();
  openModal(`<h3 style="font-size:20px;text-transform:capitalize">${esc(fmtDate(k))}</h3>
    <div style="margin:12px 0">${c ? `<div class="chip" style="font-size:14px">${c.gps ? '📍 Check-in con GPS' : '✋ Check-in manuale'}${c.ts ? ' · ' + new Date(c.ts).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}) : ''}${c.crowd ? ' · ' + ['','😌 vuota','😐 normale','😤 piena'][c.crowd] : ''}</div>` : `<span class="mut">${future ? 'Giorno futuro.' : 'Nessun check-in.'}</span>`}</div>
    ${logs.map(l => `<button class="btn full" style="justify-content:space-between;margin-bottom:8px" data-log="${l.id}"><span>📝 ${esc(l.dayName)}</span><span class="mut">›</span></button>`).join('')}
    ${!future ? (c ? `<button class="btn ghost full danger" data-act="day-uncheck" data-date="${k}">Rimuovi check-in</button>` : `<button class="btn pri full" data-act="day-checkin" data-date="${k}">✅ ${k === today() ? 'Fai check-in' : 'Ci sono andato, segnalo'}</button>`) : ''}`);
}

function showLog(id){
  const l = S.logs.find(x => x.id === id); if(!l) return;
  openModal(`<h3 style="font-size:20px">${esc(l.dayName)}</h3><div class="mut sm" style="margin:4px 0 12px">${esc(fmtDate(l.date))}${l.duration ? ' · ' + l.duration + ' min' : ''}</div>
    ${l.entries.map(e => `<div class="ex"><b>${esc(e.name)}</b><div class="row wrap" style="gap:6px;margin-top:6px">${e.sets.filter(s => s.done).map(s => `<span class="tag">${esc(s.reps)} × ${esc(s.weight || 0)}kg</span>`).join('') || '<span class="xs mut">nessuna serie segnata</span>'}</div>${e.notes ? `<div class="xs mut" style="margin-top:6px">${esc(e.notes)}</div>` : ''}</div>`).join('')}
    ${l.notes ? `<div class="card sm" style="margin-top:12px">📝 ${esc(l.notes)}</div>` : ''}
    <button class="btn ghost full danger" style="margin-top:10px" data-act="log-del" data-id="${l.id}">Elimina allenamento</button>`);
}

function showProgress(k){
  const pts = [];
  for(const l of S.logs.slice().sort((a,b) => a.date.localeCompare(b.date))) for(const e of l.entries || []) if(norm(e.name) === k){ const w = maxWeight(e); if(w) pts.push({ d: l.date, w, sets: e.sets.filter(s => s.done) }); }
  if(!pts.length) return;
  const name = (S.logs.flatMap(l => l.entries).find(e => norm(e.name) === k) || {}).name || k;
  const W = 320, H = 140, P = 18;
  const min = Math.min(...pts.map(p => p.w)), max = Math.max(...pts.map(p => p.w));
  const span = max - min || 1;
  const xy = pts.map((p,i) => [P + (pts.length === 1 ? (W-2*P)/2 : i*(W-2*P)/(pts.length-1)), H - P - (p.w-min)/span*(H-2*P)]);
  const path = xy.map((p,i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  openModal(`<h3 style="font-size:20px">${esc(name)}</h3><div class="mut sm" style="margin:4px 0 12px">Peso massimo per allenamento · record ${max} kg</div>
    <svg viewBox="0 0 ${W} ${H}" style="width:100%;background:var(--card2);border-radius:14px">
      <defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#ff7a00"/><stop offset="1" stop-color="#ff2d55"/></linearGradient></defs>
      <path d="${path}" fill="none" stroke="url(#lg)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      ${xy.map((p,i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${pts[i].w === max ? '#ffcc00' : '#ff5a3c'}"/>`).join('')}
      <text x="${P}" y="14" fill="#8d8d9e" font-size="11">${max} kg</text><text x="${P}" y="${H-4}" fill="#8d8d9e" font-size="11">${min} kg</text>
    </svg>
    <div style="margin-top:10px">${pts.slice().reverse().map(p => `<div class="list-item"><div class="grow sm"><b>${esc(fmtDate(p.d))}</b><div class="xs mut">${p.sets.map(s => `${s.reps}×${s.weight}`).join(' · ')}</div></div><b>${p.w} kg</b></div>`).join('')}</div>`);
}

async function exportData(){
  const json = JSON.stringify(S, null, 1);
  const name = `gymfire-backup-${today()}.json`;
  try{
    const file = new File([json], name, { type: 'application/json' });
    if(navigator.canShare && navigator.canShare({ files: [file] })){ await navigator.share({ files: [file], title: 'Backup GymFire' }); return; }
  }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
function importData(e){
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = () => {
    try{
      const d = JSON.parse(r.result);
      if(!d || !Array.isArray(d.checkins)) throw new Error('formato');
      if(!confirm('Sostituire i dati attuali con il backup?')) return;
      localStorage.setItem(KEY, JSON.stringify(d)); S = load(); go('home'); toast('✅ Backup ripristinato');
    }catch(err){ toast('⚠️ File di backup non valido'); }
  };
  r.readAsText(f);
}

/* ---------- avvio ---------- */
async function autoCheck(){
  const s = S.settings;
  const forced = new URLSearchParams(location.search).has('checkin');
  if(S.checkins.some(c => c.date === today())) return;
  if(!forced && (!s.autoCheck || new Date().getHours() < s.autoFrom)) return;
  await doCheckin({ auto: true, silent: true });
}
/* ---------- swipe a destra / sinistra tra le schede (come Instagram) ---------- */
function setupSwipe(order, cur, goTo){
  const app = document.getElementById('app');
  let x0 = 0, y0 = 0, t0 = 0, dx = 0, mode = 'off';
  const set = (x, o) => { app.style.setProperty('--sx', x + 'px'); app.style.setProperty('--so', o); };
  const reset = () => { app.classList.remove('sw', 'snap'); app.style.removeProperty('--sx'); app.style.removeProperty('--so'); };
  const blocked = el => document.querySelector('.modal-bg,.cele') || (el.closest && el.closest('input,textarea,select,.chips,.ladder,[data-noswipe]'));
  document.addEventListener('touchstart', e => {
    if(e.touches.length !== 1 || mode === 'anim' || blocked(e.target)){ if(mode !== 'anim') mode = 'off'; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dx = 0; mode = 'wait';
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if(mode === 'off' || mode === 'anim') return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if(mode === 'wait'){
      if(Math.abs(mx) < 10 && Math.abs(my) < 10) return;
      if(Math.abs(mx) < Math.abs(my) * 1.3){ mode = 'off'; return; }
      mode = 'drag'; app.classList.remove('in-r', 'in-l', 'in-u', 'snap'); app.classList.add('sw');
    }
    e.preventDefault();
    const i = order.indexOf(cur()), edge = (mx > 0 && i <= 0) || (mx < 0 && i >= order.length - 1);
    dx = edge ? mx * .22 : mx;
    set(dx, 1 - Math.min(Math.abs(dx) / innerWidth, .55));
  }, { passive: false });
  const end = () => {
    if(mode !== 'drag'){ if(mode !== 'anim') mode = 'off'; return; }
    const i = order.indexOf(cur()), v = Math.abs(dx) / Math.max(1, Date.now() - t0);
    const j = i + (dx < 0 ? 1 : -1);
    const ok = j >= 0 && j < order.length && (Math.abs(dx) > innerWidth * .22 || (Math.abs(dx) > 35 && v > .45));
    app.classList.add('snap');
    if(ok){
      mode = 'anim'; set(dx < 0 ? -innerWidth * .45 : innerWidth * .45, 0);
      setTimeout(() => { reset(); mode = 'off'; goTo(order[j]); if(navigator.vibrate) navigator.vibrate(8); }, 150);
    } else {
      set(0, 1); setTimeout(() => { if(mode !== 'drag') reset(); }, 240); mode = 'off';
    }
  };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
}
setupSwipe(TAB_ORDER, () => TAB === 'workout' ? 'scheda' : TAB, k => go(k === 'scheda' && S.draft ? 'workout' : k));
render();
S.seenBadges = S.seenBadges.filter(id => BADGES.some(b => b.id === id)); save();
if(S.draft) keepAwake();
setTimeout(autoCheck, 800);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible'){ render(); setTimeout(autoCheck, 500); } });
setInterval(() => { if(TAB === 'workout' && !document.querySelector('input:focus,textarea:focus')) { const m = document.querySelector('#app .mut.sm'); if(m && S.draft) m.textContent = `Allenamento in corso · ${Math.floor((Date.now() - S.draft.start)/60000)} min`; } }, 30000);
if('serviceWorker' in navigator && location.protocol === 'https:'){ navigator.serviceWorker.register('sw.js').catch(() => {}); }
