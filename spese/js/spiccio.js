/* =========================================================
   🤖 Spiccio — l'assistente dei soldi
   Tutto calcolato sul telefono dalle spese che segni: niente internet.
   ========================================================= */
const DAY = 864e5;
const WD = ['dom','lun','mar','mer','gio','ven','sab'];
const WDL = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const dLabel = d => d.getDate() + ' ' + MESI[d.getMonth()].slice(0,3).toLowerCase();
const ln = (l, v, st) => `<div class="ln"><span class="mut">${l}</span><b style="${st || ''}">${v}</b></div>`;
const BIG = 150;   // sopra questa cifra è un "acquisto grosso", non un'abitudine

/* ---- categorie automatiche (dal nome del negozio + quello che impara da te) ---- */
const CAT_WORDS = {
  cibo: ['just eat','justeat','deliveroo','glovo','uber eats','ubereats','mcdonald','burger','kfc','pizz','ristor','trattoria','osteria',' bar ','caffe','sushi','kebab',' pub ','poke','starbucks','roadhouse','old wild west','gelat','panin','cena','pranzo','aperitiv','braceria','paninoteca','tavola calda','autogrill'],
  spesa: ['conad','coop','esselunga','carrefour','lidl','eurospin','despar','todis',' md ','penny','aldi','tigota','supermerc','spesa',' pam ','famila','sigma','elite','iper'],
  auto: [' eni ','enilive',' q8',' ip ','tamoil','esso','shell','agip','benzin','carbur','autostrad','telepass','parchegg','autolavag','total','erg ',' api ','tagliando','gomm','meccanic','bollo'],
  gaming: ['playstation','psn','steam','xbox','nintendo','epic games','gamestop','riot','supercell','clash','fortnite','gioco','videogioc'],
  streaming: ['netflix','spotify','disney','prime video','dazn','now tv','apple tv','youtube','paramount','crunchyroll','infinity'],
  app: ['icloud','apple com','google','chatgpt','openai','claude','microsoft','adobe','canva','app store'],
  shopping: ['zara',' h&m','h m ','bershka','pull&bear','pull bear','nike','adidas','foot locker','footlocker','amazon','zalando','shein','primark','decathlon','jd sports','uniqlo','vestit','scarpe','felpa','maglia','sephora','douglas','profumeria'],
  bollette: ['enel','acea','a2a','hera','iren','edison','plenitude','sorgenia','illumia','bolletta','luce e gas','fornitura gas','servizio idrico','tari ','italgas'],
  salute: ['farmac','parafarm','dentist','ottic','analisi','ticket sanit','medico','ospedale'],
  casa: ['ikea','leroy','bricoman','brico','mediaworld','unieuro','euronics','affitto','condominio'],
  palestra: ['palestr',' gym','mcfit','virgin active','technogym','integrator','proteine','creatina','myprotein'],
  telefono: [' tim ','vodafone','iliad','windtre','wind tre','fastweb','ho mobile','kena','very mobile','ricarica'],
};
const normName = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9&]+/g, ' ').trim() + ' ';
function guessCat(name){
  const n = normName(name); if(!n.trim()) return '';
  const mem = S.catMemory || {}; if(mem[n.trim()]) return mem[n.trim()];
  for(const [c, ws] of Object.entries(CAT_WORDS)) if(ws.some(w => n.includes(w))) return c;
  return '';
}
function learnCat(name, c){
  const k = normName(name).trim();
  if(!k || /^(spesa|pagamento apple pay)$/.test(k) || !c || c === 'altro') return;
  (S.catMemory = S.catMemory || {})[k] = c;
}

/* ---- tipo di entrate: stipendio, paghetta, ogni tanto, niente ---- */
const INC_T = [['stip','💼','Stipendio','o pensione'],['pag','🪙','Paghetta','ogni mese'],['var','🎁','Ogni tanto','regali, lavoretti'],['none','🙅','Per ora niente','controllo i miei soldi']];
const incType = () => S.incType || (num(S.income) ? 'stip' : 'none');
const noSal = () => !num(S.income);   // nessuna entrata fissa al mese
const payWord = () => incType() === 'pag' ? 'la paghetta' : 'lo stipendio';
const incTypeChips = (id, sel) => `<div class="ityp" id="${id}">${INC_T.map(([k, e, t, x]) => `<button type="button" class="${sel === k ? 'on' : ''}" data-act="inc-type" data-id="${k}"><span class="ie">${e}</span><span><b>${t}</b><small>${x}</small></span></button>`).join('')}</div>`;
/* ---- conti di base ---- */
const extrasOf = M => S.items.filter(it => isExtra(it) && it.active !== false && String(it.date || it.start).slice(0,7) === M);
function nextPayDate(){
  const p = +S.payDay; if(!p) return null;
  const t = new Date(); t.setHours(0,0,0,0);
  const mk = (y, m) => new Date(y, m, Math.min(p, new Date(y, m + 1, 0).getDate()));
  let d = mk(t.getFullYear(), t.getMonth()); if(d < t || salHits(dStr(d))) d = mk(t.getFullYear(), t.getMonth() + 1);   // già arrivato (anche in anticipo): il prossimo è il mese dopo
  return d;
}
function upcomingCharges(n){
  const t = new Date(); t.setHours(0,0,0,0); const out = [];
  // spese "con la spunta" dei giorni scorsi non ancora spuntate: restano da pagare
  const from = S.autoFrom || todayStr(), yd = dStr(new Date(t.getTime() - DAY));
  if(from <= yd) for(const it of S.items){ if(isExtra(it) || !it.manual || it.active === false) continue; for(const o of fixDates(it, from, yd)) if(!(S.duePaid && S.duePaid[it.id + '|' + o.d])){ const d = new Date(o.d + 'T00:00:00'); out.push({ it, d, i: Math.round((d - t) / DAY), v: o.v }); } }
  for(let i = 0; i <= n; i++){
    const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i), M = ym(d), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    for(const it of S.items){
      if(isExtra(it) || it.active === false) continue;  // anche le settimanali, con la stessa regola del saldo
      if(Math.min(+it.day || 1, last) !== d.getDate()) continue;
      if(i === 0 && !it.manual && dueTime(dStr(d))) continue;  // automatica: già scalata oggi alle 11
      const v = chargeIn(it, M); if(v && !(i === 0 && dueDone(it, d))) out.push({ it, d, i, v });
    }
  }
  return out;
}
function budgetInfo(){
  const t = new Date(); t.setHours(0,0,0,0);
  const today = todayStr(), cur = ym(t);
  const C = contoInfo(), K = cashInfo(), AI = accInfos(), MN = C || K || AI.length, est = (C ? C.est : 0) + (K ? K.est : 0) + AI.reduce((s, x) => s + x.est, 0), pay = nextPayDate(), ns = noSal(), useConto = !!(MN && pay && !ns), useSoldi = !!(MN && ns);
  // le spese piccole di oggi contano sulla quota di oggi; gli acquisti grossi si spalmano su tutti i giorni.
  // Se il saldo è stato scritto oggi, le spese di oggi sono già dentro al saldo.
  const fromC = useConto || useSoldi, refOf = it => { const k = accKeyOf(it); if(k === 'cash' && K) return K.k; const a = accById(k); return a ? a : C ? C.b : null; };
  const inToday = it => { if(!fromC) return true; const r = refOf(it); if(!r || r.date < today) return true; return !!(r.date === today && r.at && createdAt(it) > r.at); };
  const spentToday = S.items.filter(it => isExtra(it) && it.active !== false && it.date === today && myAmt(it) < BIG && !it.debt && !(it.noAcc && fromC) && inToday(it)).reduce((s,it) => s + myAmt(it), 0);
  if(ns && !MN) return { base: 0, days: 30, untilTxt: '', how: 'vuoto', up: 0, spentToday, perDay: 0, left: 0 };
  let base, days, untilTxt, how, up = 0;
  if(useConto){
    days = Math.max(1, Math.round((pay - t) / DAY));
    up = upcomingCharges(days - 1).filter(u => u.i >= 1 || !fixHits(u.it, dStr(u.d))).reduce((s,u) => s + u.v, 0);  // metto da parte anche quelle di oggi non ancora scalate
    base = est - up; how = 'conto'; untilTxt = `fino al${incType() === 'pag' ? 'la paghetta' : 'lo stipendio'} ${delD(pay)}`;
  } else if(useSoldi){
    // niente stipendio: i soldi che hai, tolte le fisse dei prossimi 30 giorni, divisi per 30 giorni
    days = 30;
    up = upcomingCharges(29).filter(u => u.i >= 1 || !fixHits(u.it, dStr(u.d))).reduce((s,u) => s + u.v, 0);
    base = est - up; how = 'soldi'; untilTxt = 'per farli durare un mese';
  } else {
    const last = new Date(t.getFullYear(), t.getMonth() + 1, 0);
    days = last.getDate() - t.getDate() + 1;
    base = incomeIn(cur) - fixedIn(cur) - extraIn(cur) - goalInfo().perMonth; how = 'mese'; untilTxt = `fino ${alD(last)}`;
  }
  const debt = debtTot(); base -= debt;   // i soldi da ridare a qualcuno non sono soldi tuoi
  const perDay = (base + spentToday) / days;   // la quota di oggi, prima di quello che hai già speso oggi
  return { base, days, untilTxt, how, up, spentToday, perDay, left: perDay - spentToday, debt };
}
const mood = B => B.how === 'vuoto' ? 'ok' : B.base < 0 ? 'bad' : (B.left < 0 || B.perDay < 5) ? 'warn' : 'ok';
function habits(){
  const cur = ym(new Date()), since = S.since || cur, hist = [];
  for(let i = 1; i <= 3; i++){ const M = addM(cur, -i); if(ymIdx(M) < ymIdx(since)) break; hist.push(M); }
  const learning = !hist.length, months = learning ? [cur] : hist, k = months.length;
  const add = (o, it) => { const c = it.cat || 'altro'; o[c] = o[c] || { sum: 0, n: 0 }; o[c].sum += myAmt(it); o[c].n++; };
  const per = {}, now = {};
  for(const M of months) for(const it of extrasOf(M)) if(num(it.amount) < BIG) add(per, it);
  for(const it of extrasOf(cur)) if(num(it.amount) < BIG) add(now, it);
  const list = Object.entries(per).map(([c, v]) => ({ c, avg: v.sum / k, cnt: v.n / k, ticket: v.sum / v.n, now: now[c] || { sum: 0, n: 0 } })).sort((a,b) => b.avg - a.avg);
  const big = S.items.filter(it => isExtra(it) && it.active !== false && num(it.amount) >= BIG && ymIdx(String(it.date || it.start).slice(0,7)) >= ymIdx(addM(cur, -3)));
  return { learning, months: k, list, big, avgExtra: list.reduce((s,x) => s + x.avg, 0) };
}
const durTxt = d => { d = Math.max(1, Math.round(d)); return d < 14 ? `${d} ${d === 1 ? 'giorno' : 'giorni'}` : d < 60 ? `${Math.round(d / 7)} settimane` : `${Math.round(d / 30)} mesi`; };
const r1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
const hoursTxt = h => h < 1 ? `${Math.max(1, Math.round(h * 60))} minuti` : h < 8 ? `${r1(h)} ore` : `${Math.round(h)} ore (${r1(h / 8)} giornate)`;
const cntTxt = c => c < 1 ? 'meno di 1 volta' : `${r1(c)} ${Math.round(c * 10) === 10 ? 'volta' : 'volte'}`;

/* ---- riquadri nel Riepilogo ---- */
function aiBanner(){
  const B = budgetInfo(), m = mood(B);
  if(B.how === 'vuoto') return `<button class="ai-banner ok" data-act="go-conto"><div class="orb sm"><div class="eyes"><i></i><i></i></div></div>
    <div class="grow"><div class="xs mut">🤖 Spiccio · Ciao!</div><b style="font-size:17px">Quanti soldi hai adesso?</b><div class="xs mut">Dimmelo e ti dico quanto puoi spendere al giorno</div></div>
    <span class="mut" style="font-size:24px">›</span></button>`;
  const txt = m === 'bad' ? 'Stai spendendo troppo' : m === 'warn' ? (B.left < 0 ? 'Oggi hai già sforato' : 'Budget stretto') : 'Va bene così';
  return `<button class="ai-banner ${m}" data-act="ai"><div class="orb sm"><div class="eyes"><i></i><i></i></div></div>
    <div class="grow"><div class="xs mut">🤖 Spiccio · ${txt}</div><b style="font-size:17px">${B.left < 0 ? `Oggi hai sforato di <span style="color:var(--red)">${eur(-B.left)}</span>` : `Oggi puoi spendere <span style="color:var(--a1)">${eur(B.left)}</span>`}</b><div class="xs mut">${eur(Math.max(0, B.perDay))} al giorno ${B.untilTxt}</div></div>
    <span class="mut" style="font-size:24px">›</span></button>`;
}
const whenTxt = (i, d) => i < 0 ? `<span class="pill off">da pagare dal ${d.getDate()}</span>` : i === 0 ? '<span class="pill soon">oggi</span>' : i === 1 ? '<span class="pill soon">domani</span>' : `tra ${i} giorni · ${WD[d.getDay()]} ${d.getDate()}`;
function upcomingCard(){
  const U = upcomingCharges(7), I = upcomingIn(7), SP = salUpcoming(7), SU = salUndoList(); if(!U.length && !I.length && !SP && !SU.length) return '';
  clearTimeout(window.SU_T); if(SU.length) window.SU_T = setTimeout(() => { if(!document.querySelector('#modal')){ ANIM = ''; render(); } }, Math.min(...SU.map(x => x.until)) - Date.now() + 1000);   // finiti i 20 minuti la riga sparisce
  const tot = U.reduce((s,u) => s + u.v, 0), inTot = I.filter(u => u.r.type === 'in').reduce((s, u) => s + u.v, 0) + (SP ? SP.v : 0);
  return `<div class="card" id="t-up"><div class="row between" style="align-items:flex-start;gap:10px"><b><span class="bell">🔔</span> In arrivo nei prossimi 7 giorni</b><div class="row" style="gap:7px;flex:none;align-items:flex-start"><div style="text-align:right"><b>${eur(tot)}</b><div class="xs mut">da pagare</div>${inTot ? `<div class="xs" style="color:var(--a1);font-weight:600;white-space:nowrap">+${eur(inTot)} in entrata</div>` : ''}</div><span style="margin-top:2px">${ib('up7')}</span></div></div>
    ${U.slice(0, 4).map(u => `<div class="item uprow" style="padding:9px 0"><button class="upmain" data-edit="${u.it.id}"><div class="ico" style="width:36px;height:36px;font-size:18px;border-radius:11px">${cat(u.it.cat)[1]}</div><div class="grow"><b class="sm">${esc(u.it.name)}</b><div class="xs mut" style="margin-top:2px">${whenTxt(u.i, u.d)}${u.it.manual ? (u.i <= 0 ? ' · pagato? tocca ✓' : ' · con la spunta') : u.i === 0 ? ' · ⚡ alle ore 11:00 la tolgo dal conto da sola' : ' · ⚡ automatica (scende alle ore 11:00)'}</div></div><div class="price sm">${eur(u.v)}</div></button>${u.i <= 0 ? `<button class="tick duetick" data-act="due-paid" data-id="${u.it.id}" data-d="${dStr(u.d)}" aria-label="L'ho già pagato"></button>` : ''}</div>`).join('')}
    ${U.length > 4 ? `<div class="xs mut" style="margin-top:4px">+ altre ${U.length - 4}</div>` : ''}
    ${I.slice(0, 4).map(u => `<div class="item uprow" style="padding:9px 0"><button class="upmain" data-act="${u.r.type === 'in' ? 'ri-edit' : 'mv-edit'}" data-id="${u.r.id}"><div class="ico" style="width:36px;height:36px;font-size:18px;border-radius:11px">${u.r.type === 'in' ? '📥' : '🔁'}</div><div class="grow"><b class="sm">${esc(u.r.type === 'in' ? u.r.name : recurName(u.r).slice(2))}</b><div class="xs mut" style="margin-top:2px">${u.i < 0 ? `<span class="pill off">dal ${u.d.getDate()}</span>` : whenTxt(u.i, u.d)}${u.r.manual ? (u.i <= 0 ? ` · ${u.r.type === 'in' ? 'arrivati' : 'fatto'}? tocca ✓` : ' · con la spunta') : u.i === 0 ? ` · ⚡ alle ore 11:00 ${u.r.type === 'in' ? 'li aggiungo al conto' : 'li sposto'} da solo` : ` · ⚡ automatico (alle ore 11:00)`}</div></div><div class="price sm" style="color:${u.r.type === 'in' ? 'var(--a1)' : 'var(--txt)'}">${u.r.type === 'in' ? '+' : ''}${eur(u.v)}</div></button>${u.i <= 0 ? `<button class="tick duetick" data-act="due-paid" data-id="${u.r.id}" data-d="${dStr(u.d)}" aria-label="Fatto"></button>` : ''}</div>`).join('')}
    ${SP ? `<div class="item uprow" style="padding:9px 0"><button class="upmain" data-act="sal-set"><div class="ico" style="width:36px;height:36px;font-size:18px;border-radius:11px">💶</div><div class="grow"><b class="sm">${payName()}</b><div class="xs mut" style="margin-top:2px">${S.payA ? `${SP.iw <= 0 ? `<span class="pill soon">${SP.i < 0 ? 'in ritardo' : 'in arrivo'}</span> ` : ''}${salRangeTxt(SP.M)} · ${SP.iw <= 0 ? 'arrivato? tocca ✓' : 'quando arriva tocca ✓'}` : `${SP.i < 0 ? `<span class="pill off">dal ${SP.d.getDate()}</span>` : whenTxt(SP.i, SP.d)} · ${SP.man ? (SP.i <= 0 ? 'arrivato? tocca ✓' : 'quando arriva tocca ✓') : `⚡ ${SP.i === 0 ? 'alle ore 11:00 lo aggiungo al conto da solo' : 'arriva da solo alle ore 11:00 (arrivato prima? tocca ✓)'}`}`}</div></div><div class="price sm" style="color:var(--a1)">+${eur(SP.v)}</div></button><button class="tick duetick" data-act="sal-tick" data-k="${SP.k}" aria-label="È arrivato"></button></div>` : ''}
    ${SU.map(x => `<div class="item uprow" style="padding:9px 0"><div class="ico" style="width:36px;height:36px;font-size:18px;border-radius:11px">💶</div><div class="grow"><b class="sm">${payName()} segnato come arrivato ✓</b><div class="xs mut" style="margin-top:2px">Ti sei sbagliato? Puoi annullare fino alle ${hhmm(x.until)}</div></div><button class="btn sm" data-act="sal-untick" data-k="${esc(x.k)}">↩️ Annulla</button></div>`).join('')}</div>`;
}
function monthsChartBody(sel){
  const cur = ym(new Date()), since = S.since || cur;
  const start = ymIdx(since) > ymIdx(addM(cur, -5)) ? since : addM(cur, -5);
  const ms = []; for(let m = start; ymIdx(m) <= ymIdx(cur); m = addM(m, 1)) ms.push(m);
  const D = ms.map(m => ({ m, i: incomeIn(m), o: fixedIn(m) + extraIn(m) }));
  const mx = Math.max(1, ...D.flatMap(d => [d.i, d.o]));
  return `<div class="mchart">${D.map((d, k) => { const n = d.i - d.o; return `<button class="mcol ${d.m === sel ? 'on' : ''}" data-act="go-month" data-m="${d.m}"><b class="xs" style="color:${n >= 0 ? 'var(--a1)' : 'var(--red)'}">${S.privacy ? '•••' : (n >= 0 ? '+' : '−') + Math.round(Math.abs(n)) + '€'}</b><div class="mbars"><i class="in" style="height:${d.i / mx * 100}%;animation-delay:${k * .06}s"></i><i class="out" style="height:${d.o / mx * 100}%;animation-delay:${k * .06 + .05}s"></i></div><span class="xs mut">${mShort(d.m).split(' ')[0]}</span></button>`; }).join('')}</div>
    <div class="row xs mut" style="gap:14px;margin-top:10px"><span><i class="lg" style="background:var(--a1)"></i>Entrate</span><span><i class="lg" style="background:var(--red)"></i>Uscite</span><span class="grow" style="text-align:right">${ms.length < 3 ? 'Si riempie mese dopo mese' : 'Tocca un mese per aprirlo'}</span></div>`;
}

/* ---- menu del pulsante ＋ ---- */
function drawDial(){
  const items = [['quick-new', 'Spesa veloce', '<i class="pri">🛍️</i>']];
  if(UI.dial.split) items.push(['split-new', 'Spesa di gruppo', '<i>👥</i>']);
  if(UI.dial.debt) items.push(['debt-new', 'Devo dei soldi', '<i>🫴</i>']);
  if(UI.dial.scan) items.push(['scan', 'Scansiona scontrino', '<i>📷</i>']);
  if(UI.dial.new) items.push(['new', 'Aggiungi altro', '<i>📥</i>']);
  if(UI.dial.privacy) items.push(['privacy', S.privacy ? 'Mostra gli importi' : 'Nascondi gli importi', `<i>${S.privacy ? '👁️' : '🙈'}</i>`]);
  if(UI.dial.calc) items.push(['calc', 'Calcolatrice', '<i>🧮</i>']);
  if(UI.dial.ai) items.push(['ai', 'Chiedi a Spiccio', '<i class="orb-i"><div class="orb sm"><div class="eyes"><i></i><i></i></div></div></i>']);
  const html = items.map(([a, l, ic], k) => `<button data-act="${a}" style="--i:${k}"><span>${l}</span>${ic}</button>`).reverse().join('');
  if(!$('#dial')) document.body.insertAdjacentHTML('beforeend', `<div class="dial" id="dial"><div class="dial-bg" data-act="dial"></div><div class="dial-items" id="dial-items"></div><button class="fab" data-act="dial" aria-label="Menu">＋</button></div>`);
  const box = $('#dial-items'); if(box.dataset.sig !== html){ box.innerHTML = html; box.dataset.sig = html; }
}
const closeDial = () => { const d = $('#dial'); if(d) d.classList.remove('open'); syncLock(); };

/* ---- chat ---- */
let AI = { wait: null, q: Promise.resolve() };
const AI_CHIPS = [['today','💸 Quanto posso spendere oggi?'],['money','💰 Quanti soldi ho?'],['spent','🧾 Quanto ho speso questo mese?'],['afford','🤔 Posso permettermelo?'],['save','🎯 Voglio risparmiare…'],['status','🚦 Come sto andando?'],['habits','🍕 Le mie abitudini'],['chall','🏁 Sfide della settimana'],['report','📝 Pagella del mese'],['news','📅 Buone notizie'],['upcoming','🔔 Scadenze vicine'],['goal','🎯 I miei obiettivi'],['fuel','⛽ Benzina e guida'],['subs','🔁 I miei abbonamenti'],['income','💶 Le mie entrate'],['help','❓ Cosa posso chiederti']];
const AI_PH = 'Scrivi una domanda… (es. venerdì posso spendere 30?)';
function aiScroll(){ const l = $('#ai-log'); if(l) setTimeout(() => l.scrollTo({ top: l.scrollHeight, behavior: 'smooth' }), 30); }
function aiUser(text){ const l = $('#ai-log'); if(!l) return; l.insertAdjacentHTML('beforeend', `<div class="msg me">${esc(text)}</div>`); aiScroll(); }
function aiSay(html, ms){
  AI.q = AI.q.then(() => new Promise(res => {
    const l = $('#ai-log'); if(!l) return res();
    const ty = document.createElement('div'); ty.className = 'msg bot typing'; ty.innerHTML = '<i></i><i></i><i></i>';
    l.appendChild(ty); const o = $('#ai-orb'); if(o) o.classList.add('think'); aiScroll();
    setTimeout(() => {
      const o2 = $('#ai-orb'); if(o2) o2.classList.remove('think');
      if(!ty.isConnected) return res();
      const b = document.createElement('div'); b.className = 'msg bot'; b.innerHTML = html; ty.replaceWith(b);
      b.querySelectorAll('[data-cnt]').forEach(el => { const to = Number(el.dataset.cnt) || 0, t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3); el.textContent = eur(to * e); if(k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      b.querySelectorAll('[data-cntn]').forEach(el => { const to = Number(el.dataset.cntn) || 0, t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if(k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      aiScroll(); res();
    }, ms || Math.min(1300, 450 + html.replace(/<[^>]+>/g, '').length * 4));
  }));
  return AI.q;
}
function aiChips(list){
  const c = $('#ai-chips'); if(!c) return;
  c.innerHTML = (list || AI_CHIPS).map(([k, l, v], i) => `<button data-ai="${k}" ${v !== undefined ? `data-v="${v}"` : ''} style="animation-delay:${i * .03}s">${l}</button>`).join('');
  c.scrollLeft = 0;
}
function aiAsk(kind, text, ph){
  AI.wait = kind; aiSay(text);
  const i = $('#ai-text'); if(i){ i.placeholder = ph; setTimeout(() => i.focus(), 500); }
}
function aiResetPh(){ const i = $('#ai-text'); if(i) i.placeholder = AI_PH; }
function openAI(){
  const H = habits();
  openModal(`<div class="ai-head"><div class="orb" id="ai-orb"><div class="eyes"><i></i><i></i></div></div>
      <div class="grow"><b style="font-size:17px">Spiccio</b><div class="xs mut">Il tuo assistente dei soldi · ${H.learning ? 'sto imparando dalle tue spese' : `ho studiato ${H.months} ${H.months === 1 ? 'mese' : 'mesi'} di spese`}</div></div>
      <button class="xbtn" data-act="ai-close" aria-label="Chiudi">✕</button></div>
    <div class="ai-log" id="ai-log"></div>
    <div class="ai-foot"><div class="ai-chips" id="ai-chips"></div>
      <form class="ai-in" id="ai-form"><input id="ai-text" placeholder="${AI_PH}" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Invia">↑</button></form></div>`);
  $('#modal .modal').classList.add('chat');
  AI = { wait: null, q: Promise.resolve() };
  $('#ai-form').addEventListener('submit', e => { e.preventDefault(); const i = $('#ai-text'), v = i.value.trim(); if(!v) return; i.value = ''; i.blur(); aiUser(v); aiText(v); });
  const h = new Date().getHours();
  const td = new Date();
  aiSay(`${h < 12 ? 'Buongiorno' : h < 18 ? 'Ciao' : 'Buonasera'} ${esc(curProf().name)}! 👋 Sono <b>Spiccio</b>: guardo le spese che segni e ti aiuto a gestire i soldi.${isBday() ? '<div style="margin-top:6px">🎂 <b>Tanti auguri!</b> Oggi è il tuo compleanno 🥳</div>' : ''}<div class="xs mut" style="margin-top:4px">📅 Oggi è ${WDL[td.getDay()]} ${td.getDate()} ${MESI[td.getMonth()].toLowerCase()}. Puoi chiedermi anche per i prossimi giorni, tipo <i>«venerdì posso spendere 30?»</i></div>`, 550);
  aiToday();
  aiChips();
}
function aiRun(k, v){
  switch(k){
    case 'today': return aiToday();
    case 'afford': return v ? aiAfford(num(v)) : aiAsk('afford', 'Dimmi quanto costa 👇<div class="xs mut" style="margin-top:4px">Es. <b>120</b> oppure <i>cuffie 89</i></div>', 'Quanto costa? Es. 120');
    case 'save':
      if(v) return aiPlan(num(v));
      aiAsk('save', 'Quanto vuoi mettere da parte in più? 💰', 'Quanto? Es. 500');
      return aiChips([['save','200 €','200'],['save','500 €','500'],['save','1.000 €','1000'],['today','↩︎ Altre domande']]);
    case 'status': return aiStatus();
    case 'habits': return aiHabits(v);
    case 'news': return aiNews();
    case 'report': return aiReport(v);
    case 'chall': return aiChall();
    case 'upcoming': return aiUpcoming();
    case 'goal': return aiGoal();
    case 'fuel': return aiFuel();
    case 'owed': return aiOwed();
    case 'debts': return aiDebts();
    case 'money': return aiMoney('');
    case 'spent': return aiSpent('');
    case 'subs': return aiSubs();
    case 'income': return aiIncome();
    case 'help': return aiHelp();
  }
}
const aiNum = x => x.includes(',') ? parseFloat(x.replace(/\./g, '').replace(',', '.')) : /^\d{1,3}(\.\d{3})+$/.test(x) ? parseFloat(x.replace(/\./g, '')) : parseFloat(x);
function aiText(t){
  const s0 = ' ' + t.toLowerCase() + ' ', DT = aiDate(s0), s = DT ? DT.rest : s0;   // tolgo la data, così «il 4» non diventa un prezzo
  const ns = (s.match(/(?<![a-z])\d+(?:[.,]\d+)*/g) || []).map(aiNum).filter(x => x > 0), v = ns.length ? Math.max(...ns) : 0;
  const has = (...w) => w.some(x => s0.includes(x));
  if(AI.wait && v){ const w = AI.wait; AI.wait = null; aiResetPh(); aiChips(); return w === 'afford' ? (DT && DT.n > 0 ? aiFuture(DT, v) : aiAfford(v)) : aiPlan(v); }
  AI.wait = null; aiResetPh(); aiChips();
  if(has('che giorno','che data','quanti ne abbiamo','che giorno è','che giorno e','in che giorno siamo') && !v) return aiDay(DT);
  if(has('stipendio','paghetta') && has('quando','manca','arriva','che giorno')) return aiPayWhen();
  if(DT && DT.n > 0 && (v || has('posso','permett','compr','prend','spend','andare','uscire','vorrei','voglio','ce la faccio','riesco','ci sto','mi basta','basteranno','avrò','avro','soldi'))) return aiFuture(DT, v);
  if(has('cosa sai fare','cosa posso chiederti','che domande','aiuto','help','come funzioni')) return aiHelp();
  if(has('più grand','piu grand','più car','piu car','spesa maggiore')) return aiBig(s0);
  if(has('ultime spese','ultima spesa','ultimi acquisti','ultimo acquisto')) return aiLast();
  if(has('quanto ho speso','ho speso','quanto spendo','spese di oggi','spese della settimana','spese del mese','quanto ho pagato')) return aiSpent(s0);
  if(has('abbonament','spese fisse','bollett','pago al mese','pago ogni mese','quanto pago')) return aiSubs();
  if(has('entrate','quanto guadagno','quanto prendo','mi entra','mi entrano','quanto incasso')) return aiIncome();
  if(!v && has('quanti soldi','quanto ho','saldo','soldi ho','soldi che ho','ho sul conto','ho in banca','ho sulla carta','ho in contanti','quanti contanti','mi rimane','mi rimangono','mi restano','soldi rimasti')) return aiMoney(s0);
  if(has('chi sei','come ti chiami')) return aiSay('Sono <b>Spiccio</b> 🤖: guardo le spese che segni e ti aiuto con i soldi. Faccio tutto sul telefono, niente internet. Scrivi <i>«cosa sai fare»</i> per vedere le domande che capisco.');
  if(v && has('posso','permett','compr','prend','costa','spend','vale')) return aiAfford(v);
  if(has('risparm','mettere da parte','tagliare')) return v ? aiPlan(v) : aiRun('save');
  if(has('pagell','voto')) return aiReport();
  if(has('sfid')) return aiChall();
  if(has('scadenz','rinnov','addebit')) return aiUpcoming();
  if(has('notizi',' rata',' rate ','finisc')) return aiNews();
  if(has('devo dare','devo ridare','devo restituire','a chi devo','devo dei soldi','devo soldi','gli devo','le devo',' debit')) return aiDebts();
  if(has('mi deve','mi devono','devono ancora','ridare','ridat','prestat','divis','dividi')) return aiOwed();
  if(has('cena','cene','ristor','uscit','pizz','delivery','mangi','cibo','sushi',' bar ')) return aiHabits('cibo');
  if(has('benzin','carburant','consum','come guido','guida','rifornim','litri')) return aiFuel();
  if(has('gioc','gaming','play','steam')) return aiHabits('gaming');
  if(has('vestit','shopping','scarpe')) return aiHabits('shopping');
  if(has('macchina','obiettivo','auto nuova')) return aiGoal();
  if(has('abitud','media','di solito','quante volte')) return aiHabits();
  if(has('troppo','come sto','come va','andando','allarm')) return aiStatus();
  if(has('oggi','giorno','quanto posso','budget')) return aiToday();
  if(v) return aiAfford(v);
  if(has('ciao','hey','ehi','salve','bella')) return aiSay('Ciao! 😄 Chiedimi pure, oppure tocca una delle domande qui sotto.');
  if(has('grazie','grande',' top ','perfetto')) return aiSay('Figurati! 💚 Sono qui quando vuoi.');
  aiSay('Non ho capito bene 😅 Sono un assistente semplice: tocca una domanda qui sotto, oppure scrivi tipo <i>"posso comprare le cuffie da 89?"</i>');
}

/* ---- le risposte ---- */
const askSoldi = () => aiSay(`💶 Per dirti quanto puoi spendere mi serve sapere <b>quanti soldi hai adesso</b>: in banca (o sulla carta) e in contanti.<div style="margin-top:6px">Non serve avere uno stipendio: parto da lì, tolgo le spese che segni e aggiungo i soldi che ricevi.</div><button class="btn pri sm full" style="margin-top:10px" data-act="go-conto">💶 Scrivi quanti soldi hai</button>`);
function aiToday(){
  const B = budgetInfo(), m = mood(B), G = goalInfo();
  if(B.how === 'vuoto') return askSoldi();
  const stamp = m === 'bad' ? '<span class="stamp no">😬 STAI SPENDENDO TROPPO</span>' : m === 'warn' ? '<span class="stamp warn">⚠️ OCCHIO</span>' : '<span class="stamp ok">👌 VA BENE COSÌ</span>';
  const tip = m === 'bad' && B.how === 'soldi' ? `Le spese fisse dei prossimi 30 giorni superano i soldi che hai di <b>${eur(-B.base)}</b>. Per qualche giorno spendi solo l'indispensabile.`
    : m === 'bad' ? `Sei sotto di <b>${eur(-B.base)}</b> ${B.untilTxt}${B.how === 'mese' && G.perMonth ? ', contando anche i soldi per gli obiettivi' : ''}. Per qualche giorno spendi solo l'indispensabile.`
    : B.left < 0 ? `Oggi hai superato la quota di <b>${eur(-B.left)}</b>. Niente drammi: domani la quota sarà un po' più bassa.`
    : m === 'warn' ? `Il budget è stretto: meglio evitare spese non necessarie ${B.untilTxt}.`
    : 'Stai andando bene. Quello che non spendi oggi te lo ritrovi domani. 😉';
  aiSay(`${stamp}<div class="sm mut">${B.left < 0 ? 'Oggi hai sforato di' : 'Oggi puoi spendere ancora'}</div><div class="big" data-cnt="${Math.abs(B.left)}" style="${B.left < 0 ? 'background:none;color:var(--red)' : ''}">${eur(Math.abs(B.left))}</div>
    ${ln('Al giorno ' + B.untilTxt, eur(Math.max(0, B.perDay)))}
    ${B.spentToday ? ln('Oggi hai già speso', eur(B.spentToday)) : ''}
    ${B.debt ? ln('Soldi da ridare (già tolti)', eur(B.debt)) : ''}
    ${ln(B.how === 'conto' ? 'Soldi liberi (banca + contanti)' : B.how === 'soldi' ? 'Soldi liberi, tolte le fisse' : 'Soldi liberi questo mese', eur(B.base), B.base < 0 ? 'color:var(--red)' : '')}
    ${B.up ? ln(B.how === 'soldi' ? 'Fisse dei prossimi 30 giorni' : 'Fisse in arrivo prima dell' + payWord().slice(1), '−' + eur(B.up)) : ''}
    <div style="margin-top:8px">${tip}</div>
    <div class="xs mut" style="margin-top:8px">${B.how === 'soldi' ? 'Calcolato dai soldi che hai (stima), tolte le spese fisse dei prossimi 30 giorni, divisi per 30 giorni. Quando ricevi dei soldi segnali con ＋ → Soldi in più.' : B.how === 'conto' ? `Calcolato dai tuoi soldi (banca + contanti), tolte le spese fisse che arrivano prima dell${payWord().slice(1)}.` : `Calcolato così: entrate del mese − spese − quota obiettivi (${eur(G.perMonth)}). 💡 Se in <b>Conto</b> metti il saldo e il giorno dello stipendio, divento più preciso.`}</div>`);
}
/* ---- Spiccio capisce i giorni: «domani», «venerdì», «il 4», «tra 3 giorni», «a Natale»… ---- */
const MESI_RX = 'gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic';
const mesIdx = w => ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'].indexOf(String(w).slice(0, 3));
const dayLbl = (d, n) => `${WDL[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}${n === 0 ? ' (oggi)' : n === 1 ? ' (domani)' : n === 2 ? ' (dopodomani)' : n > 2 ? ` (tra ${n} giorni)` : ''}`;
function aiDate(s){
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const mk = (y, m, g) => { const last = new Date(y, m + 1, 0).getDate(); return g >= 1 && g <= last ? new Date(y, m, g) : null; };
  let d = null, hit = '', m;
  const NA = '(?![a-zàèéìòù])', NB = '(?<![a-zàèéìòù])';
  const W = [['domenica'], ['luned[iì]'], ['marted[iì]'], ['mercoled[iì]'], ['gioved[iì]'], ['venerd[iì]'], ['sabato']];
  const FEST = [['vigilia di natale|vigilia', 11, 24], ['natale', 11, 25], ['santo stefano', 11, 26], ['capodanno|ultimo dell.anno', 11, 31], ['befana|epifania', 0, 6], ['san valentino', 1, 14], ['ferragosto', 7, 15], ['halloween', 9, 31]];
  if((m = s.match(new RegExp(NB + '(dopodomani)' + NA)))){ d = new Date(t.getTime() + 2 * DAY); hit = m[0]; }
  else if((m = s.match(new RegExp(NB + '(domani)' + NA)))){ d = new Date(t.getTime() + DAY); hit = m[0]; }
  else if((m = s.match(/(?:tra|fra)\s+(\d{1,3}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci)\s+(giorn[oi]|settiman[ae]|mes[ei])/))){
    const N = { un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10 }[m[1]] || +m[1];
    d = /^mes/.test(m[2]) ? new Date(t.getFullYear(), t.getMonth() + N, Math.min(t.getDate(), new Date(t.getFullYear(), t.getMonth() + N + 1, 0).getDate())) : new Date(t.getTime() + N * (/^settiman/.test(m[2]) ? 7 : 1) * DAY);
    hit = m[0];
  }
  else if((m = s.match(/(settimana prossima|prossima settimana|mese prossimo|prossimo mese)/))){ d = /settimana/.test(m[1]) ? new Date(t.getTime() + 7 * DAY) : new Date(t.getFullYear(), t.getMonth() + 1, 1); hit = m[0]; }
  else if((m = s.match(/(weekend|week end|fine settimana)/))){ d = new Date(t.getTime() + (((6 - t.getDay()) + 7) % 7) * DAY); hit = m[0]; }
  if(!d) for(let i = 0; i < 7; i++){ const r = new RegExp(NB + W[i][0] + NA + '(\\s+prossim[oa])?'); if((m = s.match(r))){ let k = (i - t.getDay() + 7) % 7; if(k === 0 && m[1]) k = 7; d = new Date(t.getTime() + k * DAY); hit = m[0]; break; } }
  if(!d) for(const [w, mo, g] of FEST){ if((m = s.match(new RegExp(NB + '(?:a |per |il giorno di )?(' + w + ')' + NA)))){ d = new Date(t.getFullYear(), mo, g); if(d < t) d = new Date(t.getFullYear() + 1, mo, g); hit = m[0]; break; } }
  if(!d && (m = s.match(new RegExp(NB + '(\\d{1,2})\\s*\\/\\s*(\\d{1,2})(?:\\s*\\/\\s*(\\d{2,4}))?(?![\\d.,])')))){
    let y = m[3] ? +m[3] : t.getFullYear(); if(y < 100) y += 2000;
    d = mk(y, +m[2] - 1, +m[1]); if(d && !m[3] && d < t) d = mk(y + 1, +m[2] - 1, +m[1]); hit = m[0];
  }
  if(!d && (m = s.match(new RegExp('(?:(?:il|l\'|al|all\'|del|dell\'|entro il|per il|dal)\\s*)?(?<![\\d.,])(\\d{1,2})\\s+(' + MESI_RX + ')' + NA)))){
    const mo = mesIdx(m[2]); d = mk(t.getFullYear(), mo, +m[1]); if(d && d < t) d = mk(t.getFullYear() + 1, mo, +m[1]); hit = m[0];
  }
  if(!d && (m = s.match(/(?:^|\s)(?:il|l'|al|all'|entro il|per il|dal)\s*(\d{1,2})(?![\d.,%])(?!\s*(?:€|euro|eur|%|volte|ore|anni|mesi|giorni))/))){
    d = mk(t.getFullYear(), t.getMonth(), +m[1]); if(d && d < t) d = mk(t.getFullYear(), t.getMonth() + 1, +m[1]); hit = d ? m[0] : '';
  }
  if(!d && (m = s.match(new RegExp(NB + '(oggi|stasera|stamattina|stanotte|adesso|ora)' + NA)))){ d = new Date(t); hit = ''; }   // «oggi»: lascio le domande di sempre
  if(!d) return null;
  const n = Math.round((d - t) / DAY);
  return { d, n, lbl: dayLbl(d, n), rest: hit ? s.replace(hit, ' ') : s };
}
// lo stipendio dopo quello di questo giro
function payAfter(p){ const g = +S.payDay, y = p.getFullYear(), m = p.getMonth() + 1; return new Date(y, m, Math.min(g, new Date(y, m + 1, 0).getDate())); }
function aiDay(D){
  const t = new Date(); t.setHours(0, 0, 0, 0);
  if(!D || D.n === 0) return aiSay(`📅 Oggi è <b>${WDL[t.getDay()]} ${t.getDate()} ${MESI[t.getMonth()].toLowerCase()} ${t.getFullYear()}</b>.${S.payDay && num(S.income) && nextPayDate() ? `<div class="xs mut" style="margin-top:6px">${payName()}: ${dayLbl(nextPayDate(), Math.round((nextPayDate() - t) / DAY))}.</div>` : ''}`);
  aiSay(`📅 <b>${D.lbl.charAt(0).toUpperCase() + D.lbl.slice(1)}</b>${D.d.getFullYear() !== t.getFullYear() ? ' ' + D.d.getFullYear() : ''}.`);
}
function aiPayWhen(){
  const p = nextPayDate(), t = new Date(); t.setHours(0, 0, 0, 0);
  if(!num(S.income)) return aiSay('Non hai uno stipendio impostato 🙂<div class="xs mut" style="margin-top:6px">Se ti arriva qualcosa ogni mese aggiungilo in <b>Conto → Entrate fisse</b>, oppure imposta lo stipendio dalla scheda Riepilogo (✏️ su Entrate e uscite).</div>');
  if(!p) return aiSay(`Non so in che giorno ti arriva ${payWord()} 🤔<div class="xs mut" style="margin-top:6px">Scrivilo in <b>Conto → Impostazioni</b>: quel giorno, alle ore 11:00, lo aggiungo io al conto.</div>`);
  const n = Math.round((p - t) / DAY);
  if(S.payA) return aiSay(`💶 ${payName()}: <b>${salRangeTxt(ym(p))}</b> (al più tardi ${dayLbl(p, n)}).<div style="margin-top:6px">Quando lo vedi sul conto tocca ✓ accanto allo stipendio in «In arrivo» e aggiungo <b>${eur(baseIncomeIn(ym(p)))}</b> su ${accName(payKey())}.</div>`);
  aiSay(`💶 ${payName()}: <b>${dayLbl(p, n)}</b>.<div style="margin-top:6px">Alle ore 11:00 di quel giorno aggiungo <b>${eur(baseIncomeIn(ym(p)))}</b> su ${accName(payKey())} e quando apri l'app ti chiedo se sono arrivati.</div>`);
}
// posso spendere in un giorno futuro? Conto anche i soldi che arrivano prima di quel giorno (stipendio, entrate fisse, soldi ricevuti)
function aiFuture(D, p){
  const B = budgetInfo(); if(B.how === 'vuoto') return askSoldi();
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const dd = D.d, n = D.n, Lb = D.lbl.charAt(0).toUpperCase() + D.lbl.slice(1), dS = d => `${WDL[d.getDay()]} ${d.getDate()}`, Ls = (s => s.charAt(0).toUpperCase() + s.slice(1))(`${WDL[dd.getDay()]} ${dd.getDate()} ${MESI[dd.getMonth()].toLowerCase()}`);
  const pay = nextPayDate(), salOk = !!(pay && num(S.income) && S.payDay), salIn = salOk && pay <= dd;
  const ins = [];
  if(salIn) ins.push({ e: '💶', name: payName(), d: pay, v: baseIncomeIn(ym(pay)), sal: 1 });
  for(const u of upcomingIn(n)) if(u.r.type === 'in' && u.i >= 0 && u.d <= dd) ins.push({ e: '📥', name: u.r.name, d: u.d, v: u.v });
  for(const x of S.extraIncome || []){ const xd = new Date(x.date + 'T00:00:00'); if(xd > t && xd <= dd) ins.push({ e: '🎁', name: x.note || 'Soldi ricevuti', d: xd, v: num(x.amount) }); }
  ins.sort((a, b) => a.d - b.d);
  const other = ins.filter(x => !x.sal).reduce((s, x) => s + x.v, 0);
  let avail, days, until, quota, how;
  if(B.how === 'conto' && salIn){
    const p2 = payAfter(pay), days2 = Math.max(1, Math.round((p2 - pay) / DAY));
    const ch = upcomingCharges(Math.round((p2 - t) / DAY) - 1).filter(u => u.d >= pay && u.d < p2).reduce((s, u) => s + u.v, 0);
    avail = baseIncomeIn(ym(pay)) + Math.min(0, B.base) + other - ch; days = days2; until = `fino ${alD(p2)}`; how = 'dopo';
    if(dd > pay) days = Math.max(1, Math.round((p2 - dd) / DAY)), avail = avail * days / days2;   // i giorni tra lo stipendio e quel giorno li hai già vissuti
  } else if(B.how === 'mese' && ym(dd) !== ym(t)){
    const M2 = ym(dd), dim = new Date(dd.getFullYear(), dd.getMonth() + 1, 0).getDate();
    avail = incomeIn(M2) - fixedIn(M2) - extraIn(M2) - goalInfo().perMonth; days = dim - dd.getDate() + 1; avail = avail * days / dim; until = `fino ${alD(new Date(dd.getFullYear(), dd.getMonth(), dim))}`; how = 'mese';
  } else {
    const left = Math.max(1, B.days - n);
    avail = B.base + other - Math.max(0, B.perDay) * Math.min(n, B.days - 1); days = left; until = B.untilTxt; how = 'prima';
    if(avail < 0 && B.base + other >= 0) avail = B.base + other, days = B.days;
  }
  quota = avail / days;
  const insTxt = ins.length ? `<div style="margin-top:9px"><div class="xs mut">Soldi che ti arrivano prima di quel giorno</div>${ins.map(x => ln(`${x.e} ${dS(x.d)}${+x.d === +t ? ' (oggi, alle ore 11:00)' : ''} · ${esc(x.name)}`, '+' + eur(x.v), 'color:var(--a1)')).join('')}</div>` : '';
  const salTxt = salIn ? (S.payA ? ` perché entro ${dS(pay)} ti arriva ${payWord()}` : ` perché ${dS(pay)} ti arriva ${payWord()}`) : '';
  let stamp, msg;
  if(!(p > 0)){
    stamp = quota > 5 ? '<span class="stamp ok">👌 SÌ</span>' : quota > 0 ? '<span class="stamp warn">⚠️ OCCHIO</span>' : '<span class="stamp no">😬 STRETTO</span>';
    msg = quota > 0 ? `${Ls} potrai spendere circa <b>${eur(quota)}</b>${salTxt}. È la tua quota di ogni giorno ${until}.` : `${Ls} sarai sotto di <b>${eur(-avail)}</b> ${until}: meglio spendere solo l'indispensabile.`;
  } else if(p <= quota){ stamp = '<span class="stamp ok">✅ SÌ</span>'; msg = `${Ls} ci puoi andare tranquillo${salTxt}: quel giorno avrai circa <b>${eur(quota)}</b> da spendere.`; }
  else if(avail - p >= 0 && (avail - p) / days >= 10){ stamp = '<span class="stamp ok">✅ SÌ</span>'; msg = `${Ls} puoi permettertelo${salTxt}. Dopo ti restano <b>${eur(avail - p)}</b> ${until}, cioè ${eur((avail - p) / days)} al giorno.`; }
  else if(avail - p >= 0){ stamp = '<span class="stamp warn">⚠️ SÌ, MA…</span>'; msg = `${Ls} ci stai dentro${salTxt}, ma poi restano solo <b>${eur(avail - p)}</b> ${until} (${eur((avail - p) / days)} al giorno).`; }
  else { stamp = '<span class="stamp no">❌ MEGLIO DI NO</span>'; msg = `${Ls} non ci sta: ti mancherebbero <b>${eur(p - avail)}</b> ${until}.${salOk && !salIn ? ` Aspetta ${payWord()} ${delD(pay)}.` : ''}`; }
  aiSay(`${stamp}<div class="sm mut">📅 ${Lb}${p > 0 ? ' · spesa di' : ''}</div>${p > 0 ? `<div class="big">${eur(p)}</div>` : ''}<div>${msg}</div>${insTxt}
    <div class="xs mut" style="margin-top:8px">${how === 'dopo' ? `Calcolato così: ${payWord()} di ${eur(baseIncomeIn(ym(pay)))}${other ? ' + le altre entrate' : ''}, meno le spese fisse fino al prossimo stipendio${B.base < 0 ? ' e il rosso di adesso' : ''}.` : how === 'mese' ? 'Calcolato sulle entrate e le spese di quel mese.' : `Calcolato dai soldi che hai, come se fino ad allora spendessi la tua quota di ogni giorno${other ? ', più i soldi che ti arrivano prima' : ''}.`}</div>`);
}
function aiAfford(p){
  if(!(p > 0)) return aiSay('Mi serve un prezzo, tipo <b>120</b> 🙂');
  const B = budgetInfo(), G = goalInfo(), H = habits();
  if(B.how === 'vuoto') return askSoldi();
  const after = B.base - p, perDayAfter = after / B.days, hourly = incType() === 'stip' ? num(S.income) / 174 : 0;
  let stamp, msg;
  if(p <= B.left){ stamp = '<span class="stamp ok">✅ SÌ</span>'; msg = 'Rientra già nel budget di oggi. Vai tranquillo!'; }
  else if(after >= 0 && perDayAfter >= 15){ stamp = '<span class="stamp ok">✅ SÌ</span>'; msg = `Puoi permettertelo. Dopo ti restano <b>${eur(after)}</b> ${B.untilTxt}, cioè <b>${eur(perDayAfter)}</b> al giorno.`; }
  else if(after >= 0){ stamp = '<span class="stamp warn">⚠️ SÌ, MA…</span>'; msg = `Ci stai dentro, ma poi restano solo <b>${eur(after)}</b> ${B.untilTxt} (${eur(perDayAfter)} al giorno). Ti serve proprio adesso?`; }
  else { stamp = '<span class="stamp no">❌ MEGLIO DI NO</span>'; msg = `Adesso non ci sta: ti mancherebbero <b>${eur(-after)}</b> ${B.untilTxt}.`; }
  let extra = '';
  if(after < 0){
    if(G.perMonth > 0 && G.left > 0) extra += `<div style="margin-top:7px">${G.list.length === 1 ? (G.g.emoji || '🎯') + ' Se lo prendi coi risparmi, «' + esc(G.g.name) + '» slitta' : '🎯 Se lo prendi coi risparmi, i tuoi obiettivi slittano'} di circa <b>${durTxt(Math.min(p, -after) / G.perMonth * 30)}</b>.</div>`;
    const freeM = num(S.income) - fixedAvg() - G.perMonth - H.avgExtra;
    if(p <= freeM) extra += `<div style="margin-top:7px">⏳ ${S.payDay ? 'Aspetta ' + payWord() + ' ' + delD(nextPayDate()) : 'Aspetta il mese prossimo'}: con i soldi liberi di un mese normale (${eur(freeM)}) ci sta.</div>`;
    else if(freeM > 0) extra += `<div style="margin-top:7px">⏳ Mettendo da parte i soldi liberi (${eur(freeM)} al mese) ce la fai in circa <b>${Math.ceil(p / freeM)} mesi</b>.</div>`;
  }
  if(hourly > 0) extra += `<div class="xs mut" style="margin-top:8px">💼 Per pagarlo lavori circa ${hoursTxt(p / hourly)}.</div>`;
  aiSay(`${stamp}<div class="sm mut">Per una spesa di</div><div class="big">${eur(p)}</div><div>${msg}</div>${extra}`);
}
/* ---- domande di tutti i giorni: quanti soldi ho, quanto ho speso, abbonamenti, entrate, ultime spese ---- */
const Cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const dmy = d => String(d).slice(8, 10) + '/' + String(d).slice(5, 7);
function aiMoney(s){
  const C = contoInfo(), K = cashInfo();
  if(!C && !K && !accList().length) return askSoldi();
  const rows = [];
  if(C){ const L = bankCards().L; rows.push({ k: 'bank', l: `🏦 In banca${L.length ? ` <span class="xs mut">(${L.map(c => esc(c.name)).join(', ')})</span>` : ''}`, v: C.est, d: C.b.date, names: L.map(c => c.name.toLowerCase()).concat(['banca']) }); }
  for(const a of accList()){ const x = accInfo(a), L = S.cards.filter(c => c.acc === a.id); rows.push({ k: a.id, l: `${a.emoji || '🏦'} ${esc(a.name)}${L.length ? ` <span class="xs mut">(${L.map(c => esc(c.name)).join(', ')})</span>` : ''}`, v: x.est, d: a.date, names: L.map(c => c.name.toLowerCase()).concat([String(a.name).toLowerCase()]) }); }
  if(K) rows.push({ k: 'cash', l: '💵 Contanti', v: K.est, d: K.k.date, names: ['contanti', 'portafoglio', 'cash'] });
  // ha chiesto di una carta o di un conto preciso?
  const one = s ? rows.find(r => r.names.some(n => n && n.length >= 3 && s.includes(n))) : null;
  if(one) return aiSay(`${one.l.replace(/ <span[\s\S]*$/, '')}: <b>${eur(one.v)}</b> <span class="xs mut">(stima)</span><div class="xs mut" style="margin-top:6px">Parto dal saldo che hai scritto il ${dmy(one.d)} e aggiungo o tolgo i movimenti di dopo.</div>`);
  const tot = rows.reduce((t, r) => t + r.v, 0), debt = debtTot();
  aiSay(`<b>💰 I tuoi soldi adesso</b> <span class="xs mut">(stima)</span>${rows.map(r => ln(r.l, eur(r.v), r.v < 0 ? 'color:var(--red)' : '')).join('')}
    <div class="ln" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><span>In tutto</span><b style="font-size:17px">${eur(tot)}</b></div>
    ${debt ? `<div class="xs mut" style="margin-top:6px">Di questi, ${eur(debt)} sono da ridare a qualcuno.</div>` : ''}
    <div class="xs mut" style="margin-top:6px">Parto dagli ultimi saldi che hai scritto e aggiungo o tolgo tutto quello che è successo dopo. Per rimetterli precisi: scheda Conto → 🔄 Aggiorna.</div>`);
}
function aiPeriod(s){
  const t = new Date(); t.setHours(0, 0, 0, 0); const T = dStr(t), back = n => dStr(new Date(t.getTime() - n * DAY)), wd = (t.getDay() + 6) % 7;
  if(/(?<![a-z])ieri(?![a-z])/.test(s)) return { a: back(1), b: back(1), l: 'ieri' };
  if(s.includes('oggi')) return { a: T, b: T, l: 'oggi' };
  if(s.includes('settimana scorsa') || s.includes('scorsa settimana')) return { a: back(wd + 7), b: back(wd + 1), l: 'la settimana scorsa' };
  if(s.includes('settiman')) return { a: back(wd), b: T, l: 'questa settimana' };
  if(s.includes('mese scorso') || s.includes('scorso mese')){ const P = addM(ym(t), -1); return { a: P + '-01', b: P + '-31', l: aMe(mLabel(P).toLowerCase()) }; }
  if(s.includes("quest'anno") || s.includes('anno')) return { a: t.getFullYear() + '-01-01', b: T, l: "quest'anno" };
  return { a: ym(t) + '-01', b: T, l: 'questo mese' };
}
const CAT_SYN = { auto: ['benzina', 'carburante', 'macchina', 'parcheggio'], cibo: ['ristorante', 'pizza', 'mangiare', 'pranzo', 'cena', 'cene', 'bar'], spesa: ['supermercato'], shopping: ['vestiti', 'scarpe'], gaming: ['giochi', 'videogiochi'], salute: ['farmacia', 'medicine'] };
function aiCatOf(s){
  const rx = w => new RegExp('(?<![a-zàèéìòù])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![a-zàèéìòù])').test(s);
  return CATS.find(c => c[0] !== 'altro' && [c[0], ...(CAT_SYN[c[0]] || []), ...String(c[2]).toLowerCase().split(/[^a-zàèéìòù]+/).filter(w => w.length >= 4 && !['spese', 'altro', 'tutte'].includes(w))].some(rx)) || null;
}
function aiSpent(s){
  s = s || ''; const P = aiPeriod(s), T = todayStr(), b = P.b > T ? T : P.b;
  const cf = aiCatOf(s), card = S.cards.find(c => c.name && c.name.length >= 3 && s.includes(c.name.toLowerCase()));
  const L = [];
  for(const it of S.items){
    if(cf && (it.cat || 'altro') !== cf[0]) continue;
    if(card && it.cardId !== card.id) continue;
    if(isExtra(it)){ if(it.active === false) continue; const d = it.date || (it.start + '-' + pad(it.day || 1)); if(d >= P.a && d <= b) L.push({ it, d, v: myAmt(it) }); }
    else if(it.active !== false) for(const o of fixDates(it, P.a, b)) if(fixHits(it, o.d)) L.push({ it, d: o.d, v: o.v });
  }
  const what = `${cf ? ' in ' + esc(cf[2]) : ''}${card ? ' con ' + esc(card.name) : ''}`;
  if(!L.length) return aiSay(`🧾 ${Cap(P.l)} non hai spese${what}. 👌`);
  const tot = L.reduce((t, x) => t + x.v, 0), byCat = {};
  L.forEach(x => { const k = x.it.cat || 'altro'; byCat[k] = (byCat[k] || 0) + x.v; });
  const cats = Object.entries(byCat).sort((x, y) => y[1] - x[1]).slice(0, 4), top = L.slice().sort((x, y) => y.v - x.v).slice(0, 5);
  aiSay(`<b>🧾 ${Cap(P.l)}${what}</b><div class="big">${eur(tot)}</div><div class="xs mut">${L.length} ${L.length === 1 ? 'spesa' : 'spese'}, fisse ed extra</div>
    ${!cf && cats.length > 1 ? `<div style="margin-top:8px"><div class="xs mut">Per categoria</div>${cats.map(([k, v]) => ln(cat(k)[1] + ' ' + esc(cat(k)[2]), eur(v))).join('')}</div>` : ''}
    <div style="margin-top:8px"><div class="xs mut">Le più grandi</div>${top.map(x => ln(`${esc(x.it.name)} <span class="xs mut">${dmy(x.d)}</span>`, eur(x.v))).join('')}</div>`);
}
function aiSubs(){
  const cur = ym(new Date());
  const L = S.items.filter(it => !isExtra(it) && monthlyAvg(it) > 0 && !(it.start && ymIdx(it.start) > ymIdx(cur))).sort((a, b) => monthlyAvg(b) - monthlyAvg(a));
  if(!L.length) return aiSay('Non hai ancora spese fisse 🙂<div class="xs mut" style="margin-top:6px">Aggiungile con ＋ → «Aggiungi altro»: abbonamenti, bollette, rate…</div>');
  const tot = L.reduce((t, it) => t + monthlyAvg(it), 0);
  aiSay(`<b>🔁 Le tue spese fisse</b><div class="xs mut">Abbonamenti, bollette, rate… quanto pesano al mese</div>
    ${L.slice(0, 10).map(it => ln(`${cat(it.cat)[1]} ${esc(it.name)} <span class="xs mut">${eur(num(it.amount))}${freqShort(it)}${it.day && it.freq !== 'una' ? ' · il ' + it.day : ''}</span>`, eur(monthlyAvg(it)))).join('')}
    ${L.length > 10 ? `<div class="xs mut">+ altre ${L.length - 10}</div>` : ''}
    <div class="ln" style="margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><span>In media al mese</span><b>${eur(tot)}</b></div>${ln("All'anno", eur(tot * 12))}`);
}
function aiIncome(){
  const M = ym(new Date()), L = incList(M);
  if(!L.length) return aiSay(`Questo mese non ho entrate segnate 🤔<div class="xs mut" style="margin-top:6px">Lo stipendio lo imposti con ✏️ su «Entrate e uscite»; le entrate fisse e i soldi ricevuti con ＋ → «Aggiungi altro».</div>`);
  const A = L.filter(x => x.ok), W = L.filter(x => !x.ok), sum = a => a.reduce((t, x) => t + x.v, 0), row = x => ln(`${x.e} ${esc(x.name)} <span class="xs mut">${x.d ? dmy(x.d) : ''}</span>`, '+' + eur(x.v), 'color:var(--a1)');
  aiSay(`<b>💶 Le entrate di ${mLabel(M).toLowerCase()}</b>${ln('In tutto', eur(sum(L)), 'color:var(--a1)')}
    ${A.length ? `<div class="xs mut" style="margin-top:8px">✅ Già arrivate · ${eur(sum(A))}</div>${A.map(row).join('')}` : ''}
    ${W.length ? `<div class="xs mut" style="margin-top:8px">⏳ In arrivo · ${eur(sum(W))}</div>${W.map(row).join('')}` : ''}`);
}
function aiLast(){
  const L = S.items.filter(it => isExtra(it) && it.active !== false).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || createdAt(b) - createdAt(a)).slice(0, 5);
  if(!L.length) return aiSay('Non hai ancora segnato spese 🙂 Tocca ＋ → «Spesa veloce».');
  aiSay(`<b>🕒 Le ultime spese</b>${L.map(it => ln(`${cat(it.cat)[1]} ${esc(it.name)} <span class="xs mut">${it.date ? dmy(it.date) : ''}</span>`, eur(myAmt(it)))).join('')}`);
}
function aiBig(s){
  const P = aiPeriod(s || ''), T = todayStr(), b = P.b > T ? T : P.b;
  const L = S.items.filter(it => isExtra(it) && it.active !== false && (it.date || '') >= P.a && (it.date || '') <= b).sort((x, y) => myAmt(y) - myAmt(x)).slice(0, 3);
  if(!L.length) return aiSay(`🧾 ${Cap(P.l)} non hai spese extra.`);
  aiSay(`<b>🏆 Le spese più grandi di ${P.l}</b>${L.map((it, i) => ln(`${['🥇', '🥈', '🥉'][i]} ${esc(it.name)} <span class="xs mut">${dmy(it.date)}</span>`, eur(myAmt(it)))).join('')}`);
}
function aiHelp(){
  aiSay(`<b>Ecco cosa puoi chiedermi</b> 👇<div class="sm" style="margin-top:6px;line-height:1.7">
    💰 <i>Quanti soldi ho?</i> · <i>Quanto ho su Hype?</i><br>
    🧾 <i>Quanto ho speso questo mese?</i> · <i>…oggi / questa settimana / in benzina</i><br>
    🤔 <i>Posso comprare le cuffie da 89?</i> · <i>Venerdì posso spendere 30?</i><br>
    🔁 <i>Quanto pago di abbonamenti?</i><br>
    💶 <i>Quando arriva lo stipendio?</i> · <i>Quanto mi entra questo mese?</i><br>
    🕒 <i>Ultime spese</i> · <i>Spesa più grande del mese</i><br>
    🎯 <i>Come va l'obiettivo?</i> · 🚦 <i>Come sto andando?</i></div>`);
}
function aiPlan(target){
  if(!(target > 0)) return aiSay('Dimmi una cifra, tipo <b>500</b> 🙂');
  const H = habits(), cuts = [];
  const rate = { cibo: .35, shopping: .4, gaming: .5, altro: .25, spesa: .1, streaming: .5, app: .3, casa: .1, auto: .1, palestra: 0, telefono: 0, rate: 0, assicurazioni: 0 };
  for(const x of H.list){
    const v = Math.round(x.avg * (rate[x.c] ?? .2)); if(v < 5) continue;
    const n = x.ticket > 0 ? Math.max(1, Math.round(v / x.ticket)) : 0;
    cuts.push({ e: cat(x.c)[1], t: `${esc(cat(x.c)[2])}: ${n && x.cnt >= 2 ? `${n} ${n === 1 ? 'volta' : 'volte'} in meno al mese` : 'spendi un po\' meno'}`, v });
  }
  for(const it of S.items.filter(it => !isExtra(it) && it.active !== false && ['streaming','app','gaming'].includes(it.cat) && monthlyAvg(it) > 0 && ymIdx(it.start) <= ymIdx(ym(new Date()))))
    cuts.push({ e: '⏸️', t: `Metti in pausa ${esc(it.name)}`, v: Math.round(monthlyAvg(it) * 100) / 100 });
  cuts.sort((a,b) => b.v - a.v);
  const tot = cuts.reduce((s,c) => s + c.v, 0);
  if(!tot) return aiSay(`Per farti un piano su misura mi servono un po' di spese segnate 📝<div style="margin-top:6px">Segna gli acquisti per una o due settimane con ＋ → Spesa veloce (con la categoria giusta) e ti dico dove tagliare.</div><div style="margin-top:6px">Intanto, per ${eur(target)}: prova a spostare subito i soldi in "Ho messo da parte" il giorno dello stipendio, così non li vedi. 😉</div>`);
  const months = Math.ceil(target / tot), mx = cuts[0].v;
  aiSay(`<b>🎯 Piano per ${eur(target)}</b><div class="xs mut">${H.learning ? 'Basato sulle spese di questo mese' : `Basato sulle tue medie degli ultimi ${H.months} ${H.months === 1 ? 'mese' : 'mesi'}`} · palestra, benzina e rate non le tocco</div>
    ${cuts.slice(0, 6).map(c => `<div style="margin-top:9px"><div class="ln" style="margin:0"><span>${c.e} ${c.t}</span><b style="color:var(--a1)">−${eur(c.v)}</b></div><div class="bar" style="height:5px;margin-top:5px"><i style="width:${c.v / mx * 100}%"></i></div></div>`).join('')}
    <div class="ln" style="margin-top:12px;padding-top:9px;border-top:1px solid var(--line)"><span>Risparmi al mese</span><b style="color:var(--a1)">${eur(tot)}</b></div>
    <div style="margin-top:6px">${months <= 1 ? `Così arrivi a ${eur(target)} <b>già in un mese</b>! 🔥` : `Così arrivi a ${eur(target)} in circa <b>${months} mesi</b>.`}</div>
    <div class="xs mut" style="margin-top:6px">Per mettere in pausa un abbonamento: Riepilogo → "🔍 Perché?" e togli la spunta.</div>`);
}
function aiStatus(){
  const B = budgetInfo(), m = mood(B), H = habits(), G = goalInfo(), cur = ym(new Date()), t = new Date();
  const dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), dom = t.getDate(), L = [];
  L.push(m === 'bad' ? `🚨 <b>Stai spendendo troppo:</b> sei sotto di ${eur(-B.base)} ${B.untilTxt}.` : m === 'warn' ? `⚠️ <b>Budget stretto:</b> ${eur(Math.max(0, B.perDay))} al giorno ${B.untilTxt}.` : `✅ <b>Va bene così:</b> hai ${eur(B.perDay)} al giorno ${B.untilTxt}.`);
  if(!H.learning) for(const x of H.list){
    const now = x.now.sum, proj = now / dom * dim;
    if(now > x.avg * 1.2 && now - x.avg > 15) L.push(`🔴 ${cat(x.c)[1]} <b>${esc(cat(x.c)[2])}</b>: già ${eur(now)}, di solito ${eur(x.avg)} in tutto il mese (+${Math.round((now / x.avg - 1) * 100)}%).`);
    else if(dom >= 5 && proj > x.avg * 1.3 && proj - x.avg > 20) L.push(`🟡 ${cat(x.c)[1]} <b>${esc(cat(x.c)[2])}</b>: a questo ritmo arrivi a ${eur(proj)} (di solito ${eur(x.avg)}).`);
  }
  for(const x of G.list) if(x.left > 0 && x.perMonth > 0) L.push(x.thisMonth >= x.perMonth ? `${x.g.emoji || '🎯'} <b>${esc(x.g.name)}</b>: quota del mese fatta (${eur(x.thisMonth)}). Grande!` : `${x.g.emoji || '🎯'} <b>${esc(x.g.name)}</b>: questo mese hai messo da parte ${eur(x.thisMonth)} su ${eur(x.perMonth)}.`);
  const big = extrasOf(cur).filter(it => num(it.amount) >= BIG);
  if(big.length) L.push(`🛍️ Acquisti grossi del mese: ${big.map(it => `${esc(it.name)} (${eur(num(it.amount))})`).join(', ')}.`);
  if(H.learning) L.push('<span class="xs mut">📚 Sto ancora imparando: dal mese prossimo confronto le spese con le tue medie e ti avviso se esageri in qualcosa.</span>');
  else if(L.length === 1 && m === 'ok') L.push('👏 Nessuna categoria sopra la media. Continua così!');
  aiSay(`<b>🚦 Come stai andando</b>${L.map(l => `<div style="margin-top:8px">${l}</div>`).join('')}`);
}
function aiHabits(only){
  const H = habits(), B = budgetInfo();
  const list = only ? H.list.filter(x => x.c === only) : H.list;
  if(!list.length) return aiSay(only ? `Non ho ancora spese in ${cat(only)[1]} ${esc(cat(only)[2])} 🤷<div style="margin-top:6px">Quando le segni con questa categoria, imparo quante volte lo fai e quanto spendi di solito.</div>`
    : 'Non ho ancora abbastanza spese per capire le tue abitudini 📚<div style="margin-top:6px">Segna gli acquisti con ＋ → Spesa veloce e in qualche settimana te le dico.</div>');
  const free = Math.max(0, B.base);
  const rows = list.slice(0, only ? 1 : 6).map(x => {
    const left = Math.max(0, Math.round(x.cnt - x.now.n)), maxN = x.ticket > 0 ? Math.floor(free / x.ticket) : 0, okN = x.ticket > 0 ? Math.floor(free * .4 / x.ticket) : 0;
    return `<div style="margin-top:11px"><div class="ln" style="margin:0"><b>${cat(x.c)[1]} ${esc(cat(x.c)[2])}</b><b>${eur(x.avg)}<span class="xs mut">/mese</span></b></div>
      <div class="xs mut" style="margin-top:3px">${H.learning ? 'Questo mese finora' : 'Di solito'}: ${cntTxt(x.cnt)} al mese, ~${eur(x.ticket)} a volta</div>
      ${H.learning ? '' : `<div class="bar" style="height:6px;margin-top:6px"><i style="width:${Math.min(100, x.now.sum / Math.max(1, x.avg) * 100)}%;${x.now.sum > x.avg ? 'background:var(--red)' : ''}"></i></div><div class="xs mut" style="margin-top:4px">Questo mese: ${x.now.n} ${x.now.n === 1 ? 'volta' : 'volte'}, ${eur(x.now.sum)}${left ? ` · te ne restano ~${left}` : x.now.sum > x.avg ? ' · sopra la media' : ''}</div>`}
      ${only ? `<div style="margin-top:9px">Con i soldi liberi ${B.untilTxt} (${eur(free)}) potresti farlo al massimo <b>${maxN}</b> ${maxN === 1 ? 'volta' : 'volte'}. ${maxN ? `Il mio consiglio: non più di <b>${Math.max(okN, maxN ? 1 : 0)}</b>, così ti resta qualcosa per il resto.` : 'Per ora meglio di no. 😬'}</div>` : ''}</div>`;
  }).join('');
  const bigTxt = !only && H.big.length ? `<div class="xs mut" style="margin-top:12px">🛍️ Acquisti grossi (sopra ${BIG} €, non contano come abitudini): ${H.big.map(it => esc(it.name)).join(', ')}</div>` : '';
  aiSay(`<b>🔍 ${only ? 'Quante volte' : 'Le tue abitudini'}</b><div class="xs mut">${H.learning ? 'Ho solo i dati di questo mese: più spese segni, più divento preciso.' : `Media degli ultimi ${H.months} ${H.months === 1 ? 'mese' : 'mesi'}`}</div>${rows}${bigTxt}`);
}
function aiNews(){
  const cur = ym(new Date()), L = [];
  const ending = S.items.filter(it => !isExtra(it) && it.active !== false && endOf(it) && ymIdx(endOf(it)) >= ymIdx(cur) && ymIdx(endOf(it)) <= ymIdx(cur) + 12).sort((a,b) => ymIdx(endOf(a)) - ymIdx(endOf(b)));
  for(const it of ending) L.push(`🎉 A <b>${mLabel(endOf(it)).toLowerCase()}</b> ${it.freq === 'rata' ? 'paghi l\'ultima rata di' : 'finisce'} <b>${esc(it.name)}</b>: da ${mLabel(addM(endOf(it), 1)).toLowerCase()} hai <b>${eur(monthlyAvg(it))}</b> in più al mese.`);
  if(ending.length > 1) L.push(`💚 In tutto, entro un anno ti liberi di <b>${eur(ending.reduce((s,it) => s + monthlyAvg(it), 0))}</b> al mese.`);
  const G = goalInfo();
  for(const x of G.list) if(x.saved > 0 && x.left > 0) L.push(`${x.g.emoji || '🎯'} Sei già al <b>${Math.round(x.pct)}%</b> di «${esc(x.g.name)}» (${eur(x.saved)}).`);
  const prev = addM(cur, -1), a = extraIn(cur), b = extraIn(prev);
  if(b > 0 && a < b) L.push(`👍 In spese extra finora sei a ${eur(a)}: ${eur(b - a)} in meno di tutto ${MESI[ymParse(prev).m - 1].toLowerCase()}.`);
  if(!L.length) L.push('Per ora nessuna rata in scadenza nei prossimi 12 mesi. Appena una sta per finire te lo dico! 🔭');
  aiSay(`<b>📅 Buone notizie in arrivo</b>${L.map(l => `<div style="margin-top:8px">${l}</div>`).join('')}`);
}
function aiUpcoming(){
  const U = upcomingCharges(7);
  if(!U.length) return aiSay('🔔 Nei prossimi 7 giorni non si rinnova niente. 😌<div class="xs mut" style="margin-top:6px">Vedo solo le spese fisse con il giorno dell\'addebito impostato.</div>');
  aiSay(`<b>🔔 Nei prossimi 7 giorni</b>${U.map(u => `<div class="ln" style="margin-top:8px"><span>${cat(u.it.cat)[1]} ${esc(u.it.name)} <span class="xs mut">· ${u.i < 0 ? 'da pagare dal ' + u.d.getDate() : u.i === 0 ? 'oggi' : u.i === 1 ? 'domani' : WD[u.d.getDay()] + ' ' + u.d.getDate()}</span></span><b>${eur(u.v)}</b></div>`).join('')}
    <div class="ln" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--line)"><span>Totale</span><b>${eur(U.reduce((s,u) => s + u.v, 0))}</b></div>`);
}
function aiGoal(){
  const G = goalInfo(), cur = ym(new Date());
  if(!G.list.length) return aiSay('🎯 Non hai ancora obiettivi.<div style="margin-top:6px">Vai in <b>Obiettivi</b> e creane uno (es. macchina, viaggio, fondo emergenze): poi ti dico quanto mettere da parte ogni mese.</div>');
  const canSpend = incomeIn(cur) - fixedIn(cur) - extraIn(cur) - G.perMonth;
  aiSay(`<b>🎯 I tuoi obiettivi</b>${G.list.map(x => `<div style="margin-top:10px"><div class="ln" style="margin:0"><b>${x.g.emoji || '🎯'} ${esc(x.g.name)}</b><b>${Math.round(x.pct)}%</b></div><div class="bar" style="height:7px;margin:6px 0 4px"><i style="width:${x.pct}%"></i></div><div class="xs mut">${eur(x.saved)} su ${eur(num(x.g.target))} · ${eur(x.perMonth)} al mese · ${paceTxt(x).replace(/^\S+\s/, '')}</div></div>`).join('')}
    <div class="ln" style="margin-top:12px;padding-top:9px;border-top:1px solid var(--line)"><span>Da mettere da parte al mese${G.list.length > 1 ? ', in tutto' : ''}</span><b style="color:var(--a1)">${eur(G.perMonth)}</b></div>
    <div style="margin-top:6px">${noSal() ? 'Non hai entrate fisse, quindi niente quota obbligatoria: ogni volta che ricevi dei soldi (regali, lavoretti…) mettine da parte un po’ con «💰 Metti da parte».' : canSpend >= 0 ? `Così questo mese puoi spendere ancora <b>${eur(canSpend)}</b> per sfizi. Oltre, rallenti ${G.list.length > 1 ? 'gli obiettivi' : 'l\'obiettivo'}.` : `Questo mese sei già oltre di <b>${eur(-canSpend)}</b>: per stare in pari evita spese non necessarie.`}</div>`);
}
function aiReport(M){
  const cur = ym(new Date()); M = M || cur;
  const partial = M === cur, G = goalInfo(), H = habits();
  const inc = incomeIn(M), out = fixedIn(M) + extraIn(M), rest = inc - out, saved = depIn(M), quota = G.perMonth;
  let s = 6; const plus = [], minus = [];
  if(noSal()){ if(inc > 0 && rest >= 0){ s += 1; plus.push(`Hai speso meno di quanto ti è entrato: avanzano ${eur(rest)}`); } }
  else if(rest < 0){ s -= 2; minus.push(`Hai speso più di quanto è entrato (−${eur(-rest)})`); }
  else if(rest >= quota){ s += 1; plus.push(`Dopo le spese avanzano ${eur(rest)}: c'è spazio anche per gli obiettivi`); }
  else minus.push(`Avanzano ${eur(rest)}, meno della quota per gli obiettivi (${eur(quota)})`);
  if(quota > 0 && G.left > 0){
    if(saved >= quota){ s += 2; plus.push(`Quota obiettivi centrata: ${eur(saved)} 🎯`); }
    else if(saved >= quota / 2){ s += 1; plus.push(`Messi da parte ${eur(saved)}, più di metà quota`); }
    else if(saved > 0) minus.push(`Messi da parte solo ${eur(saved)} su ${eur(quota)}`);
    else { if(!partial) s -= 1; minus.push(partial ? 'Non hai ancora messo da parte niente questo mese' : 'Niente messo da parte per gli obiettivi'); }
  }
  const ex = extrasOf(M).filter(it => num(it.amount) < BIG).reduce((s,it) => s + myAmt(it), 0);
  if(!H.learning && H.avgExtra > 0 && M === cur){
    if(ex < H.avgExtra * .9){ s += 1; plus.push(`Spese extra sotto la tua media (${eur(ex)} contro ${eur(H.avgExtra)})`); }
    else if(ex > H.avgExtra * 1.3){ s -= 1; minus.push(`Spese extra sopra la media (+${Math.round((ex / H.avgExtra - 1) * 100)}%)`); }
  }
  const big = extrasOf(M).filter(it => num(it.amount) >= (inc > 0 ? inc * .25 : BIG));
  if(big.length) minus.push(`Acquisto grosso: ${big.map(it => `${esc(it.name)} (${eur(num(it.amount))})`).join(', ')}`);
  s = Math.max(1, Math.min(10, s));
  const e = s >= 9 ? '🏆' : s >= 7 ? '😎' : s >= 5 ? '🙂' : s >= 3 ? '😬' : '🆘';
  const col = s >= 7 ? 'var(--a1)' : s >= 5 ? 'var(--warn)' : 'var(--red)', C = 276.46;
  const comment = s >= 9 ? 'Mese da campione!' : s >= 7 ? 'Bel mese, gestito bene.' : s >= 5 ? 'Sufficiente, ma si può fare meglio.' : s >= 3 ? 'Mese un po\' pesante.' : 'Mese da dimenticare: si riparte!';
  aiSay(`<b>📝 Pagella di ${mLabel(M).toLowerCase()}</b>${partial ? '<div class="xs mut">Provvisoria: il mese non è ancora finito</div>' : ''}
    <div class="rep"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="rbg"/><circle cx="50" cy="50" r="44" class="rfg" style="stroke:${col};stroke-dashoffset:${C * (1 - s / 10)}" transform="rotate(-90 50 50)"/></svg><div class="rnum"><span data-cntn="${s}">${s}</span><small>/10</small></div></div>
    <div style="text-align:center;font-weight:800">${e} ${comment}</div>
    ${plus.map(p => `<div style="margin-top:7px">✅ ${p}</div>`).join('')}${minus.map(p => `<div style="margin-top:7px">🔻 ${p}</div>`).join('')}`, 900)
    .then(() => { if(s >= 8 && $('#ai-log')) burst(90, ['🏆','✨','💚']); });
  aiChips([['report', partial ? '📝 Pagella del mese scorso' : '📝 Pagella di questo mese', partial ? addM(cur, -1) : cur], ...AI_CHIPS.filter(c => c[0] !== 'report')]);
}
function weekInfo(){
  const t = new Date(); t.setHours(0,0,0,0); const dow = (t.getDay() + 6) % 7;
  const days = Array.from({ length: 7 }, (_, i) => dStr(new Date(t.getFullYear(), t.getMonth(), t.getDate() - dow + i)));
  return { days, elapsed: dow + 1, key: days[0] };
}
function challenges(){
  const W = weekInfo(), ex = S.items.filter(it => isExtra(it) && it.active !== false && W.days.includes(it.date));
  const spent = d => ex.filter(it => it.date === d).reduce((s,it) => s + myAmt(it), 0);
  const noCat = (id, c, e, name) => { const bad = ex.some(it => it.cat === c); return { id, e, name, k: bad ? 0 : W.elapsed, n: 7, st: bad ? 'fail' : W.elapsed === 7 ? 'done' : 'go' }; };
  const under = W.days.slice(0, W.elapsed).filter(d => spent(d) < 10).length;
  const dep = (S.deposits || []).some(d => W.days.includes(d.date));
  return { W, list: [
    noCat('nofood', 'cibo', '🍕', 'Settimana senza cibo fuori'),
    { id: 'under10', e: '🪙', name: '5 giorni sotto i 10 € di spese', k: Math.min(5, under), n: 5, st: under >= 5 ? 'done' : under + (7 - W.elapsed) < 5 ? 'fail' : 'go' },
    noCat('nogame', 'gaming', '🎮', 'Zero acquisti gaming'),
    { id: 'save', e: '💰', name: 'Metti da parte qualcosa', k: dep ? 1 : 0, n: 1, st: dep ? 'done' : 'go' },
  ] };
}
function aiChall(){
  const { W, list } = challenges(); S.aiWins = S.aiWins || {};
  const fresh = list.filter(c => c.st === 'done' && !S.aiWins[W.key + ':' + c.id]);
  fresh.forEach(c => S.aiWins[W.key + ':' + c.id] = 1); if(fresh.length) save();
  const wins = Object.keys(S.aiWins).length;
  aiSay(`<b>🏁 Sfide della settimana</b><div class="xs mut">Si azzerano ogni lunedì · sfide vinte in tutto: <b style="color:var(--a1)">${wins}</b> 🏆</div>
    ${list.map(c => `<div class="chal ${c.st}"><div class="ln" style="margin:0"><b>${c.e} ${c.name}</b><span class="xs" style="font-weight:800;color:${c.st === 'done' ? 'var(--a1)' : c.st === 'fail' ? 'var(--red)' : 'var(--mut)'}">${c.st === 'done' ? '🏆 Vinta!' : c.st === 'fail' ? 'Persa' : `${c.k}/${c.n}`}</span></div><div class="bar" style="height:6px;margin-top:7px"><i style="width:${c.k / c.n * 100}%;${c.st === 'fail' ? 'background:var(--red)' : ''}"></i></div></div>`).join('')}
    <div class="xs mut" style="margin-top:8px">Le controllo io dalle spese che segni: tu pensa solo a vincerle. 😎</div>`)
    .then(() => { if(fresh.length && $('#ai-log')) burst(100, ['🏆','🔥','✨']); });
}

