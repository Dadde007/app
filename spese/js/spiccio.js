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
function upcomingCharges(n, show){   // show: per «In arrivo» (le spese in contanti da pagare ci sono sempre, anche se il giorno è lontano)
  const t = new Date(); t.setHours(0,0,0,0); const out = [];
  // spese "con la spunta" dei giorni scorsi non ancora spuntate: restano da pagare
  const from = S.autoFrom || todayStr(), yd = dStr(new Date(t.getTime() - DAY));
  // e le automatiche a cui hai risposto «No» (non sono scese): restano da pagare con la scritta «Dovevi pagarla…»
  if(from <= yd) for(const it of S.items){ if(isExtra(it) || it.active === false) continue; for(const o of fixDates(it, from, yd)){ const k = it.id + '|' + o.d; if((S.duePaid && S.duePaid[k]) || dueSkip(it, o.d) || !(it.manual || autoNo(k))) continue; const d = new Date(o.d + 'T00:00:00'); out.push({ it, d, i: Math.round((d - t) / DAY), v: o.v, over: true }); } }
  for(let i = 0; i <= n; i++){
    const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + i), M = ym(d);
    for(const it of S.items){
      if(isExtra(it) || it.active === false) continue;  // anche le settimanali, con la stessa regola del saldo
      if(fixDay(it, M) !== dStr(d)) continue;
      const k = it.id + '|' + dStr(d), no = i === 0 && !it.manual && autoNo(k);
      if(dueSkip(it, dStr(d))) continue;   // «Non la pago, toglila»
      if(i === 0 && !it.manual && dueTime(dStr(d), autoAt(it)) && !no) continue;  // automatica: già scalata oggi all'orario scelto (se hai detto «No» resta)
      const v = chargeIn(it, M); if(v && !(i === 0 && dueDone(it, d))) out.push({ it, d, i, v, over: no });
    }
  }
  // spese con «Addebito più avanti»: la banca le scala in un giorno futuro (quel giorno escono dal conto)
  const T = todayStr(), end = dStr(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
  // in contanti («Pago più avanti») restano finché non tocchi ✓, anche dopo il giorno scelto
  for(const it of S.items){
    if(!isExtra(it) || !it.payDate || it.active === false || !accKeyOf(it)) continue;
    const pd = payD(it), w = waitPay(it);
    if(w ? pd > end && !show : pd <= T || pd > end) continue;
    const d = new Date(pd + 'T00:00:00'); out.push({ it, d, i: Math.round((d - t) / DAY), v: num(it.amount), late: true, wait: w });
  }
  out.sort((a, b) => a.d - b.d || (b.over ? 1 : 0) - (a.over ? 1 : 0));   // nello stesso giorno prima quelle che dovevi già pagare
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
  const late = it => fromC && it.payDate && payD(it) > today;   // «Addebito più avanti»: la banca la scala in un giorno futuro
  const todays = S.items.filter(it => isExtra(it) && it.active !== false && it.date === today && myAmt(it) < BIG && !(it.noAcc && fromC));
  // anche i soldi ridati oggi a qualcuno contano come spesa di oggi (finché non li ridai restano messi da parte, vedi debt più sotto)
  let spentToday = todays.filter(it => !late(it) && inToday(it)).reduce((s,it) => s + myAmt(it), 0);
  if(ns && !MN) return { base: 0, days: 30, untilTxt: '', how: 'vuoto', up: 0, spentToday, perDay: 0, left: 0 };
  let base, days, untilTxt, how, up = 0, zeroTxt;   // zeroTxt: cosa succede se spendi tutta la quota ogni giorno
  if(useConto){
    days = Math.max(1, Math.round((pay - t) / DAY));
    up = upcomingCharges(days - 1).filter(u => u.wait || u.i >= 1 || !fixHits(u.it, dStr(u.d))).reduce((s,u) => s + u.v, 0);  // metto da parte anche quelle di oggi non ancora scalate
    base = est - up; how = 'conto'; untilTxt = `fino al${incType() === 'pag' ? 'la paghetta' : 'lo stipendio'} ${delD(pay)}`;
    zeroTxt = `il giorno dell${incType() === 'pag' ? 'a paghetta' : 'o stipendio'} (${dLabel(pay)}) arrivi a 0 € sul conto, senza andare in negativo`;
  } else if(useSoldi){
    // niente stipendio: i soldi che hai, tolte le fisse dei prossimi 30 giorni, divisi per 30 giorni
    days = 30;
    up = upcomingCharges(29).filter(u => u.wait || u.i >= 1 || !fixHits(u.it, dStr(u.d))).reduce((s,u) => s + u.v, 0);
    base = est - up; how = 'soldi'; untilTxt = 'per farli durare un mese'; zeroTxt = 'tra 30 giorni arrivi a 0 €, senza andare in negativo';
  } else {
    const last = new Date(t.getFullYear(), t.getMonth() + 1, 0);
    days = last.getDate() - t.getDate() + 1;
    base = incomeIn(cur) - fixedIn(cur) - extraIn(cur) - goalInfo().perMonth; how = 'mese'; untilTxt = `fino ${alD(last)}`; zeroTxt = `a fine mese (${dLabel(last)}) hai usato tutto quello che ti entra, senza andare in negativo`;
  }
  // una spesa di oggi con «Addebito più avanti» (entro il periodo del calcolo) conta su oggi come le altre: è già tra le fisse in arrivo, qui la sposto sulla quota di oggi
  if(how !== 'mese'){ const end = dStr(new Date(t.getFullYear(), t.getMonth(), t.getDate() + days - 1)); spentToday += todays.filter(it => late(it) && accKeyOf(it) && payD(it) <= end).reduce((s,it) => s + myAmt(it), 0); }
  // una spesa fissa che hai aggiunto oggi e che si paga oggi (es. un abbonamento appena fatto): appena è pagata (spunta o automatica) conta come spesa di oggi.
  // Le fisse che c'erano già restano come prima: sono già tolte dalla quota di tutti i giorni, così il giorno dell'addebito non ti «mangiano» la quota.
  spentToday += S.items.filter(it => !isExtra(it) && it.active !== false && accKeyOf(it) && dStr(new Date(createdAt(it))) === today && fixDay(it, cur) === today && fixHits(it, today))
    .reduce((s,it) => { const v = chargeIn(it, cur); return s + (v && v < BIG ? v : 0); }, 0);
  const debt = debtTot(); base -= debt;   // i soldi da ridare a qualcuno non sono soldi tuoi
  const perDay = (base + spentToday) / days;   // la quota di oggi, prima di quello che hai già speso oggi
  return { base, days, untilTxt, how, up, spentToday, perDay, left: perDay - spentToday, debt, zeroTxt };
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
    <div class="grow"><div class="xs mut">🤖 Spiccio · ${txt}</div><b style="font-size:17px">${B.left < 0 ? `Oggi hai sforato di <span style="color:var(--red)">${eur(-B.left)}</span>` : `Oggi puoi spendere <span style="color:var(--a1)">${eur(B.left)}</span>`}</b><div class="xs mut" style="line-height:1.4;margin-top:2px">${B.base < 0 ? `Sei sotto di ${eur(-B.base)} ${B.untilTxt}: per qualche giorno spendi solo l'indispensabile.` : `Hai <b style="color:var(--txt)">${eur(B.perDay)} al giorno</b>: se li spendi tutti ogni giorno, ${B.zeroTxt}.${B.spentToday ? ` Oggi ne hai già spesi ${eur(B.spentToday)}.` : ''}`}</div></div>
    <span class="mut" style="font-size:24px">›</span></button>`;
}
// un pagamento che dovevi fare e non risulta pagato: «Dovevi pagarla oggi / ieri / l'altro ieri / il 9 dicembre»
const lateWhen = (i, d, short) => i === 0 ? 'oggi' : i === -1 ? 'ieri' : i === -2 ? "l'altro ieri" : `il ${d.getDate()} ${short ? MESI[d.getMonth()].slice(0, 3).toLowerCase() : MESI[d.getMonth()].toLowerCase()}`;
const lateTxt = (i, d) => `<span class="pill off" style="display:inline-block;white-space:nowrap">⚠️ Dovevi pagarla ${lateWhen(i, d, 1)}</span>`;
const whenTxt = (i, d) => i < 0 ? lateTxt(i, d) : i === 0 ? '<span class="pill soon">oggi</span>' : i === 1 ? '<span class="pill soon">domani</span>' : `tra ${i} giorni · ${WD[d.getDay()]} ${d.getDate()}`;
// «In arrivo»: i prossimi 7 giorni, 14, oppure da oggi a fine mese (lo scegli dalla tendina nel titolo, resta salvato)
const upEnd = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth() + 1, 0); };   // ultimo giorno del mese in cui sei
const upDM = () => `${upEnd().getDate()} ${MESI[upEnd().getMonth()].toLowerCase()}`;
const upDays = () => UI.upDays === 'm' ? upEnd().getDate() - new Date().getDate() : UI.upDays === 14 ? 14 : 7;
const upChip = () => UI.upDays === 'm' ? `Fino al ${upDM()}` : `Prossimi ${upDays()} giorni`;
const upTxt = () => UI.upDays === 'm' ? `da oggi al ${upDM()}` : `nei prossimi ${upDays()} giorni`;
const UP_CHEV = '<svg class="up-car" width="11" height="11" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.6l3 3 3-3" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function upcomingCard(){
  const n = upDays(), cur = UI.upDays === 'm' ? 'm' : n, lim = cur === 7 ? 4 : 8, U = upcomingCharges(n, true), I = upcomingIn(n), SP = salUpcoming(n), SU = salUndoList();
  const head = `<div class="row between" style="align-items:flex-start;gap:10px"><div class="up-tl"><b class="up-t"><span class="bell acc-e">🔔</span>In arrivo</b><button class="up-dd" data-act="up-dd" aria-expanded="false">${upChip()}${UP_CHEV}</button></div>`;
  const menu = `<div class="up-menu" hidden style="margin:12px 0 2px"><div class="xs mut" style="margin-bottom:6px">Cosa vuoi vedere?</div><div class="seg up-seg">${[[7, 'Prossimi 7 giorni'], [14, 'Prossimi 14 giorni'], ['m', `Fino a fine ${MESI[upEnd().getMonth()].toLowerCase()}`]].map(([d, l]) => `<button class="${d === cur ? 'on' : ''}" data-act="up-days" data-id="${d}">${l}</button>`).join('')}</div></div>`;
  if(!U.length && !I.length && !SP && !SU.length) return S.items.some(it => !isExtra(it) && it.active !== false) || (S.recur || []).length || S.payDay ? `<div class="card" id="t-up">${head}</div>${menu}<div class="sm mut" style="margin-top:8px">${Cap(upTxt())} non devi pagare niente e non ti arriva niente.</div></div>` : '';
  clearTimeout(window.SU_T); if(SU.length) window.SU_T = setTimeout(() => { if(!document.querySelector('#modal')){ ANIM = ''; render(); } }, Math.min(...SU.map(x => x.until)) - Date.now() + 1000);   // finiti i 20 minuti la riga sparisce
  const tot = U.reduce((s,u) => s + u.v, 0), inTot = I.filter(u => u.r.type === 'in').reduce((s, u) => s + u.v, 0) + (SP ? SP.v : 0);
  return `<div class="card" id="t-up">${head}<div class="row" style="gap:7px;flex:none;align-items:flex-start"><div style="text-align:right"><b>${eur(tot)}</b><div class="xs mut">da pagare</div>${inTot ? `<div class="xs" style="color:var(--a1);font-weight:600;white-space:nowrap">+${eur(inTot)} in entrata</div>` : ''}</div><span style="margin-top:2px">${ib('up7')}</span></div></div>${menu}
    ${(c => U.filter(u => u.wait || c++ < lim))(0).map(u => `<div class="item uprow" style="padding:9px 0"><button class="upmain" ${u.over ? `data-act="due-menu" data-id="${u.it.id}" data-d="${dStr(u.d)}"` : u.wait ? `data-act="wait-menu" data-id="${u.it.id}"` : `data-edit="${u.it.id}"`}><div class="ico" style="width:36px;height:36px;font-size:18px;border-radius:11px">${cat(u.it.cat)[1]}</div><div class="grow"><b class="sm">${esc(u.it.name)}</b><div class="xs mut" style="margin-top:2px">${u.over ? `${lateTxt(u.i, u.d)}<div style="margin-top:3px">pagata? tocca ✓ · se no toccala</div>` : u.wait ? `${whenTxt(u.i, u.d)} · 💵 spesa del ${dMon(u.it.date)}, in contanti<div style="margin-top:3px">pagata? tocca ✓ · se non la paghi toccala</div>` : whenTxt(u.i, u.d)}${u.over || u.wait ? '' : u.late ? ` · 🗓️ spesa del ${dMon(u.it.date)}, ${accKeyOf(u.it) === 'cash' ? 'la paghi quel giorno in contanti' : 'la banca la scala quel giorno'}` : u.it.manual ? (u.i <= 0 ? ' · pagato? tocca ✓' : ' · con la spunta') : u.i === 0 ? ` · ⚡ alle ore ${autoAt(u.it)} la tolgo dal conto da sola` : ` · ⚡ automatica (scende alle ore ${autoAt(u.it)})`}<div class="uppay" style="margin-top:3px">${payTag(u.it)}</div></div></div><div class="price sm">${eur(u.v)}</div></button>${u.wait ? `<button class="tick duetick" data-act="wait-menu" data-id="${u.it.id}" aria-label="L'ho pagata"></button>` : u.i <= 0 ? `<button class="tick duetick" data-act="due-paid" data-id="${u.it.id}" data-d="${dStr(u.d)}" aria-label="L'ho già pagato"></button>` : ''}</div>`).join('')}
    ${(k => k > 0 ? `<button class="xs mut" data-act="info" data-k="up7" style="margin-top:4px;text-decoration:underline">+ altre ${k}: vedi tutte</button>` : '')(U.filter(u => !u.wait).length - lim)}
    ${I.slice(0, lim).map(u => `<div class="item uprow" style="padding:9px 0"><button class="upmain" data-act="${u.r.type === 'in' ? 'ri-edit' : 'mv-edit'}" data-id="${u.r.id}"><div class="ico" style="width:36px;height:36px;font-size:18px;border-radius:11px">${u.r.type === 'in' ? '📥' : '🔁'}</div><div class="grow"><b class="sm">${esc(u.r.type === 'in' ? u.r.name : recurName(u.r).slice(2))}</b><div class="xs mut" style="margin-top:2px">${u.i < 0 ? `<span class="pill off">dal ${u.d.getDate()}</span>` : whenTxt(u.i, u.d)}${u.r.manual ? (u.i <= 0 ? ` · ${u.r.type === 'in' ? 'arrivati' : 'fatto'}? tocca ✓` : ' · con la spunta') : u.i === 0 ? ` · ⚡ alle ore 11:00 ${u.r.type === 'in' ? 'li aggiungo al conto' : 'li sposto'} da solo` : ` · ⚡ automatico (alle ore 11:00)`}</div></div><div class="price sm" style="color:${u.r.type === 'in' ? 'var(--a1)' : 'var(--txt)'}">${u.r.type === 'in' ? '+' : ''}${eur(u.v)}</div></button>${u.i <= 0 ? `<button class="tick duetick" data-act="due-paid" data-id="${u.r.id}" data-d="${dStr(u.d)}" aria-label="Fatto"></button>` : ''}</div>`).join('')}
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
// ordine dei pulsanti dal basso (vicino al ＋) verso l'alto: si cambia tenendo premuto un pulsante o in ⚙️
const DIAL_DEF = ['quick', 'split', 'debt', 'scan', 'new', 'privacy', 'calc', 'ai'];
const dialOrd = () => { const o = (UI.dialOrder || []).filter(k => DIAL_DEF.includes(k)); return o.filter((k, i) => o.indexOf(k) === i).concat(DIAL_DEF.filter(k => !o.includes(k))); };
function drawDial(){
  const M = {
    quick: ['quick-new', 'Spesa veloce', '<i class="pri">🛍️</i>'],
    split: ['split-new', 'Spesa di gruppo', '<i>👥</i>'],
    debt: ['debt-new', 'Devo dei soldi', '<i>🫴</i>'],
    scan: ['scan', 'Scansiona scontrino', '<i>📷</i>'],
    new: ['new', 'Aggiungi altro', '<i>📥</i>'],
    privacy: ['privacy', S.privacy ? 'Mostra gli importi' : 'Nascondi gli importi', `<i>${S.privacy ? '👁️' : '🙈'}</i>`],
    calc: ['calc', 'Calcolatrice', '<i>🧮</i>'],
    ai: ['ai', 'Chiedi a Spiccio', '<i class="orb-i"><div class="orb sm"><div class="eyes"><i></i><i></i></div></div></i>']
  };
  const items = dialOrd().filter(k => k === 'quick' || UI.dial[k]).map(k => [...M[k], k]);   // «Spesa veloce» c'è sempre
  const html = items.map(([a, l, ic, k], i) => `<button data-act="${a}" data-dk="${k}" style="--i:${i}"><span>${l}</span>${ic}</button>`).reverse().join('');
  if(!$('#dial')) document.body.insertAdjacentHTML('beforeend', `<div class="dial" id="dial"><div class="dial-bg" data-act="dial"></div><div class="dial-items" id="dial-items"></div><button class="fab" data-act="dial" aria-label="Menu">＋</button></div>`);
  const box = $('#dial-items'); if(box.dataset.sig !== html){ box.innerHTML = html; box.dataset.sig = html; }
}
const closeDial = () => { const d = $('#dial'); if(d) d.classList.remove('open'); syncLock(); };
/* ✋ menu ＋: tieni premuto un pulsante e trascinalo più su o più giù */
(function(){
  let tm = 0, sx = 0, sy = 0, cur = null, nat = 0, on = false, mouse = false;
  const box = () => document.getElementById('dial-items');
  function down(t, x, y){
    if(on) return;
    const b = t.closest && t.closest('#dial.open #dial-items button[data-dk]'); if(!b) return;
    cur = b; sx = x; sy = y; clearTimeout(tm); tm = setTimeout(start, 430);
  }
  function start(){
    tm = 0; const bx = box(); if(!cur || !cur.isConnected || !bx || bx.querySelectorAll('button[data-dk]').length < 2) return;
    on = true; nat = cur.offsetTop; cur.classList.add('ddrag'); document.body.classList.add('cdragging');
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  }
  function flip(el, fn){
    const y0 = el.getBoundingClientRect().top; fn(); const d = y0 - el.getBoundingClientRect().top; if(!d) return;
    el.classList.remove('dflip'); el.style.transform = `translateY(${d}px)`; void el.offsetWidth; el.classList.add('dflip'); el.style.transform = '';
  }
  function move(x, y, e){
    if(on){
      if(e && e.cancelable) e.preventDefault();
      const bx = box(), max = bx.scrollHeight - cur.offsetHeight, top = Math.max(0, Math.min(max, nat + y - sy)), mid = top + cur.offsetHeight / 2;
      const pv = cur.previousElementSibling, nx = cur.nextElementSibling;
      if(pv && mid < pv.offsetTop + pv.offsetHeight / 2) flip(pv, () => pv.before(cur));
      else if(nx && mid > nx.offsetTop + nx.offsetHeight / 2) flip(nx, () => nx.after(cur));
      cur.style.setProperty('--dy', (top - cur.offsetTop) + 'px');
      return;
    }
    if(tm && (Math.abs(x - sx) > 9 || Math.abs(y - sy) > 9)){ clearTimeout(tm); tm = 0; }
  }
  function up(){
    clearTimeout(tm); tm = 0; if(!on) return;
    on = false; const el = cur; el.classList.remove('ddrag'); el.style.removeProperty('--dy'); document.body.classList.remove('cdragging');
    const vis = [...box().querySelectorAll('button[data-dk]')].map(b => b.dataset.dk).reverse();   // dal basso verso l'alto
    let k = 0; UI.dialOrder = dialOrd().map(t => vis.includes(t) ? vis[k++] : t);   // i pulsanti spenti restano al loro posto
    saveUI(); drawDial();
    CDRAG.eat = true; setTimeout(() => { CDRAG.eat = false; }, 450);   // lasciare il dito non apre il pulsante
    if(!UI.dialTip){ UI.dialTip = 1; saveUI(); toast('✋ Fatto! Ricordo questo ordine. Per tornare com\'era: ⚙️ → Schermate e menu', 3200); }
  }
  document.addEventListener('touchstart', e => { mouse = false; if(e.touches.length === 1) down(e.target, e.touches[0].clientX, e.touches[0].clientY); else { clearTimeout(tm); tm = 0; } }, { passive: true });
  document.addEventListener('touchmove', e => { if(on || tm) move(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
  document.addEventListener('touchend', up); document.addEventListener('touchcancel', up);
  document.addEventListener('mousedown', e => { if(e.button === 0 && !('ontouchstart' in window && !mouse)){ mouse = true; down(e.target, e.clientX, e.clientY); } });
  document.addEventListener('mousemove', e => { if(mouse && (on || tm)) move(e.clientX, e.clientY, e); });
  document.addEventListener('mouseup', () => { if(mouse){ mouse = false; up(); } });
  document.addEventListener('contextmenu', e => { if((on || tm) && e.target.closest && e.target.closest('#dial-items')) e.preventDefault(); });
})();

/* ---- chat ---- */
let AI = { wait: null, q: Promise.resolve(), last: null }, CHAT = null;
/* ---- cronologia della chat: resta solo sul telefono, una per ogni conto (non va nel backup) ---- */
const CHAT_MAX = 150, CHAT_CHARS = 400000;
const chatKey = id => 'resto_chat_' + (id || PROF.cur);
function chatLoad(){ try{ const c = JSON.parse(localStorage.getItem(chatKey()) || 'null'); if(c && Array.isArray(c.m)) return c; }catch(e){} return { v: 1, m: [], c: null }; }
function chatSave(){
  if(!CHAT || RESTORING) return;
  CHAT.m = CHAT.m.slice(-CHAT_MAX);
  let j = JSON.stringify(CHAT);
  while(j.length > CHAT_CHARS && CHAT.m.length > 20){ CHAT.m = CHAT.m.slice(10); j = JSON.stringify(CHAT); }
  for(let i = 0; i < 4; i++){ try{ localStorage.setItem(chatKey(), j); return; }catch(e){ if(CHAT.m.length < 4) return; CHAT.m = CHAT.m.slice(Math.ceil(CHAT.m.length / 2)); j = JSON.stringify(CHAT); } }   // memoria piena: tengo i messaggi più recenti
}
function chatPush(r, h){ if(!CHAT || S.privacy) return; CHAT.m.push({ r, h, t: Date.now() }); chatSave(); }   // con gli importi nascosti non salvo niente
function chatDel(id){ try{ localStorage.removeItem(chatKey(id)); }catch(e){} if(!id || id === PROF.cur) CHAT = null; }
function chatDay(ts){
  const d = new Date(ts), t = new Date(); d.setHours(0, 0, 0, 0); t.setHours(0, 0, 0, 0);
  const n = Math.round((t - d) / DAY);
  return n === 0 ? 'Oggi' : n === 1 ? 'Ieri' : Cap(`${WDL[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}`) + (d.getFullYear() !== t.getFullYear() ? ' ' + d.getFullYear() : '');
}
// l'ultima domanda (serve per «e venerdì?», «e 50?»…): la salvo insieme alla chat
function aiCtx(c){ AI.last = c || null; if(CHAT) CHAT.c = c ? { k: c.k, v: c.v || 0, name: c.name || '', s: c.s || '', d: c.DT && c.DT.n > 0 ? dStr(c.DT.d) : '' } : null; }
function chatCtx(c){
  if(!c || !c.k) return null;
  let DT = null;
  if(c.d){ const d = new Date(c.d + 'T00:00:00'), t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.round((d - t) / DAY); if(n > 0) DT = { d, n, lbl: dayLbl(d, n), rest: '' }; }
  return { k: c.k, v: c.v || 0, name: c.name || '', s: c.s || '', DT };
}
function aiClearAsk(){
  const n = chatLoad().m.length;
  if(!n){ toast('🧹 La chat è già vuota'); return; }
  askConfirm({ e: '🧹', t: 'Pulire la chat?', s: `Cancello ${n === 1 ? 'il messaggio' : `tutti i ${n} messaggi`} con Spiccio e si ricomincia da capo. Non si torna indietro.`, yesTxt: 'Sì, pulisci', noTxt: 'No, lasciala',
    yes: () => { chatDel(PROF.cur); openAI(); toast('🧹 Chat pulita'); }, no: () => openAI() });
}
const AI_CHIPS = [['today','💸 Quanto posso spendere oggi?'],['pro','🧠 Chiedi a un\'IA più forte'],['money','💰 Quanti soldi ho?'],['spent','🧾 Quanto ho già speso questo mese?'],['month','📆 Quanto spendo in tutto il mese?'],['afford','🤔 Posso permettermelo?'],['when','⏳ Quando posso permettermelo?'],['save','🎯 Voglio risparmiare…'],['status','🚦 Come sto andando?'],['habits','🍕 Le mie abitudini'],['chall','🏁 Sfide della settimana'],['report','📝 Pagella del mese'],['news','📅 Buone notizie'],['upcoming','🔔 Scadenze vicine'],['goal','🎯 I miei obiettivi'],['fuel','⛽ Benzina e guida'],['subs','🔁 I miei abbonamenti'],['income','💶 Le mie entrate'],['help','❓ Cosa posso chiederti']];
/* ---- 🧠 «Chiedi a un'IA più forte»: un messaggio con la domanda e il riassunto dei soldi, da mandare alla tua IA ---- */
// niente internet da qui: il messaggio lo copi o lo mandi tu all'app che vuoi
function proCtx(){
  const t = new Date(), cur = ym(t), out = [];
  const e = v => (Math.round(v * 100) / 100).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const dd = d => `${WDL[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}`;
  const sec = (title, f) => { try{ const r = f(); if(r && r.length) out.push('', title, ...[].concat(r)); }catch(err){} };
  out.push(`Oggi è ${dd(t)} ${t.getFullYear()}, ore ${pad(t.getHours())}:${pad(t.getMinutes())}. Importi in euro.`);
  sec('SOLDI CHE HO ADESSO (stima dell\'app):', () => {
    const C = contoInfo(), K = cashInfo(), L = [];
    if(C) L.push(['banca', C.est]); for(const a of accList()) L.push([a.name, accInfo(a).est]); if(K) L.push(['contanti', K.est]);
    if(!L.length) return ['- Non li ho segnati nell\'app.'];
    const r = L.map(([n, v]) => `- ${n}: ${e(v)}`); r.push(`- In tutto: ${e(L.reduce((s, x) => s + x[1], 0))}`);
    const d = debtTot(); if(d > 0) r.push(`- Soldi che devo ridare a qualcuno: ${e(d)}`);
    return r;
  });
  sec('ENTRATE:', () => {
    const r = [];
    if(num(S.income)){ const p = nextPayDate(); r.push(`- ${payName()}: circa ${e(num(S.income))} al mese${num(S.bonus) ? ` (+ bonus ${e(num(S.bonus))})` : ''}${S.payDay ? `, arriva il giorno ${S.payDay}${p ? ` (il prossimo: ${dd(p)})` : ''}` : ''}`); }
    for(const x of (S.recur || []).filter(x => x.type === 'in')) r.push(`- ${x.name}: ${e(num(x.amount))} ogni mese, il giorno ${x.day}`);
    if(!r.length) r.push('- Nessuna entrata fissa (solo soldi ogni tanto).');
    return r;
  });
  sec('OGGI, SECONDO L\'APP:', () => { const B = budgetInfo(); if(B.how === 'vuoto') return null; return [`- Posso spendere ${e(Math.max(0, B.left))} oggi (${e(Math.max(0, B.perDay))} al giorno ${B.untilTxt}). Il calcolo tiene già conto delle spese fisse che scendono prima${B.how === 'conto' ? ' dello stipendio' : ''}${goalInfo().perMonth ? '' : ''}.`]; });
  sec(`QUESTO MESE (${mLabel(cur)}):`, () => { const M = monthSplit(cur); return [`- Spese del mese in tutto: ${e(M.tot)} (fisse ${e(fixedIn(cur))}, acquisti extra ${e(extraIn(cur))})`, `- Già pagate: ${e(M.tPaid)} · ancora da pagare: ${e(M.tNow + M.tLater)}`, `- Entrate previste nel mese: ${e(incomeIn(cur))}`]; });
  sec('SPESE CHE SCENDONO NEI PROSSIMI 30 GIORNI:', () => { const U = upcomingCharges(30); if(!U.length) return ['- Nessuna.']; const r = U.slice(0, 20).map(u => `- ${dd(u.d)}: ${u.it.name} ${e(u.v)}`); if(U.length > 20) r.push(`- …e altre ${U.length - 20}`); return r; });
  sec('SPESE FISSE E ABBONAMENTI:', () => { const F = Object.fromEntries(FREQ), L = S.items.filter(it => !isExtra(it) && it.active !== false && it.freq !== 'una' && (it.freq !== 'rata' || rataInfo(it).left > 0)); return L.slice(0, 30).map(it => `- ${it.name}: ${e(num(it.amount))} (${String(F[it.freq] || it.freq).toLowerCase()}${it.day ? `, giorno ${it.day}` : ''})`); });
  sec('RATE IN CORSO:', () => S.items.filter(it => it.freq === 'rata' && it.active !== false && rataInfo(it).left > 0).map(it => { const R = rataInfo(it); return `- ${it.name}: ${e(num(it.amount))} al mese, mancano ${R.left} rate, restano da pagare ${e(R.residuo)}`; }));
  sec('LE MIE ABITUDINI (media al mese, spese extra):', () => { const H = habits(); if(!H.list.length) return null; const r = H.list.slice(0, 8).map(x => `- ${catShort(cat(x.c))}: ${e(x.avg)} al mese (questo mese finora ${e(x.now.sum)})`); if(H.learning) r.push('- (l\'app usa da poco: stima su questo mese)'); for(const b of H.big.slice(0, 5)) r.push(`- Acquisto grosso: ${b.name} ${e(myAmt(b))} (${String(b.date || b.start).slice(0, 10)})`); return r; });
  sec('ULTIMI ACQUISTI:', () => S.items.filter(it => isExtra(it) && it.active !== false && it.date).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 10).map(it => `- ${it.date}: ${it.name} ${e(myAmt(it))}`));
  sec('OBIETTIVI DI RISPARMIO:', () => goalInfo().list.map(x => `- ${x.g.name}: obiettivo ${e(num(x.g.target))} entro ${mLabel(x.g.deadline || cur).toLowerCase()}, messi da parte ${e(x.saved)}, mancano ${e(x.left)}, servono ${e(x.perMonth)} al mese`));
  return out.join('\n');
}
function proText(q){
  return `Sei il mio consulente finanziario personale. Sii severo, preciso e onesto, come un notaio che controlla tutto: niente complimenti, solo i fatti.
Usa SOLO i numeri qui sotto, presi dalla mia app delle spese (Resto). Non inventarne altri; se ti manca un dato importante, dimmelo invece di indovinare.

Rispondi in italiano semplice, in questo ordine:
1. Verdetto chiaro: SÌ, NO oppure ASPETTA (e fino a quando).
2. I conti passo passo: quanto mi resta dopo, quante spese scendono prima dello stipendio, quanto mi resta al giorno.
3. Cosa cambia per i miei obiettivi di risparmio.
4. Un consiglio pratico (alternativa più economica, momento migliore, quanto mettere da parte).

===== LA MIA SITUAZIONE =====
${proCtx()}

===== LA MIA DOMANDA =====
${q}`;
}
function proCopy(txt){
  const old = () => { const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length); try{ document.execCommand('copy'); }catch(e){} ta.remove(); };
  try{ if(navigator.clipboard && window.isSecureContext){ navigator.clipboard.writeText(txt).catch(old); return; } }catch(e){}
  old();
}
const PRO_APPS = { chatgpt: ['ChatGPT', 'https://chatgpt.com/', '?q='], claude: ['Claude', 'https://claude.ai/new', '?q='], gemini: ['Gemini', 'https://gemini.google.com/app', ''] };
function proGo(a, k, txt){
  proCopy(txt);
  if(a === 'pro-copy') return toast('📋 Messaggio copiato: incollalo nella tua IA');
  if(a === 'pro-share'){ if(navigator.share) navigator.share({ text: txt }).catch(() => {}); else toast('📋 Messaggio copiato: incollalo nella tua IA'); return; }
  const p = PRO_APPS[k]; if(!p) return;
  let u = p[2] ? p[1] + p[2] + encodeURIComponent(txt) : p[1]; if(u.length > 7500) u = p[1];   // messaggio troppo lungo per il link: lo incolli tu
  toast(`📋 Copiato. Apro ${p[0]}: se il messaggio non c'è, tieni premuto e «Incolla»`, 3500);
  window.open(u, '_blank');
}
function aiPro(q){
  const txt = proText(q);
  aiSay(`<b>🧠 Ecco il messaggio per la tua IA</b><div class="xs mut" style="margin-top:4px">Dentro ci sono la tua domanda e il riassunto dei tuoi soldi di oggi. Puoi anche modificarlo prima di mandarlo.</div>
    <textarea class="pro-txt" spellcheck="false" style="width:100%;height:150px;margin-top:10px;font-size:12px;line-height:1.4;border-radius:12px;padding:10px;background:var(--card2);color:var(--txt);border:1px solid var(--line);resize:vertical">${esc(txt)}</textarea>
    ${navigator.share ? '<button class="btn pri sm full" style="margin-top:10px" data-act="pro-share">📤 Manda all\'app (ChatGPT, Claude, Gemini…)</button>' : ''}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><button class="btn sm" data-act="pro-send" data-k="chatgpt">ChatGPT</button><button class="btn sm" data-act="pro-send" data-k="claude">Claude</button><button class="btn sm" data-act="pro-send" data-k="gemini">Gemini</button><button class="btn sm" data-act="pro-copy">📋 Copia</button></div>
    <div class="xs mut" style="margin-top:8px;line-height:1.45">Ogni tasto copia anche il messaggio: se l'app si apre vuota, tieni premuto nella casella e scegli «Incolla». Dentro ci sono i tuoi numeri: mandalo solo alla tua IA. Per una situazione aggiornata, rifai la domanda da qui.</div>`, 700);
}
const AI_PH = 'Scrivi una domanda… (es. venerdì posso spendere 30?)';
function aiScroll(){ const l = $('#ai-log'); if(l) setTimeout(() => l.scrollTo({ top: l.scrollHeight, behavior: 'smooth' }), 30); }
function aiUser(text){ const l = $('#ai-log'); if(!l) return; l.insertAdjacentHTML('beforeend', `<div class="msg me">${esc(text)}</div>`); aiScroll(); chatPush('me', esc(text)); }
function aiSay(html, ms, nosave){
  AI.q = AI.q.then(() => new Promise(res => {
    const l = $('#ai-log'); if(!l) return res();
    const ty = document.createElement('div'); ty.className = 'msg bot typing'; ty.innerHTML = '<i></i><i></i><i></i>';
    l.appendChild(ty); const o = $('#ai-orb'); if(o) o.classList.add('think'); aiScroll();
    setTimeout(() => {
      const o2 = $('#ai-orb'); if(o2) o2.classList.remove('think');
      if(!ty.isConnected) return res();
      const b = document.createElement('div'); b.className = 'msg bot'; b.innerHTML = html; ty.replaceWith(b); if(!nosave) chatPush('bot', html); typeof sfx === 'function' && sfx('msg');
      b.querySelectorAll('[data-cnt]').forEach(el => { const to = Number(el.dataset.cnt) || 0, t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 3); el.textContent = eur(to * e); if(k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      b.querySelectorAll('[data-cntn]').forEach(el => { const to = Number(el.dataset.cntn) || 0, t0 = performance.now(); const st = t => { const k = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if(k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); });
      aiScroll(); res();
    }, ms || Math.min(1300, 450 + html.replace(/<[^>]+>/g, '').length * 4));
  }));
  return AI.q;
}
// 📋 tutti i comandi rapidi, divisi per argomento (si apre col tasto ☰ accanto alla casella)
// [chiave, testo] = come le domande rapide · [null, testo, domanda] = mando la domanda come se l'avessi scritta
const AI_MENU = [
  ['💸 Oggi', [['today','💸 Quanto posso spendere oggi?'],['status','🚦 Come sto andando?'],[null,'📅 Che giorno è oggi?','che giorno è']]],
  ['🧾 Quanto ho speso', [[null,'🧾 Quanto ho speso oggi?','quanto ho speso oggi'],[null,'🧾 Quanto ho speso ieri?','quanto ho speso ieri'],[null,'🧾 Quanto ho speso l\'altro ieri?','quanto ho speso l\'altro ieri'],['sday','📅 Un giorno preciso…'],['srange','🗓️ Un periodo (dal… al…)'],['spent','🧾 Quanto ho già speso questo mese?'],[null,'🕒 Le ultime spese','ultime spese'],[null,'🏆 La spesa più grande del mese','spesa più grande del mese']]],
  ['📆 Il mese', [['month','📆 Quanto spendo in tutto il mese?'],['upcoming','🔔 Scadenze vicine'],['subs','🔁 I miei abbonamenti'],['news','📅 Buone notizie'],['report','📝 Pagella del mese']]],
  ['💰 I miei soldi', [['money','💰 Quanti soldi ho?'],['income','💶 Le mie entrate'],[null,'💶 Quando arriva lo stipendio?','quando arriva lo stipendio']]],
  ['🤔 Comprare', [['afford','🤔 Posso permettermelo?'],['when','⏳ Quando posso permettermelo?']]],
  ['🎯 Risparmiare', [['save','🎯 Voglio risparmiare…'],['goal','🎯 I miei obiettivi'],['chall','🏁 Sfide della settimana']]],
  ['🍕 Abitudini', [['habits','🍕 Le mie abitudini'],['fuel','⛽ Benzina e guida']]],
  ['🤝 Prestiti', [['owed','🤝 Chi mi deve dei soldi?'],['debts','💸 A chi devo dei soldi?']]],
  ['🧠 Altro', [['pro','🧠 Chiedi a un\'IA più forte'],['help','❓ Cosa posso chiederti']]]
];
function aiMenuHtml(){
  return `<div class="ai-menu-h"><b>📋 Tutti i comandi rapidi</b><span class="xs mut">Tocca una domanda e la mando io</span></div>` + AI_MENU.map(([t, L]) => `<div class="ai-menu-g"><div class="xs mut">${t}</div>${L.map(([k, l, q]) => `<button ${k ? `data-ai="${k}"` : `data-aq="${esc(q)}"`}>${l}</button>`).join('')}</div>`).join('')
    + `<div class="xs mut" style="padding:4px 2px 2px;line-height:1.45">💬 Puoi anche scrivere con parole tue, es. <i>«quanto ho speso lunedì?»</i>, <i>«e il 3?»</i>, <i>«il 9 novembre 2026»</i>, <i>«dal 15 ottobre al 15 novembre»</i>, <i>«a novembre in benzina»</i>.</div>`;
}
function aiMenu(open){
  const m = $('#ai-menu'), b = $('#ai-menu-btn'); if(!m) return;
  if(open === undefined) open = m.hidden;
  if(open && !m.innerHTML) m.innerHTML = aiMenuHtml();
  m.hidden = !open; if(open) m.scrollTop = 0;
  if(b){ b.classList.toggle('on', open); b.setAttribute('aria-expanded', open ? 'true' : 'false'); }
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
      <button class="ai-clr" data-act="ai-clear" aria-label="Pulisci la chat">🧹</button><button class="xbtn" data-act="ai-close" aria-label="Chiudi">✕</button></div>
    <div class="ai-log" id="ai-log"></div>
    <div class="ai-foot"><div class="ai-menu" id="ai-menu" hidden></div><div class="ai-chips" id="ai-chips"></div>
      <form class="ai-in" id="ai-form"><button type="button" class="ai-menu-btn" id="ai-menu-btn" data-act="ai-menu" aria-label="Tutti i comandi rapidi" aria-expanded="false">☰</button><input id="ai-text" placeholder="${AI_PH}" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="Invia">↑</button></form></div>`);
  $('#modal .modal').classList.add('chat');
  AI = { wait: null, q: Promise.resolve(), last: null };
  $('#ai-form').addEventListener('submit', e => { e.preventDefault(); const i = $('#ai-text'), v = i.value.trim(); if(!v) return; i.value = ''; i.blur(); aiMenu(false); aiUser(v); aiText(v); });
  // la cronologia: i messaggi di prima, divisi per giorno
  CHAT = chatLoad();
  const log = $('#ai-log'), old = S.privacy ? [] : CHAT.m, today = new Date().toDateString();
  let html = '', day = '';
  for(const x of old){ const k = new Date(x.t).toDateString(); if(k !== day){ html += `<div class="ai-day">${chatDay(x.t)}</div>`; day = k; } html += `<div class="msg ${x.r === 'me' ? 'me' : 'bot'} old">${x.h}</div>`; }
  if(day !== today) html += '<div class="ai-day">Oggi</div>';
  log.innerHTML = html; log.scrollTop = log.scrollHeight; requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
  AI.last = old.length ? chatCtx(CHAT.c) : null;
  if(S.privacy && CHAT.m.length) aiSay('🙈 Gli importi sono nascosti, quindi nascondo anche la cronologia della chat e non salvo i nuovi messaggi. Quando mostri di nuovo gli importi la ritrovi.', 450, true);
  if(day !== today) aiHello(old.length > 0);
  aiChips();
}
// il saluto: la prima volta (o dopo aver pulito la chat) mi presento; gli altri giorni «rieccoci» e il budget di oggi
function aiHello(back){
  const h = new Date().getHours(), td = new Date();
  aiSay(`${h < 12 ? 'Buongiorno' : h < 18 ? 'Ciao' : 'Buonasera'} ${esc(curProf().name)}! 👋 ${back ? 'Rieccoci.' : 'Sono <b>Spiccio</b>: guardo le spese che segni e ti aiuto a gestire i soldi.'}${isBday() ? '<div style="margin-top:6px">🎂 <b>Tanti auguri!</b> Oggi è il tuo compleanno 🥳</div>' : ''}${typeof isNewYearDay === 'function' && isNewYearDay() ? `<div style="margin-top:6px">🎆 <b>Buon ${td.getFullYear()}!</b> Che sia un anno pieno di soddisfazioni (e di risparmi 😉)</div>` : ''}<div class="xs mut" style="margin-top:4px">📅 Oggi è ${WDL[td.getDay()]} ${td.getDate()} ${MESI[td.getMonth()].toLowerCase()}.${back ? '' : ' Puoi chiedermi anche per i prossimi giorni, tipo <i>«venerdì posso spendere 30?»</i>. La chat resta salvata sul telefono: per ricominciare da capo tocca 🧹 in alto.'}</div>`, 550);
  aiToday();
}
function aiRun(k, v, n){
  aiCtx(null);
  switch(k){
    case 'today': return aiToday();
    case 'when': if(v){ aiCtx({ k: 'when', v: num(v), name: n || '' }); return aiWhen(num(v), n || ''); } return aiAsk('when', 'Cosa vuoi comprare e quanto costa? 👇<div class="xs mut" style="margin-top:4px">Es. <i>macbook 900</i> oppure solo <b>900</b>. Ti dico in quanti mesi o settimane ce la fai.</div>', 'Es. macbook 900');
    case 'afford': if(v){ aiCtx({ k: 'afford', v: num(v), name: n || '' }); return aiAfford(num(v), n || ''); } return aiAsk('afford', 'Dimmi quanto costa 👇<div class="xs mut" style="margin-top:4px">Es. <b>120</b> oppure <i>cuffie 89</i></div>', 'Quanto costa? Es. 120');
    case 'save':
      if(v){ aiCtx({ k: 'plan', v: num(v) }); return aiPlan(num(v)); }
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
    case 'sday': return aiPickAsk('sday');
    case 'srange': return aiPickAsk('srange');
    case 'money': aiCtx({ k: 'money' }); return aiMoney('');
    case 'spent': aiCtx({ k: 'spent', s: ' questo mese ' }); return aiSpent('');
    case 'month': aiCtx({ k: 'month' }); return aiMonth();
    case 'subs': return aiSubs();
    case 'income': return aiIncome();
    case 'help': return aiHelp();
    case 'pro': return aiAsk('pro', '<b>🧠 Chiedi a un\'IA più forte</b><div style="margin-top:4px">Scrivimi la domanda qui sotto 👇 Io preparo un messaggio con la domanda e il riassunto dei tuoi soldi di oggi (conti, stipendio, spese fisse, rate, abitudini, obiettivi). Poi lo mandi alla tua IA: ChatGPT, Claude o Gemini.</div><div class="xs mut" style="margin-top:6px">Es. <i>sabato voglio comprare delle scarpe da 120 €, mi conviene?</i></div>', 'Es. sabato scarpe da 120 €, mi conviene?');
  }
}
const aiNum = x => x.includes(',') ? parseFloat(x.replace(/\./g, '').replace(',', '.')) : /^\d{1,3}(\.\d{3})+$/.test(x) ? parseFloat(x.replace(/\./g, '')) : parseFloat(x);
// scrittura veloce da chat («nn», «xké», «qnt», «1k») e cifre in lettere («mille euro», «da duecento»)
const AI_NUMW = { venti: 20, trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90, cento: 100, centocinquanta: 150, duecento: 200, trecento: 300, quattrocento: 400, cinquecento: 500, seicento: 600, settecento: 700, ottocento: 800, novecento: 900, mille: 1000, millecinquecento: 1500, duemila: 2000, tremila: 3000, quattromila: 4000, cinquemila: 5000, diecimila: 10000, ventimila: 20000 };
const AI_NUMW_RX = Object.keys(AI_NUMW).sort((a, b) => b.length - a.length).join('|');
function aiNorm(t){
  const B = '(?<![a-zàèéìòù])', E = '(?![a-zàèéìòù])';
  let s = ' ' + String(t).toLowerCase().replace(/[’`´]/g, "'") + ' ';
  s = s.replace(new RegExp(B + 'nn' + E, 'g'), 'non')
    .replace(new RegExp(B + '(?:xk[eéè]?|xch[eéè]|perch[eè])' + E, 'g'), 'perché')
    .replace(new RegExp(B + 'qnt([oaie])?' + E, 'g'), (m, x) => 'quant' + (x || 'o'))
    .replace(new RegExp(B + 'qndo?' + E, 'g'), 'quando')
    .replace(new RegExp(B + 'cmq' + E, 'g'), 'comunque')
    .replace(new RegExp(B + 'x(?= (?:la|il|lo|le|i|gli|un|una|me|te|oggi|domani|stasera|sabato|domenica) )', 'g'), 'per');
  s = s.replace(new RegExp('(\\d+(?:[.,]\\d+)?) ?k' + E, 'g'), (m, x) => String(Math.round(aiNum(x) * 1000)));
  s = s.replace(new RegExp(B + '(' + AI_NUMW_RX + ')(?= ?(?:€|euro|eur' + E + '))', 'g'), w => String(AI_NUMW[w]))
    .replace(new RegExp('(?<=(?:^| )(?:da|a|di|costa|costano|spendere|spendo|pago|sono|fa|fanno) )(' + AI_NUMW_RX + ')' + E, 'g'), w => String(AI_NUMW[w]));
  return s.replace(/\s+/g, ' ');
}
// il nome della cosa da comprare: «posso comprare le cuffie da 89?» → «cuffie»
const AI_STOP = new Set('posso potrei potro potrò puoi può puo permettermi permettermelo permettermela permettere permetto permette comprare comprarmi comprarlo comprarla comprarle comprarli compro comprerei prendere prendermi prenderlo prenderla prendo prenderei spendere spendo spenderei pagare pago acquistare acquisto acquistarlo averlo averla avere andare andarci uscire fare farmi quando quanto quanta quanti quante tempo mesi mese settimane settimana giorni in tra fra riesco riuscirei riuscirò riusciro faccio farcela ce la le lo li gli il i un uno una a ad da di del della dello dei degli delle al alla allo ai agli alle che costa costano costerebbe mi me ti te per e ed se ma o circa tipo euro eur vorrei voglio devo dovrei ho hai ora adesso subito ok si sì no allora spesa cosa nuovo nuova nuovi nuove mio mia miei mie questo questa quello quella oggi stasera stamattina stanotte è sono ci sto stare bene meglio conviene vale pena invece anche mentre fossero fosse costasse quindi però pero solo'.split(' '));
function aiItem(s){
  const w = String(s).replace(/(?<![a-zàèéìòù])\d+(?:[.,]\d+)*\s*(?:€|euro|eur)?(?![a-zàèéìòù])/g, ' ').replace(/[^a-zàèéìòù0-9' ]+/g, ' ').split(/\s+/)
    .map(x => x.replace(/^(?:l|un|dell|all|dall|nell|sull|quell|quest)'/, '').replace(/'$/, '')).filter(x => x && !AI_STOP.has(x));
  const n = w.join(' ');
  return w.length && w.length <= 4 && n.length >= 2 && n.length <= 30 ? n : '';
}
// quando non capisco: propongo le domande che somigliano di più a quello che hai scritto
function aiSuggest(s){
  const SK = ['quant', 'posso', 'come', 'cosa', 'sono', 'dove', 'perch', 'quest', 'quell', 'della', 'delle', 'vorre', 'volev'];
  const st = [...new Set(String(s).split(/[^a-zàèéìòù]+/).filter(w => w.length >= 4).map(w => w.slice(0, 5)))].filter(w => !SK.includes(w));
  if(!st.length) return [];
  return AI_CHIPS.filter(c => c[0] !== 'help').map(c => ({ c, n: st.filter(w => c[1].toLowerCase().includes(w)).length })).filter(x => x.n).sort((a, b) => b.n - a.n).slice(0, 3).map(x => x.c);
}
const aiMoneyHit = s => /contanti|portafoglio|cash|(?<![a-z])banca/.test(s) || S.cards.some(c => c.name && c.name.length >= 3 && s.includes(c.name.toLowerCase())) || accList().some(a => a.name && String(a.name).length >= 3 && s.includes(String(a.name).toLowerCase()));
// ⏳ quando posso permettermi una cosa: le stesse opzioni degli obiettivi (subito, con lo stipendio, veloce, equilibrato, con calma)
const aiGoalEmo = n => /mac|pc|computer|portatil|laptop|notebook|ipad|tablet/.test(n) ? '💻' : /iphone|telefon|cellular|smartphone|samsung|pixel/.test(n) ? '📱' : /play|ps5|ps4|xbox|switch|console|gioc/.test(n) ? '🎮' : /moto|scooter|vespa/.test(n) ? '🏍️' : /auto|macchin/.test(n) ? '🚗' : /viagg|vol[oi]|vacanz/.test(n) ? '✈️' : /regal/.test(n) ? '🎁' : /casa|affitt/.test(n) ? '🏠' : /anell/.test(n) ? '💍' : /mare|spiaggia/.test(n) ? '🏖️' : '🎯';
function aiWhen(p, name){
  if(!(p > 0)) return aiRun('when');
  const D = planData({ id: '', name: name || 'Acquisto', emoji: '🎯', target: p }), B = budgetInfo();
  const mm = m => m + (m === 1 ? ' mese' : ' mesi'), dl = m => mLabel(addM(D.cur, m - 1)).toLowerCase();
  const pill = t => t ? ` <em class="pill ${t[0]}" style="font-style:normal">${t[1]}</em>` : '';
  const row = (title, t, txt) => `<div style="margin-top:10px"><b>${title}</b>${pill(t)}<div class="xs mut" style="margin-top:2px;line-height:1.45">${txt}</div></div>`;
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  let h = '', easy = false;
  if(D.now && D.now.k === 'now'){ const tg = D.tag(D.now.pd); easy = tg[1] === 'ok' || tg[1] === 'comodo'; h += row('⚡ Subito', tg, `Puoi prenderlo oggi con i soldi che hai. Poi ${D.now.until} ti restano ${eur(D.now.pd)} al giorno.${easy ? ' Non serve aspettare 🙂' : ''}`); }
  else if(D.now){ const nd = Math.max(0, Math.round((D.now.pay - t0) / DAY)); h += row(`💶 Appena arriva ${payWord()}`, D.tag(D.now.pd), `${Cap(dayLbl(D.now.pay, nd))}. Poi, fino a quello dopo, ti restano circa ${eur(D.now.pd)} al giorno.`); }
  else if(D.miss > 0) h += `<div class="xs mut" style="margin-top:8px;line-height:1.45">⚡ Subito no: oggi ti mancherebbero ${eur(D.miss)}.</div>`;
  if(!easy){
    const names = ['🚀 Veloce', '⚖️ Equilibrato', '🐢 Con calma'];
    D.ms.forEach((m, i) => { const q = D.need / m, d = D.day(q); h += row(`${D.noInc ? '📅 In' : names[i] + ' ·'} ${mm(m)}${m <= 3 ? ` (circa ${Math.round(m * 4.33)} settimane)` : ''}`, D.noInc ? null : D.tag(d), `Entro ${dl(m)}: metti da parte ${eur(q)} al mese (${eur(q / 4.33)} a settimana).${D.noInc ? '' : d >= 0 ? ` Per il resto ti restano ${eur(d)} al giorno.` : ` Ogni mese ti mancherebbero ${eur(-d * PLAN_DPM)}.`}`); });
    if(!D.ms.length && !D.noInc){ const mf = D.free > 0 ? Math.ceil(D.need / D.free) : 0; h += `<div style="margin-top:10px;line-height:1.45">${mf ? `😬 È tanto: anche mettendo da parte tutto quello che ti avanza (${eur(D.free)} al mese) ti servirebbero circa <b>${mf > 24 ? Math.round(mf / 12) + ' anni' : mm(mf)}</b>.` : '😬 Con le entrate e le spese fisse di adesso non avanza niente da mettere da parte.'}</div>`; }
    h += planTip(D, D.ms.length ? D.need / (D.ms[1] || D.ms[0]) : 0);
  }
  if(B.how === 'vuoto') h += '<div class="xs mut" style="margin-top:8px;line-height:1.45">💡 Se in <b>Conto</b> scrivi quanti soldi hai, ti dico anche se puoi prenderlo subito.</div>';
  const nm = name ? Cap(name) : '';
  aiSay(`<b>⏳ Quando puoi permettertelo</b><div class="sm mut" style="margin-top:2px">${nm ? esc(nm) + ' · ' : ''}${eur(p)}</div>${h}${easy ? '' : `<button class="btn pri sm full" style="margin-top:12px" data-act="goal-new" data-n="${esc(nm)}" data-e="${aiGoalEmo(name || '')}" data-t="${Math.round(p * 100) / 100}">🎯 Crea l'obiettivo e scegli il ritmo</button><div class="xs mut" style="margin-top:6px;line-height:1.4">Nell'obiettivo tocca «🤖 Quando posso averlo?»: scegli un'opzione e la scadenza la salvo io.</div>`}`);
}
function aiText(t){
  const s0 = aiNorm(t), DT = aiDate(s0), s = DT ? DT.rest : s0;   // tolgo la data, così «il 4» non diventa un prezzo
  const ns = (s.match(/(?<![a-z])\d+(?:[.,]\d+)*/g) || []).map(aiNum).filter(x => x > 0), v = ns.length ? Math.max(...ns) : 0;
  const has = (...w) => w.some(x => s0.includes(x));
  const L = AI.last, item = aiItem(s);
  const go = (k, f, o) => { aiCtx(Object.assign({ k, v, name: item, s: s0, DT }, o)); return f(); };   // mi ricordo la domanda per quella dopo
  const WHEN = () => has('quando posso', 'quando potr', 'quando riesc', 'quando ce la', 'quando me l', 'quando lo posso', 'quando la posso', 'quando allora', 'in quanto tempo', 'quanto tempo', 'quanti mesi', 'quante settimane', 'tra quanto', 'fra quanto', 'entro quando', ' e quando');
  aiCtx(null);
  // 🧠 domanda per l'IA più forte: preparo il messaggio da mandare
  if(AI.wait === 'pro'){ AI.wait = null; aiResetPh(); aiChips(); return aiPro(t); }
  if(AI.wait === 'sday' || AI.wait === 'srange'){
    const w = AI.wait, q0 = s0.trim(), q = ' quanto ho speso ' + (w === 'srange' ? (/^(dal|dall'|da|tra|fra)\b/.test(q0) ? '' : 'dal ') : (/^(il|l'|del|dell')\b/.test(q0) || /^(oggi|ieri|l'altro ieri|\D)/.test(q0) ? '' : 'il ')) + q0 + ' ', P = aiPeriod(q);
    if(P.x && (w === 'sday' || P.r)){ AI.wait = null; aiResetPh(); aiChips(); aiCtx({ k: 'spent', s: q }); return aiSpent(q); }
    if(!has('quanto','posso','cosa','come','perché','quando','ciao','grazie','aiuto')) return aiSay(w === 'sday' ? '🤔 Non ho capito il giorno. Scrivilo così: <i>9 novembre 2026</i> oppure <i>9/11/2026</i>. Oppure usa il calendario qui sopra.' : '🤔 Non ho capito il periodo. Scrivilo così: <i>dal 15 ottobre al 15 novembre</i> oppure <i>dal 15/10 al 15/11</i>. Oppure usa il calendario qui sopra.');
  }
  if(has('chatgpt', 'ia piu forte', 'ia più forte', 'intelligenza artificiale', 'gemini') && !has('?')) return aiRun('pro');
  if(AI.wait && v){ const w = AI.wait; AI.wait = null; aiResetPh(); aiChips(); return w === 'afford' ? (DT && DT.n > 0 ? go('future', () => aiFuture(DT, v)) : go('afford', () => aiAfford(v, item))) : w === 'when' ? go('when', () => aiWhen(v, item)) : go('plan', () => aiPlan(v)); }
  AI.wait = null; aiResetPh(); aiChips();
  if(has('pulisci', 'cancella', 'svuota', 'resetta', 'ricomincia', 'elimina') && has('chat', 'cronologia', 'messaggi', 'conversazione', 'da capo')) return aiSay('🧹 Per ricominciare da capo tocca il tasto 🧹 in alto, oppure qui sotto. Prima ti chiedo conferma.<button class="btn sm full" style="margin-top:10px" data-act="ai-clear">🧹 Pulisci la chat</button>');
  // domande di seguito, che si appoggiano alla risposta di prima: «e venerdì?», «e 50?», «e ieri?», «e in benzina?», «e quando?»
  if(L && (/^ (?:e|ed|invece|mentre|ma|anche|allora|quindi) /.test(s0) || s0.trim().split(' ').length <= 3)){
    if(['afford', 'future', 'when'].includes(L.k) && L.v > 0){
      if(WHEN() && !DT){ const nv = v || L.v, nn = v ? item : item || L.name; return go('when', () => aiWhen(nv, nn), { v: nv, name: nn }); }
      if(DT && DT.n > 0 && !v) return go('future', () => aiFuture(DT, L.v), { v: L.v, name: L.name });
      if(DT && DT.n === 0 && !v) return go('afford', () => aiAfford(L.v, L.name), { v: L.v, name: L.name });
      if(v && !DT && L.k === 'future' && L.DT) return go('future', () => aiFuture(L.DT, v), { DT: L.DT });
      if(v && !DT && L.k === 'when') return go('when', () => aiWhen(v, item));
    }
    if(L.k === 'plan' && v && !DT) return go('plan', () => aiPlan(v));
    if(L.k === 'spent' || L.k === 'big' || L.k === 'month'){
      const PX = aiPeriod(s0).x, cf = aiCatOf(s0), lc = aiCatOf(L.s || '');
      if(PX || (L.k !== 'big' && cf)){
        const lp = aiPeriod(L.s || '').h || '';
        const keep = /^ (?:e|ed|invece|mentre|ma|anche|allora|quindi) /.test(s0) || s0.trim().split(' ').length <= 2;   // «e oggi?» tiene la categoria di prima, «quanto spendo oggi» no
        const q = PX ? s0 + (lc && !cf && keep ? ' ' + lc[0] + ' ' : '') : ' ' + lp + s0;
        return go(L.k === 'big' ? 'big' : 'spent', () => L.k === 'big' ? aiBig(q) : aiSpent(q), { s: q });
      }
    }
    if(L.k === 'money' && !v && aiMoneyHit(s0)) return go('money', () => aiMoney(s0));
  }
  if(has('che giorno','che data','quanti ne abbiamo','che giorno è','che giorno e','in che giorno siamo') && !v) return aiDay(DT);
  if(has('stipendio','paghetta') && has('quando','manca','arriva','che giorno')) return aiPayWhen();
  if(WHEN() && (v || has('compr', 'permett', 'prend', 'acquist', 'averl'))) return v ? go('when', () => aiWhen(v, item)) : aiRun('when');
  const SPENT = has('quanto ho speso','ho speso','già speso','gia speso','speso finora','ho spesso','quanto ho pagato','ho pagato','cosa ho comprato','che ho comprato','quanto ho fatto di spese','spese di oggi','spese di ieri','spese della settimana','spese del mese')
    || (has('spese','speso','spesi','comprato','acquisti') && aiPeriod(s0).x && !v)
    || (!!aiRange(s0) && !has('posso','permett','compr','vorrei','voglio','ce la faccio'));
  if(DT && DT.n > 0 && !SPENT && (v || has('posso','permett','compr','prend','spend','andare','uscire','vorrei','voglio','ce la faccio','riesco','ci sto','mi basta','basteranno','avrò','avro','soldi'))) return go('future', () => aiFuture(DT, v));
  if(has('cosa sai fare','cosa posso chiederti','che domande','aiuto','help','come funzioni')) return aiHelp();
  if(has('più grand','piu grand','più car','piu car','spesa maggiore')) return go('big', () => aiBig(s0));
  if(has('ultime spese','ultima spesa','ultimi acquisti','ultimo acquisto')) return aiLast();
  // «quanto spendo questo mese?» = tutto il mese · «quanto ho già speso?» = dall'1 a oggi
  if(has('spenderò','spendero','devo ancora pagare','devo ancora spendere','ancora da pagare','resta da pagare','restano da pagare','rimane da pagare','rimangono da pagare','in tutto il mese','tutto il mese','totale del mese')
    || (has('quanto spendo') && !aiPeriod(s0).x && !aiCatOf(s0) && !S.cards.some(c => c.name && c.name.length >= 3 && s0.includes(c.name.toLowerCase())))) return go('month', () => aiMonth());
  if(SPENT || has('quanto spendo')) return go('spent', () => aiSpent(s0));
  if(has('abbonament','spese fisse','bollett','pago al mese','pago ogni mese','quanto pago')) return aiSubs();
  if(has('entrate','quanto guadagno','quanto prendo','mi entra','mi entrano','quanto incasso')) return aiIncome();
  if(!v && has('quanti soldi','quanto ho','saldo','soldi ho','soldi che ho','ho sul conto','ho in banca','ho sulla carta','ho in contanti','quanti contanti','mi rimane','mi rimangono','mi restano','soldi rimasti')) return go('money', () => aiMoney(s0));
  if(has('chi sei','come ti chiami')) return aiSay('Sono <b>Spiccio</b> 🤖: guardo le spese che segni e ti aiuto con i soldi. Faccio tutto sul telefono, niente internet. Scrivi <i>«cosa sai fare»</i> per vedere le domande che capisco.');
  if(v && has('posso','permett','compr','prend','costa','spend','vale','conviene')) return go('afford', () => aiAfford(v, item));
  if(has('risparm','mettere da parte','tagliare')) return v ? go('plan', () => aiPlan(v)) : aiRun('save');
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
  if(v) return go('afford', () => aiAfford(v, item));
  if(has('ciao','hey','ehi','salve','bella')){ aiCtx(L); return aiSay('Ciao! 😄 Chiedimi pure, oppure tocca una delle domande qui sotto.'); }
  if(has('grazie','grande',' top ','perfetto')){ aiCtx(L); return aiSay('Figurati! 💚 Sono qui quando vuoi.'); }
  if(has(' ok ',' okay ',' va bene ',' capito ',' bravo ',' ottimo ')){ aiCtx(L); return aiSay('👍 Se ti serve altro, chiedi pure.'); }
  const sug = aiSuggest(s0);
  aiSay(`Non ho capito bene 😅 Sono un assistente semplice: ${sug.length ? 'forse volevi chiedere una di queste 👇' : 'tocca una domanda qui sotto, oppure scrivi tipo <i>"posso comprare le cuffie da 89?"</i>'}`);
  if(sug.length) aiChips([...sug, ['help', '❓ Cosa posso chiederti']]);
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
    : m === 'warn' ? `Il budget è stretto: meglio evitare spese non necessarie ${B.untilTxt}. Se ogni giorno spendi ${eur(B.perDay)}, ${B.zeroTxt}.`
    : `Stai andando bene. Se ogni giorno spendi ${eur(B.perDay)}, ${B.zeroTxt}. Quello che non spendi oggi te lo ritrovi domani. 😉`;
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
function aiAfford(p, name){
  if(!(p > 0)) return aiSay('Mi serve un prezzo, tipo <b>120</b> 🙂');
  const B = budgetInfo(), G = goalInfo(), H = habits();
  if(B.how === 'vuoto') return askSoldi();
  const after = B.base - p, perDayAfter = after / B.days, hourly = incType() === 'stip' ? num(S.income) / 174 : 0;
  let stamp, msg, ok = false;
  if(p <= B.left){ ok = true; stamp = '<span class="stamp ok">✅ SÌ</span>'; msg = 'Rientra già nel budget di oggi. Vai tranquillo!'; }
  else if(after >= 0 && perDayAfter >= 15){ ok = true; stamp = '<span class="stamp ok">✅ SÌ</span>'; msg = `Puoi permettertelo. Dopo ti restano <b>${eur(after)}</b> ${B.untilTxt}, cioè <b>${eur(perDayAfter)}</b> al giorno.`; }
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
  const when = ok ? '' : `<button class="btn sm full" style="margin-top:10px" data-ai="when" data-v="${Math.round(p * 100) / 100}" data-n="${esc(name || '')}">⏳ Quando posso permettermelo?</button>`;
  aiSay(`${stamp}<div class="sm mut">${name ? '🛍️ ' + esc(Cap(name)) : 'Per una spesa di'}</div><div class="big">${eur(p)}</div><div>${msg}</div>${extra}${when}`);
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
// il periodo di cui chiedi: «oggi», «ieri», «l'altro ieri», «lunedì», «sabato scorso», «il 3», «3/12», «5 novembre»,
// «3 giorni fa», «ultimi 7 giorni», «weekend», «settimana scorsa», «a novembre», «mese scorso», «anno scorso»…
// x: true = il periodo l'hai scritto tu · one: true = un giorno solo · h: le parole del periodo (per le domande di seguito)
function aiPeriod(s){
  s = s || '';
  const t = new Date(); t.setHours(0, 0, 0, 0); const T = dStr(t), Y = t.getFullYear(), wd = (t.getDay() + 6) % 7;
  const back = n => dStr(new Date(Y, t.getMonth(), t.getDate() - n));
  const NB = '(?<![a-zàèéìòù])', NA = '(?![a-zàèéìòù])', rx = w => s.match(new RegExp(NB + '(?:' + w + ')' + NA));
  const one = (n, h) => { const d = new Date(Y, t.getMonth(), t.getDate() - n), x = dStr(d);
    const full = `${WDL[d.getDay()]} ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}${d.getFullYear() !== Y ? ' ' + d.getFullYear() : ''}`;
    return { a: x, b: x, one: true, x: true, h, l: n === 0 ? 'oggi' : n === 1 ? 'ieri' : n === 2 ? "l'altro ieri" : full, dl: n <= 2 ? full : '' }; };
  const dayOf = (d, h) => one(Math.round((t - d) / DAY), h);
  const mk = (y, mo, g) => { const last = new Date(y, mo + 1, 0).getDate(); return g >= 1 && g <= last ? new Date(y, mo, g) : null; };
  const NUM = '\\d{1,3}|un|uno|una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci|quindici|venti|trenta';
  const N = w => ({ un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, quindici: 15, venti: 20, trenta: 30 })[w] || +w;
  const MF = 'gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre';
  let m;
  const RG = aiRange(s); if(RG) return RG;
  if((m = rx("l'altro ieri|l'altroieri|altro ieri|altroieri|avantieri|ieri l'altro"))) return one(2, m[0]);
  if((m = rx('ieri'))) return one(1, m[0]);
  if((m = s.match(new RegExp(NB + '(' + NUM + ')\\s+(giorn[oi]|settiman[ae])\\s+fa' + NA)))) return one(Math.min(3650, N(m[1]) * (/^settiman/.test(m[2]) ? 7 : 1)), m[0]);
  if((m = s.match(new RegExp(NB + '(?:negli |nelle |in questi |in queste )?ultim[ie]\\s+(' + NUM + ')\\s+(giorn[oi]|settiman[ae])' + NA)))){
    const k = Math.max(1, Math.min(3650, N(m[1]) * (/^settiman/.test(m[2]) ? 7 : 1))); return { a: back(k - 1), b: T, x: true, h: m[0], l: k === 1 ? 'oggi' : `negli ultimi ${k} giorni` }; }
  if((m = rx("(?:nell')?ultima settimana"))) return { a: back(6), b: T, x: true, h: m[0], l: 'negli ultimi 7 giorni' };
  if((m = rx("(?:nell')?ultimo mese"))) return { a: back(29), b: T, x: true, h: m[0], l: 'negli ultimi 30 giorni' };
  if((m = rx('oggi pomeriggio|oggi|stamattina|stamani|stamane|stasera|stanotte'))) return one(0, m[0]);
  if((m = rx('(?:il |lo |questo )?(?:weekend|week end|fine settimana)(?: scorso)?'))){
    const sc = /scorso/.test(m[0]); let k = (t.getDay() + 1) % 7; if(sc && k <= 1) k += 7;   // giorni da sabato
    return { a: back(k), b: k >= 1 ? back(k - 1) : T, x: true, h: m[0], l: k <= 1 ? 'questo weekend' : 'il weekend scorso' }; }
  const W = ['domenica', 'luned[iì]', 'marted[iì]', 'mercoled[iì]', 'gioved[iì]', 'venerd[iì]', 'sabato'];
  for(let i = 0; i < 7; i++) if((m = s.match(new RegExp(NB + W[i] + NA + '(\\s+scors[oa])?')))){ let k = (t.getDay() - i + 7) % 7; if(k === 0 && m[1]) k = 7; return one(k, m[0]); }
  if((m = s.match(/(?<![\d.,])(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?(?![\d.,])/))){
    let y = m[3] ? +m[3] : Y; if(y < 100) y += 2000;
    let d = mk(y, +m[2] - 1, +m[1]); if(d && !m[3] && d > t) d = mk(y - 1, +m[2] - 1, +m[1]);
    if(d && d <= t) return dayOf(d, m[0]); }
  if((m = s.match(new RegExp('(?:(?:il|l\'|del|dell\'|al|all\')\\s*)?(?<![\\d.,])(\\d{1,2})\\s+(' + MESI_RX + ')' + NA + '(?:\\s+(\\d{4}))?')))){
    const mo = mesIdx(m[2]); let d = mk(m[3] ? +m[3] : Y, mo, +m[1]); if(d && !m[3] && d > t) d = mk(Y - 1, mo, +m[1]);
    if(d && d <= t) return dayOf(d, m[0]); }
  if((m = s.match(/(?:^|\s)(?:il|l'|del|dell'|al|all')\s*(\d{1,2})(?![\d.,%])(?!\s*(?:€|euro|eur|%|volte|ore|anni|mesi|giorni|settiman))/))){
    let d = mk(Y, t.getMonth(), +m[1]); if(d && d > t) d = mk(Y, t.getMonth() - 1, +m[1]);   // il 5 non è ancora arrivato: quello del mese scorso
    if(d) return dayOf(d, m[0]); }
  if((m = rx('settimana scorsa|scorsa settimana'))) return { a: back(wd + 7), b: back(wd + 1), x: true, h: m[0], l: 'la settimana scorsa' };
  if((m = rx('(?:questa )?settimana'))) return { a: back(wd), b: T, x: true, h: m[0], l: 'questa settimana' };
  if((m = rx('mese scorso|scorso mese'))){ const P = addM(ym(t), -1); return { a: P + '-01', b: P + '-31', x: true, h: m[0], l: aMe(mLabel(P).toLowerCase()) }; }
  if((m = s.match(new RegExp(NB + '(' + MF + ')' + NA + '(?:\\s+(\\d{4}))?')))){
    const mo = mesIdx(m[1]), y = m[2] ? +m[2] : mo > t.getMonth() ? Y - 1 : Y, P = `${y}-${pad(mo + 1)}`;
    return { a: P + '-01', b: P + '-31', x: true, h: m[0], l: P === ym(t) ? 'questo mese' : aMe(MESI[mo].toLowerCase() + (y !== Y ? ' ' + y : '')) }; }
  if((m = rx("anno scorso|scorso anno"))) return { a: (Y - 1) + '-01-01', b: (Y - 1) + '-12-31', x: true, h: m[0], l: "l'anno scorso" };
  if((m = rx("quest'anno|questo anno|anno"))) return { a: Y + '-01-01', b: T, x: true, h: m[0], l: "quest'anno" };
  return { a: ym(t) + '-01', b: T, l: 'questo mese' };
}
// 📅 «Quanto ho speso…» un giorno preciso o un periodo: scegli dal calendario oppure scrivi la data
const ymdIt = d => `${d.getDate()} ${MESI[d.getMonth()].toLowerCase()} ${d.getFullYear()}`;
function aiPickAsk(kind){
  const t = new Date(), T = todayStr(), Y1 = dStr(new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1)), M1 = ym(t) + '-01';
  AI.wait = kind;
  const i = $('#ai-text'); if(i) i.placeholder = kind === 'sday' ? 'Es. 9 novembre 2026' : 'Es. dal 15 ottobre al 15 novembre';
  aiSay(kind === 'sday'
    ? `<b>📅 Quale giorno?</b><div class="xs mut" style="margin-top:3px">Scegli la data qui sotto, oppure scrivila (es. <i>9 novembre 2026</i> o <i>9/11/2026</i>).</div>
      <div class="ai-pick"><label>Giorno<input type="date" data-k="d" value="${Y1}" max="${T}"></label><button class="btn pri sm" data-act="ai-pick-day">Vedi</button></div>`
    : `<b>🗓️ Quale periodo?</b><div class="xs mut" style="margin-top:3px">Scegli le due date qui sotto, oppure scrivile (es. <i>dal 15 ottobre al 15 novembre</i>).</div>
      <div class="ai-pick"><label>Dal<input type="date" data-k="a" value="${M1}" max="${T}"></label><label>Al<input type="date" data-k="b" value="${T}" max="${T}"></label><button class="btn pri sm" data-act="ai-pick-range">Vedi</button></div>`);
}
function aiPick(btn, kind){
  const box = btn.closest('.ai-pick'); if(!box) return;
  const val = k => { const x = box.querySelector(`[data-k="${k}"]`); return x && x.value ? new Date(x.value + 'T00:00:00') : null; };
  const sl = d => `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  let q, txt;
  if(kind === 'day'){ const d = val('d'); if(!d) return toast('Scegli un giorno'); q = `quanto ho speso il ${sl(d)}`; txt = `Quanto ho speso il ${ymdIt(d)}?`; }
  else { let a = val('a'), b = val('b'); if(!a || !b) return toast('Scegli le due date'); if(a > b) [a, b] = [b, a];
    q = `quanto ho speso dal ${sl(a)} al ${sl(b)}`; txt = `Quanto ho speso dal ${ymdIt(a)} al ${ymdIt(b)}?`; }
  if(typeof aiMenu === 'function') aiMenu(false);
  AI.wait = null; aiResetPh(); aiChips(); aiUser(txt);
  q = ' ' + q + ' '; aiCtx({ k: 'spent', s: q }); aiSpent(q);
}
// «dal 15 ottobre al 15 novembre», «dal 3 al 10», «dal 20/10 al 5/11», «da ottobre a novembre», «dal 1 novembre a oggi»…
function aiRange(s){
  const t = new Date(); t.setHours(0, 0, 0, 0); const Y = t.getFullYear();
  const MR = 'gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic';
  const DT = `(?:oggi|ieri|\\d{1,2}\\s*\\/\\s*\\d{1,2}(?:\\s*\\/\\s*\\d{2,4})?|\\d{1,2}°?(?:\\s+(?:${MR})(?![a-zàèéìòù]))?(?:\\s+\\d{4})?|(?:${MR})(?![a-zàèéìòù])(?:\\s+\\d{4})?)`;
  const m = s.match(new RegExp(`(?:^|\\s)(?:dal giorno|dal|dall'|da|tra il|tra l'|fra il|fra l'|tra|fra)\\s*(${DT})\\s*(?:fino al|fino all'|fino a|al|all'|ad|a|e il|e l'|e|-|–)\\s*(${DT})(?![a-zàèéìòù\\d])(?!\\s*(?:€|euro|eur))`));
  if(!m) return null;
  const side = x => {
    x = x.trim(); let r;
    if(x === 'oggi') return { d: t.getDate(), mo: t.getMonth(), y: Y, fix: 1 };
    if(x === 'ieri'){ const d = new Date(Y, t.getMonth(), t.getDate() - 1); return { d: d.getDate(), mo: d.getMonth(), y: d.getFullYear(), fix: 1 }; }
    if((r = x.match(/^(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{2,4}))?$/))) return { d: +r[1], mo: +r[2] - 1, y: r[3] ? (+r[3] < 100 ? 2000 + +r[3] : +r[3]) : null };
    if((r = x.match(new RegExp(`^(\\d{1,2})°?(?:\\s+(${MR}))?(?:\\s+(\\d{4}))?$`)))) return { d: +r[1], mo: r[2] ? mesIdx(r[2]) : null, y: r[3] ? +r[3] : null };
    if((r = x.match(new RegExp(`^(${MR})(?:\\s+(\\d{4}))?$`)))) return { d: null, mo: mesIdx(r[1]), y: r[2] ? +r[2] : null, whole: 1 };
    return null;
  };
  const A = side(m[1]), B = side(m[2]); if(!A || !B) return null;
  if(A.mo == null && B.mo == null && !/spes|comprat|pagat/.test(s)) return null;   // «da 3 a 5» senza mese: solo se si parla di spese
  const mk = (y, mo, g) => { const last = new Date(y, mo + 1, 0).getDate(); return g >= 1 && g <= last ? new Date(y, mo, g) : null; };
  // la fine: se non c'è il mese uso quello dell'inizio (o questo mese); se non c'è l'anno, l'ultima volta che è passata
  let bm = B.mo != null ? B.mo : A.mo != null ? A.mo : t.getMonth();
  let by = B.y != null ? B.y : Y;
  const endOf = (y, mo) => B.whole ? new Date(y, mo + 1, 0) : mk(y, mo, B.d);
  let end = endOf(by, bm);
  if(end && B.y == null && !B.fix && (B.whole ? new Date(by, bm, 1) : end) > t){
    if(B.mo == null && A.mo == null){ bm = bm - 1; end = endOf(by, bm); } else { by -= 1; end = endOf(by, bm); }
    if(end){ by = end.getFullYear(); bm = end.getMonth(); }
  }
  if(!end) return null;
  const am = A.mo != null ? A.mo : bm;
  let ay = A.y != null ? A.y : by;
  let start = A.whole ? new Date(ay, am, 1) : mk(ay, am, A.d);
  if(start && A.y == null && !A.fix && start > end){ ay -= 1; start = A.whole ? new Date(ay, am, 1) : mk(ay, am, A.d); }
  if(!start) return null;
  if(start > end) [start, end] = [end, start];
  const nm = d => `${d.getDate() === 1 ? '1°' : d.getDate()} ${MESI[d.getMonth()].toLowerCase()}${d.getFullYear() !== Y || start.getFullYear() !== end.getFullYear() ? ' ' + d.getFullYear() : ''}`;
  const art = (d, base) => base + ([8, 11].includes(d.getDate()) ? "ll'" : 'l ');
  const days = Math.max(1, Math.round(((end > t ? t : end) - start) / DAY) + 1);
  return { a: dStr(start), b: dStr(end), x: true, r: true, days, h: m[0], l: `${art(start, 'da')}${nm(start)} ${art(end, 'a')}${nm(end)}` };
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
  const cats = Object.entries(byCat).sort((x, y) => y[1] - x[1]).slice(0, 4), top = L.slice().sort((x, y) => y.v - x.v).slice(0, P.one ? 12 : 5);
  const isM = P.l === 'questo mese', MS = isM && !cf && !card ? monthSplit(ym(new Date())) : null;
  aiSay(`<b>🧾 ${isM ? 'Già speso questo mese' : 'Speso ' + P.l}${what}</b>${P.dl ? ` <span class="xs mut">· ${P.dl}</span>` : ''}<div class="big">${eur(tot)}</div><div class="xs mut">${L.length} ${L.length === 1 ? 'spesa' : 'spese'}, fisse ed extra${isM ? ", dall'1 a oggi" : ''}${P.r ? ` · ${P.days} ${P.days === 1 ? 'giorno' : 'giorni'}` : ''}</div>${P.r && P.days > 1 ? `<div class="xs mut">In media ${eur(tot / P.days)} al giorno</div>` : ''}
    ${!cf && cats.length > 1 ? `<div style="margin-top:8px"><div class="xs mut">Per categoria</div>${cats.map(([k, v]) => ln(cat(k)[1] + ' ' + esc(cat(k)[2]), eur(v))).join('')}</div>` : ''}
    <div style="margin-top:8px"><div class="xs mut">${P.one && L.length <= 12 ? (L.length === 1 ? 'La spesa' : 'Le spese') : 'Le più grandi'}</div>${top.map(x => ln(`${esc(x.it.name)} <span class="xs mut">${P.one ? (x.it.time ? esc(x.it.time) : '') : dmy(x.d)}</span>`, eur(x.v))).join('')}</div>
    ${MS ? `<div class="xs mut" style="margin-top:8px;line-height:1.45">⏳ Fino a fine mese devi ancora pagare <b style="color:var(--txt)">${eur(MS.tNow + MS.tLater)}</b> di spese fisse. In tutto il mese: ${eur(MS.tot)}.</div><button class="btn sm full" style="margin-top:8px" data-ai="month">📆 Vedi tutto il mese</button>` : ''}`);
}
// 📆 tutto il mese: già speso, da pagare oggi, ancora da pagare (con le prossime spese)
function aiMonth(){
  const t = new Date(), M = ym(t), P = monthSplit(M), td = t.getDate(), last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(), mn = MESI[t.getMonth()].toLowerCase(), T = todayStr();
  if(!P.tot) return aiSay(`📆 ${Cap(aMe(mn))} non hai ancora spese segnate né spese fisse. 👌`);
  const nx = P.now.concat(P.later), sh = nx.slice(0, 6);
  aiSay(`<b>📆 ${Cap(mn)}, tutto il mese</b><div class="big">${eur(P.tot)}</div><div class="xs mut">spese fisse e acquisti segnati, ${daN(1)} ${alN(last)} ${mn}</div>
    <div style="margin-top:8px">${ln(`✅ Già speso <span class="xs">${td === 1 ? 'oggi' : daN(1) + ' a oggi'}</span>`, eur(P.tPaid), 'color:var(--a1)')}${P.tNow ? ln(`🕑 Da pagare oggi${P.now.some(x => x.late) ? ' (anche in ritardo)' : ''}`, eur(P.tNow), 'color:var(--warn)') : ''}${td < last || P.tLater ? ln(`⏳ Ancora da pagare <span class="xs">${td < last ? daN(td + 1) + ' ' + alN(last) : ''}</span>`, eur(P.tLater)) : ''}</div>
    ${sh.length ? `<div style="margin-top:8px"><div class="xs mut">Le prossime</div>${sh.map(x => ln(`${cat(x.it.cat)[1]} ${esc(x.it.name)} <span class="xs mut">${x.d === T ? 'oggi' : x.late ? 'dal ' + dmy(x.d) : dmy(x.d)}</span>`, eur(x.v))).join('')}${nx.length > 6 ? `<div class="xs mut">+ altre ${nx.length - 6}</div>` : ''}</div>` : '<div class="xs mut" style="margin-top:8px">Fino a fine mese non hai altre spese fisse da pagare. 👌</div>'}
    <div class="xs mut" style="margin-top:6px;line-height:1.45">Gli acquisti dei prossimi giorni non li so ancora: si aggiungono quando li segni. Nel Riepilogo tocca una riga sotto «Questo mese spendi» per la lista completa.</div>`);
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
  aiSay(`<b>🏆 Le spese più grandi · ${P.l}</b>${L.map((it, i) => ln(`${['🥇', '🥈', '🥉'][i]} ${esc(it.name)} <span class="xs mut">${dmy(it.date)}</span>`, eur(myAmt(it)))).join('')}`);
}
function aiHelp(){
  aiSay(`<b>Ecco cosa puoi chiedermi</b> 👇<div class="sm" style="margin-top:6px;line-height:1.7">
    💰 <i>Quanti soldi ho?</i> · <i>Quanto ho su Hype?</i><br>
    🧾 <i>Quanto ho già speso questo mese?</i> · <i>…oggi / ieri / lunedì / il 9 novembre 2026 / dal 15 ottobre al 15 novembre / in benzina</i><br>
    📆 <i>Quanto spendo in tutto il mese?</i> · <i>Quanto devo ancora pagare?</i><br>
    🤔 <i>Posso comprare le cuffie da 89?</i> · <i>Venerdì posso spendere 30?</i><br>
    🔁 <i>Quanto pago di abbonamenti?</i><br>
    🧠 <i>Chiedi a un'IA più forte</i>: preparo un messaggio con i tuoi numeri per ChatGPT, Claude o Gemini<br>
    💶 <i>Quando arriva lo stipendio?</i> · <i>Quanto mi entra questo mese?</i><br>
    🕒 <i>Ultime spese</i> · <i>Spesa più grande del mese</i><br>
    ⏳ <i>Quando posso comprare un MacBook da 900?</i><br>
    🎯 <i>Come va l'obiettivo?</i> · 🚦 <i>Come sto andando?</i><br>
    ↩️ Dopo una risposta: <i>e venerdì?</i> · <i>e 50?</i> · <i>e ieri?</i> · <i>e quando?</i></div>
    <div class="xs mut" style="margin-top:8px">💬 La chat resta salvata sul telefono. Per ricominciare da capo tocca 🧹 in alto.</div>`);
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
  aiSay(`<b>🔔 Nei prossimi 7 giorni</b>${U.map(u => `<div class="ln" style="margin-top:8px"><span>${cat(u.it.cat)[1]} ${esc(u.it.name)} <span class="xs mut">· ${u.over ? 'dovevi pagarla ' + lateWhen(u.i, u.d) : u.i === 0 ? 'oggi' : u.i === 1 ? 'domani' : WD[u.d.getDay()] + ' ' + u.d.getDate()}</span></span><b>${eur(u.v)}</b></div>`).join('')}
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

