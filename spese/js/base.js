/* =========================================================
   Resto — sai quanto puoi spendere (assistente: Spiccio)
   Dati salvati solo sul telefono (localStorage)
   ========================================================= */
const COLORS = ['#19e3a1','#0bb5ff','#ff9f43','#ff5c7a','#a66bff','#ffd93d','#f368e0','#9aa5a0'];
const BASE_CATS = [
  ['cibo','🍔','Bar, cibo e uscite'],
  ['spesa','🛒','Spesa e supermercato'],
  ['bollette','💡','Bollette (luce, gas, acqua)'],
  ['casa','🏠','Casa e affitto'],
  ['telefono','📱','Telefono e internet'],
  ['auto','🚗','Auto e trasporti'],
  ['streaming','📺','Streaming e intrattenimento'],
  ['app','💻','App, software e cloud'],
  ['gaming','🎮','Gaming'],
  ['shopping','👕','Vestiti e shopping'],
  ['palestra','🏋️','Palestra e sport'],
  ['salute','💊','Salute e farmacia'],
  ['assicurazioni','🛡️','Assicurazioni'],
  ['rate','💳','Rate e finanziamenti'],
  ['regali','🎁','Regali'],
  ['altro','📦','Altro'],
];
const CATS = [];   // categorie in uso (con i nomi e l'ordine scelti nelle impostazioni)
/* impostazioni dell'app: valgono per tutti i conti di questo telefono */
const UKEY = 'spese_ui';
const UI = Object.assign({ navOrder: ['home','list','goal','conto','cards'], navHidden: [], catOrder: [], catHidden: [], customCats: [], catNames: {}, catEmoji: {}, homeHidden: [], open: {}, dial: { scan: 1, new: 1, privacy: 1, calc: 1, ai: 1 }, big: false },
  (() => { try{ return JSON.parse(localStorage.getItem(UKEY)) || {}; }catch(e){ return {}; } })());
const saveUI = () => { if(typeof RESTORING !== 'undefined' && RESTORING) return; try{ localStorage.setItem(UKEY, JSON.stringify(UI)); saveDone('ui', true); }catch(e){ saveDone('ui', false); } };
function rebuildCats(){
  const all = [...BASE_CATS, ...UI.customCats].map(c => [c[0], UI.catEmoji[c[0]] || c[1], UI.catNames[c[0]] || c[2]]);
  const pos = id => { const k = UI.catOrder.indexOf(id); return id === 'altro' ? 1e6 : k >= 0 ? k : 1000 + all.findIndex(c => c[0] === id); };
  CATS.splice(0, CATS.length, ...all.sort((a, b) => pos(a[0]) - pos(b[0])));
}
rebuildCats();
const catsVisible = () => CATS.filter(c => !UI.catHidden.includes(c[0]));
const catShort = c => c[2].replace(/\s*\(.*\)\s*/, '');
const catOpts = sel => CATS.filter(c => !UI.catHidden.includes(c[0]) || c[0] === sel).map(c => `<option value="${c[0]}" ${sel === c[0] ? 'selected' : ''}>${c[1]} ${esc(c[2])}</option>`).join('');
/* conti: ognuno ha i suoi dati separati (es. il mio, quello di mamma, quello della nonna) */
// se i dati salvati non si leggono non riparto da zero: faccio una copia di emergenza e fermo i salvataggi,
// così il primo salvataggio non cancella i dati veri (che si possono ancora recuperare)
let DATA_BROKEN = '', RESTORING = false;
const SAVE_FAIL = {};  // salvataggi che non sono riusciti: finché ce n'è uno resta l'avviso rosso
function saveDone(k, ok){ if(ok){ if(!SAVE_FAIL[k]) return; delete SAVE_FAIL[k]; } else SAVE_FAIL[k] = 1; refreshAlert(); }  // RESTORING: durante il ripristino di un backup non salvo niente
function rescueRaw(key, raw){ try{ localStorage.setItem('resto_rotto_' + key + '_' + Date.now(), raw); }catch(e){} DATA_BROKEN = key; }
const PKEY = 'spese_profiles';
const FRESH = !localStorage.getItem(PKEY) && !localStorage.getItem('spese_v1');
let PROF = (() => { const raw = localStorage.getItem(PKEY); try{ const p = JSON.parse(raw); if(p && p.list && p.list.length) return p; if(raw) rescueRaw(PKEY, raw); }catch(e){ rescueRaw(PKEY, raw); } return { list: [{ id: 'p1', name: 'Io', emoji: '😎' }], cur: 'p1' }; })();
const saveProf = () => { if(DATA_BROKEN || RESTORING) return; try{ localStorage.setItem(PKEY, JSON.stringify(PROF)); saveDone('prof', true); }catch(e){ saveDone('prof', false); } };
const curProf = () => PROF.list.find(p => p.id === PROF.cur) || PROF.list[0];
const keyOf = id => id === 'p1' ? 'spese_v1' : 'spese_v1_' + id;
const FREQ = [
  ['mensile','Ogni mese'],
  ['bimestrale','Ogni 2 mesi (es. bollette)'],
  ['rata','Rata (numero fisso di mesi)'],
  ['settimanale','Ogni settimana'],
  ['trimestrale','Ogni 3 mesi'],
  ['semestrale','Ogni 6 mesi'],
  ['annuale','Ogni anno'],
  ['una','Una tantum (solo un mese)'],
];
const DEF = {
  cards: [ { id:'c1', name:'Carta 1', color:'#19e3a1' } ],
  items: [],   // {id,name,amount,freq,cat,cardId,day,start:'YYYY-MM',months,end,notes,active}
  budget: 0,
  income: 0,         // stipendio medio al mese (con bonus)
  incomeMonths: {},  // {'YYYY-MM': quanto preso davvero quel mese}
  goals: [],         // obiettivi {id, name, emoji, target, deadline}
  deposits: [],      // soldi messi da parte {id, goalId, date, amount, note}
  bonus: 0,          // bonus fisso che NON è in busta paga: si aggiunge sempre al netto
  payslips: {},      // {'YYYY-MM': {netto, bonus, file}} buste paga caricate
  extraIncome: [],   // soldi in più: regali, rimborsi… {id, date, amount, note}
  balance: null,     // saldo del conto scritto a mano {amount, date}
  payDay: '',        // giorno del mese in cui arriva lo stipendio
  catMemory: {},     // nome negozio → categoria (Spiccio impara da te)
  privacy: false,    // importi nascosti
  aiWins: {},        // sfide vinte
  since: ''          // mese da cui usi l'app
};
let S = load();
let TAB = 'home';
let viewMonth = null;
let listFilter = 'all';
let listGroup = 'cat';
let listKind = 'all';   // Spese: 'all' | 'extra' | 'fixed' | 'in' (soldi ricevuti)

function clone(o){ return JSON.parse(JSON.stringify(o)); }
function migrate(s){
  // da un solo obiettivo a più obiettivi
  if(!Array.isArray(s.goals)){
    s.goals = s.goal && Number(s.goal.target) ? [{ id: 'g1', name: s.goal.name || 'Obiettivo', emoji: /macchin|auto/i.test(s.goal.name || '') ? '🚗' : '🎯', target: s.goal.target, deadline: s.goal.deadline }] : [];
    (s.deposits || []).forEach(d => { if(!d.goalId) d.goalId = 'g1'; });
    delete s.goal;
  }
  if(!s.goalCheckFrom){ const t = new Date(); s.goalCheckFrom = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`; }  // controllo dei mesi senza risparmio: da questo mese in poi
  if(!s.salFrom){ const t = new Date(); s.salFrom = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; }  // conferma dello stipendio: da oggi in poi
  if(!s.autoFrom){ const t = new Date(); s.autoFrom = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; window.AUTO_FROM_NEW = true; }  // chiedo conferma solo dei movimenti automatici da oggi in poi
  return Object.assign(clone(DEF), s);
}
function load(){ const k = keyOf(PROF.cur), r = localStorage.getItem(k); if(!r) return clone(DEF); try{ return migrate(JSON.parse(r)); }catch(e){ rescueRaw(k, r); return clone(DEF); } }
function save(){ if(RESTORING) return; if(DATA_BROKEN){ refreshAlert(); return; } try{ localStorage.setItem(keyOf(PROF.cur), JSON.stringify(S)); saveDone('data', true); }catch(e){ saveDone('data', false); } }
// avviso rosso fisso in alto (dati illeggibili o salvataggi che non riescono)
function alertBar(msg){
  let b = document.getElementById('alertbar');
  if(!msg){ if(b) b.remove(); document.body.classList.remove('has-alert'); return; }
  if(!b){ document.body.insertAdjacentHTML('beforeend', '<div id="alertbar" class="alertbar" role="alert"></div>'); b = document.getElementById('alertbar'); }
  b.innerHTML = msg; document.body.classList.add('has-alert'); document.body.style.setProperty('--abh', b.offsetHeight + 'px');
}
function refreshAlert(){
  alertBar(DATA_BROKEN ? '⚠️ <b>Non riesco a leggere i dati salvati.</b> Per non perderli ho fatto una copia di emergenza e non salvo nulla finché non è risolto. Non cancellare l\'app: vai in ⚙️ → Backup e ripristina il tuo ultimo backup.'
    : Object.keys(SAVE_FAIL).length ? '⚠️ <b>Non riesco a salvare.</b> La memoria del telefono potrebbe essere piena: le ultime modifiche potrebbero sparire quando chiudi l\'app. Libera un po\' di spazio. Questo avviso sparisce appena il salvataggio riesce.' : '');
}

/* ---------- utilità ---------- */
const pad = n => String(n).padStart(2,'0');
function ym(d){ return `${d.getFullYear()}-${pad(d.getMonth()+1)}`; }
const ymParse = s => { const [y,m] = s.split('-').map(Number); return { y, m }; };
const ymIdx = s => { const { y, m } = ymParse(s); return y*12 + (m-1); };
const ymFromIdx = i => `${Math.floor(i/12)}-${pad(i%12+1)}`;
const addM = (s,n) => ymFromIdx(ymIdx(s) + n);
const MESI = ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'];
const mLabel = s => { const { y, m } = ymParse(s); return `${MESI[m-1]} ${y}`; };
const mShort = s => { const { y, m } = ymParse(s); return `${MESI[m-1].slice(0,3).toLowerCase()} ${String(y).slice(2)}`; };
const eur = v => S.privacy ? '•••,•• €' : (Math.round(v*100)/100).toLocaleString('it-IT', { style:'currency', currency:'EUR' });
const uid = () => Date.now().toString(36) + '_' + Math.random().toString(36).slice(2,7);
const createdAt = x => { const p = String(x && x.id || '').split('_'); return p.length > 1 ? parseInt(p[0], 36) || 0 : 0; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// legge gli importi all'italiana: "2.350,00" = 2350, "€ 12,50" = 12,5, "1.250" = 1250; anche "1,250.00" (iPhone in inglese)
const num = v => {
  if(typeof v === 'number') return isFinite(v) ? v : 0;
  let s = String(v ?? '').replace(/[\s\u00a0€]/g, '').replace(/^eur|eur$/gi, '');
  const neg = /^[-−]/.test(s); s = s.replace(/^[-−+]/, '');
  const d = s.lastIndexOf('.'), c = s.lastIndexOf(',');
  if(d >= 0 && c >= 0) s = d > c ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');  // il separatore dei decimali è l'ultimo dei due
  else if(c >= 0) s = /^\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, '') : s.replace(/,(?=.*,)/g, '').replace(',', '.');
  else if(/^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');  // punto seguito da 3 cifre = migliaia
  const n = parseFloat(s); return isNaN(n) ? 0 : (neg ? -n : n);
};
// importo di una spesa o di un'entrata: deve essere maggiore di zero
const badAmt = (v, msg) => { if(v > 0) return false; toast(v < 0 ? '⚠️ L\'importo non può essere negativo' : (msg || 'Inserisci un importo')); return true; };
const cat = id => CATS.find(c => c[0] === id) || CATS[CATS.length-1];
const PAY_X = { __pos: { id:'__pos', name:'Carta / bancomat', color:'#9aa5a0' }, __cash: { id:'__cash', name:'Contanti', color:'#ffd93d' } };
const card = id => S.cards.find(c => c.id === id) || PAY_X[id] || { id:'', name:'Non specificato', color:'#555' };
// con cosa paghi una spesa: «💳 Hype ••1234», «💵 Contanti» o «❔ carta non scelta» (per la riga di «In arrivo»)
const payTag = it => { const id = it.cardId; if(id === '__cash') return '💵 Contanti'; const c = S.cards.find(x => x.id === id); if(!c) return '❔ carta non scelta'; return `<span class="dot" style="display:inline-block;width:8px;height:8px;vertical-align:1px;margin-right:4px;background:${c.color}"></span>💳 ${esc(c.name)}${c.last4 ? ' ••' + esc(c.last4) : ''}`; };
const cardOpts = sel => S.cards.map(c => `<option value="${c.id}" ${sel === c.id ? 'selected' : ''}>💳 ${esc(c.name)}${defCardId() === c.id && S.cards.length > 1 ? ' ⭐' : ''}</option>`).join('')
  + `<option value="__pos" ${sel === '__pos' ? 'selected' : ''}>💳 Carta / bancomat (non so quale)</option><option value="__cash" ${sel === '__cash' ? 'selected' : ''}>💵 Contanti</option><option value="" ${!sel ? 'selected' : ''}>❔ Non specificato</option>`;
const timeTag = it => `<span class="xs mut">🕒 ${it.time ? esc(it.time) : 'orario non specificato'}</span>${it.place ? `<span class="xs mut">📍 ${esc(it.place)}</span>` : ''}`;
const $ = s => document.querySelector(s);

/* ---------- logica addebiti ---------- */
function endOf(it){
  if(it.freq === 'rata'){   // con più rate pagate insieme finisce prima
    const n = Math.max(1, it.months|0); if(!it.pre) return addM(it.start, n - 1);
    let k = 0, x = it.start; for(let i = 0; i < n; i++, x = addM(x, 1)){ k += Math.max(1, it.pre[x] | 0); if(k >= n) return x; }
    return addM(it.start, n - 1);
  }
  if(it.freq === 'una') return it.start;
  return it.end || null;
}
function chargeIn(it, M){
  // un mese con un importo diverso dal solito (es. di solito 23 €, a dicembre 97 €): vale solo per quel mese. Con 0 € quel mese non c'è
  const v = chargeBase(it, M);
  return v && it.ovr && it.ovr[M] != null ? num(it.ovr[M]) : v;
}
function chargeBase(it, M){
  // importo addebitato nel mese M. In pausa dal giorno offAt: i mesi fino a quello restano (prima di questa modifica: tutto a zero)
  if(it.active === false && (!it.offAt || ymIdx(M) > ymIdx(String(it.offAt).slice(0, 7)))) return 0;
  const s = ymIdx(it.start), m = ymIdx(M), e = endOf(it);
  if(m < s) return 0;
  if(e && m > ymIdx(e)) return 0;
  const diff = m - s, a = num(it.amount);
  switch(it.freq){
    case 'mensile': return a;
    case 'rata': { if(!it.pre) return a; const n = Math.max(1, it.months|0); return a * Math.max(0, Math.min(Math.max(1, it.pre[M] | 0), n - rataPaid(it, addM(M, -1)))); }   // più rate pagate insieme in quel mese
    case 'settimanale': return a * 52 / 12;
    case 'bimestrale':  return diff % 2 === 0 ? a : 0;
    case 'trimestrale': return diff % 3 === 0 ? a : 0;
    case 'semestrale':  return diff % 6 === 0 ? a : 0;
    case 'annuale':     return diff % 12 === 0 ? a : 0;
    case 'una':         return diff === 0 ? myAmt(it) : 0;
  }
  return 0;
}
function monthlyAvg(it){
  // costo medio al mese (annuali "spalmati")
  if(it.active === false || it.freq === 'una') return 0;
  const e = endOf(it); if(e && ymIdx(e) < ymIdx(ym(new Date()))) return 0;
  const a = num(it.amount);
  return { mensile:a, rata:a, settimanale:a*52/12, bimestrale:a/2, trimestrale:a/3, semestrale:a/6, annuale:a/12 }[it.freq] || 0;
}
function freqShort(it){
  return { mensile:'/mese', rata:'/mese', settimanale:'/sett.', bimestrale:'/2 mesi', trimestrale:'/3 mesi', semestrale:'/6 mesi', annuale:'/anno', una:'una tantum' }[it.freq] || '';
}
function rataInfo(it, M = ym(new Date())){
  if(it.freq !== 'rata') return null;
  const n = Math.max(1, it.months|0);
  const k = rataPaid(it, M);
  return { n, k, left: n - k, residuo: (n - k) * num(it.amount), end: endOf(it) };
}
// quante rate hai pagato fino al mese M compreso (contando quelle pagate insieme)
function rataPaid(it, M){
  const n = Math.max(1, it.months|0), d = ymIdx(M) - ymIdx(it.start);
  if(d < 0) return 0;
  if(!it.pre) return Math.min(n, d + 1);
  let k = 0, x = it.start; for(let i = 0; i <= d && k < n; i++, x = addM(x, 1)) k += Math.max(1, it.pre[x] | 0);
  return Math.min(n, k);
}
function monthTotal(M, filter){
  return S.items.filter(it => !filter || filter(it)).reduce((s,it) => s + chargeIn(it, M), 0);
}
// il giorno in cui scende una spesa fissa nel mese M (anche un giorno diverso solo per quel mese: it.ovd = { 'AAAA-MM': giorno })
function fixDay(it, M){ const last = new Date(ymParse(M).y, ymParse(M).m, 0).getDate(), o = it.ovd && +it.ovd[M]; return `${M}-${pad(Math.min(o || +it.day || 1, last))}`; }
// il mese diviso in tre: ✅ già pagato (fino a oggi) · 🕑 da pagare oggi (o in ritardo) · ⏳ da pagare nei prossimi giorni
function monthSplit(M, f){
  const T = todayStr(), R = { paid: [], now: [], later: [] };
  for(const it of S.items){
    if(f && !f(it)) continue;
    const v = chargeIn(it, M); if(!v) continue;
    if(isExtra(it)){ const d = String(it.date || fixDay(it, M)); R[d <= T ? 'paid' : 'later'].push({ it, d, v }); continue; }
    const d = fixDay(it, M);
    if(d <= T && dueSkip(it, d)) continue;   // «Non la pago, toglila»: non la conto
    if(d <= T && fixHits(it, d)) R.paid.push({ it, d, v }); else R[d <= T ? 'now' : 'later'].push({ it, d, v, late: d < T });
  }
  const sum = L => L.sort((a, b) => a.d.localeCompare(b.d)).reduce((s, x) => s + x.v, 0);
  R.tPaid = sum(R.paid); R.tNow = sum(R.now); R.tLater = sum(R.later); R.tot = R.tPaid + R.tNow + R.tLater;
  return R;
}
// le tre righe sotto «Questo mese spendi»: tocchi una riga e vedi la lista
function splitBox(M){
  const P = monthSplit(M), t = new Date(), td = t.getDate(), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), mn = MESI[t.getMonth()].slice(0, 3).toLowerCase();
  const row = (k, l, sub, v, st) => `<button class="ms-row" data-act="info" data-k="${k}" data-m="${M}"><span>${l}${sub ? `<small>${sub}</small>` : ''}</span><b style="${st || ''}">${eur(v)}</b></button>`;
  return `<div class="msplit">${row('mpaid', '✅ Già speso', td === 1 ? 'oggi' : daN(1) + ' a oggi', P.tPaid, 'color:var(--a1)')}${P.tNow ? row('mnow', '🕑 Da pagare oggi', P.now.some(x => x.late) ? 'anche quelle dei giorni scorsi non ancora pagate' : 'non ancora scese dal conto', P.tNow, 'color:var(--warn)') : ''}${td < last || P.tLater ? row('mlater', '⏳ Ancora da pagare', td < last ? `${daN(td + 1)} ${alN(last)} ${mn}` : '', P.tLater) : ''}</div>`;
}
// a che punto è una spesa fissa in un mese: già scesa dal conto, oggi, più avanti (le tracce dei pagamenti)
const dMon = d => +String(d).slice(8, 10) + ' ' + MESI[+String(d).slice(5, 7) - 1].slice(0, 3).toLowerCase();
function balIncl(it, d){ const k = accKeyOf(it), r = k === 'cash' ? S.cash : k === 'bank' ? S.balance : accById(k); return !!(r && r.date && d <= r.date); }
function fixLine(it, M){
  const d = fixDay(it, M), T = todayStr();
  if(!chargeIn(it, M)) return '<span class="xs mut">quel mese non c\'è</span>';
  const tr = moneyTracked() && !!accKeyOf(it);
  if(d <= T && fixHits(it, d)) return `<span class="xs" style="color:var(--a1)">✅ pagata il ${dMon(d)}${!moneyTracked() ? '' : !accKeyOf(it) ? ' · non tolta dal conto (interruttore spento)' : balIncl(it, d) ? ' · già dentro il saldo che hai scritto' : ' · tolta dal conto'}</span>`;
  if(d <= T && dueSkip(it, d)) return `<span class="xs mut">⏭️ ${dMon(d)}: non pagata, l'hai tolta da «In arrivo»</span>`;
  if(d < T) return `<span class="xs" style="color:var(--red)">⚠️ dovevi pagarla ${lateWhen(Math.round((new Date(d + 'T00:00:00') - new Date(T + 'T00:00:00')) / DAY), new Date(d + 'T00:00:00'))} · quando la paghi tocca ✓ in «In arrivo»${it.manual ? '' : ' (avevi detto che non è scesa)'}</span>`;
  if(d === T) return `<span class="xs" style="color:var(--warn)">🕑 oggi · ${it.manual ? 'quando la paghi tocca ✓ in «In arrivo»' : tr ? `alle ore ${autoAt(it)} la tolgo dal conto` : `alle ore ${autoAt(it)} la segno come pagata`}</span>`;
  return `<span class="xs mut">⏳ ${it.manual ? 'da pagare il ' + dMon(d) + ' (con la spunta)' : tr ? 'la tolgo dal conto il ' + dMon(d) + ' alle ore ' + autoAt(it) : 'da pagare il ' + dMon(d)}</span>`;
}
// 📒 nella spesa fissa: mese per mese, quando è scesa (o scenderà) e quanto
function payHist(it){
  const cur = ym(new Date()), L = [];
  for(let i = 1; i >= -5; i--){ const M = addM(cur, i); if(chargeIn(it, M)) L.push(M); }
  if(!L.length) return '';
  return `<div class="card" id="ph-box" style="margin:14px 0 0;background:var(--card2)"><b class="sm">📒 Pagamenti</b><div class="xs mut" style="margin-top:2px">Mese per mese: quando scende e quanto</div>
    ${L.map(M => `<div class="row between" style="margin-top:9px;gap:10px;align-items:flex-start"><div class="grow"><b class="sm">${Cap(monYL(M))}</b><div style="line-height:1.35">${fixLine(it, M)}</div></div><b class="sm" style="white-space:nowrap">${eur(chargeIn(it, M))}</b></div>`).join('')}</div>`;
}

/* ---------- UI helpers ---------- */
function toast(msg, ms = 2400){ if(/^\s*⚠️/.test(msg)) typeof sfx === 'function' && sfx('err'); const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.innerHTML = msg; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
/* con una finestra aperta (o il menu ＋, o una foto) la pagina dietro resta ferma: il dito non la fa scorrere */
let LOCK_Y = null;
function syncLock(){
  const on = !!document.querySelector('.modal-bg:not(.out), #attv, #yr:not(.out), .dial.open'), b = document.body.style;
  if(on && LOCK_Y === null){ LOCK_Y = window.scrollY; b.position = 'fixed'; b.top = -LOCK_Y + 'px'; b.left = '0'; b.right = '0'; }
  else if(!on && LOCK_Y !== null){ const y = LOCK_Y; LOCK_Y = null; b.position = b.top = b.left = b.right = ''; window.scrollTo(0, y); }
}
new MutationObserver(syncLock).observe(document.body, { childList: true });
// con la tastiera aperta la finestra sta nella parte visibile dello schermo, sopra la tastiera
function vvFix(){
  const v = window.visualViewport, m = document.querySelector('.modal-bg:not(.out)'); if(!v || !m) return;
  const kb = innerHeight - v.height > 80;
  m.style.top = kb ? v.offsetTop + 'px' : ''; m.style.height = kb ? v.height + 'px' : ''; m.style.bottom = kb ? 'auto' : '';
}
if(window.visualViewport){ visualViewport.addEventListener('resize', vvFix); visualViewport.addEventListener('scroll', vvFix); }
function openModal(html){
  // finestra aperta dalle impostazioni: con la ✕ si torna lì (ricordo la pagina da cui venivi)
  // (anche se le impostazioni sono appena state chiuse dal codice per aprire questa finestra)
  const pm = document.getElementById('modal'), recent = !pm && SET_LEFT && Date.now() - SET_LEFT.t < 1500 ? SET_LEFT.p : null;
  const fromSet = /id="set-body"/.test(html) ? null : !pm ? recent : pm.querySelector('#set-body') ? (typeof SET !== 'undefined' && SET.page || '') : pm.dataset.fromSet;
  SET_LEFT = null;
  document.querySelectorAll('.modal-bg').forEach(m => m.remove());
  const bg = document.createElement('div'); bg.className = 'modal-bg'; bg.id = 'modal';
  bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><div class="modal-top"><i class="grab"></i><button class="msave" hidden aria-label="Salva">✓ Salva</button><button class="mclose" data-act="modal-x" aria-label="Chiudi">✕</button></div>${html}</div>`;
  if(fromSet != null) bg.dataset.fromSet = fromSet;
  bg.addEventListener('click', e => { if(e.target === bg) dismissModal(); });
  // trascina giù la barra in alto per chiudere
  const top = bg.querySelector('.modal-top'), md = bg.querySelector('.modal'); let y0 = null, dy = 0;
  top.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; dy = 0; md.style.transition = 'none'; }, { passive: true });
  top.addEventListener('touchmove', e => { if(y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); md.style.transform = `translateY(${dy}px)`; e.preventDefault(); }, { passive: false });
  top.addEventListener('touchend', () => { if(y0 === null) return; y0 = null; md.style.transition = 'transform .25s ease'; if(dy > 90) dismissModal(); else md.style.transform = ''; });
  document.body.appendChild(bg);
  syncLock(); vvFix();
  // ✓ Salva in alto, accanto alla ✕: c'è quando la finestra ha un tasto «Salva» in fondo (così non serve scorrere giù)
  const ms = bg.querySelector('.msave'); let mq = 0;
  const msUpd = () => { mq = 0; ms.hidden = !saveBtnOf(md); };
  msUpd(); new MutationObserver(() => { if(!mq) mq = requestAnimationFrame(msUpd); }).observe(md, { childList: true, subtree: true });
}
const saveBtnOf = md => [...md.querySelectorAll('.btn.pri.full[data-act$="-save"]')].find(b => b.offsetParent !== null && !b.disabled);
document.addEventListener('click', e => {
  const b = e.target.closest('.msave'); if(!b) return;
  const t = saveBtnOf(b.closest('.modal')); if(t) t.click();
});
// la ✕ in alto: in una pagina delle impostazioni torna al menu delle impostazioni,
// in una finestra aperta dalle impostazioni torna alle impostazioni; altrimenti chiude
function modalX(){
  const m = $('#modal'); if(!m) return;
  if(m.querySelector('#set-body') && typeof SET !== 'undefined' && SET.page){ setPage(''); return; }
  const back = m.dataset.fromSet;
  if(back != null && !m.dataset.cf){ dismissModal(); setTimeout(() => { if(!$('#modal')) openSettings(back); }, 240); return; }
  dismissModal();
}
var SET_LEFT = null;   // impostazioni (o una finestra aperta da lì) chiuse dal codice per aprirne un'altra subito dopo
function closeModal(){
  const m = document.getElementById('modal');
  if(m) SET_LEFT = m.querySelector('#set-body') ? { p: typeof SET !== 'undefined' && SET.page || '', t: Date.now() } : m.dataset.fromSet != null && !m.dataset.cf ? { p: m.dataset.fromSet, t: Date.now() } : null;
  document.querySelectorAll('.modal-bg').forEach(m => m.remove()); syncLock();
}
function dismissModal(){
  // chiusura con animazione (quando la chiudi tu)
  const m = $('#modal'); if(!m) return;
  if(m.dataset.cf && CONFIRM){ const c = CONFIRM; CONFIRM = null; if(c.no) setTimeout(c.no, 240); }
  m.id = ''; m.classList.add('out'); syncLock(); setTimeout(() => m.remove(), 230);
}

const monY = s => { const { y, m } = ymParse(s); return `${MESI[m-1].slice(0,3).toLowerCase()} ${y}`; };
const monYL = s => { const { y, m } = ymParse(s); return `${MESI[m-1].toLowerCase()} ${y}`; };
/* italiano corretto con i numeri: "l'11", "l'8", "all'80%", "dell'1", "ad aprile" */
const vow = n => { n = Math.abs(Math.round(+n)); return n === 1 || n === 11 || String(n)[0] === '8'; };
const ilN = n => (vow(n) ? "l'" : 'il ') + n;
const alN = n => (vow(n) ? "all'" : 'al ') + n;
const daN = n => (vow(n) ? "dall'" : 'dal ') + n;
const alD = d => (vow(d.getDate()) ? "all'" : 'al ') + dLabel(d);
const delD = d => (vow(d.getDate()) ? "dell'" : 'del ') + dLabel(d);
const aMe = s => (/^[aàAÀ]/.test(s) ? 'ad ' : 'a ') + s;
const notYet = it => !isExtra(it) && !!it.start && ymIdx(it.start) > ymIdx(ym(new Date()));
function startTag(it){
  // da quando la paghi (o quando inizia): il giorno compare una volta sola
  if(isExtra(it) || !it.start) return '';
  if(notYet(it)) return `<span class="pill soon">⏳ inizia ${it.day ? ilN(it.day) + ' ' + monYL(it.start) : aMe(monYL(it.start))}</span>`;
  return `<span class="xs mut">· da ${monYL(it.start)}</span>`;
}
function itemRow(it, M, showMonthAmt){
  const c = cat(it.cat), cd = card(it.cardId);
  const amt = showMonthAmt ? chargeIn(it, M) : isExtra(it) ? myAmt(it) : num(it.amount);
  const r = rataInfo(it, M);
  const ended = it.freq !== 'una' && endOf(it) && ymIdx(endOf(it)) < ymIdx(ym(new Date()));
  return `<button class="item" data-edit="${it.id}">
    <div class="ico">${it.fuel ? '⛽' : c[1]}</div>
    <div class="grow">
      <b>${esc(it.name)}</b>
      <div class="row wrap" style="gap:6px;margin-top:4px">
        <span class="cardtag"><span class="dot" style="width:8px;height:8px;border-radius:3px;background:${cd.color}"></span>${esc(cd.name)}</span>
        ${it.fuel && num(it.fuel.liters) ? `<span class="xs mut">⛽ ${fmtL(num(it.fuel.liters))}${num(it.fuel.ppl) ? ' · ' + fmtPPL(num(it.fuel.ppl)) : ''}</span>` : ''}
        ${it.day && !notYet(it) && !it.fuel ? `<span class="xs mut">${ilN(it.day)}</span>` : ''}
        ${isExtra(it) ? timeTag(it) + splitTag(it) : ''}${it.att && it.att.length ? `<span class="att-tag">📎 ${it.att.length}</span>` : ''}${it.noAcc && moneyTracked() ? '<span class="xs mut">🏦 non tolta dal conto</span>' : ''}${isExtra(it) && !it.noAcc && it.payDate && payD(it) !== it.date && moneyTracked() ? `<span class="xs mut">🗓️ ${accKeyOf(it) === 'cash' ? (waitPay(it) ? (payD(it) >= todayStr() ? 'da pagare il' : 'ancora da pagare, era il') : 'pagata il') : (payD(it) > todayStr() ? 'la banca la scala il' : 'scalata il')} ${dMon(payD(it))}</span>` : ''}
        ${startTag(it)}
        ${r && ymIdx(it.start) <= ymIdx(ym(new Date())) ? `<span class="xs mut">rata ${r.k}/${r.n}</span>` : ''}
        ${(() => { const k = it.ovr && Object.keys(it.ovr).filter(x => ymIdx(x) >= ymIdx(M) && chargeBase(it, x)).sort()[0]; if(!k) return ''; const mn = MESI[ymParse(k).m - 1].toLowerCase();   // un mese con un importo diverso (quello visto o il prossimo)
          return showMonthAmt && k === M ? `<span class="pill soon">solo ${mn} · di solito ${eur(chargeBase(it, k))}</span>` : `<span class="pill soon">📅 ${mn}: ${eur(num(it.ovr[k]))}</span>`; })()}
        ${(() => { if(it.freq !== 'rata' || !it.pre) return ''; const k = Object.keys(it.pre).filter(x => ymIdx(x) >= ymIdx(M) && chargeIn(it, x) > num(it.amount) + 0.004).sort()[0];   // più rate pagate insieme
          return k ? `<span class="pill paid">💳 ${MESI[ymParse(k).m - 1].toLowerCase()}: ${Math.round(chargeIn(it, k) / num(it.amount))} rate insieme</span>` : ''; })()}
        ${it.active === false ? '<span class="pill off">in pausa</span>' : ended ? `<span class="pill off">terminata ${monY(endOf(it))}</span>` : ''}
      </div>
    </div>
    <div class="price">${eur(amt)}<div class="xs mut" style="font-weight:600">${showMonthAmt && it.freq === 'settimanale' ? 'stima' : it.split ? 'su ' + eur(num(it.amount)) : freqShort(it)}</div></div>
  </button>`;
}

/* ---------- viste ---------- */
function vHome(){
  const M = viewMonth, cur = ym(new Date());
  const items = S.items.filter(it => chargeIn(it, M) > 0);
  const tot = items.reduce((s,it) => s + chargeIn(it, M), 0);
  const avg = S.items.reduce((s,it) => s + monthlyAvg(it), 0);
  const prevTot = monthTotal(addM(M,-1));
  const delta = tot - prevTot;
  // per carta
  const byCard = S.cards.map(c => ({ c, v: items.filter(it => it.cardId === c.id).reduce((s,it) => s + chargeIn(it, M), 0) }));
  const noCard = items.filter(it => !S.cards.some(c => c.id === it.cardId)).reduce((s,it) => s + chargeIn(it, M), 0);
  if(noCard > 0) byCard.push({ c: { name:'Senza carta', color:'#555' }, v: noCard });
  // per categoria
  const byCat = CATS.map(c => ({ c, v: items.filter(it => (it.cat || 'altro') === c[0]).reduce((s,it) => s + chargeIn(it, M), 0) })).filter(x => x.v > 0).sort((a,b) => b.v - a.v);
  // prossimi addebiti
  const todayD = new Date().getDate();
  const upcoming = M === cur ? items.filter(it => !isExtra(it) && (it.day || (it.ovd && it.ovd[M]))).sort((a,b) => fixDay(a, M).localeCompare(fixDay(b, M))) : [];
  // rate
  const rate = S.items.filter(it => it.freq === 'rata' && it.active !== false && rataInfo(it).left > 0);
  const residuo = rate.reduce((s,it) => s + rataInfo(it).residuo, 0);
  // prossimi 6 mesi
  const next = Array.from({ length: 6 }, (_, i) => { const m = addM(cur, i); return { m, v: monthTotal(m) }; });
  const maxN = Math.max(1, ...next.map(n => n.v));
  const budget = num(S.budget);
  return `
  <div class="row between" id="t-month" style="margin-bottom:12px">
    <button aria-label="Mese prima" class="btn sm" data-act="m-prev">‹</button>
    <div style="text-align:center"><div class="mut xs">RIEPILOGO${M === cur ? ' · ' + WDL[new Date().getDay()].toUpperCase() + (isBday() ? ' · 🎂' : '') + (typeof isNewYearDay === 'function' && isNewYearDay() ? ' · 🎆' : '') : ''}</div><h3 style="font-size:18px">${M === cur ? new Date().getDate() + ' ' : ''}${mLabel(M)}</h3>${M === cur && typeof festChip === 'function' ? festChip() : ''}</div>
    <button aria-label="Mese dopo" class="btn sm" data-act="m-next">›</button>
  </div>
  ${M === cur ? (typeof yrHomeCard === 'function' ? yrHomeCard() : '') + apBanner() + (UI.dial.ai ? aiBanner() : '') + debtsHome() + upcomingCard() : ''}
  ${moneyCard(M)}
  <div class="card hero">
    <div class="mut sm">${M === cur ? 'Questo mese spendi' : 'In questo mese spendi'} ${ib('spendi', M)}</div>
    <div class="amt" data-count="${tot}">${eur(tot)}</div>
    <div class="sm ${delta > 0.005 ? '' : 'mut'}" style="${delta > 0.005 ? 'color:var(--red)' : delta < -0.005 ? 'color:var(--a1)' : ''}">${Math.abs(delta) < 0.005 ? 'Uguale al mese prima' : (delta > 0 ? '▲ ' : '▼ ') + eur(Math.abs(delta)) + ' rispetto al mese prima'}</div>
    ${M === cur && tot ? splitBox(M) : ''}
    ${tot ? `<button class="btn sm" style="margin-top:12px" data-act="why-month" data-m="${M}">🔍 Perché così tanto?</button>` : ''}
    ${budget ? `<div style="margin-top:14px"><div class="row between xs mut" style="margin-bottom:6px"><span>Limite spese fisse</span><span>${eur(tot)} / ${eur(budget)}</span></div><div class="bar"><i style="width:${Math.min(100, tot/budget*100)}%;${tot > budget ? 'background:var(--red)' : ''}"></i></div></div>` : ''}
  </div>
  <div class="grid2">
    <div class="mini">${ib('avg', M)}<b>${eur(avg)}</b><span>Media al mese (annuali divisi per 12)</span></div>
    <div class="mini">${ib('y12', M)}<b>${eur(fixed12())}</b><span>Nei prossimi 12 mesi</span></div>
    <div class="mini">${ib('cnt', M)}<b>${items.length}</b><span>Addebiti ${M === cur ? 'questo mese' : 'nel mese'}</span></div>
    <div class="mini">${ib('rate', M)}<b>${eur(residuo)}</b><span>Ancora da pagare in rate</span></div>
  </div>
  <div class="xs mut" id="t-acc" style="margin:18px 2px 8px;font-weight:700;letter-spacing:.3px">TOCCA PER APRIRE ⌄</div>
  ${homeSec('extra', `🛍️ Spese extra di ${MESI[ymParse(M).m-1].toLowerCase()}`, eur(extraIn(M)), extrasBody(M))}
  ${homeSec('carta', '💳 Per carta', '', `
    ${tot ? `<div class="stack">${byCard.filter(x => x.v).map(x => `<i style="width:${x.v/tot*100}%;background:${x.c.color}"></i>`).join('')}</div>` : ''}
    ${byCard.map(x => `<div class="row" style="margin:8px 0"><span class="dot" style="background:${x.c.color}"></span><span class="grow"><b>${esc(x.c.name)}</b></span><span class="mut sm">${tot ? Math.round(x.v/tot*100) : 0}%</span><b style="width:90px;text-align:right">${eur(x.v)}</b></div>`).join('')}`)}
  ${upcoming.length ? homeSec('addebiti', '📅 Addebiti del mese', upcoming.length + ' voci', `
    ${upcoming.map(it => { const fd = fixDay(it, M), dd = +fd.slice(8), diff = dd - todayD, hit = fd <= todayStr() && fixHits(it, fd); const cd = card(it.cardId); return `<button class="item" data-edit="${it.id}"><div class="ico" style="flex-direction:column;font-size:15px;font-weight:900;line-height:1">${dd}<span class="xs mut" style="font-weight:700">${MESI[new Date().getMonth()].slice(0,3).toLowerCase()}</span></div><div class="grow"><b>${esc(it.name)}</b><div class="row" style="gap:6px;margin-top:4px"><span class="cardtag"><span class="dot" style="width:8px;height:8px;border-radius:3px;background:${cd.color}"></span>${esc(cd.name)}</span>${hit ? '<span class="pill paid">✅ pagata</span>' : diff < 0 ? '<span class="pill off">da pagare</span>' : diff === 0 ? '<span class="pill soon">oggi</span>' : diff <= 5 ? `<span class="pill soon">tra ${diff} ${diff === 1 ? 'giorno' : 'giorni'}</span>` : ''}</div></div><div class="price">${eur(chargeIn(it, M))}</div></button>`; }).join('')}`) : ''}
  ${homeSec('categorie', '📊 Per categoria', byCat[0] ? byCat[0].c[1] + ' ' + esc(catShort(byCat[0].c)) : '', `
    ${byCat.length ? byCat.map(x => `<button class="catrow" data-act="cat-go" data-id="${x.c[0]}"><div class="row between sm" style="margin-bottom:6px"><span>${x.c[1]} ${esc(x.c[2])}</span><b>${eur(x.v)} <span class="mut">›</span></b></div><div class="bar"><i style="width:${x.v/byCat[0].v*100}%"></i></div></button>`).join('') + '<div class="xs mut" style="margin-top:6px">Tocca una categoria per vedere le spese</div>'
      : '<div class="empty"><div class="e">🧾</div>Nessuna spesa in questo mese.</div>'}`)}
  ${rate.length ? homeSec('rate', '💳 Rate in corso', 'residuo ' + eur(residuo), `${rate.map(it => { const r = rataInfo(it); return `<button class="item" data-edit="${it.id}" style="display:block"><div class="row between"><b>${esc(it.name)}</b><b>${eur(num(it.amount))}<span class="xs mut">/mese</span></b></div><div class="bar" style="margin:8px 0 6px;height:7px"><i style="width:${r.k/r.n*100}%"></i></div><div class="row between xs mut"><span>Rata ${r.k} di ${r.n} · finisce ${mShort(r.end)}</span><span>Residuo ${eur(r.residuo)}</span></div></button>`; }).join('')}`) : ''}
  ${homeSec('grafico', '📈 Entrate e uscite', (incomeIn(M) - fixedIn(M) - extraIn(M) >= 0 ? '+' : '−') + eur(Math.abs(incomeIn(M) - fixedIn(M) - extraIn(M))), monthsChartBody(M))}
  ${homeSec('prossimi', '🔮 Prossimi 6 mesi', eur(next[1].v) + ' il prossimo', `
    <div style="display:flex;align-items:flex-end;gap:8px;height:120px">
      ${next.map(n => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;height:100%;justify-content:flex-end"><span class="xs" style="font-weight:700">${S.privacy ? '•••' : Math.round(n.v) + '€'}</span><div style="width:100%;height:${Math.max(3, n.v/maxN*80)}px;border-radius:8px;background:${n.m === M ? 'var(--grad)' : 'var(--card2)'}"></div><span class="xs mut">${mShort(n.m).split(' ')[0]}</span></div>`).join('')}
    </div>`)}`;
}


function defAccName(){ const c = S.cards.find(x => x.id === defCardId()); return accName(c && c.acc && accById(c.acc) ? c.acc : 'bank'); }
function vCards(){
  const M = ym(new Date());
  return `
  <h1>Carte</h1>
  <p class="mut sm" style="margin:4px 0 14px">Dai un nome alle tue carte (es. "Visa", "Revolut", "PostePay"). Non serve e non inserire mai il numero della carta.${S.cards.length ? ` La ⭐ <b style="color:var(--txt)">predefinita</b> la uso quando non riconosco la carta di uno scontrino, e i suoi soldi sono quelli <b style="color:var(--txt)">${defAccName()}</b> nella scheda Conto.` : ''}</p>
  ${S.cards.map(c => {
    const its = S.items.filter(it => it.cardId === c.id);
    const P = monthSplit(M, it => it.cardId === c.id), m = P.tot;
    const avg = its.reduce((s,it) => s + monthlyAvg(it), 0);
    return `<div class="card" style="background:linear-gradient(135deg, ${c.color}33, var(--card) 70%);border-color:${c.color}55">
      <div class="row between"><div class="row"><span class="dot" style="width:16px;height:16px;background:${c.color}"></span><h3 style="font-size:20px">${esc(c.name)}</h3>${defCardId() === c.id ? '<span class="pill paid">⭐ Predefinita</span>' : ''}</div><button aria-label="Modifica carta" class="btn sm" data-act="card-edit" data-id="${c.id}">✏️</button></div>
      <div class="grid2" style="margin:14px 0 4px"><div><div class="xs mut">${MESI[ymParse(M).m - 1].toUpperCase()} IN TUTTO <button class="ibtn" data-act="info" data-k="card" data-m="${M}" data-id="${c.id}" aria-label="Cosa vuol dire">i</button></div><b style="font-size:22px">${eur(m)}</b></div><div><div class="xs mut">FISSE, MEDIA AL MESE</div><b style="font-size:22px">${eur(avg)}</b></div></div>
      ${m ? `<div class="csplit"><span>✅ Già pagato<b>${eur(P.tPaid)}</b></span><span>⏳ Ancora da pagare<b>${eur(P.tNow + P.tLater)}</b></span></div>` : ''}
      <div class="row between" style="gap:8px;flex-wrap:wrap"><div class="xs mut">${its.length} ${its.length === 1 ? 'voce collegata' : 'voci collegate'}${cardAccLabel(c) ? ' · soldi da ' + cardAccLabel(c) : ''}</div>${S.cards.length > 1 && defCardId() !== c.id ? `<button class="btn ghost sm" data-act="card-def" data-id="${c.id}">☆ Rendi predefinita</button>` : ''}</div>
    </div>`; }).join('')}
  <button class="btn full" data-act="card-new">＋ Aggiungi carta / conto</button>
  <h2>🎯 Limite mensile</h2>
  <div class="card">
    <label style="margin-top:0">Quanto vuoi spendere al massimo in spese fisse al mese? (0 = nessun limite)</label>
    <input id="budget" inputmode="decimal" value="${S.budget || ''}" placeholder="Es. 300">
  </div>
  <h2>💾 Backup</h2>
  <div class="card">
    <p class="sm mut" style="margin-top:0">I dati restano solo su questo iPhone. Esporta un backup ogni tanto.</p>
    <div class="row"><button class="btn grow" data-act="export">⬇️ Esporta</button><button class="btn grow" data-act="import">⬆️ Importa</button></div>
    <input type="file" id="imp-file" accept="application/json,.json" style="display:none">
    <button class="btn ghost full danger sm" style="margin-top:12px" data-act="reset">Cancella tutti i dati</button>
  </div>`;
}

/* ---------- form ---------- */
const autoSub = (on, at) => on ? `Il giorno dell'addebito, alle <b>${at}</b>, la tolgo da sola dal conto. Quando apri l'app ti chiedo se è giusto.` : 'La tolgo solo quando metti la spunta ✓ in «In arrivo». Comodo per gli abbonamenti che potresti disdire.';
document.addEventListener('change', e => {   // interruttore e orario di «Scala in automatico»
  if(e.target.id !== 'f-auto' && e.target.id !== 'f-at') return;
  const on = $('#f-auto').checked, at = /^\d{2}:\d{2}$/.test($('#f-at').value) ? $('#f-at').value : '11:00';
  $('#f-at-box').hidden = !on; $('#f-auto-sub').innerHTML = autoSub(on, at);
});
function itemForm(id, preset){
  if(id){ const f0 = S.items.find(x => x.id === id); if(f0 && f0.fuel) return fuelForm(id); }
  const it = id ? S.items.find(x => x.id === id) : Object.assign({ name:'', amount:'', freq:'mensile', cat:'streaming', cardId: defCardId(), day:'', start: ym(new Date()), months: 12, end:'', notes:'', active:true }, preset && preset.cat ? { cat: preset.cat, freq: preset.cat === 'bollette' ? 'bimestrale' : 'mensile' } : {}, preset && preset.it || {});
  attInit(id ? it : null);
  openModal(`
    <h3 style="font-size:20px">${id ? 'Modifica spesa' : it.cat === 'bollette' ? '💡 Nuova bolletta' : 'Nuova spesa fissa'}</h3>
    ${id && it.freq === 'una' ? splitBlock(it) : ''}
    <label>Nome</label><input id="f-name" value="${esc(it.name)}" placeholder="${it.cat === 'bollette' ? 'Es. Luce Enel, Gas, Acqua' : 'Es. Netflix, Iliad, rata iPhone'}">
    <div class="inline">
      <div><label>Importo (€)</label><input id="f-amount" inputmode="decimal" value="${esc(it.amount)}" placeholder="9,99"></div>
      <div id="w-day" style="${it.freq === 'una' ? 'display:none' : ''}"><label>Giorno addebito</label><input id="f-day" inputmode="numeric" value="${esc(it.day)}" placeholder="1-31 (vuoto = 1)"></div>
    </div>
    <div id="w-auto" class="auto-card" style="${it.freq === 'una' ? 'display:none' : ''}">
      <label class="auto-head"><span class="auto-ico">⚡</span><span class="grow"><b>Scala in automatico</b><span class="xs mut auto-sub" id="f-auto-sub">${autoSub(!it.manual, autoAt(it))}</span></span><input type="checkbox" id="f-auto" class="swc" ${it.manual ? '' : 'checked'}></label>
      <div id="f-at-box" class="auto-time" ${it.manual ? 'hidden' : ''}><span class="grow"><b class="sm">🕑 A che ora</b><span class="xs mut" style="display:block;margin-top:2px">Se non lo cambi, alle 11:00</span></span><input id="f-at" type="time" value="${autoAt(it)}"></div>
    </div>
    <div id="w-una" style="${it.freq === 'una' ? '' : 'display:none'}">
      <div class="inline"><div><label>Data</label><input id="f-date" type="date" value="${esc(it.date || (it.start + '-' + pad(it.day || 1)))}"></div><div><label>Ora</label><input id="f-time" type="time" value="${esc(it.time || (id ? '' : nowHM()))}"></div></div>
      <div class="xs mut" style="margin-top:4px">Ora vuota = "non specificato"</div>
      <label>Luogo (facoltativo)</label><input id="f-place" value="${esc(it.place || '')}" placeholder="Es. Via Tiburtina, Roma">
    </div>
    <label>Frequenza</label>
    <select id="f-freq">${FREQ.map(f => `<option value="${f[0]}" ${it.freq === f[0] ? 'selected' : ''}>${f[1]}</option>`).join('')}</select>
    <div class="inline" id="w-startrow" style="${it.freq === 'una' ? 'display:none' : ''}">
      <div><label id="l-start">${it.freq === 'una' ? 'Mese' : 'Primo addebito'}</label><input id="f-start" type="month" value="${esc(it.start)}"></div>
      <div id="w-months" style="${it.freq === 'rata' ? '' : 'display:none'}"><label>N° rate</label><input id="f-months" inputmode="numeric" value="${esc(it.months || 12)}"></div>
      <div id="w-end" style="${['rata','una'].includes(it.freq) ? 'display:none' : ''}"><label>Fine (opzionale)</label><input id="f-end" type="month" value="${esc(it.end || '')}"></div>
    </div>
    ${id && it.freq !== 'una' ? ovBox(it) + payHist(it) : ''}
    <label>Carta</label>
    <select id="f-card">${cardOpts(it.cardId)}</select>
    ${accToggle(id ? it : null)}
    <label>Categoria</label>
    <select id="f-cat">${catOpts(it.cat)}</select>
    <label>Note</label><textarea id="f-notes" placeholder="Es. disdire entro marzo, condiviso con…">${esc(it.notes)}</textarea>
    ${attSection('Es. lo scontrino, lo screenshot dell\'ordine con il numero di tracking, la garanzia o il contratto. Restano solo sul tuo telefono.')}
    ${id ? `<label class="row between" style="color:var(--txt);margin-top:14px"><span>Attiva</span><input type="checkbox" id="f-active" ${it.active !== false ? 'checked' : ''} style="width:24px;height:24px;-webkit-appearance:checkbox;appearance:auto"></label>` : ''}
    <button class="btn pri full" style="margin-top:16px" data-act="item-save" data-id="${id || ''}">Salva</button>
    ${id ? `<div class="row" style="margin-top:8px"><button class="btn ghost grow sm" data-act="item-dup" data-id="${id}">Duplica</button><button class="btn ghost danger grow sm" data-act="item-del" data-id="${id}">Elimina</button></div>` : ''}`);
  attBind(); if(id) ovBind(it);
  $('#f-freq').addEventListener('change', e => {
    const f = e.target.value;
    const ob = $('#ov-box'); if(ob) ob.style.display = f === it.freq ? '' : 'none';   // il riquadro vale per la frequenza salvata
    $('#w-months').style.display = f === 'rata' ? '' : 'none';
    $('#w-end').style.display = ['rata','una'].includes(f) ? 'none' : '';
    $('#l-start').textContent = f === 'una' ? 'Mese' : 'Primo addebito';
    if(f === 'rata') $('#f-cat').value = 'rate';
    $('#w-una').style.display = f === 'una' ? '' : 'none';
    $('#w-day').style.display = f === 'una' ? 'none' : '';
    $('#w-auto').style.display = f === 'una' ? 'none' : '';
    $('#w-startrow').style.display = f === 'una' ? 'none' : '';
  });
}
/* ---------- 📅 un mese con un importo diverso · 💳 più rate pagate insieme ---------- */
function ovBox(it){
  const cur = ym(new Date()), a = num(it.amount), wrap = h => `<div class="card" id="ov-box" style="margin:14px 0 0;background:var(--card2)">${h}</div>`;
  const del = (act, M) => `<button class="btn ghost sm" style="flex:none;padding:6px 11px" data-act="${act}" data-id="${it.id}" data-m="${M}" aria-label="Togli">✕</button>`;
  if(it.freq === 'rata'){
    const n = Math.max(1, it.months|0), r = rataInfo(it), m0 = ymIdx(cur) < ymIdx(it.start) ? it.start : cur;
    const L = Object.entries(it.pre || {}).filter(x => (x[1] | 0) > 1).sort((x, y) => x[0].localeCompare(y[0]));
    return wrap(`<b class="sm">💳 Pagare più rate insieme</b>
      <div class="xs mut" style="margin-top:4px;line-height:1.45">${ymIdx(cur) < ymIdx(it.start) ? `Inizia ${aMe(monYL(it.start))}: ${n} rate da ${eur(a)}, l'ultima ${aMe(monYL(r.end))}.` : r.left > 0 ? `Questo mese: rata ${r.k} di ${n} · ${r.left === 1 ? 'ne manca 1' : `ne mancano ${r.left}`} (${eur(r.residuo)}) · l'ultima è ${aMe(monYL(r.end))}.` : ymIdx(r.end) >= ymIdx(cur) ? `✅ Con ${monYL(r.end)} la rata è finita.` : `✅ Finita: l'ultima rata era ${aMe(monYL(r.end))}.`}</div>
      ${L.map(([M, k]) => `<div class="row between sm" style="margin-top:8px;gap:8px"><span>${Cap(monYL(M))}: <b>${k} rate insieme</b> (${eur(k * a)})</span>${del('pre-del', M)}</div>`).join('')}
      ${n > 1 && r.left > 0 ? `<div class="inline" style="margin-top:4px"><div><label>Mese</label><input id="pre-m" type="month" value="${m0}"></div><div><label>Quante rate paghi</label><input id="pre-k" inputmode="numeric" placeholder="Es. 2"></div></div>
        <div class="xs mut" id="pre-tip" style="margin-top:6px;line-height:1.45">${preTip(it, m0, 0)}</div>
        <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm grow" data-act="pre-add" data-id="${it.id}">＋ Salva</button><button class="btn sm grow" data-act="pre-all" data-id="${it.id}">✅ Pago tutte quelle che mancano</button></div>` : ''}`);
  }
  const L = [...new Set([...Object.keys(it.ovr || {}), ...Object.keys(it.ovd || {})])].sort();
  let m1 = cur; for(let i = 0, x = cur; i < 13; i++, x = addM(x, 1)) if(chargeBase(it, x) > 0){ m1 = x; break; }   // il primo mese in cui c'è l'addebito
  return wrap(`<b class="sm">📅 Un mese diverso dal solito</b>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">Di solito ${eur(a)}${freqShort(it)}${it.day ? ', ' + ilN(it.day) + ' del mese' : ''}. Se un mese paghi un'altra cifra (es. hai aggiunto qualcosa) o in un altro giorno, scrivilo qui: vale solo per quel mese, poi torna normale. Con 0 € quel mese non la conto.</div>
    ${L.map(M => `<div class="row between sm" style="margin-top:10px;gap:8px;align-items:flex-start"><span>${Cap(monYL(M))}: <b>${eur(chargeIn(it, M))}</b>${it.ovr && it.ovr[M] != null ? ` <span class="xs mut">invece di ${eur(chargeBase(it, M) || a)}</span>` : ''}${it.ovd && it.ovd[M] ? ` <span class="xs mut">· ${ilN(+it.ovd[M])}</span>` : ''}<br>${fixLine(it, M)}</span>${del('ov-del', M)}</div>`).join('')}
    <label>Mese</label><input id="ov-m" type="month" value="${m1}">
    <div class="inline"><div><label>Importo (€)</label><input id="ov-a" inputmode="decimal" placeholder="Es. 97"></div><div><label>Pagata il giorno</label><input id="ov-d" inputmode="numeric" placeholder="${+it.day || 1} (il solito)"></div></div>
    <button class="btn sm full" style="margin-top:10px" data-act="ov-add" data-id="${it.id}">＋ Salva quel mese</button>
    <div class="xs mut" style="margin-top:6px;line-height:1.45">Va bene anche il tasto «Salva» in fondo: salvo anche questo.</div>`);
}
function preTip(it, M, k){
  const n = Math.max(1, it.months|0), a = num(it.amount), left = M ? n - rataPaid(it, addM(M, -1)) : 0;
  if(!M || ymIdx(M) < ymIdx(it.start) || left <= 0) return 'In quel mese la rata non c\'è.';
  if(left < 2) return 'In quel mese resta solo l\'ultima rata.';
  if(!(k >= 2)) return `Scrivi quante rate paghi in quel mese, compresa quella normale (al massimo ${left}: ${eur(left * a)}).`;
  const kk = Math.min(k, left), e0 = endOf(it), e1 = endOf(Object.assign({}, it, { pre: Object.assign({}, it.pre, { [M]: kk }) }));
  return `${Cap(monYL(M))} paghi <b>${eur(kk * a)}</b> (${kk} rate)${k > left ? `: ne restano solo ${left}` : ''}. ${e1 === M ? '✅ Così la rata si chiude quel mese' : `L'ultima rata sarà ${aMe(monYL(e1))}`}${e0 !== e1 ? ` invece che ${aMe(monYL(e0))}` : ''}.`;
}
function ovBind(it){
  const m = $('#pre-m'), k = $('#pre-k'), tip = $('#pre-tip');
  if(m && k && tip){ const upd = () => { tip.innerHTML = preTip(it, m.value, parseInt(k.value) | 0); }; m.addEventListener('input', upd); k.addEventListener('input', upd); }
}
function ovRefresh(it){ const b = $('#ov-box'); if(!b) return; const disp = b.style.display; b.outerHTML = ovBox(it); const nb = $('#ov-box'); if(nb) nb.style.display = disp; ovBind(it); const h = $('#ph-box'), nh = payHist(it); if(h) h.outerHTML = nh; }
// salva «un mese diverso dal solito» (anche con il tasto «Salva» in fondo). Torna il messaggio da mostrare; '' = niente da salvare; null = errore (già detto con un avviso)
function ovSave(it, quiet){
  const M = ($('#ov-m') || {}).value, raw = (($('#ov-a') || {}).value || '').trim(), rd = (($('#ov-d') || {}).value || '').trim(), v = num(raw), day = parseInt(rd);
  if(!raw && !rd){ if(quiet) return ''; toast('Scrivi quanto hai pagato quel mese'); return null; }
  if(!M){ toast('Scegli il mese'); return null; }
  if(raw && v < 0){ toast('⚠️ L\'importo non può essere negativo'); return null; }
  if(rd && !(day >= 1 && day <= 31)){ toast('Il giorno va da 1 a 31'); return null; }
  const base = chargeBase(it, M); if(!base){ toast('In quel mese questa spesa non c\'è'); return null; }
  if(raw){ it.ovr = it.ovr || {}; if(Math.abs(v - base) < 0.005) delete it.ovr[M]; else it.ovr[M] = Math.round(v * 100) / 100; if(!Object.keys(it.ovr).length) delete it.ovr; }
  if(rd){ it.ovd = it.ovd || {}; if(day === (+it.day || 1)) delete it.ovd[M]; else it.ovd[M] = day; if(!Object.keys(it.ovd).length) delete it.ovd; }
  return `✅ ${Cap(monYL(M))}: ${eur(chargeIn(it, M))}, ${ilN(+fixDay(it, M).slice(8))}. Poi torna ${eur(num(it.amount))}${it.day ? ', ' + ilN(+it.day) : ''}`;
}
// salva «più rate pagate insieme» (anche con il tasto «Salva» in fondo)
function preSave(it, all, quiet){
  const M = ($('#pre-m') || {}).value, rk = (($('#pre-k') || {}).value || '').trim(), n = Math.max(1, it.months|0), left = M ? n - rataPaid(it, addM(M, -1)) : 0, a = num(it.amount);
  if(!all && !rk){ if(quiet) return ''; toast('Scrivi quante rate paghi quel mese (almeno 2)'); return null; }
  if(!M){ toast('Scegli il mese'); return null; } if(ymIdx(M) < ymIdx(it.start) || left <= 0){ toast('In quel mese la rata non c\'è'); return null; }
  if(left < 2){ toast('In quel mese resta solo l\'ultima rata'); return null; }
  let k = all ? left : parseInt(rk) | 0;
  if(!(k >= 2)){ toast('Scrivi quante rate paghi quel mese (almeno 2)'); return null; }
  k = Math.min(k, left); it.pre = it.pre || {}; it.pre[M] = k;
  return endOf(it) === M ? `✅ ${Cap(monYL(M))} paghi ${k} rate (${eur(k * a)}): la rata si chiude!` : `✅ ${Cap(monYL(M))} paghi ${k} rate (${eur(k * a)}). L'ultima ora è ${aMe(monYL(endOf(it)))}`;
}
function cardForm(id){
  const c = id ? S.cards.find(x => x.id === id) : { name:'', color: COLORS[S.cards.length % COLORS.length] };
  openModal(`
    <h3 style="font-size:20px">${id ? 'Modifica carta' : 'Nuova carta'}</h3>
    <label>Nome (solo un soprannome)</label><input id="f-cname" value="${esc(c.name)}" placeholder="Es. Revolut, Visa, PostePay" maxlength="24">
    <label>Ultime 4 cifre (facoltativo)</label><input id="f-last4" inputmode="numeric" maxlength="4" value="${esc(c.last4 || '')}" placeholder="Es. 1234">
    <div class="xs mut" style="margin-top:4px">Servono solo a riconoscere la carta quando scansioni uno scontrino. Mai il numero intero.</div>
    ${cardAccFields(c, id)}
    <label>Colore</label>
    <div class="colors" id="f-colors">${COLORS.map(col => `<button style="background:${col}" class="${c.color === col ? 'on' : ''}" data-color="${col}"></button>`).join('')}</div>
    <button class="btn pri full" style="margin-top:16px" data-act="card-save" data-id="${id || ''}">Salva</button>
    ${id ? `<button class="btn ghost danger full" style="margin-top:6px" data-act="card-del" data-id="${id}">Elimina carta</button>` : ''}`);
}

/* ---------- render ---------- */
/* ---------- entrate, spese extra e obiettivo ---------- */
const isExtra = it => it.freq === 'una';
// accende o spegne una voce: per le spese fisse ricordo da quando è in pausa, così i mesi passati restano giusti
function setActive(it, on){ if(!on && it.active !== false && !isExtra(it)) it.offAt = todayStr(); if(on) delete it.offAt; it.active = on; }
const baseIncomeIn = M => num(S.incomeMonths && S.incomeMonths[M] !== undefined ? S.incomeMonths[M] : S.income);
const extraIncIn = M => (S.extraIncome || []).filter(x => String(x.date).slice(0,7) === M).reduce((s,x) => s + num(x.amount), 0);
const incomeIn = M => baseIncomeIn(M) + extraIncIn(M) + recurInIn(M);
const fixedIn = M => S.items.filter(it => !isExtra(it)).reduce((s,it) => s + chargeIn(it, M), 0);
const extraIn = M => S.items.filter(isExtra).reduce((s,it) => s + chargeIn(it, M), 0);
const fixedAvg = () => S.items.reduce((s,it) => s + monthlyAvg(it), 0);
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const depIn = m => (S.deposits || []).filter(d => String(d.date).slice(0,7) === m).reduce((s,d) => s + num(d.amount), 0);
// quanto entra al mese e all'anno, con i numeri precisi: solo stipendio e (se c'è) stipendio + bonus
function incYearBox(){
  const tot = num(S.income); if(!tot) return '';
  const b = incType() === 'stip' ? num(S.bonus || 0) : 0, base = Math.max(0, tot - b), two = b > 0 && tot > b;
  const row = (l, m) => `<span class="mut">${l}</span><b>${eur(m)}</b><b>${eur(m * 12)}</b>`;
  return `<div class="incgrid"><span></span><span class="xs mut">al mese</span><span class="xs mut">all'anno</span>
    ${two ? row('Solo stipendio', base) + row(`Con il bonus <span class="xs">(+${eur(b)})</span>`, tot) : row(incType() === 'pag' ? 'Paghetta' : 'Stipendio', tot)}</div>`;
}
const R = (l, v, st) => `<div class="row between" style="margin:9px 0"><span class="mut">${l}</span><b style="${st || ''}">${v}</b></div>`;
function moneyCard(M){
  const inc = incomeIn(M), fx = fixedIn(M), ex = extraIn(M), avgF = fixedAvg(), yi = num(S.income) * 12, NS = noSal(), CI = NS ? moneyNow() : null;
  return `<div class="card" id="t-money">
    <div class="row between"><b>💶 Entrate e uscite</b><div class="row" style="gap:6px">${incType() === 'stip' ? `<button class="btn sm" data-act="payslip-quick" data-m="${M}">📄 Busta</button>` : ''}<button aria-label="Modifica entrate" class="btn sm" data-act="income-edit" data-m="${M}">✏️</button></div></div>
    <div class="grid2" style="margin:12px 0 0">
      <div><div class="xs mut row" style="gap:5px">ENTRANO <button class="ibtn" data-act="inc-info" data-m="${M}" aria-label="Cosa vuol dire «Entrano»">i</button></div><b style="font-size:21px;color:var(--a1)" data-count="${inc}">${eur(inc)}</b><div class="xs mut">${NS ? (recurInIn(M) ? 'entrate fisse' + (extraIncIn(M) ? ' e soldi in più' : '') : extraIncIn(M) ? 'regali e soldi in più' : 'nessuna entrata fissa') : (S.payslips && S.payslips[M] ? '📄 busta ' + eur(S.payslips[M].netto) + ' + bonus' : S.incomeMonths[M] !== undefined ? 'cifra reale del mese' : 'media stimata') + (extraIncIn(M) ? ' · 🎁 +' + eur(extraIncIn(M)) : '')}</div></div>
      <div><div class="xs mut row" style="gap:5px">ESCONO ${ib('escono', M)}</div><b style="font-size:21px;color:var(--red)" data-count="${fx + ex}">${eur(fx + ex)}</b><div class="xs mut">fisse ${eur(fx)} · extra ${eur(ex)}</div></div>
    </div>
    ${(S.extraIncome || []).filter(x => String(x.date).slice(0,7) === M).map(x => `<div class="row between sm" style="margin:6px 0"><span>🎁 ${esc(x.note || 'Soldi in più')} <span class="xs mut">${esc(String(x.date).split('-').reverse().join('/'))}</span></span><span class="row" style="gap:8px"><b style="color:var(--a1)">+${eur(num(x.amount))}</b><button aria-label="Elimina entrata" class="btn sm danger" style="padding:4px 9px" data-act="xinc-del" data-id="${x.id}">✕</button></span></div>`).join('')}
    ${NS ? `<button class="btn sm full" style="margin:10px 0 0" data-act="xinc-new">🎁 Ho ricevuto dei soldi</button>
    <div class="row between" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">${CI ? `<span>Soldi che hai adesso <span class="xs mut">(stima)</span></span><b style="font-size:21px;${CI.est < 0 ? 'color:var(--red)' : ''}">${eur(CI.est)}</b>` : `<button class="btn pri sm full" data-act="go-conto">💶 Scrivi quanti soldi hai adesso</button>`}</div>
    ${CI ? `<button class="btn ghost sm full" style="margin-top:4px" data-act="go-conto">🔄 Aggiorna quanti soldi hai</button>` : ''}
    <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line)">${R('Nei prossimi 12 mesi escono (spese fisse) <button class="btn sm" style="padding:3px 8px;margin-left:4px" data-act="why-year">🔍 Perché?</button>', eur(fixed12()))}</div>` : `
    <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line)">
      ${incYearBox()}
      ${R('Nei prossimi 12 mesi escono (spese fisse) <button class="btn sm" style="padding:3px 8px;margin-left:4px" data-act="why-year">🔍 Perché?</button>', eur(fixed12()))}
      ${R('Restano all\'anno, prima delle spese extra', eur(yi - fixed12()), yi - fixed12() < 0 ? 'color:var(--red)' : 'color:var(--a1)')}
    </div>
    `}
  </div>`;
}
function extrasBody(M){
  const ex = S.items.filter(it => isExtra(it) && chargeIn(it, M) > 0).sort((a,b) => (String(b.date || b.start) + (b.time || '')).localeCompare(String(a.date || a.start) + (a.time || '')));
  return ex.length ? ex.map(it => { const cd = card(it.cardId); const d = it.date ? Number(String(it.date).slice(8,10)) : ''; return `<button class="item" data-edit="${it.id}"><div class="ico">${cat(it.cat)[1]}</div><div class="grow"><b>${esc(it.name)}</b><div class="row wrap" style="gap:6px;margin-top:4px"><span class="cardtag"><span class="dot" style="width:8px;height:8px;border-radius:3px;background:${cd.color}"></span>${esc(cd.name)}</span>${d ? `<span class="xs mut">${ilN(d)}</span>` : ''}${timeTag(it)}${splitTag(it)}</div></div>${splitPrice(it)}</button>`; }).join('')
    : `<div class="empty" style="padding:14px 6px"><div class="e" style="font-size:30px">🛍️</div>Nessuna spesa extra.<br>Hai comprato qualcosa? Premi ＋ → Spesa veloce.</div>`;
}
function quickForm(pre){
  pre = pre || {};
  attInit(null);
  // spesa segnata a mano: l'ora è già quella di adesso (scontrini e Apple Pay portano la loro, o restano senza)
  const qAuto = pre.time === undefined && !pre.scanned, qT = pre.time || (qAuto ? nowHM() : '');
  openModal(`
    <h3 style="font-size:20px">🛍️ Spesa veloce</h3>
    ${pre.scanned ? `<div class="scan-ok">🧾 Letto ${pre.scanned.source === 'fattura' ? 'dalla fattura' : pre.scanned.source === 'screenshot' ? 'dallo screenshot' : 'dallo scontrino'}: controlla e premi <b>Salva</b></div>${scanPhotoBtn()}`
      : `<div class="row" style="gap:8px;margin-top:12px"><button class="btn pri sm grow" data-act="scan">📷 Scansiona scontrino</button><button class="btn sm grow" data-act="paste-pay">📋 Apple Pay</button></div>`}
    <label>Importo (€)</label><input id="q-amount" class="${pre.scanned && pre.amount ? 'flash' : ''}" inputmode="decimal" value="${esc(pre.amount || '')}" placeholder="Es. 100">
    <div class="inline">
      <div><label>Data</label><input id="q-date" class="${pre.scanned && pre.scanned.date ? 'flash' : ''}" type="date" value="${esc(pre.date || todayStr())}"></div>
      <div><label>Ora</label><div class="row" style="gap:6px"><input id="q-time" class="${pre.time ? 'flash' : ''}" type="time" value="${esc(qT)}" ${qAuto ? 'data-auto="1"' : ''} style="min-width:0"><button type="button" class="btn sm" data-act="q-now" aria-label="Adesso" style="padding:10px 11px">🕒</button></div></div>
    </div>
    <div class="xs mut" style="margin-top:4px">${qAuto ? 'Ho messo l\'ora di adesso: se hai pagato a un\'altra ora cambiala. Se non la sai cancellala: risulterà "non specificato".' : 'Se non sai l\'ora lascia vuoto: risulterà "non specificato".'}</div>
    <label>Cosa hai comprato / dove</label><input id="q-name" class="${pre.scanned && pre.name ? 'flash' : ''}" value="${esc(pre.name || '')}" placeholder="Es. Bar Roma, gioco PS5, cena">
    <label>Luogo (facoltativo)</label><input id="q-place" class="${pre.place ? 'flash' : ''}" value="${esc(pre.place || '')}" placeholder="Es. Via Tiburtina, Roma">
    <label>Pagato con</label><select id="q-card" class="${pre.scanned && pre.cardId ? 'flash' : ''}">${cardOpts(qCardPick(pre))}</select>
    ${pre.defUsed ? '<div class="xs mut" style="margin-top:4px">⭐ Non ho riconosciuto la carta: ho messo la tua predefinita. Se hai pagato con un\'altra, cambiala qui.</div>' : ''}
    <label>Categoria <span class="xs" id="q-auto" style="color:var(--a1);opacity:0;transition:opacity .3s">· 🤖 scelta da Spiccio</span></label><select id="q-cat">${catOpts(pre.cat || 'altro')}</select>
    ${accToggle(null)}
    ${splitUI()}
    ${attSection('Es. lo scontrino o lo screenshot dell\'ordine Amazon con il tracking. Restano solo sul tuo telefono.')}
    <button class="btn pri full" style="margin-top:16px" data-act="quick-save">Salva</button>`);
  { const qn = $('#q-name'), qc = $('#q-cat'), qa = $('#q-auto'); let manual = false;
    if(pre.cat && pre.cat !== 'altro') qa.style.opacity = 1;
    qc.addEventListener('change', () => { manual = true; qa.style.opacity = 0; });
    qn.addEventListener('input', () => { if(manual) return; const g = guessCat(qn.value); if((g || 'altro') !== qc.value){ qc.value = g || 'altro'; qc.classList.remove('flash'); void qc.offsetWidth; if(g) qc.classList.add('flash'); } qa.style.opacity = g ? 1 : 0; }); }
  // l'ora messa da sola: se cambi giorno la tolgo (oggi la rimetto); se la cambi tu resta la tua
  { const qt = $('#q-time'), qd = $('#q-date');
    if(qt && qt.dataset.auto){ qt.addEventListener('input', () => { delete qt.dataset.auto; }); if(qd) qd.addEventListener('change', () => { if(qt.dataset.auto) qt.value = qd.value === todayStr() ? nowHM() : ''; }); } }
  window.__scanSrc = pre.scanned ? pre.scanned.source : '';
  splitQuickInit(pre);
  attBind();
  if(pre.scanned && window.__scanFile){ const sf = window.__scanFile; window.__scanFile = null; attAdd([sf], { scan: 1, silent: 1 }); }
  { const a = $('#q-amount'); if(a && !pre.amount && !pre.scanned) a.focus(); }
}
function parsePay(t){
  // formato dal Comando Rapido: SPESA;importo;esercente;carta  (comando nuovo: SPESA;importo;esercente;carta;aaaa-mm-gg hh:mm)
  t = String(t || '').trim(); if(!t) return null;
  const parts = t.split(/\s*[;|\n]\s*/);
  if(String(parts[0]).toUpperCase() === 'SPESA') parts.shift();
  // "1.250 €" = 1250, "€1,250.00" (iPhone in inglese) = 1250; un importo negativo (rimborso) lo segnalo
  const raw = String(parts[0] || ''), neg = /[-−]\s*[€$]?\s*\d/.test(raw);
  const amount = Math.abs(num(raw.replace(/[^\d.,]/g, '')));
  if(!amount) return null;
  const cardName = String(parts[2] || '').toLowerCase();
  const c = S.cards.find(x => cardName && (cardName.includes(x.name.toLowerCase()) || x.name.toLowerCase().includes(cardName)));
  let name = String(parts[1] || '').trim();
  if(!name || /^[\d\s.,€$]+(eur|euro)?$/i.test(name)) name = 'Pagamento Apple Pay';   // se al posto del negozio arriva un importo
  // data e ora del pagamento (quinto campo, se c'è); col comando vecchio uso adesso
  let date = todayStr(), time = nowHM();
  const dt = String(parts[3] || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T]+(\d{1,2})[:.](\d{2}))?|(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2})[:.](\d{2}))?/);
  if(dt){
    const y = +(dt[1] || dt[8]), m = +(dt[2] || dt[7]), d = +(dt[3] || dt[6]), hh = dt[4] || dt[9], mm = dt[5] || dt[10];
    if(m >= 1 && m <= 12 && d >= 1 && d <= 31){ date = `${y}-${pad(m)}-${pad(d)}`; time = hh ? `${pad(+hh)}:${mm}` : ''; }
  }
  return { amount: String(Math.round(amount * 100) / 100).replace('.', ','), name, cardId: c ? c.id : defCardId(), date, time, cat: guessCat(name) || 'altro', neg };
}
async function pastePay(){
  let txt = '';
  try{ txt = await navigator.clipboard.readText(); }catch(e){ toast('Non riesco a leggere gli appunti: tocca "Incolla" quando l\'iPhone te lo chiede'); return; }
  const p = parsePay(txt);
  if(!p){ toast('Negli appunti non c\'è un pagamento da incollare'); return; }
  if(p.neg){ toast(`⚠️ Negli appunti c'è un importo <b>negativo</b> (−${esc(p.amount)} €): sembra un rimborso, non una spesa. Se ti hanno ridato dei soldi segnali in ＋ → Aggiungi altro → Soldi in più.`, 6500); return; }
  quickForm(p); toast('📋 Pagamento incollato: controlla e premi Salva');
}
// 💳 riquadro in cima al Riepilogo: tocchi, l'iPhone chiede «Incolla» e la spesa Apple Pay è già salvata (con «Modifica» e «Annulla»)
const apBanner = () => UI.homeHidden.includes('appay') ? '' : `<button class="ap-banner" data-act="ap-quick"><span class="ap-e">💳</span><span class="grow"><b class="sm">Hai pagato con Apple Pay?</b><span class="xs mut">Tocca per aggiungerlo</span></span><span class="mut" style="font-size:22px">›</span></button>`;
let AP_NEW = null;
async function apQuick(){
  let txt = '';
  try{ txt = await navigator.clipboard.readText(); }catch(e){ toast('Non riesco a leggere gli appunti: tocca "Incolla" quando l\'iPhone te lo chiede'); return; }
  const p = parsePay(txt);
  if(!p){ toast('📋 Negli appunti non c\'è un pagamento Apple Pay. Quando paghi col telefono il Comando Rapido lo copia da solo: poi torna qui e tocca il riquadro.', 4500); return; }
  if(p.neg){ toast(`⚠️ Negli appunti c'è un importo <b>negativo</b> (−${esc(p.amount)} €): sembra un rimborso, non una spesa. Se ti hanno ridato dei soldi segnali in ＋ → Aggiungi altro → Soldi in più.`, 6500); return; }
  const amount = num(p.amount), key = txt.trim(), nm = p.name.trim().toLowerCase();
  const dup = UI.apLast === key || S.items.some(it => isExtra(it) && it.active !== false && it.date === p.date && p.time && it.time === p.time && Math.abs(num(it.amount) - amount) < .005 && String(it.name).trim().toLowerCase() === nm);
  if(dup){ toast(`✋ L'hai già aggiunta: «${esc(p.name)}» ${eur(amount)}${p.time ? ' alle ' + p.time : ''}. Se vuoi segnarla di nuovo usa ＋ → Spesa veloce.`, 4500); return; }
  const snap = typeof accSnap === 'function' && moneyTracked() ? accSnap() : null;
  const it = { id: uid(), name: p.name, amount, freq: 'una', cat: p.cat, cardId: p.cardId, day: Number(p.date.slice(8, 10)), start: p.date.slice(0, 7), date: p.date, time: p.time || '', place: '', months: 1, end: '', notes: '📋 Da Apple Pay', active: true };
  S.items.push(it); AP_NEW = it.id; UI.apLast = key; saveUI(); save();
  viewMonth = p.date.slice(0, 7); ANIM = 'u'; render(); typeof sfx === 'function' && sfx('ok');
  const c = S.cards.find(x => x.id === it.cardId);
  toast(`✅ Salvata: <b>${eur(amount)}</b> · ${esc(p.name)}${c ? `<div class="xs" style="font-weight:600;opacity:.8;margin-top:3px">💳 ${esc(c.name)}${p.time ? ' · ore ' + p.time : ''}</div>` : ''}<div style="margin-top:8px"><button class="undo" style="margin-left:0" data-act="ap-edit">✏️ Modifica</button><button class="undo" data-act="ap-undo">↩️ Annulla</button></div>`, 6000);
  if(snap) setTimeout(() => moneyWarn(snap, 'spesa'), 1900);
}
function apAction(act){
  if(act === 'ap-quick'){ apQuick(); return true; }
  if(act !== 'ap-edit' && act !== 'ap-undo') return false;
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const i = S.items.findIndex(x => x.id === AP_NEW); if(i < 0) return true;
  if(act === 'ap-edit'){ itemForm(AP_NEW); return true; }
  S.items.splice(i, 1); AP_NEW = null; delete UI.apLast; saveUI(); save(); render(); typeof sfx === 'function' && sfx('undo'); toast('↩️ Tolta: non l\'ho salvata', 1800); return true;
}
function incomeForm(M){
  const ps = M && S.payslips ? S.payslips[M] : null;
  const bonus = S.bonus !== undefined ? S.bonus : 200;
  const ty = incType(), ns = ty === 'var' || ty === 'none';
  openModal(`<h3 style="font-size:20px">💶 Entrate</h3>
    <label>Come ti entrano i soldi?</label>${incTypeChips('inc-t', ty)}
    <div class="it-sec ${ty === 'pag' ? 'show' : ''}" data-for="pag"><label>Quanto ti danno al mese?</label><input id="i-pag" inputmode="decimal" placeholder="Es. 50" value="${ty === 'pag' && num(S.income) ? esc(S.income) : ''}">
      <label>In che giorno? (facoltativo)</label><input id="i-pday" inputmode="numeric" placeholder="Es. 1" value="${ty === 'pag' ? esc(S.payDay) : ''}"></div>
    <div class="it-sec ${ns ? 'show' : ''}" data-for="var none"><div class="card" style="margin:14px 0 0;background:var(--card2);line-height:1.5">👍 Va benissimo anche senza stipendio.<div class="xs mut" style="margin-top:6px">Quando ricevi dei soldi (regali, lavoretti…) premi <b>＋ → Soldi in più</b>. In <b>Conto</b> scrivi quanti soldi hai: così Spiccio ti dice quanto puoi spendere al giorno.</div></div></div>
    <div class="it-sec ${ty === 'stip' ? 'show' : ''}" data-for="stip">
    <label>Stipendio medio al mese (con i bonus)</label><input id="i-avg" inputmode="decimal" value="${num(S.income) && ty === 'stip' ? esc(S.income) : ''}" placeholder="Es. 1400">
    <div class="xs mut" style="margin-top:6px">Lo uso per i calcoli di ogni mese e dell'anno.</div>
    ${M ? `<label>Quanto hai preso davvero ${aMe(mLabel(M).toLowerCase())}? (vuoto = usa la media)</label><input id="i-month" inputmode="decimal" value="${S.incomeMonths[M] !== undefined ? esc(S.incomeMonths[M]) : ''}">
    <div class="card" style="margin:16px 0 0;background:var(--card2)">
      <b>📄 Dalla busta paga</b>
      <div class="xs mut" style="margin-top:4px">Carica il PDF (anche scansionato) o una foto e trovo io il netto, oppure scrivilo tu. Il bonus lo aggiungo sempre, perché in busta non c'è.</div>
      <label class="btn full sm" style="margin:12px 0 0;color:var(--txt)">📎 Carica busta paga (PDF o foto)<input type="file" id="i-pdf" accept="application/pdf,.pdf,image/*" style="display:none"></label>
      <div id="i-pdf-info" class="xs mut" style="margin-top:8px">${ps && ps.file ? '📄 ' + esc(ps.file) : ''}</div>
      <div id="i-cands" class="row wrap" style="gap:6px;margin-top:6px"></div>
      <div class="inline">
        <div><label>Netto in busta (€)</label><input id="i-netto" inputmode="decimal" value="${ps ? esc(String(ps.netto).replace('.', ',')) : ''}" placeholder="Es. 1325,50"></div>
        <div><label>Bonus fisso (€)</label><input id="i-bonus" inputmode="decimal" value="${esc(String(bonus).replace('.', ','))}"></div>
      </div>
      <div id="i-tot" class="sm" style="margin-top:10px;font-weight:700"></div>
    </div>` : ''}
    </div>
    <button class="btn pri full" style="margin-top:16px" data-act="income-save" data-m="${M || ''}">Salva</button>`);
  if(!M) return;
  const upd = () => {
    const n = num($('#i-netto').value), b = num($('#i-bonus').value);
    if(n){ $('#i-month').value = String(Math.round((n + b) * 100) / 100).replace('.', ','); $('#i-tot').textContent = `Totale del mese: ${eur(n)} + ${eur(b)} bonus = ${eur(n + b)}`; }
    else $('#i-tot').textContent = '';
  };
  $('#i-netto').addEventListener('input', upd); $('#i-bonus').addEventListener('input', upd); upd();
  $('#i-pdf').addEventListener('change', e => { const f = e.target.files[0]; if(f) readPayslip(f, M); });
}
/* ---------- lettura busta paga (PDF) ---------- */
let pdfjsReady = null;
function loadPdfJs(){
  if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if(pdfjsReady) return pdfjsReady;
  pdfjsReady = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'lib/pdf.min.js';   // pdf.js sta nella cartella lib/ dell'app, non arriva più da altri siti
    sc.onload = async () => {
      const W = new URL('lib/pdf.worker.min.js', location.href).href;
      // su iPhone il worker da un altro sito può non partire: lo carico come blob locale
      try{ const code = await (await fetch(W)).text(); window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })); }
      catch(e){ window.pdfjsLib.GlobalWorkerOptions.workerSrc = W; }
      res(window.pdfjsLib);
    };
    sc.onerror = () => { pdfjsReady = null; rej(new Error('pdf.js')); };
    document.head.appendChild(sc);
  });
  return pdfjsReady;
}
const itNum = s => { s = String(s).replace(/\s/g, ''); const m = s.match(/^(.*)[.,](\d{2})$/); return m ? parseFloat(m[1].replace(/[.,]/g, '') + '.' + m[2]) : parseFloat(s.replace(/[.,]/g, '')); };
function findNetto(text){
  // cerca l'importo vicino a "netto" (netto del mese, netto a pagare, netto in busta...)
  const t = String(text).replace(/\s+/g, ' ');
  const amountRe = /(\d{1,3}(?:[.\s]\d{3})+[.,]\d{2}|\d{3,5}[.,]\d{2})/g;
  const found = [];
  const kw = /netto\s*(?:del\s*mese|a\s*pagare|da\s*pagare|in\s*busta|busta|mensile|pagato|corrisposto|competenze)?/gi;
  let m;
  while((m = kw.exec(t))){
    const after = t.slice(m.index + m[0].length, m.index + m[0].length + 160);
    const am = after.match(amountRe);
    if(am){ for(const a of am){ const v = itNum(a); if(v >= 300 && v <= 10000){ found.push({ v, q: /del|pagare|busta/i.test(m[0]) }); break; } } }
  }
  const all = (t.match(amountRe) || []).map(itNum).filter(v => v >= 500 && v <= 6000);
  const cands = [...new Set(all)].sort((a,b) => b - a).slice(0, 6);
  const months = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const mm = t.match(new RegExp('(' + months.join('|') + ')\\s*(20\\d\\d)', 'i'));
  const best = found.find(f => f.q) || found[0];
  return { netto: best ? best.v : null, cands, month: mm ? mm[1].toLowerCase() + ' ' + mm[2] : '' };
}
/* ---------- lettura di scansioni e foto (OCR) ---------- */
let tessReady = null;
function loadTesseract(){
  if(window.Tesseract) return Promise.resolve(window.Tesseract);
  if(tessReady) return tessReady;
  tessReady = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = 'lib/tesseract-lite.js';   // lettura delle foto: motore e dati della lingua sono in lib/
    sc.onload = () => res(window.Tesseract);
    sc.onerror = () => { tessReady = null; rej(new Error('tesseract')); };
    document.head.appendChild(sc);
  });
  return tessReady;
}
async function ocrCanvases(canvases, info, onP){
  const T = await loadTesseract();
  const worker = await T.createWorker('ita', 1, { logger: m => { if(m.status !== 'recognizing text') return; if(info) info.textContent = `🔍 Leggo la scansione… ${Math.round(m.progress * 100)}%`; if(onP) onP(m.progress); } });
  let text = '';
  for(const c of canvases){ const { data } = await worker.recognize(c); text += data.text + '\n'; }
  await worker.terminate();
  return text;
}
async function pdfToCanvases(pdf, maxPages){
  const out = [];
  for(let i = 1; i <= Math.min(pdf.numPages, maxPages); i++){
    const page = await pdf.getPage(i);
    const scale = Math.min(3, 2000 / page.getViewport({ scale: 1 }).width);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    out.push(c);
  }
  return out;
}
async function imageToCanvas(file){
  const url = URL.createObjectURL(file), img = new Image();
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = url; });
  const k = Math.min(1, 2400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
  return c;
}
function applyPayslip(M, netto, file, monthTxt){
  const bonus = S.bonus !== undefined ? num(S.bonus) : 200;
  S.payslips = S.payslips || {};
  S.payslips[M] = { netto, bonus, file: file || '' };
  S.incomeMonths[M] = Math.round((netto + bonus) * 100) / 100;   // la busta paga vince sulla cifra scritta a mano
  save(); closeModal(); viewMonth = M; ANIM = 'u'; render();
  celebrate('💶', 'Busta paga caricata!', `Netto ${eur(netto)} + bonus ${eur(bonus)}${monthTxt ? '<br>busta di ' + esc(monthTxt) : ''}<br>salvata su ${esc(mLabel(M).toLowerCase())}`, eur(netto + bonus), { big: true, emojis: ['💶','💸','✨'], ms: 2600 });
}
async function readPayslip(file, M){
  if(!$('#i-pdf-info')) incomeForm(M);
  const info = $('#i-pdf-info'), cands = $('#i-cands');
  info.textContent = '⏳ Leggo la busta paga…'; cands.innerHTML = '';
  let r;
  try{
    if(/^image\//.test(file.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(file.name)){
      info.textContent = '🔍 Leggo la foto della busta paga… (può volerci mezzo minuto)';
      r = findNetto(await ocrCanvases([await imageToCanvas(file)], info));
    } else {
      const lib = await loadPdfJs();
      const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
      let text = '';
      for(let i = 1; i <= Math.min(pdf.numPages, 4); i++){
        const c = await (await pdf.getPage(i)).getTextContent();
        text += c.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('') + '\n';
      }
      r = findNetto(text);
      if(!r.netto){
        // PDF scansionato (è una foto dentro un PDF): lo leggo con l'OCR
        info.textContent = '🔍 Questa busta è una scansione: la leggo come una foto… (può volerci mezzo minuto)';
        const r2 = findNetto(await ocrCanvases(await pdfToCanvases(pdf, 2), info));
        if(r2.netto || r2.cands.length >= r.cands.length) r = r2;
      }
    }
  }catch(e){
    info.textContent = '⚠️ Non riesco a leggere questo file (serve internet). Scrivi tu il netto qui sotto e premi Salva.';
    return;
  }
  if(r.netto){ applyPayslip(M, r.netto, file.name, r.month); return; }
  info.textContent = r.cands.length ? '🤔 Non ho trovato la voce "netto": tocca l\'importo giusto qui sotto.' : '⚠️ Non riesco a trovare il netto in questa busta: scrivilo tu qui sotto e premi Salva.';
  cands.innerHTML = r.cands.map(v => `<button class="chip" data-netto="${v}">${eur(v)}</button>`).join('');
  cands.querySelectorAll('[data-netto]').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); applyPayslip(M, Number(b.dataset.netto), file.name, r.month); }));
}
function payslipQuick(M){
  let inp = document.getElementById('pay-file');
  if(!inp){
    inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf,image/*'; inp.id = 'pay-file'; inp.style.display = 'none';
    inp.addEventListener('change', () => { const f = inp.files[0]; inp.value = ''; if(f) readPayslip(f, inp.dataset.m); });
    document.body.appendChild(inp);
  }
  inp.dataset.m = M; inp.click();
}
function extraIncomeForm(id){
  const x = id ? (S.extraIncome || []).find(y => y.id === id) : null;
  openModal(`<h3 style="font-size:20px">🎁 Soldi ricevuti</h3>
    <div class="xs mut" style="margin-top:4px">Regali, rimborsi, soldi che qualcuno ti ha mandato… Se metti una data futura li aggiungo al conto solo da quel giorno.</div>
    <div class="inline"><div><label>Importo (€)</label><input id="x-amount" inputmode="decimal" placeholder="Es. 100" value="${x ? esc(String(x.amount).replace('.', ',')) : ''}"></div><div><label>Data</label><input id="x-date" type="date" value="${x ? x.date : todayStr()}"></div></div>
    <label>Da chi o per cosa</label><input id="x-note" placeholder="Es. la nonna, regalo di Natale" value="${x ? esc(x.note || '') : ''}">
    ${S.cash || accList().length ? `<label>Dove sono finiti?</label><select id="x-to"><option value="">🏦 ${accList().length ? 'In banca' : 'Sul conto o sulla carta'}</option>${accList().map(a => `<option value="${a.id}" ${(x ? x.to : defAccKey()) === a.id ? 'selected' : ''}>${a.emoji || '🏦'} ${esc(a.name)}</option>`).join('')}${S.cash ? `<option value="cash" ${x && x.to === 'cash' ? 'selected' : ''}>💵 In contanti</option>` : ''}</select>` : ''}
    <button class="btn pri full" style="margin-top:16px" data-act="xinc-save" data-id="${id || ''}">Salva</button>
    ${x ? `<button class="btn ghost danger sm full" style="margin-top:8px" data-act="xinc-del" data-id="${x.id}">🗑️ Elimina</button>` : ''}`);
  if(!x){ const a = $('#x-amount'); if(a) a.focus(); }
}
/* ---------- conto corrente ---------- */
const dStr = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
function cashInfo(){
  // contanti: partono da quelli contati e scendono con le spese pagate in contanti
  const k = S.cash; if(!k) return null;
  const from = k.date, to = todayStr(), mv = [];
  const inRange = (d, x) => (d > from && d <= to) || !!(x && d === from && from <= to && k.at && createdAt(x) > k.at);
  for(const it of S.items){ if(!isExtra(it) || it.cardId !== '__cash' || it.noAcc || it.active === false || waitPay(it)) continue; const d = payD(it); if(inRange(d, it.paidAt ? { id: it.paidAt.toString(36) + '_p' } : it)) mv.push({ d, name: mvName(it), v: -num(it.amount), cash: 1 }); }   // «Pago più avanti»: escono solo quando tocchi ✓
  for(let M = addM(from.slice(0,7), -1); ymIdx(M) <= ymIdx(to.slice(0,7)); M = addM(M, 1)){   // anche il mese prima: una spesa pagata in ritardo scende il giorno della spunta
    for(const it of S.items){ if(isExtra(it) || accKeyOf(it) !== 'cash') continue; const c = chargeIn(it, M); if(!c) continue; const d = fixDay(it, M), bd = fixHits(it, d) && fixBookD(it, d, from, to, k.at, inRange); if(bd) mv.push({ d: bd, name: it.name, v: -c, cash: 1 }); }
  }
  for(const x of S.extraIncome || []) if(x.to === 'cash' && inRange(x.date, x)) mv.push({ d: x.date, name: '🎁 ' + (x.note || 'Soldi in più'), v: num(x.amount), cash: 1 });
  for(const w of S.withdrawals || []) if(inRange(w.date, w)) mv.push({ d: w.date, name: '🏧 Prelievo', v: num(w.amount), cash: 1 });
  for(const w of S.atmIn || []) if(inRange(w.date, w)) mv.push({ d: w.date, name: '🏧 Deposito (versati in ' + (w.to && accById(w.to) ? accById(w.to).name : 'banca') + ')', v: -num(w.amount), cash: 1 });
  for(const r of refundsMv(true)) if(inRange(r.d, r.x)) mv.push(r);
  mv.push(...recurMv('cash', from, inRange), ...salMv('cash', from, inRange));
  mv.sort((a,b) => b.d.localeCompare(a.d));
  return { k, mv, est: num(k.amount) + mv.reduce((s,m) => s + m.v, 0) };
}
function moneyNow(){ const C = contoInfo(), K = cashInfo(), AI = accInfos(); return C || K || AI.length ? { C, K, AI, est: (C ? C.est : 0) + (K ? K.est : 0) + AI.reduce((s, x) => s + x.est, 0) } : null; }
function contoInfo(){
  const b = S.balance; if(!b) return null;
  const from = b.date, to = todayStr(), mv = [];
  const inRange = (d, x) => (d > from && d <= to) || !!(x && d === from && from <= to && b.at && createdAt(x) > b.at);
  for(let M = addM(from.slice(0,7), -1); ymIdx(M) <= ymIdx(to.slice(0,7)); M = addM(M, 1)){   // anche il mese prima: una spesa pagata in ritardo scende il giorno della spunta
    for(const it of S.items){
      if(isExtra(it)){ if(accKeyOf(it) !== 'bank') continue; const d = payD(it); if(String(d).slice(0,7) === M && inRange(d, it)) mv.push({ d, name: mvName(it), v: -num(it.amount) }); continue; }
      if(accKeyOf(it) !== 'bank') continue;  // le fisse pagate in contanti scendono dai contanti (cashInfo)
      const c = chargeIn(it, M); if(!c) continue;
      const d = fixDay(it, M), bd = fixHits(it, d) && fixBookD(it, d, from, to, b.at, inRange); if(bd) mv.push({ d: bd, name: it.name, v: -c });  // senza giorno: il giorno 1
    }
  }
  for(const w of S.withdrawals || []) if(!w.from && inRange(w.date, w)) mv.push({ d: w.date, name: '🏧 Prelievo (in contanti)', v: -num(w.amount) });
  for(const w of S.atmIn || []) if(!(w.to && accById(w.to)) && inRange(w.date, w)) mv.push({ d: w.date, name: '🏧 Deposito (dai contanti)', v: num(w.amount) });
  for(const x of S.extraIncome || []) if(xTo(x) === 'bank' && inRange(x.date, x)) mv.push({ d: x.date, name: '🎁 ' + (x.note || 'Soldi in più'), v: num(x.amount) });
  for(const x of S.deposits || []) if(inRange(x.date, x)) mv.push({ d: x.date, name: '💰 Messo da parte: ' + ((goalById(x.goalId || 'g1') || {}).name || 'obiettivo'), v: -num(x.amount) });
  for(const r of refundsMv(false)) if(inRange(r.d, r.x)) mv.push(r);
  mv.push(...recurMv('bank', from, inRange), ...salMv('bank', from, inRange));
  mv.sort((a,b) => b.d.localeCompare(a.d));
  const est = num(b.amount) + mv.reduce((s,m) => s + m.v, 0);
  return { b, mv, est };
}
function vConto(){
  const C = contoInfo(), K = cashInfo(), G = goalInfo(), NS = noSal();
  const fmtD = d => String(d).split('-').reverse().join('/');
  const AI = accInfos(), tot = (C ? C.est : 0) + (K ? K.est : 0) + AI.reduce((s, x) => s + x.est, 0), any = C || K || AI.length;
  const mv = [...(C ? C.mv : []), ...(K ? K.mv : []), ...AI.flatMap(x => x.mv)].sort((a,b) => b.d.localeCompare(a.d));
  return `
  <h1>Conto</h1>
  <p class="mut sm" style="margin:4px 0 0">I tuoi soldi: in banca, sugli altri conti e in contanti.</p>
  <div class="card hero" style="margin-top:12px" id="t-conto">
    <div class="mut sm">💰 Tutti i tuoi soldi oggi${any ? ' (stima) ' + ib('tutti') : ''}</div>
    ${any ? `<div class="amt" data-count="${tot}" style="${tot < 0 ? 'color:var(--red)' : ''}">${eur(tot)}</div>` : `<div class="amt" style="color:var(--mut)">—</div><div class="sm mut">Scrivi quanto hai in banca e in contanti</div>`}
    <div class="pots" id="t-pots">${potSort([['bank', `
      <div class="pot bank ${C ? '' : 'off'}" id="t-bank" data-pot="bank">
        <span class="pt">🏦 ${NS ? 'Conto / carta' : 'In banca'}</span>
        <b class="pa">${C ? eur(C.est) : '—'}</b>
        <span class="ps">${C ? `l'ultima volta (${fmtD(C.b.date)}) avevi ${eur(num(C.b.amount))}` : 'Guarda l\'app della banca e scrivi il saldo'}</span>
        ${bankCardsLine()}
        <button class="btn ${C ? '' : 'pri'} sm full" data-act="bal-edit">${C ? '🔄 Aggiorna' : '＋ Inserisci'}</button>
      </div>`], ['cash', `
      <div class="pot cash ${K ? '' : 'off'}" id="t-cash" data-pot="cash">
        <span class="pt">💵 Contanti</span>
        <b class="pa">${K ? eur(K.est) : '—'}</b>
        <span class="ps">${K ? `contati il ${fmtD(K.k.date)}: ${eur(num(K.k.amount))}` : 'Quanti soldi hai nel portafoglio?'}</span>
        <button class="btn ${K ? '' : 'pri'} sm full" data-act="cash-edit">${K ? '🔄 Aggiorna' : '＋ Aggiungi'}</button>
      </div>`], ...AI.map(x => [x.a.id, accPot(x)])]).map(p => p[1]).join('')}
    </div>
    ${AI.length + 2 >= 3 && !UI.potsMoved ? '<div class="xs mut pots-hint">✋ Tieni premuto un riquadro e trascinalo per spostarlo</div>' : ''}
    ${K && (C || AI.length) ? `<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm grow" data-act="atm-new">🏧 Prelievo bancomat</button><button class="btn sm grow" data-act="atm-new" data-k="in">🏧 Deposito bancomat</button></div>` : ''}<div class="row" style="gap:8px;margin-top:8px"><button class="btn sm grow" data-act="acc-new">＋ Aggiungi conto</button></div>
    ${AI.length || (K && C) ? '<button class="btn sm full" style="margin-top:8px" data-act="mv-new">🔁 Trasferisci soldi tra conti</button>' : ''}
  </div>
  ${owedCard()}${debtCard()}${recurCard()}
  ${any ? `<div class="grid2">
    <div class="mini"><b>${eur(G.saved)}</b><span>Messi da parte (obiettivi)</span></div>
    <div class="mini"><b>${eur(tot + G.saved)}</b><span>Tutto, risparmi compresi</span></div>
  </div>
  <h2>📒 Movimenti dall'ultimo aggiornamento</h2>
  <div class="card" style="padding:4px 16px">
    ${mv.length ? mv.map(m => `<div class="item"><div class="grow"><b>${esc(m.name)}</b>${m.cash ? '<span class="cashtag">💵 contanti</span>' : ''}${m.acc ? accTag(m.acc) : ''}<div class="xs mut">${fmtD(m.d)}</div></div><div class="price" style="color:${m.v >= 0 ? 'var(--a1)' : 'var(--txt)'}">${m.v >= 0 ? '+' : '−'}${eur(Math.abs(m.v))}</div></div>`).join('')
      : '<div class="empty" style="padding:18px 6px">Nessun movimento da allora. Quando segni spese, soldi in più o risparmi, li vedi qui.</div>'}
  </div>` : ''}
  ${NS ? '' : `<h2>⚙️ Impostazioni</h2>
  <div class="card">
    <label style="margin-top:0">Quando ti arriva ${payWord()}?</label>
    <button class="btn full" style="margin-top:6px;justify-content:space-between;text-align:left" data-act="sal-set"><span>${S.payA ? `Tra ${ilN(S.payA)} e ${ilN(S.payDay)} del mese` : S.payDay ? `${Cap(ilN(S.payDay))} di ogni mese` : 'Scegli il giorno'}<small class="xs mut" style="display:block;font-weight:500">${S.payDay ? (payManNow() ? 'con la spunta' : '⚡ automatico alle ore 11:00') + ' · su ' + accName(payKey()) : 'Così lo aggiungo al conto il giorno giusto'}</small></span><span>✏️</span></button>
    <div class="xs mut" style="margin-top:8px;line-height:1.45">Puoi scegliere un giorno preciso (anche automatico) oppure un periodo, se non arriva sempre lo stesso giorno. Se arriva prima, tocca ✓ in «In arrivo».</div>
    ${(R => R && R.got >= dStr(new Date(Date.now() - 2 * DAY)) ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><div class="xs mut" style="line-height:1.45">✅ ${payName()} di ${MESI[ymParse(R.M).m - 1].toLowerCase()} segnato come arrivato il ${+R.got.slice(8)} ${MESI[+R.got.slice(5, 7) - 1].toLowerCase()}. Ti sei sbagliato?</div><button class="btn sm danger full" style="margin-top:8px" data-act="sal-undo-ask" data-k="${esc(R.k)}">↩️ Non è ancora arrivato</button></div>` : '')(salRecent())}
  </div>`}
  <div class="card sm mut">ℹ️ Sono <b style="color:var(--txt)">stime</b>: partono da quello che scrivi tu. Le spese pagate in <b style="color:var(--txt)">contanti</b> fanno scendere i contanti, quelle con carta il conto di quella carta (di solito la banca). I soldi che ricevi li aggiungo dove dici tu. Quello che non segni non lo vedo, quindi ogni tanto ricontrolla e aggiorna.</div>`;
}
function cashForm(){
  const k = S.cash || {};
  openModal(`<h3 style="font-size:20px">💵 Contanti</h3>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">Conta i soldi che hai nel portafoglio (e a casa, se vuoi) e scrivi il totale. Le spese che paghi in contanti li faranno scendere da soli.</div>
    <div class="inline"><div><label>Contanti (€)</label><input id="k-amount" inputmode="decimal" value="${k.amount !== undefined ? esc(String(k.amount).replace('.', ',')) : ''}" placeholder="Es. 45"></div><div><label>Data</label><input id="k-date" type="date" value="${todayStr()}"></div></div>
    <button class="btn pri full" style="margin-top:16px" data-act="cash-save">Salva</button>
    ${S.cash ? '<button class="btn ghost danger sm full" style="margin-top:6px" data-act="cash-del">Non voglio più contare i contanti</button>' : ''}`);
  { const a = $('#k-amount'); if(a) a.select(); }
}
function atmForm(k){
  const dep = k === 'in';
  openModal(`<h3 style="font-size:20px">🏧 ${dep ? 'Deposito' : 'Prelievo'}</h3>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">${dep ? 'Hai versato contanti al bancomat? Li tolgo dai contanti e li aggiungo al conto che scegli.' : 'Hai preso soldi al bancomat? Li tolgo dal conto che scegli e li aggiungo ai contanti.'}</div>
    <div class="inline"><div><label>Quanto (€)</label><input id="w-amount" inputmode="decimal" placeholder="Es. 50"></div><div><label>Data</label><input id="w-date" type="date" value="${todayStr()}"></div></div>
    ${accList().length ? `<label>${dep ? 'Su quale conto li hai messi?' : 'Da quale conto?'}</label><select id="w-from"><option value="">🏦 In banca</option>${accList().map(a => `<option value="${a.id}">${a.emoji || '🏦'} ${esc(a.name)}</option>`).join('')}</select>` : ''}
    <div class="row wrap" style="gap:8px;margin-top:12px">${[20, 50, 100, 200].map(v => `<button class="chip" type="button" data-act="atm-q" data-v="${v}">${v} €</button>`).join('')}</div>
    <button class="btn pri full" style="margin-top:16px" data-act="atm-save" data-k="${dep ? 'in' : ''}">Salva</button>`);
  { const a = $('#w-amount'); if(a) a.focus(); }
}
function balanceForm(){
  const b = S.balance || {};
  openModal(`${noSal() ? `<h3 style="font-size:20px">🏦 Soldi sul conto o sulla carta</h3>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">Scrivi quanti soldi hai sul conto o sulla carta (guarda la sua app). I contanti li aggiungi a parte, nella scheda Conto.</div>` : `<h3 style="font-size:20px">🏦 Saldo del conto</h3>
    <div class="xs mut" style="margin-top:4px">Guarda il saldo nell'app della banca e scrivilo qui.</div>`}
    ${bankNote()}
    <div class="inline"><div><label>${noSal() ? 'Soldi (€)' : 'Saldo (€)'}</label><input id="b-amount" inputmode="decimal" value="${b.amount !== undefined ? esc(String(b.amount).replace('.', ',')) : ''}" placeholder="${noSal() ? 'Es. 120' : 'Es. 2350,00'}"></div><div><label>Data</label><input id="b-date" type="date" value="${todayStr()}"></div></div>
    <button class="btn pri full" style="margin-top:16px" data-act="bal-save">Salva</button>`);
  { const a = $('#b-amount'); if(a) a.select(); }
}

/* ---------- perché ho speso così tanto questo mese ---------- */
function whyMonth(M){
  const P = addM(M, -1);
  const rows = S.items.map(it => ({ it, v: chargeIn(it, M), p: chargeIn(it, P) })).filter(r => r.v > 0).sort((a,b) => b.v - a.v);
  const tot = rows.reduce((s,r) => s + r.v, 0), prevTot = monthTotal(P);
  const ex = rows.filter(r => isExtra(r.it)), fx = rows.filter(r => !isExtra(r.it));
  const exT = ex.reduce((s,r) => s + r.v, 0), fxT = fx.reduce((s,r) => s + r.v, 0);
  const top = rows.slice(0, 3), topT = top.reduce((s,r) => s + r.v, 0);
  // cosa c'è in più rispetto al mese prima
  const diff = rows.filter(r => r.v - r.p > 0.5).map(r => ({ ...r, d: r.v - r.p })).sort((a,b) => b.d - a.d).slice(0, 5);
  const mName = mLabel(M).toLowerCase(), pName = MESI[ymParse(P).m - 1].toLowerCase();
  // ✅ già pagata · 🕑 oggi · ⚠️ in ritardo · ⏳ da pagare (solo per questo mese e quelli passati: i mesi futuri sono tutti da pagare)
  const MS = M <= ym(new Date()) ? monthSplit(M) : null, st = {};
  if(MS){ MS.paid.forEach(x => st[x.it.id] = { k: 'paid', d: x.d }); MS.now.forEach(x => st[x.it.id] = { k: x.late ? 'late' : 'now', d: x.d }); MS.later.forEach(x => st[x.it.id] = { k: 'later', d: x.d }); }
  const PILL = { paid: '<span class="pill paid">✅ pagata</span>', now: '<span class="pill soon">🕑 oggi</span>', late: '<span class="pill off">⚠️ in ritardo</span>', later: '<span class="pill" style="background:var(--line);color:var(--mut)">⏳ da pagare</span>' };
  const nPaid = L => L.filter(r => (st[r.it.id] || {}).k === 'paid').length;
  const cnt = L => { if(!MS) return ''; const n = nPaid(L); return ` <span class="xs mut" style="font-weight:600">· ${n === L.length ? (n === 1 ? 'pagata' : 'tutte pagate') : n + ' su ' + L.length + ' ' + (n === 1 ? 'pagata' : 'pagate')}</span>`; };
  const row = r => { const cd = card(r.it.cardId), s = st[r.it.id]; const d = s ? +s.d.slice(8, 10) : r.it.date ? Number(String(r.it.date).slice(8,10)) : r.it.day; return `<button class="item" data-edit="${r.it.id}"><div class="ico">${cat(r.it.cat)[1]}</div><div class="grow"><b>${esc(r.it.name)}</b><div class="row wrap" style="gap:6px;margin-top:4px">${s ? PILL[s.k] : ''}<span class="cardtag"><span class="dot" style="width:8px;height:8px;border-radius:3px;background:${cd.color}"></span>${esc(cd.name)}</span>${d ? `<span class="xs mut">${ilN(d)}</span>` : ''}<span class="xs mut">${Math.round(r.v / tot * 100)}%</span></div><div class="bar" style="height:5px;margin-top:6px"><i style="width:${r.v / rows[0].v * 100}%"></i></div></div><div class="price">${eur(r.v)}</div></button>`; };
  let why = [];
  if(top.length) why.push(`Le ${top.length === 1 ? 'voce più grossa è' : top.length + ' voci più grosse fanno'} <b>${eur(topT)}</b> (${Math.round(topT / tot * 100)}% del totale): ${top.map(r => esc(r.it.name)).join(', ')}.`);
  if(exT) why.push(`Spese una tantum (acquisti, uscite…): <b>${eur(exT)}</b>. Spese fisse: <b>${eur(fxT)}</b>.`);
  if(prevTot && tot - prevTot > 0.5) why.push(`Hai speso <b>${eur(tot - prevTot)}</b> in più di ${pName}${diff.length ? ', soprattutto per: ' + diff.map(r => `${esc(r.it.name)} (+${eur(r.d)})`).join(', ') : ''}.`);
  else if(prevTot && prevTot - tot > 0.5) why.push(`Hai speso <b>${eur(prevTot - tot)}</b> in meno di ${pName}. 👍`);
  openModal(`<h3 style="font-size:20px">🔍 Perché ${eur(tot)} ${aMe(mName)}</h3>
    <div class="card sm" style="margin:12px 0;background:var(--card2);line-height:1.5">${why.map(w => `<div style="margin:4px 0">• ${w}</div>`).join('')}</div>
    ${MS ? (() => { const left = MS.tNow + MS.tLater, pc = left ? Math.min(99, Math.round(MS.tPaid / tot * 100)) : 100, ln = (l, n, v, c) => `<div class="row between" style="margin-top:7px;gap:10px"><span>${l} <span class="xs mut">(${n})</span></span><b style="white-space:nowrap${c ? ';color:' + c : ''}">${eur(v)}</b></div>`;
      return `<div class="card sm" style="margin:0 0 12px;background:var(--card2)" id="why-paid">
        <div style="margin-top:-7px">${ln('✅ Già pagate', MS.paid.length, MS.tPaid, 'var(--a1)')}${MS.tNow ? ln(MS.now.some(x => x.late) ? '⚠️ Da pagare, anche in ritardo' : '🕑 Da pagare oggi', MS.now.length, MS.tNow, 'var(--warn)') : ''}${MS.tLater ? ln('⏳ Ancora da pagare', MS.later.length, MS.tLater) : ''}</div>
        <div class="bar" style="height:6px;margin-top:10px"><i style="width:${pc}%"></i></div>
        <div class="xs mut" style="margin-top:6px">${left ? `Hai già pagato il ${pc}% delle spese di ${mName}. Nella lista sotto ogni voce ha la sua etichetta.` : `Hai già pagato tutte le spese di ${mName}.`}</div></div>`; })() : ''}
    ${ex.length ? `<div class="row between" style="margin:14px 0 4px"><b>🛍️ Spese${cnt(ex)}</b><b>${eur(exT)}</b></div>${ex.map(row).join('')}` : ''}
    ${fx.length ? `<div class="row between" style="margin:18px 0 4px"><b>🔁 Spese fisse${cnt(fx)}</b><b>${eur(fxT)}</b></div>${fx.map(row).join('')}` : ''}
    <div class="row between" style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line)"><b>Totale ${mName}</b><b style="font-size:20px">${eur(tot)}</b></div>
    <div class="xs mut" style="margin-top:6px">${MS ? '✅ pagata = già uscita · ⏳ da pagare = deve ancora uscire. ' : ''}Tocca una voce per modificarla. Le spese che non segni nell'app qui non ci sono.</div>`);
}
/* ---------- quanto escono davvero in 12 mesi + dettaglio ---------- */
const item12 = it => Array.from({ length: 12 }, (_, i) => chargeIn(it, addM(ym(new Date()), i))).reduce((a,b) => a + b, 0);
const fixed12 = () => S.items.filter(it => !isExtra(it)).reduce((s,it) => s + item12(it), 0);
function whyYear(){
  const rows = S.items.filter(it => !isExtra(it)).map(it => ({ it, y: item12(it) })).sort((a,b) => b.y - a.y);
  const tot = rows.reduce((s,r) => s + r.y, 0), cur = ym(new Date());
  openModal(`<h3 style="font-size:20px">🔍 Da dove arrivano ${eur(tot)}</h3>
    <div class="xs mut" style="margin-top:4px">Quanto paghi per ogni voce da ${mLabel(cur).toLowerCase()} ${aMe(mLabel(addM(cur, 11)).toLowerCase())}. Le rate contano solo per i mesi che restano davvero. Togli la spunta a una voce per vedere i conti senza (es. una rata che non paghi tu).</div>
    <div style="margin-top:10px">${rows.map(({ it, y }) => { const r = rataInfo(it); const off = it.active === false; return `<div class="item"><input type="checkbox" data-toggle="${it.id}" ${off ? '' : 'checked'} style="width:22px;height:22px;-webkit-appearance:checkbox;appearance:auto;flex-shrink:0"><div class="grow" style="${off ? 'opacity:.45' : ''}"><b>${esc(it.name)}</b><div class="xs mut">${eur(num(it.amount))} ${freqShort(it)}${r ? ` · ancora ${Math.min(12, r.left + 1)} rate da qui` : ''}</div></div><div class="price" style="${off ? 'opacity:.45;text-decoration:line-through' : ''}">${eur(off ? Array.from({ length: 12 }, (_, i) => chargeIn({ ...it, active: true }, addM(cur, i))).reduce((a,b) => a + b, 0) : y)}<div class="xs mut" style="font-weight:600">in 12 mesi</div></div></div>`; }).join('') || '<div class="empty">Nessuna spesa fissa.</div>'}</div>
    <div class="row between" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)"><b>Totale 12 mesi</b><b style="font-size:20px">${eur(tot)}</b></div>
    <div class="xs mut" style="margin-top:4px">In media ${eur(tot / 12)} al mese.</div>`);
  document.querySelectorAll('[data-toggle]').forEach(cb => cb.addEventListener('change', () => { const it = S.items.find(x => x.id === cb.dataset.toggle); if(it){ setActive(it, cb.checked); save(); render(); whyYear(); } }));
}
/* ---------- calcolatrice ---------- */
let CALC = { ex: '', last: '' };
function calcEval(ex){
  const toks = String(ex).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').match(/\d*\.?\d+%?|[-+*/()]/g) || [];
  let i = 0;
  const peek = () => toks[i], next = () => toks[i++];
  function prim(){
    const t = next();
    if(t === '(') { const v = expr(); if(peek() === ')') next(); return { v, pct: false }; }
    if(t === '-') { const p = prim(); return { v: -p.v, pct: p.pct }; }
    if(t === '+') return prim();
    if(t && /\d/.test(t)) return t.endsWith('%') ? { v: parseFloat(t) / 100, pct: true } : { v: parseFloat(t), pct: false };
    throw new Error('sintassi');
  }
  function term(){ const a = prim(); let v = a.v, pct = a.pct; while(peek() === '*' || peek() === '/'){ const o = next(), r = prim().v; v = o === '*' ? v * r : v / r; pct = false; } return { v, pct }; }
  // come la calcolatrice dell'iPhone: 475 + 10% = 475 + 47,5
  function expr(){ let v = term().v; while(peek() === '+' || peek() === '-'){ const o = next(), b = term(), r = b.pct ? v * b.v : b.v; v = o === '+' ? v + r : v - r; } return v; }
  const v = expr();
  if(i < toks.length || !isFinite(v)) throw new Error('sintassi');
  return Math.round(v * 1e8) / 1e8;
}
const calcFmt = v => v.toLocaleString('it-IT', { maximumFractionDigits: 6 });
function calcDraw(){
  const d = $('#calc-ex'), r = $('#calc-res'); if(!d) return;
  d.textContent = CALC.last || '';
  let prev = '';
  try{ prev = CALC.ex ? calcFmt(calcEval(CALC.ex)) : '0'; }catch(e){ prev = CALC.ex.replace(/\*/g, '×') || '0'; }
  r.textContent = CALC.ex ? CALC.ex : '0';
  $('#calc-prev').textContent = CALC.ex && /[-+×÷*/%(]/.test(CALC.ex) ? '= ' + prev : '';
}
function openCalc(){
  const K = ['C','(',')','÷','7','8','9','×','4','5','6','−','1','2','3','+','%','0',',','='];
  openModal(`<div class="row between"><h3 style="font-size:20px">🧮 Calcolatrice</h3><button class="btn sm" data-calc="⌫">⌫</button></div>
    <div class="calc-disp"><div class="ex" id="calc-ex"></div><div class="res" id="calc-res">0</div><div class="sm mut" id="calc-prev" style="min-height:18px"></div></div>
    <div class="calc-keys">${K.map(k => `<button class="${'÷×−+%()'.includes(k) ? 'op' : k === '=' ? 'eq' : ''}" data-calc="${k}">${k}</button>`).join('')}</div>`);
  calcDraw();
}
function calcKey(k){
  if(k === 'C'){ CALC = { ex: '', last: '' }; }
  else if(k === '⌫'){ CALC.ex = CALC.ex.slice(0, -1); }
  else if(k === '='){ try{ const v = calcEval(CALC.ex); CALC.last = CALC.ex + ' ='; CALC.ex = String(v).replace('.', ','); }catch(e){ toast('Conto non valido'); } }
  else { CALC.ex += k; }
  calcDraw();
}
/* ---------- effetti grafici ---------- */
const TAB_ORDER = ['home','list','goal','conto','cards'];
let ANIM = 'u';   // animazione della prossima render: 'r' destra, 'l' sinistra, 'u' dal basso, '' nessuna
function countUp(){
  document.querySelectorAll('#app [data-count]').forEach(el => {
    const to = Number(el.dataset.count) || 0, t0 = performance.now(), d = 750;
    const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = eur(to * e); if(k < 1) requestAnimationFrame(step); else el.textContent = eur(to); };
    requestAnimationFrame(step);
  });
}
function burst(n, emojis){
  if(UI.fxOff) return;   // ⚙️ → Suoni ed effetti: effetti spenti
  if(typeof noEmoji === 'function' && noEmoji()) return;   // stili Professionale ed Essenziale: niente coriandoli
  if(typeof curStyle === 'function' && curStyle() === 'fun') n = Math.round(n * 1.6);
  let c = document.getElementById('fx');
  if(!c){ c = document.createElement('canvas'); c.id = 'fx'; document.body.appendChild(c); }
  const x = c.getContext('2d'), dpr = window.devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = (typeof festCols === 'function' && festCols()) || ['#19e3a1','#0bb5ff','#ffffff','#ffc94d','#7cf7cf'];   // negli stili delle feste: i loro colori
  const cx = innerWidth / 2, cy = innerHeight * .44;
  const P = Array.from({ length: n }, (_, i) => {
    const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 9;
    return { x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 5, r: Math.random() * 6, vr: (Math.random() - .5) * .3, s: 5 + Math.random() * 6, c: cols[i % cols.length], e: emojis && i % 4 === 0 ? emojis[i % emojis.length] : null };
  });
  const t0 = performance.now();
  (function f(t){
    x.clearRect(0, 0, innerWidth, innerHeight);
    for(const p of P){
      p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - (t - t0) / 2200);
      if(p.e){ x.font = '22px serif'; x.fillText(p.e, -11, 8); } else { x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); }
      x.restore();
    }
    if(t - t0 < 2200) requestAnimationFrame(f); else x.clearRect(0, 0, innerWidth, innerHeight);
  })(t0);
}
function celebrate(emoji, title, sub, value, opts){
  opts = opts || {};
  // il suono giusto: obiettivo raggiunto, soldi in arrivo, festa o semplice «fatto»
  if(typeof sfx === 'function') sfx(opts.snd || (/raggiunt/i.test(title) ? 'goal' : /^\+/.test(String(value)) || /💶|💰|🎁|🤝|📥|🏦|💵/.test(emoji) ? 'money' : opts.big || opts.burst ? 'party' : 'ok'));
  const old = document.querySelector('.cele'); if(old) old.remove();
  const el = document.createElement('div'); el.className = 'cele';
  el.innerHTML = `<div class="cele-card">
    <div class="cele-ring"><svg viewBox="0 0 84 84"><defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#19e3a1"/><stop offset="1" stop-color="#0bb5ff"/></linearGradient></defs><circle cx="42" cy="42" r="38" transform="rotate(-90 42 42)"/></svg><div class="em">${emoji}</div></div>
    <div class="cele-t">${title}</div>${value ? `<div class="cele-v">${value}</div>` : ''}${sub ? `<div class="cele-s">${sub}</div>` : ''}</div>`;
  document.body.appendChild(el);
  if(opts.burst !== false) burst(opts.big ? 110 : 60, opts.emojis); else if(typeof curStyle === 'function' && curStyle() === 'fun') burst(40, opts.emojis);
  setTimeout(() => el.classList.add('out'), opts.ms || 1500);
  setTimeout(() => el.remove(), (opts.ms || 1500) + 400);
}
function render(){
  const vis = UI.navOrder.filter(k => k === 'home' || !UI.navHidden.includes(k));
  TAB_ORDER.splice(0, TAB_ORDER.length, ...vis);
  if(!vis.includes(TAB)) TAB = 'home';
  document.body.classList.toggle('big', !!UI.big);
  const v = { home: vHome, list: vList, goal: vGoal, conto: vConto, cards: vCards }[TAB] || vHome;
  $('#app').innerHTML = topBar() + v() + `<div style="height:80px"></div>`;
  applyCardOrder();
  drawDial(); syncLock();
  $('#nav').innerHTML = vis.map(k => `<button class="${TAB === k ? 'on' : ''}" data-tab="${k}"><span class="e">${NAV_ALL[k][0]}</span>${NAV_ALL[k][1]}</button>`).join('');
  const app = $('#app'); app.classList.remove('in-r', 'in-l', 'in-u'); $('#nav').classList.remove('bump');
  if(ANIM){ void app.offsetWidth; app.classList.add('in-' + ANIM); if(ANIM !== 'u') $('#nav').classList.add('bump'); countUp(); }
  ANIM = '';
  const b = $('#budget'); if(b) b.addEventListener('change', () => { S.budget = num(b.value); save(); });
  const pa = $('#payauto'); if(pa) pa.addEventListener('change', () => { setPayMode(!pa.checked); save(); render(); toast(pa.checked ? '⚡ ' + payName() + ' automatico (alle ore 11:00)' : '✓ ' + payName() + ' con la spunta: te lo ricordo ogni giorno', 2400); });
  const pt = $('#payto'); if(pt) pt.addEventListener('change', () => { S.payTo = pt.value; save(); render(); toast('💶 Fatto: ' + payWord() + ' arriva su ' + accName(pt.value).replace(/<[^>]+>/g, ''), 2200); });
  const pd = $('#payday'); if(pd) pd.addEventListener('change', () => { const v = parseInt(pd.value); S.payDay = v >= 1 && v <= 31 ? v : ''; save(); render(); });
  const imp = $('#imp-file'); if(imp) imp.addEventListener('change', importData);
  const lq = $('#lf-q'); if(lq) lq.addEventListener('input', () => { listQ = lq.value; $('#lst').innerHTML = listBody(); });
  const lc = $('#lf-card'); if(lc) lc.addEventListener('change', () => { listFilter = lc.value; render(); });
  const cc = document.querySelector('.catchips .on'); if(cc && cc.dataset.id !== 'all') cc.scrollIntoView({ inline: 'center', block: 'nearest' });
}
function go(t){ if(t !== TAB) ANIM = TAB_ORDER.indexOf(t) > TAB_ORDER.indexOf(TAB) ? 'r' : 'l'; TAB = t; render(); window.scrollTo(0,0); }

document.addEventListener('click', e => {
  const openRow = e.target.closest('#app .item.open-del');
  if(openRow){ const r = openRow.getBoundingClientRect(); if(e.clientX > r.right - ROWOPEN) rowDelete(openRow); else closeRowSwipe(); return; }
  if(document.querySelector('#app .item.open-del') && !e.target.closest('.modal-bg')){ closeRowSwipe(); return; }
  const t = e.target.closest('[data-act],[data-tab],[data-edit],[data-filter],[data-group],[data-color],[data-calc],[data-kind]');
  if(!t) return;
  const D = t.dataset;
  if(D.act !== 'dial') closeDial();
  if(D.act && (v2Action(D.act, D, t) || splitAction(D.act, D, t) || dueAction(D.act, D, t) || debtAction(D.act, D, t) || attAction(D.act, D, t) || accAction(D.act, D, t) || newsAction(D.act) || (typeof importAction === 'function' && importAction(D.act, D, t)) || recurAction(D.act, D, t))) return;
  if(D.calc){ calcKey(D.calc); return; }
  if(D.tab){ go(D.tab); return; }
  if(D.edit){ itemForm(D.edit); return; }
  if(D.filter){ listFilter = D.filter; render(); return; }
  if(D.group){ listGroup = D.group; render(); return; }
  if(D.kind){ listKind = D.kind; render(); return; }
  if(D.color){ document.querySelectorAll('#f-colors button').forEach(b => b.classList.toggle('on', b === t)); return; }
  switch(D.act){
    case 'm-prev': viewMonth = addM(viewMonth, -1); ANIM = 'l'; render(); break;
    case 'm-next': viewMonth = addM(viewMonth, 1); ANIM = 'r'; render(); break;
    case 'new': openModal(`<h3 style="font-size:20px">Cosa vuoi aggiungere?</h3>
      <button class="btn pri full" style="margin-top:14px;justify-content:flex-start" data-act="quick-new">🛍️ Spesa veloce <span class="xs" style="font-weight:600;opacity:.75">· una cosa che hai comprato</span></button>
      <button class="btn full" style="margin-top:8px;justify-content:flex-start" data-act="fuel-new">⛽ Rifornimento <span class="xs mut" style="font-weight:600">· benzina, litri, km</span></button>
      <button class="btn full" style="margin-top:8px;justify-content:flex-start" data-act="scan">📷 Scansiona scontrino <span class="xs mut" style="font-weight:600">· foto, fattura o screenshot</span></button>
      <button class="btn full" style="margin-top:8px;justify-content:flex-start" data-act="fixed-new">🔁 Spesa fissa <span class="xs mut" style="font-weight:600">· abbonamento, rata, bolletta</span></button>
      <button class="btn full" style="margin-top:8px;justify-content:flex-start" data-act="xinc-new">🎁 Soldi in più <span class="xs mut" style="font-weight:600">· regali, rimborsi</span></button>
      <button class="btn full" style="margin-top:8px;justify-content:flex-start" data-act="ri-new">📥 Entrata fissa <span class="xs mut" style="font-weight:600">· soldi che arrivano ogni mese</span></button>
      <button class="btn full" style="margin-top:8px;justify-content:flex-start" data-act="dep-new">💰 Soldi messi da parte</button>`); break;
    case 'payslip-quick': payslipQuick(D.m); break;
    case 'xinc-new': extraIncomeForm(); break;
    case 'xinc-save': {
      const amount = num($('#x-amount').value); if(badAmt(amount)) break;
      const date = $('#x-date').value || todayStr();
      const nx = Object.assign({ date, amount, note: $('#x-note').value.trim() }, $('#x-to') && $('#x-to').value ? { to: $('#x-to').value } : {});
      const old = D.id && (S.extraIncome || []).find(y => y.id === D.id);
      if(old){ delete old.to; Object.assign(old, nx); } else (S.extraIncome = S.extraIncome || []).push(Object.assign({ id: uid() }, nx));
      save(); closeModal(); if(!old){ viewMonth = date.slice(0,7); TAB = TAB === 'conto' || TAB === 'list' ? TAB : 'home'; } ANIM = 'u'; render();
      celebrate('🎁', old ? 'Modificati' : 'Soldi ricevuti!', date > todayStr() ? `li aggiungo al conto il ${date.split('-').reverse().join('/')}` : 'aggiunti alle entrate del mese', '+' + eur(amount), { big: !old, emojis: ['🎁','💶','✨'] }); break; }
    case 'xinc-edit': extraIncomeForm(D.id); break;
    case 'xinc-del': askConfirm({ t: 'Eliminare questa entrata?', yes: () => { S.extraIncome = S.extraIncome.filter(x => x.id !== D.id); save(); closeModal(); render(); } }); break;
    case 'bal-edit': balanceForm(); break;
    case 'calc': openCalc(); break;
    case 'dial': $('#dial').classList.toggle('open'); syncLock(); break;
    case 'ai': openAI(); break;
    case 'ai-close': dismissModal(); break;
    case 'ai-clear': aiClearAsk(); break;
    case 'ai-menu': aiMenu(); break;
    case 'ai-pick-day': aiPick(t, 'day'); break;
    case 'ai-pick-range': aiPick(t, 'range'); break;
    case 'close-modal': dismissModal(); break;
    case 'modal-x': modalX(); break;
    case 'go-month': viewMonth = D.m; ANIM = 'u'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); break;
    case 'privacy': S.privacy = !S.privacy; save(); document.body.classList.remove('privfx'); void document.body.offsetWidth; document.body.classList.add('privfx'); setTimeout(() => render(), 180); setTimeout(() => document.body.classList.remove('privfx'), 600); toast(S.privacy ? '🙈 Importi nascosti' : '👁️ Importi visibili', 1600); break;
    case 'why-year': whyYear(); break;
    case 'why-month': whyMonth(D.m); break;
    case 'up-dd': { const m = t.closest('#t-up') && t.closest('#t-up').querySelector('.up-menu'); if(m){ m.hidden = !m.hidden; t.setAttribute('aria-expanded', String(!m.hidden)); } break; }
    case 'pro-copy': case 'pro-send': case 'pro-share': { const ta = t.closest('.msg') && t.closest('.msg').querySelector('.pro-txt'); if(ta) proGo(D.act, D.k, ta.value); break; }
    case 'up-days': UI.upDays = D.id === 'm' ? 'm' : +D.id === 14 ? 14 : 7; saveUI(); ANIM = ''; render(); toast(`🔔 In arrivo: ${upTxt()}`, 1500); break;
    case 'bal-save': {
      const v = $('#b-amount').value.trim(); if(v === ''){ toast(noSal() ? 'Scrivi quanti soldi hai' : 'Scrivi il saldo'); break; }
      S.balance = { amount: num(v), date: $('#b-date').value || todayStr(), at: Date.now() }; save(); closeModal(); ANIM = 'u'; render(); celebrate(noSal() ? '💶' : '🏦', noSal() ? 'Fatto!' : 'Saldo aggiornato', '', eur(num(v)), { burst: false, ms: 1300 }); break; }
    case 'fixed-new': itemForm(); setTimeout(() => $('#f-name') && $('#f-name').focus(), 250); break;
    case 'quick-new': quickForm(); break;
    case 'paste-pay': pastePay(); break;
    case 'ap-quick': case 'ap-edit': case 'ap-undo': apAction(D.act); break;
    case 'tr-open': trOpen(); break;
    case 'tr-go': trGo(); break;
    case 'scan': receiptScan(); break;
    case 'q-now': { const t = $('#q-time'); if(t){ t.value = nowHM(); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); } break; }
    case 'quick-save': {
      const amount = num($('#q-amount').value), name = $('#q-name').value.trim() || 'Spesa';
      if(badAmt(amount)) break;
      const date = $('#q-date').value || todayStr();
      const SP = splitRead(amount); if(SP === false) break;
      learnCat(name, $('#q-cat').value);
      S.items.push({ id: uid(), name, amount, freq:'una', cat: $('#q-cat').value, cardId: $('#q-card').value, day: Number(date.slice(8,10)), start: date.slice(0,7), date, time: $('#q-time').value || '', place: $('#q-place').value.trim(), months: 1, end:'', notes: window.__scanSrc ? '🧾 Letto da ' + window.__scanSrc : '', active: true });
      window.__scanSrc = ''; if(SP) S.items[S.items.length - 1].split = SP;
      if(accTogOff()) S.items[S.items.length - 1].noAcc = true;
      { const pd = pdtRead(date); if(pd) S.items[S.items.length - 1].payDate = pd; }
      attCommit(S.items[S.items.length - 1]);
      save(); closeModal(); viewMonth = date.slice(0,7); ANIM = 'u'; render(); if(SP){ const nI = S.items[S.items.length - 1]; celebrate('👥', 'Spesa divisa', 'ti devono ' + eur(spOwedOf(nI)) + ' · la tua parte ' + eur(myAmt(nI)), eur(amount), { burst: false, ms: 2200 }); } else celebrate(cat(S.items[S.items.length - 1].cat)[1], 'Spesa segnata', esc(name), eur(amount), { burst: false, ms: 1300 }); break; }
    case 'dep-new': depositForm(); break;
    case 'dep-save': {
      const amount = num($('#d-amount').value); if(badAmt(amount)) break;
      const goalId = ($('#d-goal') || {}).value || (goalList()[0] || {}).id;
      (S.deposits = S.deposits || []).push({ id: uid(), goalId, date: $('#d-date').value || todayStr(), amount, note: $('#d-note').value.trim() });
      save(); closeModal(); TAB = 'goal'; ANIM = 'u'; render(); { const g = goalById(goalId), x = g ? goalOne(g) : { pct: 0 }; celebrate('💰', 'Messi da parte!', `${g ? (g.emoji || '🎯') + ' ' + esc(g.name) : 'Obiettivo'} · sei ${alN(Math.round(x.pct))}%`, '+' + eur(amount), { big: true, emojis: ['💰', g ? g.emoji || '🎯' : '🎯', '✨'], ms: 2200, snd: x.pct >= 100 ? 'goal' : 'money' }); } break; }
    case 'dep-del': askConfirm({ t: 'Eliminare questo versamento?', yes: () => { S.deposits = S.deposits.filter(d => d.id !== D.id); save(); render(); } }); break;
    case 'income-edit': incomeForm(D.m); break;
    case 'income-save': {
      const itb = $('#inc-t .on'), ity = itb ? itb.dataset.id : incType(); S.incType = ity;
      if(ity !== 'stip'){
        if(ity === 'pag'){ S.income = num($('#i-pag').value); const pd = parseInt($('#i-pday').value); S.payDay = pd >= 1 && pd <= 31 ? pd : ''; }
        else { S.income = 0; S.payDay = ''; }
        save(); closeModal(); ANIM = 'u'; render(); celebrate('💶', 'Entrate aggiornate', '', '', { burst: false, ms: 1100 }); break;
      }
      const avg = num($('#i-avg').value); if(avg) S.income = avg;
      const im = $('#i-month'); if(D.m && im){ if(im.value.trim() === '') delete S.incomeMonths[D.m]; else S.incomeMonths[D.m] = num(im.value); }
      const ib = $('#i-bonus'); if(ib) S.bonus = num(ib.value);
      if(D.m && $('#i-netto') && num($('#i-netto').value)) S.incomeMonths[D.m] = Math.round((num($('#i-netto').value) + num(ib.value)) * 100) / 100;
      const inn = $('#i-netto'); S.payslips = S.payslips || {};
      if(D.m && inn){ if(num(inn.value)) S.payslips[D.m] = { netto: num(inn.value), bonus: num(ib.value), file: window.__payslipFile || (S.payslips[D.m] || {}).file || '' }; else delete S.payslips[D.m]; }
      window.__payslipFile = '';
      save(); closeModal(); ANIM = 'u'; render(); celebrate('💶', 'Entrate aggiornate', '', '', { burst: false, ms: 1100 }); break; }
    case 'item-save': {
      const name = $('#f-name').value.trim(); const amount = num($('#f-amount').value);
      if(!name){ toast('Dai un nome alla spesa'); break; }
      if(badAmt(amount)) break;
      let day = parseInt($('#f-day').value); day = day >= 1 && day <= 31 ? day : '';
      const data = { name, amount, freq: $('#f-freq').value, cat: $('#f-cat').value, cardId: $('#f-card').value, day, start: $('#f-start').value || ym(new Date()), months: Math.max(1, parseInt($('#f-months').value) || 1), end: $('#f-end').value || '', notes: $('#f-notes').value.trim() };
      if(data.freq === 'una'){ const dt = $('#f-date').value || todayStr(); Object.assign(data, { date: dt, start: dt.slice(0,7), day: Number(dt.slice(8,10)), time: $('#f-time').value || '', place: $('#f-place').value.trim() }); }
      if($('#acct-sw')){ data.noAcc = accTogOff() || undefined; data.payDate = data.freq === 'una' ? pdtRead(data.date) : undefined; }
      if(data.freq !== 'una' && $('#f-auto')){ data.manual = !$('#f-auto').checked || undefined; const at = ($('#f-at') || {}).value || ''; data.autoAt = /^([01]\d|2[0-3]):[0-5]\d$/.test(at) && at !== '11:00' ? at : undefined; }
      let ovMsg = '';
      if(D.id){ const it0 = S.items.find(x => x.id === D.id), ob = $('#ov-box');   // «Salva» in fondo salva anche il mese diverso o le rate insieme scritte nel riquadro
        if(it0 && ob && ob.style.display !== 'none' && data.freq === it0.freq){ const tmp = Object.assign(clone(it0), data); ovMsg = tmp.freq === 'rata' ? preSave(tmp, false, true) : ovSave(tmp, true); if(ovMsg === null) break; if(ovMsg) for(const k of ['ovr', 'ovd', 'pre']){ if(tmp[k]) data[k] = tmp[k]; else delete it0[k]; } } }
      if(D.id){ const it = S.items.find(x => x.id === D.id), old = num(it.amount); Object.assign(it, data); const a = $('#f-active'); setActive(it, a ? a.checked : true); if(it.split && Math.abs(old - amount) > 0.004 && spRescale(it, old, amount)) setTimeout(() => toast('⚠️ Le quote degli altri superano il nuovo totale: apri la spesa e controllale', 5000), 1400); }
      else { S.items.push({ id: uid(), active: true, ...data }); attCommit(S.items[S.items.length - 1]); }
      save(); closeModal(); ANIM = 'u'; render(); celebrate(D.id ? '✏️' : '🔁', D.id ? 'Modificata' : 'Spesa fissa aggiunta', esc(name), D.id ? '' : eur(amount), { burst: !D.id, ms: 1300 }); if(ovMsg) setTimeout(() => toast(ovMsg, 3600), 1500); break; }
    case 'ov-add': { const it = S.items.find(x => x.id === D.id); if(!it) break;
      const m = ovSave(it); if(!m) break;
      save(); ovRefresh(it); render(); toast(m, 3400); break; }
    case 'ov-del': { const it = S.items.find(x => x.id === D.id); if(!it || !(it.ovr || it.ovd)) break; for(const k of ['ovr', 'ovd']) if(it[k]){ delete it[k][D.m]; if(!Object.keys(it[k]).length) delete it[k]; } save(); ovRefresh(it); render(); toast('Tolto: quel mese torna come sempre'); break; }
    case 'pre-add': case 'pre-all': { const it = S.items.find(x => x.id === D.id); if(!it) break;
      const m = preSave(it, D.act === 'pre-all'); if(!m) break;
      save(); ovRefresh(it); render(); toast(m, 3600); break; }
    case 'pre-del': { const it = S.items.find(x => x.id === D.id); if(!it || !it.pre) break; delete it.pre[D.m]; if(!Object.keys(it.pre).length) delete it.pre; save(); ovRefresh(it); render(); toast('Tolto: quel mese torna una rata sola'); break; }
    case 'item-dup': { const it = S.items.find(x => x.id === D.id), cp = { ...clone(it), id: uid(), name: it.name + ' (copia)' }; delete cp.ovr; delete cp.ovd; delete cp.pre;   // la copia parte con gli importi di sempre
      if(cp.split) cp.split.people.forEach(p => { p.id = uid(); p.paid = ''; delete p.date; delete p.at; });  // nella copia nessuno ti ha ancora ridato i soldi
      S.items.push(cp); save(); closeModal(); render(); toast('Duplicata'); break; }
    case 'card-new': cardForm(); break;
    case 'card-edit': cardForm(D.id); break;
    case 'card-save': {
      const name = $('#f-cname').value.trim() || 'Carta';
      if(/\d{6,}/.test(name.replace(/\s/g,''))){ toast('Meglio non mettere il numero della carta: usa solo un nome'); break; }
      const on = document.querySelector('#f-colors button.on'); const color = on ? on.dataset.color : COLORS[0];
      const l4 = ($('#f-last4').value || '').replace(/\D/g, ''); const last4 = l4.length === 4 ? l4 : '';
      let cdx; if(D.id){ cdx = S.cards.find(x => x.id === D.id); Object.assign(cdx, { name, color, last4 }); } else { cdx = { id: uid(), name, color, last4 }; S.cards.push(cdx); }
      cardAccSave(cdx);
      save(); closeModal(); render(); break; }
    case 'card-del': {
      const n = S.items.filter(it => it.cardId === D.id).length;
      askConfirm({ t: 'Eliminare la carta?', s: n ? `Le ${n} spese collegate resteranno senza carta.` : '', yes: () => { if(S.defCard === D.id) S.defCard = ''; S.cards = S.cards.filter(x => x.id !== D.id); S.items.forEach(it => { if(it.cardId === D.id) it.cardId = ''; }); if(listFilter === D.id) listFilter = 'all'; save(); closeModal(); render(); } });
      break; }
    case 'export': exportData(); break;
    case 'import': $('#imp-file').click(); break;
    case 'reset': askConfirm({ t: 'Cancellare TUTTI i dati?', s: 'Spese, carte, soldi e obiettivi di questo conto.', yesTxt: 'Sì, cancella', yes: () => setTimeout(() => askConfirm({ e: '⚠️', t: 'Sei proprio sicuro?', s: 'Non si torna indietro. Se non hai un backup, i dati si perdono.', yesTxt: 'Sì, cancella tutto', yes: () => { S = clone(DEF); save(); chatDel(PROF.cur); go('home'); } }), 350) }); break;
  }
});

async function exportData(){
  // backup completo: tutti i conti + le impostazioni (serve anche per reinstallare l'app)
  save();
  const all = { app: 'resto', v: 3, date: new Date().toISOString(), profiles: PROF, ui: UI, data: {} };
  PROF.list.forEach(p => { try{ all.data[p.id] = JSON.parse(localStorage.getItem(keyOf(p.id)) || 'null'); }catch(e){} });
  let nf = 0, ferr = false;
  try{ const fx = await attExport(); if(fx){ all.files = fx; nf = Object.keys(fx).length; } }catch(e){ ferr = true; }
  const json = JSON.stringify(all), name = `resto-backup-${new Date().toISOString().slice(0,10)}${ferr ? '-SENZA-FOTO' : ''}.json`;
  const sz = new Blob([json]).size / 1048576, mb = sz < 0.1 ? 'meno di 0,1' : sz.toLocaleString('it-IT', { maximumFractionDigits: 1 });
  const msg = ferr ? `⚠️ Backup <b>SENZA foto</b>: non sono riuscito a metterle dentro. Le spese ci sono tutte (${mb} MB).` : `✅ Backup pronto: ${nf} foto, ${mb} MB`;
  try{ const f = new File([json], name, { type:'application/json' }); if(navigator.canShare && navigator.canShare({ files:[f] })){ await navigator.share({ files:[f], title:'Backup Resto' }); toast(msg, ferr ? 6000 : 3000); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type:'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast(msg, ferr ? 6000 : 3000);
}
// ripristino "tutto o niente": copio i dati di adesso, scrivo il backup e se qualcosa va storto rimetto la copia
const isDataKey = k => k === PKEY || k === UKEY || k === 'spese_v1' || (k.startsWith('spese_v1_') && !k.startsWith('resto_rotto_'));
async function restoreAll(d){
  RESTORING = true; closeModal();
  document.body.insertAdjacentHTML('beforeend', '<div class="busy" id="busy"><div class="orb"><div class="eyes"><i></i><i></i></div></div><b>Ripristino il backup…</b><span class="xs mut">Non chiudere l\'app</span></div>');
  const keep = {};
  for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(isDataKey(k)) keep[k] = localStorage.getItem(k); }
  const wipe = () => Object.keys(keep).forEach(k => { if(k !== UKEY || d.ui) localStorage.removeItem(k); });
  try{
    wipe();
    Object.keys(d.data).forEach(id => { if(d.data[id]) localStorage.setItem(keyOf(id), JSON.stringify(d.data[id])); });
    localStorage.setItem(PKEY, JSON.stringify(d.profiles)); if(d.ui) localStorage.setItem(UKEY, JSON.stringify(d.ui));
  }catch(err){
    try{ for(let i = localStorage.length - 1; i >= 0; i--){ const k = localStorage.key(i); if(isDataKey(k)) localStorage.removeItem(k); } Object.entries(keep).forEach(([k, v]) => localStorage.setItem(k, v)); }catch(e2){}
    RESTORING = false; const b = $('#busy'); if(b) b.remove();
    askConfirm({ e: '⚠️', t: 'Ripristino non riuscito', s: 'Probabilmente la memoria del telefono è piena. I tuoi dati di prima sono rimasti come erano.', yesTxt: 'Ho capito', noTxt: 'Chiudi', yes: () => {}, no: () => {} });
    return;
  }
  const r = await attImport(d.files);
  const b = $('#busy'); if(b) b.innerHTML = r && r.fail ? `<b>⚠️ Backup ripristinato, ma ${r.fail} ${r.fail === 1 ? 'foto non è stata ripristinata' : 'foto non sono state ripristinate'}</b><span class="xs mut">I dati delle spese ci sono tutti.</span><button class="btn pri" onclick="location.reload()">Ho capito</button>` : '<b>✅ Backup ripristinato</b>';
  if(!(r && r.fail)) setTimeout(() => location.reload(), 900);
}
function importData(e){
  const f = e.target.files[0]; if(!f) return;
  const r = new FileReader();
  r.onload = () => {
    let d; try{ d = JSON.parse(r.result); }catch(err){ toast('⚠️ Questo file non è un backup valido'); return; }
    if(d && d.app === 'resto' && d.profiles && d.profiles.list && d.data){
      const n = d.profiles.list.length;
      askConfirm({ e: '📦', t: 'Ripristinare il backup?', s: `${n} ${n === 1 ? 'conto' : 'conti'} e tutte le impostazioni. Quello che c'è adesso su questo telefono viene sostituito.`, yesTxt: 'Sì, ripristina', noTxt: 'Annulla',
        yes: () => restoreAll(d) });
      return;
    }
    if(!d || !Array.isArray(d.items)){ toast('⚠️ Questo file non è un backup valido'); return; }
    askConfirm({ e: '📦', t: 'Ripristinare il backup?', s: 'I dati di questo conto vengono sostituiti con quelli del backup.', yesTxt: 'Sì, ripristina', noTxt: 'Annulla', yes: () => { S = migrate(d); save(); go('home'); toast('✅ Backup ripristinato'); } });
  };
  r.readAsText(f);
}

/* ---------- swipe a destra / sinistra tra le schede (come Instagram) ---------- */
function setupSwipe(order, cur, goTo){
  const app = document.getElementById('app');
  let x0 = 0, y0 = 0, t0 = 0, dx = 0, mode = 'off', row = null, rowBase = 0;
  const set = (x, o) => { app.style.setProperty('--sx', x + 'px'); app.style.setProperty('--so', o); };
  const reset = () => { app.classList.remove('tabsw', 'snap'); app.style.removeProperty('--sx'); app.style.removeProperty('--so'); };
  const blocked = el => document.querySelector('.modal-bg,.cele,.dial.open,#tour,#splash') || (el.closest && el.closest('input,textarea,select,.chips,.ladder,[data-noswipe]'));
  document.addEventListener('touchstart', e => {
    if(e.touches.length !== 1 || mode === 'anim' || blocked(e.target)){ if(mode !== 'anim') mode = 'off'; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dx = 0; mode = 'wait';
    row = e.target.closest ? e.target.closest('#app .item[data-edit], #app .item[data-swdel]') : null;
    const open = document.querySelector('#app .item.open-del');
    if(open && open !== row) closeRowSwipe();
    rowBase = row && row.classList.contains('open-del') ? -ROWOPEN : 0;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if(CDRAG.on){ if(mode === 'drag') reset(); if(mode === 'row'){ row.classList.remove('swiping'); closeRowSwipe(); } mode = 'off'; return; }   // stai spostando una sezione
    if(mode === 'off' || mode === 'anim') return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if(mode === 'wait'){
      if(Math.abs(mx) < 14 && Math.abs(my) < 14) return;
      if(Math.abs(mx) < Math.abs(my) * 2){ mode = 'off'; return; }   // si muove in su o in giù: è uno scorrimento normale
      if(row && (mx < 0 || rowBase < 0)){ mode = 'row'; row.classList.add('swiping'); row.classList.remove('snap'); }
      else mode = 'pre';   // il dito va di lato: aspetto ancora un po' prima di muovere la schermata
    }
    e.preventDefault();
    if(mode === 'pre'){ if(Math.abs(mx) < 40) return; x0 += Math.sign(mx) * 40; mode = 'drag'; app.classList.remove('in-r', 'in-l', 'in-u', 'snap'); app.classList.add('tabsw'); return; }
    if(mode === 'row'){ const w = row.offsetWidth; dx = Math.max(-w, Math.min(0, rowBase + mx)); row.style.setProperty('--dx', dx + 'px'); return; }
    const i = order.indexOf(cur()), edge = (mx > 0 && i <= 0) || (mx < 0 && i >= order.length - 1);
    dx = edge ? mx * .22 : mx;
    set(dx, 1 - Math.min(Math.abs(dx) / innerWidth * .6, .35));
  }, { passive: false });
  const end = () => {
    if(mode === 'row'){
      const w = row.offsetWidth; row.classList.add('snap'); mode = 'off';
      if(dx < -Math.min(190, w * .55)){ row.style.setProperty('--dx', -w + 'px'); const r = row; setTimeout(() => rowDelete(r), 200); }
      else if(dx < -55){ row.style.setProperty('--dx', -ROWOPEN + 'px'); row.classList.add('open-del'); }
      else closeRowSwipe();
      return;
    }
    if(mode !== 'drag'){ if(mode !== 'anim') mode = 'off'; return; }
    const i = order.indexOf(cur()), v = Math.abs(dx) / Math.max(1, Date.now() - t0);
    const j = i + (dx < 0 ? 1 : -1);
    const ok = j >= 0 && j < order.length && (Math.abs(dx) > innerWidth * .3 || (Math.abs(dx) > 60 && v > .6));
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
/* ---------- ✋ tieni premuta una sezione e trascinala: cambi l'ordine e me lo ricordo (per ogni scheda) ---------- */
const CDRAG = { on: false, eat: false };
const CBLK = '.card, .acc, .grid2, .ai-banner';
function cardKey(el, h2){
  if(el.id) return '#' + el.id;
  const a = el.classList.contains('acc') && el.querySelector('[data-act="acc"]'); if(a && a.dataset.id) return 'acc:' + a.dataset.id;
  const words = s => String(s || '').toLowerCase().replace(new RegExp(MESI.join('|').toLowerCase(), 'g'), ' ').replace(/[^a-zàèéìòù ]+/g, ' ').trim().split(/\s+/).slice(0, 3).join(' ');
  if(h2) return 'h2:' + words(h2.textContent);
  if(el.classList.contains('hero')) return 'hero';
  if(el.classList.contains('grid2')) return 'grid';
  if(el.classList.contains('ai-banner')) return 'ai';
  const b = el.querySelector('b, h3');
  return words((b && b.textContent) || el.textContent);
}
function cardBlocks(){
  const app = document.getElementById('app'), out = [], seen = {}; if(!app) return out;
  for(const el of app.children){
    if(!el.matches(CBLK)) continue;
    const prev = el.previousElementSibling;
    const h2 = prev && prev.tagName === 'H2' ? prev : null;
    out.push({ el, nodes: h2 ? [h2, el] : [el], key: cardKey(el, h2) });
  }
  out.forEach(b => { if(seen[b.key] !== undefined) b.key += '~' + (++seen[b.key]); else seen[b.key] = 0; });
  return out;
}
function applyCardOrder(){
  const O = UI.cardOrder && UI.cardOrder[TAB]; if(!O || !O.length) return;
  const B = cardBlocks(); if(B.length < 2) return;
  const slots = [], known = [];
  B.forEach((b, i) => { if(O.includes(b.key)){ slots.push(i); known.push(b); } });
  known.sort((a, b) => O.indexOf(a.key) - O.indexOf(b.key));
  const want = B.slice(); slots.forEach((s, k) => { want[s] = known[k]; });
  if(want.every((b, i) => b === B[i])) return;
  const ph = B.map(b => { const c = document.createComment(''); b.nodes[0].before(c); return c; });
  want.forEach((b, i) => ph[i].after(...b.nodes));
  ph.forEach(c => c.remove());
}
(function(){
  let tm = 0, sx = 0, sy = 0, lastY = 0, cur = null, natStart = 0, scr0 = 0, raf = 0, mouse = false;
  const app = () => document.getElementById('app');
  const blockOf = t => { const A = app(); let el = t; while(el && el.parentElement !== A) el = el.parentElement; return el && el.matches && el.matches(CBLK) ? el : null; };
  const busy = t => !t.closest || t.closest('input,textarea,select,.chips,.catchips,.pots,[data-nodrag]') || document.querySelector('.modal-bg,.cele,.dial.open,#tour,#splash') || app().classList.contains('tabsw');
  function down(t, x, y){
    if(CDRAG.on || busy(t)) return;
    cur = blockOf(t); if(!cur) return;
    sx = x; sy = y; lastY = y; clearTimeout(tm); tm = setTimeout(start, 430);
  }
  function start(){
    tm = 0; const B = cardBlocks(); if(B.length < 2 || !B.some(b => b.el === cur)) return;
    CDRAG.on = true; natStart = cur.offsetTop; scr0 = scrollY;
    cur.classList.add('cdrag'); document.body.classList.add('cdragging');
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  const dy = () => lastY + scrollY - sy - scr0 - (cur.offsetTop - natStart);
  function flip(nodes, fn){
    const r0 = nodes.map(n => n.getBoundingClientRect().top); fn();
    nodes.forEach((n, i) => { const d = r0[i] - n.getBoundingClientRect().top; if(!d) return; n.classList.remove('cflip'); n.style.transform = `translateY(${d}px)`; void n.offsetWidth; n.classList.add('cflip'); n.style.transform = ''; });
  }
  function loop(){
    if(!CDRAG.on) return;
    const edge = 90, bot = innerHeight - 120;
    if(lastY < edge) scrollBy(0, -Math.ceil((edge - lastY) / 7));
    else if(lastY > bot) scrollBy(0, Math.ceil((lastY - bot) / 7));
    const B = cardBlocks(), i = B.findIndex(b => b.el === cur);
    if(i >= 0){
      const me = B[i], top = natStart + (lastY + scrollY - sy - scr0), bot = top + cur.offsetHeight, up = B[i - 1], dn = B[i + 1];
      if(up && top < up.el.offsetTop + up.el.offsetHeight / 2) flip(up.nodes, () => up.nodes[0].before(...me.nodes));
      else if(dn && bot > dn.el.offsetTop + dn.el.offsetHeight / 2) flip(dn.nodes, () => dn.el.after(...me.nodes));
    }
    cur.style.transform = `translateY(${dy()}px)`;
    raf = requestAnimationFrame(loop);
  }
  function move(x, y, e){
    if(CDRAG.on){ lastY = y; if(e && e.cancelable) e.preventDefault(); return; }
    if(tm && (Math.abs(x - sx) > 9 || Math.abs(y - sy) > 9)){ clearTimeout(tm); tm = 0; }
  }
  function up(){
    clearTimeout(tm); tm = 0;
    if(!CDRAG.on) return;
    CDRAG.on = false; cancelAnimationFrame(raf);
    const el = cur; el.classList.add('cdrop'); el.style.transform = '';
    setTimeout(() => { el.classList.remove('cdrag', 'cdrop'); document.body.classList.remove('cdragging'); }, 240);
    UI.cardOrder = UI.cardOrder || {}; UI.cardOrder[TAB] = cardBlocks().map(b => b.key); saveUI();
    CDRAG.eat = true; setTimeout(() => { CDRAG.eat = false; }, 450);
    if(!UI.cardTip){ UI.cardTip = 1; saveUI(); toast('✋ Fatto! Ricordo questo ordine. Per tornare com\'era: ⚙️ → Riepilogo', 3200); }
  }
  document.addEventListener('touchstart', e => { mouse = false; if(e.touches.length === 1) down(e.target, e.touches[0].clientX, e.touches[0].clientY); else { clearTimeout(tm); tm = 0; } }, { passive: true });
  document.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  document.addEventListener('mousedown', e => { if(e.button === 0 && !('ontouchstart' in window && !mouse)){ mouse = true; down(e.target, e.clientX, e.clientY); } });
  document.addEventListener('mousemove', e => { if(mouse) move(e.clientX, e.clientY, e); });
  document.addEventListener('mouseup', () => { if(mouse){ mouse = false; up(); } });
  addEventListener('click', e => { if(CDRAG.eat){ CDRAG.eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('contextmenu', e => { if(CDRAG.on || tm) e.preventDefault(); });
  addEventListener('scroll', () => { if(tm && Math.abs(scrollY - (window.__cs || scrollY)) > 4){ clearTimeout(tm); tm = 0; } window.__cs = scrollY; }, { passive: true });
})();
setupSwipe(TAB_ORDER, () => TAB, go);
