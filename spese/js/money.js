/* ---------- "l'ho già pagato": la spunta sui pagamenti di oggi ---------- */
let DUE_UNDO = null, DUE_SKIP = null, WAIT_UNDO = null;
const dueKey = (it, d) => it.id + '|' + dStr(d);
const dueDone = (it, d) => !!(S.duePaid && S.duePaid[dueKey(it, d)]);
/* ---------- ⚡ movimenti automatici: scattano il giorno stabilito alle 11, poi quando apri l'app ti chiedo se sono giusti ---------- */
const AUTO_H = 11;
// a che ora scatta una spesa fissa automatica (la sceglie l'utente; se non la sceglie, alle 11:00)
const autoAt = it => /^([01]\d|2[0-3]):[0-5]\d$/.test(it && it.autoAt || '') ? it.autoAt : pad(AUTO_H) + ':00';
const dueTime = (d, at) => { const t = todayStr(); if(d !== t) return d < t; const [h, m] = (at || pad(AUTO_H) + ':00').split(':').map(Number), n = new Date(); return n.getHours() * 60 + n.getMinutes() >= h * 60 + m; };
const autoNo = k => !!(S.autoAns && S.autoAns[k] === 'no');
// una spesa fissa scende dal conto in automatico (dal giorno dell'addebito alle 11, se non hai detto «No») oppure solo quando la spunti
// «Non la pago, toglila»: un pagamento che non farai più (non lo conto e non lo tengo da parte)
const dueSkip = (it, d) => !!(S.dueSkip && S.dueSkip[it.id + '|' + d]);
// pagata: con la spunta ✓ (anche se prima avevi detto «No»), oppure automatica dopo l'orario se non hai detto «No»
function fixHits(it, d){ const k = it.id + '|' + d; if(S.duePaid && S.duePaid[k]) return true; if(it.manual || dueSkip(it, d)) return false; return dueTime(d, autoAt(it)) && !autoNo(k); }
// il giorno in cui una spesa fissa scende dal conto: il suo giorno; se avevi detto «No» e l'hai spuntata dopo, il giorno della spunta
function fixBookD(it, d, from, to, at, inRange){
  const k = it.id + '|' + d, p = S.duePaidLate && S.duePaidLate[k] && S.duePaid && S.duePaid[k], pd = p ? dStr(new Date(p)) : '';
  if(!pd || pd <= d) return inRange(d) ? d : '';
  return (pd > from && pd <= to) || (pd === from && at && p > at) ? pd : '';
}
// i giorni di addebito di una voce fissa tra due date (comprese)
function fixDates(it, from, to){
  const out = [];
  for(let M = from.slice(0, 7); ymIdx(M) <= ymIdx(to.slice(0, 7)); M = addM(M, 1)){
    const d = fixDay(it, M), v = chargeIn(it, M);
    if(d >= from && d <= to && v) out.push({ d, v });
  }
  return out;
}
const AUTO_SRC = [() => {  // spese fisse automatiche già scattate e non ancora confermate
  const out = [], from = S.autoFrom || todayStr(), to = todayStr();
  for(const it of S.items){
    if(isExtra(it) || it.manual || it.active === false) continue;
    for(const o of fixDates(it, from, to)){ const k = it.id + '|' + o.d; if(dueTime(o.d, autoAt(it)) && !(S.autoAns && S.autoAns[k]) && !(S.duePaid && S.duePaid[k])) out.push({ k, d: o.d, v: -o.v, name: it.name, e: cat(it.cat)[1], acc: accKeyOf(it) || 'bank' }); }
  }
  return out;
}];
const autoPending = () => AUTO_SRC.flatMap(f => f()).sort((a, b) => a.d.localeCompare(b.d));
let AUTO_TRY = 0, AUTO_T = 0;
function autoAsk(){
  clearTimeout(AUTO_T);  // una sola attesa alla volta, così la finestra non compare due volte
  if(TOUR || document.getElementById('splash') || $('#modal') || RESTORING){ if(AUTO_TRY++ < 30) AUTO_T = setTimeout(autoAsk, 2500); return; }
  AUTO_TRY = 0;
  const L = autoPending(); if(!L.length) return;
  const fd = d => { const x = new Date(d + 'T12:00:00'); return `${WD[x.getDay()]} ${x.getDate()} ${MESI[x.getMonth()].slice(0, 3).toLowerCase()}`; };
  const onlySal = L.every(x => x.sal), onlyMan = onlySal && L.every(x => x.man);
  openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(25,227,161,.13)">${onlySal ? '💶' : '⚡'}</div><h3 style="font-size:20px;margin-top:12px">${onlySal ? `È arrivato ${payWord()}?` : L.length === 1 ? 'Movimento automatico' : 'Movimenti automatici'}</h3>
    <div class="sm mut" style="margin-top:6px;line-height:1.45">${onlyMan ? `Lo segni tu: se è arrivato tocca «Sì» e lo aggiungo al conto con la data di oggi. Se non è ancora arrivato tocca «Non ancora» e te lo richiedo domani.` : onlySal ? `Alle ore 11:00 l'ho aggiunto da solo al conto. Se l'importo è diverso tocca «Cambia importo»${incType() === 'stip' ? ' o carica la busta paga' : ''}; se non è ancora arrivato tocca «Non ancora» e te lo richiedo domani.` : `Alle ore 11:00 li ho registrati da solo. ${L.length === 1 ? 'È giusto?' : 'Sono giusti?'} Se tocchi «No» non lo conto.`}</div></div>
    ${L.some(x => x.sal) ? '<div class="xs mut" style="text-align:center;margin-top:8px">Se tocchi «Sì» per sbaglio, per 20 minuti puoi annullare.</div>' : ''}
    <div id="auto-list" style="margin-top:10px">${L.map(x => `<div class="autorow"><div class="ico">${x.e}</div><div class="grow"><b class="sm">${esc(x.name)}</b><div class="xs mut">${x.dl || fd(x.d)} · ${x.where || accName(x.acc)}</div><b class="sm" style="color:${x.v >= 0 ? 'var(--a1)' : 'var(--txt)'}">${x.v >= 0 ? '+' : '−'}${eur(Math.abs(x.v))}</b></div>
      <button class="btn sm" data-act="auto-ans" data-k="${esc(x.k)}" data-v="ok">Sì</button>${x.sal ? `<button class="btn sm" data-act="sal-wait" data-k="${esc(x.k)}">Non ancora</button>
      <div class="row wrap" style="width:100%;gap:6px;padding-left:46px"><button class="btn sm" data-act="sal-edit" data-k="${esc(x.k)}" data-m="${x.sal}">✏️ Cambia importo</button>${incType() === 'stip' ? `<button class="btn sm" data-act="sal-busta" data-k="${esc(x.k)}" data-m="${x.sal}">📄 Busta paga</button>` : ''}</div>` : `<button class="btn sm danger" data-act="auto-ans" data-k="${esc(x.k)}" data-v="no">No</button>`}</div>`).join('')}</div>
    <button class="btn pri full" style="margin-top:14px" data-act="auto-all">✅ ${onlyMan ? 'Sì, è arrivato' : L.length === 1 ? 'Sì, è giusto' : 'Sono tutti giusti'}</button>`);
}
/* ---------- 📥 entrate fisse e 🔁 trasferimenti tra conti ---------- */
// S.recur: [{ id, type: 'in' (entrata fissa) | 'move' (trasferimento ogni mese), name, amount, day, to, from, start, manual }]
// S.moves: [{ id, from, to, amount, date, note }] trasferimenti fatti una volta
// conto di destinazione: 'bank', 'cash' (solo se conti i contanti), l'id di un altro conto; '' = conto che non esiste più
function moneyKey(v){ if(!v || v === 'bank') return 'bank'; if(v === 'cash') return S.cash ? 'cash' : 'bank'; return accById(v) ? v : ''; }
function accSel(id, sel){
  const o = [['bank', accName('bank')], ...(S.cash ? [['cash', '💵 Contanti']] : []), ...accList().map(a => [a.id, (a.emoji || '🏦') + ' ' + esc(a.name)])];
  return `<select id="${id}">${o.map(([v, l]) => `<option value="${v}" ${v === (sel || 'bank') ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
}
const autoToggle = (id, on, txt) => `<label class="row between" style="color:var(--txt);margin-top:14px;gap:12px"><span>⚡ In automatico<small class="xs mut" style="display:block;font-weight:400;margin-top:2px;line-height:1.35">${txt}</small></span><input type="checkbox" id="${id}" ${on ? 'checked' : ''} style="width:24px;height:24px;flex-shrink:0;-webkit-appearance:checkbox;appearance:auto;accent-color:var(--a1)"></label>`;
// i giorni in cui scatta una voce ogni mese, tra due date (comprese), mai prima del suo inizio
function recurDates(r, from, to){
  const out = [], st = r.start || from, a = from > st ? from : st;
  for(let M = a.slice(0, 7); ymIdx(M) <= ymIdx(to.slice(0, 7)); M = addM(M, 1)){
    const last = new Date(ymParse(M).y, ymParse(M).m, 0).getDate(), d = `${M}-${pad(Math.min(+r.day || 1, last))}`;
    if(d >= a && d <= to) out.push(d);
  }
  return out;
}
function recurHits(r, d){ const k = r.id + '|' + d, ok = !!(S.duePaid && S.duePaid[k]); return r.manual ? ok : (ok || dueTime(d)) && !autoNo(k); }
const recurName = r => r.type === 'in' ? '📥 ' + r.name : `🔁 ${accName(moneyKey(r.from) || 'bank')} → ${accName(moneyKey(r.to) || 'bank')}`;
// movimenti di un conto dovuti a entrate fisse e trasferimenti (dalla data del saldo a oggi)
function recurMv(key, from, inRange){
  const mv = [], to = todayStr(), tag = key === 'cash' ? { cash: 1 } : key !== 'bank' ? { acc: key } : {};
  for(const r of S.recur || []) for(const d of recurDates(r, from, to)){
    if(!recurHits(r, d) || !inRange(d)) continue;
    const a = num(r.amount);
    if(r.type === 'in' && moneyKey(r.to) === key) mv.push({ d, name: '📥 ' + r.name, v: a, ...tag });
    if(r.type === 'move'){ if(moneyKey(r.from) === key) mv.push({ d, name: recurName(r), v: -a, ...tag }); if(moneyKey(r.to) === key) mv.push({ d, name: recurName(r), v: a, ...tag }); }
  }
  for(const m of S.moves || []){
    if(!inRange(m.date, m)) continue;
    const a = num(m.amount), nm = `🔁 ${accName(moneyKey(m.from) || 'bank')} → ${accName(moneyKey(m.to) || 'bank')}`;
    if(moneyKey(m.from) === key) mv.push({ d: m.date, name: nm, v: -a, ...tag });
    if(moneyKey(m.to) === key) mv.push({ d: m.date, name: nm, v: a, ...tag });
  }
  return mv;
}
/* ---------- 💶 stipendio: il giorno di paga, alle ore 11:00, lo aggiungo al conto e poi ti chiedo se è arrivato ---------- */
// conto della carta predefinita (dove arrivano i soldi se non scegli tu)
function defAccKey(){ const c = S.cards.find(x => x.id === defCardId()); return c && c.acc && accById(c.acc) ? c.acc : 'bank'; }
const payKey = () => moneyKey(S.payTo || defAccKey()) || 'bank';
const payName = () => incType() === 'pag' ? 'Paghetta' : 'Stipendio';
function salHits(d){
  const k = 'sal|' + d;
  if((S.duePaid && S.duePaid[k]) || (S.autoAns && S.autoAns[k] === 'ok')) return true;
  if(salMan(d)) return false;   // con la spunta: conta solo quando lo segni tu
  if(autoNo(k) || (S.autoWait && S.autoWait[k])) return false;   // «No» oppure «Non è ancora arrivato»
  return dueTime(d);
}
// stipendio automatico o con la spunta: S.payModes = [{ from: 'AAAA-MM-GG', man: true/false }], vale dal giorno indicato in poi
const salMan = d => { let m = false; for(const x of S.payModes || []) if(x.from <= d) m = !!x.man; return m; };
const payManNow = () => salMan('9999-12-31');
function setPayMode(man){
  if(payManNow() === !!man) return;
  const t = todayStr();
  if(man && S.payDay){ const d = salDay(t.slice(0, 7)); if(d === t && salHits(d)) (S.duePaid = S.duePaid || {})['sal|' + d] = Date.now(); }   // già arrivato oggi: lo tengo
  S.payModes = (S.payModes || []).filter(x => x.from < t); S.payModes.push({ from: t, man: !!man });
}
// il giorno in cui è arrivato davvero (se l'hai segnato tu)
function salGotNow(k){ if(String(k).indexOf('sal|') !== 0) return; if(salMan(k.slice(4)) || (S.autoWait && S.autoWait[k])) (S.salGot = S.salGot || {})[k] = todayStr(); }
// ↩️ stipendio segnato per sbaglio: per 20 minuti lo annulli da «In arrivo», dopo da Conto → stipendio («Non è ancora arrivato»)
const SAL_UNDO_MS = 20 * 60e3, hhmm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
function salMark(k){ if(String(k).indexOf('sal|') !== 0) return; const u = S.salUndo = S.salUndo || {}, now = Date.now(); for(const x in u) if(now - u[x] > DAY) delete u[x]; u[k] = now; }
function salUndoList(){ const u = S.salUndo || {}, now = Date.now(); return Object.keys(u).filter(k => now - u[k] < SAL_UNDO_MS && salHits(k.slice(4))).map(k => ({ k, at: u[k], until: u[k] + SAL_UNDO_MS })); }
function salUndo(k){
  const d = String(k).slice(4); ['duePaid', 'salGot', 'autoAns', 'salUndo'].forEach(f => { if(S[f]) delete S[f][k]; });
  if(salMan(d) || dueTime(d)) (S.autoWait = S.autoWait || {})[k] = todayStr();   // te lo richiedo come prima, da domani (intanto lo spunti tu in «In arrivo» quando arriva)
}
// lo stipendio segnato come arrivato di recente (per toglierlo se ti sei sbagliato)
function salRecent(){
  if(!S.payDay) return null; const cm = ym(new Date()), t = todayStr(), lim = dStr(new Date(Date.now() - 20 * DAY));
  for(const M of [addM(cm, 1), cm, addM(cm, -1)]){ const d = salDay(M), k = 'sal|' + d, got = (S.salGot && S.salGot[k]) || d; if(got >= lim && got <= t && salHits(d)) return { k, M, got }; }
  return null;
}
const salDay = M => { const last = new Date(ymParse(M).y, ymParse(M).m, 0).getDate(); return `${M}-${pad(Math.min(+S.payDay, last))}`; };
// stipendio in un periodo (S.payA = primo giorno, S.payDay = ultimo): da quando te lo chiedo
const salStart = M => { if(!S.payA) return salDay(M); const last = new Date(ymParse(M).y, ymParse(M).m, 0).getDate(); return `${M}-${pad(Math.min(+S.payA, last))}`; };
const salRangeTxt = M => { const a = +salStart(M).slice(8), b = +salDay(M).slice(8); return `tra ${ilN(a)} e ${ilN(b)} ${MESI[ymParse(M).m - 1].toLowerCase()}`; };
function salMv(key, from, inRange){
  const mv = []; if(!S.payDay || payKey() !== key) return mv;
  const tag = key === 'cash' ? { cash: 1 } : key !== 'bank' ? { acc: key } : {}, to = todayStr();
  for(let M = from.slice(0, 7); ymIdx(M) <= ymIdx(to.slice(0, 7)) + 1; M = addM(M, 1)){
    const d = salDay(M), d2 = (S.salGot && S.salGot['sal|' + d]) || d;
    if(inRange(d2) && salHits(d)) mv.push({ d: d2, name: '💶 ' + payName(), v: baseIncomeIn(M), ...tag });
  }
  return mv;
}
// lo stipendio nei prossimi n giorni (per «In arrivo»); con la spunta anche quello dei giorni scorsi non ancora arrivato
function salUpcoming(n){
  if(!S.payDay || !num(S.income)) return null;
  const t = new Date(); t.setHours(0, 0, 0, 0); const cm = ym(t);
  for(const M of [addM(cm, -1), cm, addM(cm, 1)]){
    const ds = salDay(M), d = new Date(ds + 'T00:00:00'), i = Math.round((d - t) / DAY), ws = salStart(M), iw = Math.round((new Date(ws + 'T00:00:00') - t) / DAY);
    if(salHits(ds) || iw > n || i < -15) continue;
    if(i < 0 && !salMan(ds)) continue;
    return { d, i, iw, ws, v: baseIncomeIn(M), M, man: salMan(ds), k: 'sal|' + ds };
  }
  return null;
}
AUTO_SRC.push(() => {  // stipendio: automatico scattato alle ore 11:00, oppure con la spunta (te lo chiedo ogni giorno, dai 2 giorni prima)
  if(!S.payDay || !num(S.income)) return [];
  const out = [], to = todayStr(), from = [S.autoFrom, S.salFrom].filter(Boolean).sort().pop() || to, t = new Date(); t.setHours(0, 0, 0, 0);
  for(let M = from.slice(0, 7); ymIdx(M) <= ymIdx(to.slice(0, 7)) + 1; M = addM(M, 1)){
    const d = salDay(M), k = 'sal|' + d, man = salMan(d);
    if(d < from || (S.autoAns && S.autoAns[k]) || (S.duePaid && S.duePaid[k]) || (S.autoWait && S.autoWait[k] === to)) continue;
    if(man){ const i = Math.round((new Date(d + 'T00:00:00') - t) / DAY), ws = S.payA ? salStart(M) : dStr(new Date(new Date(d + 'T00:00:00').getTime() - 2 * DAY)); if(to < ws || i < -15) continue; }
    else if(d > to || !dueTime(d)) continue;
    out.push({ k, d, v: baseIncomeIn(M), name: payName(), e: '💶', acc: payKey(), sal: M, man, dl: S.payA ? salRangeTxt(M) : '' });
  }
  return out;
});
function salForm(){
  const rng = !!S.payA, R = salRecent();
  openModal(`<h3 style="font-size:20px">💶 ${payName()}</h3>
    ${R ? `<div class="card" style="margin:12px 0 4px;background:var(--card2);padding:12px"><b class="sm">✅ ${payName()} di ${MESI[ymParse(R.M).m - 1].toLowerCase()}: risulta arrivato</b><div class="xs mut" style="margin-top:3px">Segnato il ${+R.got.slice(8)} ${MESI[+R.got.slice(5, 7) - 1].toLowerCase()}. Non è ancora arrivato? Toglilo: non lo conto più nel saldo e torna «in arrivo».</div><button class="btn sm danger full" style="margin-top:8px" data-act="sal-undo-ask" data-k="${esc(R.k)}">↩️ Non è ancora arrivato</button></div>` : ''}
    <label>Quando ti arriva?</label>
    <div class="seg" id="sf-mode" style="margin-top:6px"><button type="button" class="${rng ? '' : 'on'}" data-act="sf-mode" data-v="day">Sempre lo stesso giorno</button><button type="button" class="${rng ? 'on' : ''}" data-act="sf-mode" data-v="rng">In un periodo</button></div>
    <div id="sf-day-box" style="${rng ? 'display:none' : ''}"><label>Giorno del mese</label><input id="sf-day" inputmode="numeric" value="${rng ? '' : esc(S.payDay)}" placeholder="Es. 3"></div>
    <div id="sf-rng-box" style="${rng ? '' : 'display:none'}"><div class="inline"><div><label>Dal giorno</label><input id="sf-a" inputmode="numeric" value="${rng ? esc(S.payA) : ''}" placeholder="Es. 1"></div><div><label>Al giorno</label><input id="sf-b" inputmode="numeric" value="${rng ? esc(S.payDay) : ''}" placeholder="Es. 7"></div></div>
      <div class="xs mut" style="margin-top:6px;line-height:1.45">In quei giorni te lo ricordo ogni giorno e puoi segnarlo come arrivato appena lo vedi sul conto: lo aggiungo con la data di quel giorno. Per calcolare quanto puoi spendere uso l'ultimo giorno, così vado sul sicuro.</div></div>
    <label>Su quale conto arriva?</label>${accSel('sf-to', payKey())}
    <div id="sf-auto-box" style="${rng ? 'display:none' : ''}">${autoToggle('sf-auto', !payManNow(), '<b>Acceso</b>: il giorno di paga, alle ore 11:00, lo aggiungo da solo e poi ti chiedo se è giusto.<br><b>Spento</b>: dai 2 giorni prima te lo ricordo ogni giorno e lo aggiungo al conto solo quando tocchi ✓, con la data in cui lo segni.')}</div>
    <div class="xs mut" style="margin-top:10px;line-height:1.45">💡 Se arriva prima, in «In arrivo» tocca il cerchio ✓ accanto allo stipendio: lo aggiungo subito.</div>
    <button class="btn pri full" style="margin-top:16px" data-act="sal-save">Salva</button>
    <button class="btn ghost full sm" style="margin-top:8px" data-act="inc-info" data-m="${ym(new Date())}">ℹ️ Cosa vuol dire «Entrano»</button>`);
}
/* ---------- ℹ️ le spiegazioni dei numeri: tocchi la «i» e ti dico cosa vogliono dire ---------- */
const ib = (k, M) => `<button class="ibtn" data-act="info" data-k="${k}" data-m="${M || ''}" aria-label="Cosa vuol dire">i</button>`;
const INFO = {
  avg: () => { const L = S.items.filter(it => monthlyAvg(it) > 0).sort((a, b) => monthlyAvg(b) - monthlyAvg(a));
    return { t: '📊 Media al mese', x: 'È quanto ti costano <b>in media ogni mese</b> le spese fisse: abbonamenti, bollette, rate, assicurazioni…<br>Quelle che non paghi tutti i mesi le divido: un\'assicurazione da 480 € all\'anno conta 40 € al mese, una bolletta da 90 € ogni 2 mesi conta 45 €. Così sai quanto ti costano davvero, anche nei mesi in cui non arriva niente.',
      list: L.slice(0, 8).map(it => [`${cat(it.cat)[1]} ${esc(it.name)} <span class="xs mut">${eur(num(it.amount))}${freqShort(it)}</span>`, eur(monthlyAvg(it))]), more: L.length > 8 ? `+ altre ${L.length - 8}` : '', empty: 'Non hai ancora spese fisse.' }; },
  y12: () => ({ t: '🗓️ Nei prossimi 12 mesi', x: 'È quanto escono <b>in tutto nei prossimi 12 mesi</b> per le spese fisse, mese per mese. Conto anche quelle annuali, le rate che finiscono prima e gli abbonamenti che partono più avanti. Le spese extra non ci sono.', btn: ['why-year', '🔍 Vedi il dettaglio'] }),
  cnt: M => { const L = S.items.filter(it => chargeIn(it, M) > 0).sort((a, b) => String(a.date || pad(+a.day || 1)).slice(-2).localeCompare(String(b.date || pad(+b.day || 1)).slice(-2)));
    return { t: '🧾 Addebiti del mese', x: `Sono le spese che ti arrivano ${aMe(mLabel(M).toLowerCase())}, fisse ed extra, una per una con il giorno.`,
      list: L.map(it => [`${cat(it.cat)[1]} ${esc(it.name)} <span class="xs mut">${it.date ? String(it.date).split('-').reverse().slice(0, 2).join('/') : 'il ' + (it.day || 1)}</span>`, eur(chargeIn(it, M))]), empty: 'Nessun addebito in questo mese.' }; },
  rate: () => { const L = S.items.filter(it => it.freq === 'rata' && it.active !== false && rataInfo(it).left > 0);
    return { t: '💳 Ancora da pagare in rate', x: 'È quanto ti resta da pagare <b>in tutto</b> per le cose che stai pagando a rate (es. un telefono). Ogni mese, quando paghi una rata, questo numero scende.',
      list: L.map(it => { const r = rataInfo(it); return [`${esc(it.name)} <span class="xs mut">mancano ${r.left} ${r.left === 1 ? 'rata' : 'rate'} da ${eur(num(it.amount))}</span>`, eur(r.residuo)]; }), empty: 'Non hai rate in corso.' }; },
  spendi: M => ({ t: '💸 Quanto spendi nel mese', x: `È il totale delle spese ${aMe(mLabel(M).toLowerCase())}: spese fisse (abbonamenti, bollette, rate…) più le spese extra che hai segnato. Nel mese di oggi, sotto, lo dividi in tre: ✅ <b>già speso</b> (dall'1 a oggi), 🕑 <b>da pagare oggi</b> e ⏳ <b>ancora da pagare</b> fino a fine mese. Tocca una riga per vedere la lista. La freccia ti dice quanto in più o in meno rispetto al mese prima; «🔍 Perché così tanto?» ti mostra cosa pesa di più e cosa hai già pagato.` }),
  escono: M => ({ t: '📤 Escono', x: `Tutte le spese ${aMe(mLabel(M).toLowerCase())}: <b>fisse</b> ${eur(fixedIn(M))} (abbonamenti, bollette, rate) ed <b>extra</b> ${eur(extraIn(M))} (quelle che segni tu). Conto anche quelle dei prossimi giorni del mese, non solo quelle già pagate.` }),
  resto: M => ({ t: '🧮 Ti restano questo mese', x: `È <b>Entrano − Escono</b> del mese: ${eur(incomeIn(M))} − ${eur(fixedIn(M) + extraIn(M))}.<br>Non sono i soldi che hai sul conto adesso (quelli li vedi nella scheda Conto): è quanto ti avanza a fine mese, se tutto va come previsto.` }),
  up7: () => { const n = upDays(), U = upcomingCharges(n, true), tot = U.reduce((s, u) => s + u.v, 0); return { t: `🔔 In arrivo ${upTxt()}`, x: `Il numero in alto (<b>${eur(tot)}</b>) è quanto <b>devi pagare</b> ${upTxt()}: abbonamenti, bollette, rate e le altre spese fisse. Se è 0,00 € vuol dire che in questi giorni non ti scende niente dal conto.<br>Un pagamento con la scritta rossa <b style="color:var(--red)">«Dovevi pagarla…»</b> non risulta ancora pagato (alla domanda «È giusto?» hai detto «No», oppure è una spesa con la spunta che non hai spuntato): resta qui ed è dentro il totale finché non lo paghi. Toccalo per dire «L\'ho pagata» o «Non la pago, toglila».<br>Le spese in <b>💵 contanti</b> con «Pago più avanti» restano qui (anche se il giorno è lontano) finché non tocchi ✓: lì scrivi quanto hai pagato davvero e, se hai vinto qualcosa, quanto ti è tornato.<br>Sotto ogni pagamento vedi con quale carta lo paghi (o 💵 contanti). Se c\'è «❔ carta non scelta», tocca il pagamento e scegli la carta in «Carta».<br>Lo stipendio e le altre entrate non sono in quel numero: li vedi nella lista in verde, con il +, e sotto il totale c\'è quanto ti entra in quei giorni.<br>Vuoi vedere più giorni? Tocca «${upChip()} ⌄» sotto il titolo e scegli i prossimi 7 giorni, i prossimi 14 oppure fino a fine mese (da oggi all\'ultimo giorno del mese).`, list: U.map(u => [`${cat(u.it.cat)[1]} ${esc(u.it.name)} <span class="xs ${u.over ? '" style="color:var(--red)' : 'mut'}">${u.over ? 'dovevi pagarla ' + lateWhen(u.i, u.d) : u.wait ? (u.i < 0 ? 'in contanti, dovevi pagarla ' + lateWhen(u.i, u.d) : 'in contanti, ' + (u.i === 0 ? 'oggi' : dMon(dStr(u.d)))) : u.i === 0 ? 'oggi' : WD[u.d.getDay()] + ' ' + u.d.getDate()}</span><div class="xs mut" style="margin-top:2px">${payTag(u.it)}</div>`, eur(u.v)]), empty: `${Cap(upTxt())} non hai niente da pagare.` }; },
  tutti: () => ({ t: '💰 Tutti i tuoi soldi oggi', x: 'È la somma di banca, altri conti e contanti. È una <b>stima</b>: parto dal saldo che hai scritto tu e ci aggiungo o tolgo tutto quello che è successo dopo (spese, stipendio, entrate, trasferimenti, prelievi e depositi). Ogni tanto guarda l\'app della banca e tocca «🔄 Aggiorna» per rimetterlo preciso.' }),
  metti: () => ({ t: '💰 Ogni mese metti da parte', x: 'È quanto dovresti mettere da parte questo mese, sommando tutti i tuoi obiettivi, per arrivare in tempo alla scadenza che hai scelto. Se un mese metti meno, all\'inizio del mese dopo ti chiedo se vuoi recuperare un po\' alla volta o allungare la scadenza.' }),
  liberi: () => ({ t: '🧮 Soldi liberi al mese', x: 'Entrate medie − spese fisse medie − risparmio per gli obiettivi. È quanto ti avanza in un mese normale per le spese extra: uscite, giochi, vestiti…' }),
  mpaid: M => { const P = monthSplit(M), L = P.paid.slice().reverse(); return { t: '✅ Già speso questo mese', x: `È quello che è <b>già uscito</b> ${aMe(MESI[ymParse(M).m - 1].toLowerCase())}, dall'1 a oggi: le spese fisse già pagate (abbonamenti, bollette, rate…) e gli acquisti che hai segnato fino a oggi. Le più recenti sono in alto.`, list: L.slice(0, 60).map(x => splitRow(x)), more: L.length > 60 ? `+ altre ${L.length - 60}` : '', empty: 'Questo mese non è ancora uscito niente.' }; },
  mnow: M => { const P = monthSplit(M); return { t: '🕑 Da pagare oggi', x: 'Spese fisse di oggi che non sono ancora scese dal conto: quelle <b>automatiche</b> le tolgo alle ore 11:00, quelle <b>con la spunta</b> quando tocchi ✓ in «In arrivo». Se ce ne sono dei giorni scorsi non ancora spuntate, sono qui anche loro.', list: P.now.map(x => splitRow(x)), empty: 'Oggi non devi pagare niente.' }; },
  mlater: M => { const P = monthSplit(M); return { t: '⏳ Ancora da pagare', x: 'Le spese fisse che arrivano da domani a fine mese (abbonamenti, bollette, rate…), con il giorno, più gli acquisti che hai segnato con una data futura. Gli acquisti che farai nei prossimi giorni non li so ancora: si aggiungono quando li segni.', list: P.later.map(x => splitRow(x)), empty: 'Fino a fine mese non hai altro da pagare.' }; },
  card: (M, id) => { const c = S.cards.find(x => x.id === id) || { name: '' }, P = monthSplit(M, it => it.cardId === id), mn = MESI[ymParse(M).m - 1].toLowerCase();
    return { t: `💳 ${esc(c.name)} ${aMe(mn)}`, x: `<b>${Cap(mn)} in tutto</b> (${eur(P.tot)}) è quanto paghi con questa carta in tutto il mese: spese fisse (abbonamenti, bollette, rate…) e acquisti che hai segnato con questa carta.<br>✅ <b>Già pagato</b> ${eur(P.tPaid)}: è già uscito, dall'1 a oggi.<br>⏳ <b>Ancora da pagare</b> ${eur(P.tNow + P.tLater)}: uscirà da oggi a fine mese.<br><b>Fisse, media al mese</b>: quanto ti costano in media ogni mese le spese fisse di questa carta (quelle annuali divise per 12, gli acquisti non contano).`,
      list: [...P.paid.map(x => splitRow(x, '✅')), ...P.now.concat(P.later).map(x => splitRow(x, '⏳'))], empty: `${Cap(aMe(mn))} niente con questa carta.` }; },
};
// una riga delle liste del mese: emoji, nome, giorno, importo
const splitRow = (x, e) => [`${e || cat(x.it.cat)[1]} ${esc(x.it.name)} <span class="xs mut">${dmy(x.d)}${x.late ? ' · in ritardo' : ''}${isExtra(x.it) ? '' : ' · fissa'}</span>`, eur(x.v)];
function infoShow(k, M, id){
  const f = INFO[k]; if(!f) return; const o = f(M || viewMonth, id);
  openModal(`<h3 style="font-size:20px">${o.t}</h3><div class="sm mut" style="margin-top:6px;line-height:1.5">${o.x}</div>
    ${o.list ? `<div class="card" style="margin:14px 0 0;background:var(--card2)">${o.list.length ? o.list.map(([l, v]) => `<div class="row between sm" style="margin:7px 0;gap:10px"><span>${l}</span><b style="white-space:nowrap">${v}</b></div>`).join('') : `<div class="xs mut">${o.empty || 'Niente da mostrare.'}</div>`}${o.more ? `<div class="xs mut" style="margin-top:6px">${o.more}</div>` : ''}</div>` : ''}
    ${o.btn ? `<button class="btn full" style="margin-top:12px" data-act="${o.btn[0]}" data-m="${M || ''}">${o.btn[1]}</button>` : ''}
    <button class="btn pri full" style="margin-top:12px" data-act="close">Ho capito</button>`);
}
/* ---------- 🎯 obiettivi: se un mese non metti da parte la quota, ti chiedo se recuperare o allungare la scadenza ---------- */
function goalMissed(){
  const cur = ym(new Date()), P = addM(cur, -1), out = [];
  if(!S.goalCheckFrom || ymIdx(P) < ymIdx(S.goalCheckFrom)) return out;
  for(const g of goalList()){
    if((g.since && ymIdx(g.since) >= ymIdx(P)) || (S.goalAsk || {})[g.id] === cur || !g.deadline || ymIdx(g.deadline) < ymIdx(P)) continue;
    const deps = (S.deposits || []).filter(d => (d.goalId || 'g1') === g.id), sum = f => deps.filter(f).reduce((s, d) => s + num(d.amount), 0);
    const target = num(g.target), before = sum(d => String(d.date).slice(0, 7) < P), inP = sum(d => String(d.date).slice(0, 7) === P);
    if(target - before <= 0) continue;
    const qP = (target - before) / Math.max(1, ymIdx(g.deadline) - ymIdx(P) + 1), miss = qP - inP;
    if(miss < 1) continue;
    const left = target - before - inP; if(left <= 0) continue;
    const mNow = Math.max(1, ymIdx(g.deadline) - ymIdx(cur) + 1), qNew = left / mNow, k = Math.max(1, Math.ceil(left / qP - 1e-9) - mNow);
    out.push({ g, P, qP, inP, miss, qNew, k, newDl: addM(g.deadline, k), qExt: left / (mNow + k) });
  }
  return out;
}
// 💶 obiettivo da prendere «appena arriva lo stipendio»: quel giorno te lo ricordo (non nei 20 minuti in cui puoi ancora annullare)
function goalBuyDue(){ const U = salUndoList().map(u => u.k); return goalList().find(g => g.buyPay && !g.buyDone && g.buyLater !== todayStr() && !U.includes(g.buyPay) && salHits(String(g.buyPay).slice(4)) && goalOne(g).left > 0); }
function goalBuyShow(g){
  const x = goalOne(g), B = budgetInfo(), ok = B.how === 'conto' || B.how === 'soldi', after = ok ? B.base - x.left : 0;
  openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(25,227,161,.13)">${g.emoji || '🎯'}</div>
    <h3 style="font-size:20px;margin-top:12px">È arrivato ${payWord()}!</h3>
    <div class="sm mut" style="margin-top:6px;line-height:1.5">Come avevi scelto, adesso puoi prendere «<b style="color:var(--txt)">${esc(g.name)}</b>» (${eur(x.left)}).${ok ? (after >= 0 ? ` Dopo ti restano circa <b style="color:var(--txt)">${eur(after / B.days)}</b> al giorno ${B.untilTxt}.` : ` Attenzione: con le spese fisse in arrivo ti mancherebbero ${eur(-after)}.`) : ''}</div></div>
    <button class="gopt" data-act="goal-buy" data-id="${g.id}" data-v="ok"><b>✅ L'ho preso / lo prendo</b><span>Segno l'obiettivo come raggiunto. Quando paghi, segna la spesa con ＋.</span></button>
    <button class="gopt" data-act="goal-buy" data-id="${g.id}" data-v="later"><b>⏳ Più tardi</b><span>Te lo ricordo domani.</span></button>
    <button class="btn ghost full" style="margin-top:10px" data-act="goal-buy" data-id="${g.id}" data-v="off">Non avvisarmi più</button>`);
}
let GOAL_TRY = 0, GOAL_T = 0;
function goalAsk(){
  clearTimeout(GOAL_T);
  const gb = goalBuyDue();
  if(gb){ if(TOUR || document.getElementById('splash') || $('#modal') || RESTORING){ if(GOAL_TRY++ < 60) GOAL_T = setTimeout(goalAsk, 2500); return; } GOAL_TRY = 0; return goalBuyShow(gb); }
  if(S.goalLater === todayStr()) return;
  const L = goalMissed(); if(!L.length) return;
  if(TOUR || document.getElementById('splash') || $('#modal') || RESTORING){ if(GOAL_TRY++ < 60) GOAL_T = setTimeout(goalAsk, 2500); return; }
  GOAL_TRY = 0;
  const x = L[0], g = x.g, mP = MESI[ymParse(x.P).m - 1];
  openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(255,201,77,.14)">${g.emoji || '🎯'}</div>
    <h3 style="font-size:20px;margin-top:12px">${x.inP ? `A ${mP.toLowerCase()} hai messo da parte meno` : `A ${mP.toLowerCase()} non hai messo da parte niente`}</h3>
    <div class="sm mut" style="margin-top:6px;line-height:1.5">Per «<b style="color:var(--txt)">${esc(g.name)}</b>» (${eur(num(g.target))} entro ${mLabel(g.deadline).toLowerCase()}) dovevi mettere da parte <b style="color:var(--txt)">${eur(x.qP)}</b>${x.inP ? `, ne hai messi ${eur(x.inP)}` : ''}: mancano ${eur(x.miss)}. Come vuoi recuperare?</div></div>
    <button class="gopt" data-act="goal-fix" data-id="${g.id}" data-v="more"><b>💪 Metto un po' di più ogni mese</b><span>Da ${eur(x.qP)} a ${eur(x.qNew)} al mese (+${eur(x.qNew - x.qP)}). La scadenza resta ${mLabel(g.deadline).toLowerCase()}.</span></button>
    <button class="gopt" data-act="goal-fix" data-id="${g.id}" data-v="long" data-dl="${x.newDl}"><b>📅 Allungo la scadenza</b><span>Da ${mLabel(g.deadline).toLowerCase()} a ${mLabel(x.newDl).toLowerCase()} (+${x.k} ${x.k === 1 ? 'mese' : 'mesi'}). Resti a circa ${eur(x.qExt)} al mese.</span></button>
    <button class="btn ghost full" style="margin-top:10px" data-act="goal-fix" data-id="${g.id}" data-v="later">Ci penso dopo</button>`);
}
// tutte le entrate di un mese, già arrivate e in arrivo (per la spiegazione di «Entrano»)
function incList(M){
  const t = todayStr(), out = [];
  if(baseIncomeIn(M)){ const d = S.payDay ? salDay(M) : ''; out.push({ e: '💶', name: payName(), d, v: baseIncomeIn(M), ok: !!d && salHits(d), acc: payKey() }); }
  for(const r of S.recur || []) if(r.type === 'in') for(const d of recurDates(r, M + '-01', M + '-31')) out.push({ e: '📥', name: r.name, d, v: num(r.amount), ok: d <= t && recurHits(r, d), acc: moneyKey(r.to) || 'bank' });
  for(const x of S.extraIncome || []) if(String(x.date).slice(0, 7) === M) out.push({ e: '🎁', name: x.note || 'Soldi ricevuti', d: x.date, v: num(x.amount), ok: x.date <= t, acc: xTo(x) || 'bank' });
  return out.sort((a, b) => String(a.d).localeCompare(String(b.d)));
}
function incInfo(M){
  const L = incList(M), A = L.filter(x => x.ok), W = L.filter(x => !x.ok), sum = a => a.reduce((s, x) => s + x.v, 0);
  const fd = d => { if(!d) return 'giorno non scritto'; const x = new Date(d + 'T12:00:00'); return `${WD[x.getDay()]} ${x.getDate()} ${MESI[x.getMonth()].slice(0, 3).toLowerCase()}`; };
  const row = x => `<div class="row between sm" style="margin:8px 0;gap:10px"><span>${x.e} ${esc(x.name)}<span class="xs mut" style="display:block">${fd(x.d)} · ${accName(x.acc)}${!x.ok && x.d && x.d <= todayStr() ? ' · non ancora arrivati' : ''}</span></span><b style="color:var(--a1);white-space:nowrap">+${eur(x.v)}</b></div>`;
  openModal(`<h3 style="font-size:20px">💶 Cosa vuol dire «Entrano»</h3>
    <div class="sm mut" style="margin-top:6px;line-height:1.5">È quanto ti entra in tutto ${aMe(mLabel(M).toLowerCase())}: stipendio, entrate fisse e soldi ricevuti.<br><b style="color:var(--txt)">Non sono tutti già sul conto.</b> Quelli già arrivati sono nel saldo; gli altri li aggiungo io il giorno stabilito, alle ore 11:00, e quando apri l'app ti chiedo se sono arrivati.</div>
    <div class="card" style="margin:14px 0 0;background:var(--card2)"><div class="row between"><b>✅ Già arrivati</b><b style="color:var(--a1)">${eur(sum(A))}</b></div>${A.length ? A.map(row).join('') : '<div class="xs mut" style="margin-top:8px">Ancora niente questo mese.</div>'}</div>
    <div class="card" style="margin:10px 0 0;background:var(--card2)"><div class="row between"><b>⏳ In arrivo</b><b>${eur(sum(W))}</b></div>${W.length ? W.map(row).join('') : '<div class="xs mut" style="margin-top:8px">Niente altro in arrivo questo mese.</div>'}</div>
    ${baseIncomeIn(M) && !S.payDay ? '<div class="xs mut" style="margin-top:10px;line-height:1.45">💡 Scrivi in <b>Conto → Impostazioni</b> in che giorno ti arriva lo stipendio: così lo aggiungo io al conto quel giorno.</div>' : ''}
    <button class="btn pri full" style="margin-top:16px" data-act="close">Ho capito</button>`);
}
// entrate fisse del mese M (per «Entrano»)
function recurInIn(M){ return (S.recur || []).filter(r => r.type === 'in' && recurDates(r, M + '-01', M + '-31').length).reduce((s, r) => s + num(r.amount), 0); }
// prossimi giorni: entrate e trasferimenti in arrivo (e quelli con la spunta non ancora spuntati)
function upcomingIn(n){
  const t = new Date(); t.setHours(0, 0, 0, 0); const out = [], from = dStr(new Date(t.getTime() - 31 * DAY)), to = dStr(new Date(t.getTime() + n * DAY));
  for(const r of S.recur || []) for(const d of recurDates(r, from > (S.autoFrom || from) ? from : (S.autoFrom || from), to)){
    const dd = new Date(d + 'T00:00:00'), i = Math.round((dd - t) / DAY);
    if(i < 0 && !r.manual) continue;               // automatiche dei giorni scorsi: già contate
    if(i <= 0 && recurHits(r, d)) continue;        // già arrivate / già spuntate
    out.push({ r, d: dd, i, v: num(r.amount) });
  }
  return out.sort((a, b) => a.d - b.d);
}
AUTO_SRC.push(() => {  // entrate fisse e trasferimenti automatici già scattati e non ancora confermati
  const out = [], from = S.autoFrom || todayStr(), to = todayStr();
  for(const r of S.recur || []){
    if(r.manual) continue;
    for(const d of recurDates(r, from, to)){ const k = r.id + '|' + d; if(dueTime(d) && !(S.autoAns && S.autoAns[k]) && !(S.duePaid && S.duePaid[k])) out.push({ k, d, v: r.type === 'in' ? num(r.amount) : -num(r.amount), name: r.type === 'in' ? r.name : 'Trasferimento', e: r.type === 'in' ? '📥' : '🔁', where: r.type === 'in' ? 'arrivati su ' + accName(moneyKey(r.to) || 'bank') : recurName(r).slice(2) }); }
  }
  return out;
});
function incForm(id){
  const r = id ? (S.recur || []).find(x => x.id === id) : null;
  openModal(`<h3 style="font-size:20px">📥 Entrata fissa</h3>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">Soldi che ti arrivano ogni mese in un giorno preciso: uno stipendio, quelli che ti manda qualcuno, un affitto che incassi… Li aggiungo dal giorno stabilito, mai prima.</div>
    <label>Da chi o per cosa</label><input id="ri-name" value="${r ? esc(r.name) : ''}" placeholder="Es. Giuseppe, stipendio, affitto" maxlength="40">
    <div class="inline"><div><label>Quanto (€)</label><input id="ri-amt" inputmode="decimal" value="${r ? esc(String(r.amount).replace('.', ',')) : ''}" placeholder="Es. 600"></div><div><label>Giorno del mese</label><input id="ri-day" inputmode="numeric" value="${r ? r.day : ''}" placeholder="Es. 5"></div></div>
    <div class="inline"><div><label>Dove arrivano</label>${accSel('ri-to', r ? r.to : defAccKey())}</div><div><label>A partire dal</label><input id="ri-start" type="date" value="${r ? r.start : todayStr()}"></div></div>
    ${autoToggle('ri-auto', r ? !r.manual : true, 'Il giorno stabilito, alle ore 11:00, li aggiungo da solo e quando apri l\'app ti chiedo se sono arrivati. Spento: li aggiungo solo quando metti la spunta in «In arrivo».')}
    <button class="btn pri full" style="margin-top:16px" data-act="ri-save" data-id="${id || ''}">Salva</button>
    ${id ? `<button class="btn ghost danger sm full" style="margin-top:8px" data-act="rec-del" data-id="${id}">🗑️ Elimina entrata fissa</button>` : ''}`);
  if(!r){ const n = $('#ri-name'); if(n) n.focus(); }
}
function moveForm(id){
  const keys = ['bank', ...(S.cash ? ['cash'] : []), ...accList().map(a => a.id)];
  if(keys.length < 2){ toast('Per trasferire soldi ti servono almeno due conti: tocca «＋ Aggiungi conto»', 3500); return; }
  const r = id ? (S.recur || []).find(x => x.id === id) || (S.moves || []).find(x => x.id === id) : null, monthly = !!(r && r.type);
  openModal(`<h3 style="font-size:20px">🔁 Trasferisci soldi</h3>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">Sposta soldi da un conto o una carta a un altro, per esempio dalla banca alla carta Hype. Il totale dei tuoi soldi non cambia.</div>
    <div class="inline"><div><label>Da</label>${accSel('mv-from', r ? r.from : keys[0])}</div><div><label>A</label>${accSel('mv-to', r ? r.to : keys[keys.length - 1])}</div></div>
    <label>Quanto (€)</label><input id="mv-amt" inputmode="decimal" value="${r ? esc(String(r.amount).replace('.', ',')) : ''}" placeholder="Es. 600">
    <label>Quando</label><div class="seg" id="mv-rep"><button type="button" class="${monthly ? '' : 'on'}" data-act="mv-rep" data-v="once">Una volta</button><button type="button" class="${monthly ? 'on' : ''}" data-act="mv-rep" data-v="month">Ogni mese</button></div>
    <div id="mv-once" ${monthly ? 'hidden' : ''}><label>Data</label><input id="mv-date" type="date" value="${r && !monthly ? r.date : todayStr()}"></div>
    <div id="mv-month" ${monthly ? '' : 'hidden'}><div class="inline"><div><label>Giorno del mese</label><input id="mv-day" inputmode="numeric" value="${monthly ? r.day : ''}" placeholder="Es. 5"></div><div><label>A partire dal</label><input id="mv-start" type="date" value="${monthly ? r.start : todayStr()}"></div></div>
      ${autoToggle('mv-auto', monthly ? !r.manual : true, 'Il giorno stabilito, alle ore 11:00, sposto i soldi da solo e quando apri l\'app ti chiedo se è giusto. Spento: li sposto solo quando metti la spunta in «In arrivo».')}</div>
    <label>Nota (facoltativa)</label><input id="mv-note" value="${r ? esc(r.note || r.name || '') : ''}" placeholder="Es. ricarica Hype" maxlength="40">
    <button class="btn pri full" style="margin-top:16px" data-act="mv-save" data-id="${id || ''}">Salva</button>
    ${id ? `<button class="btn ghost danger sm full" style="margin-top:8px" data-act="rec-del" data-id="${id}">🗑️ Elimina trasferimento</button>` : ''}`);
}
function recurCard(){
  const R = S.recur || [], lim = dStr(new Date(Date.now() - 60 * DAY)), M = (S.moves || []).filter(m => m.date >= lim).sort((a, b) => b.date.localeCompare(a.date));
  if(!R.length && !M.length) return '';
  const fd = d => String(d).split('-').reverse().slice(0, 2).join('/');
  return `<div class="card"><b>🔁 Entrate fisse e trasferimenti</b>
    ${R.map(r => `<button class="item" data-act="${r.type === 'in' ? 'ri-edit' : 'mv-edit'}" data-id="${r.id}" data-swdel="recur:${r.id}"><div class="ico">${r.type === 'in' ? '📥' : '🔁'}</div><div class="grow"><b class="sm">${esc(r.type === 'in' ? r.name : recurName(r).slice(2))}</b><div class="xs mut">ogni mese il ${r.day} · ${r.type === 'in' ? 'su ' + accName(moneyKey(r.to) || 'bank') : esc(r.note || r.name || 'trasferimento')} · ${r.manual ? 'con la spunta' : '⚡ automatico'}</div></div><div class="price" style="color:${r.type === 'in' ? 'var(--a1)' : 'var(--txt)'}">${r.type === 'in' ? '+' : ''}${eur(num(r.amount))}</div></button>`).join('')}
    ${M.map(m => `<button class="item" data-act="mv-edit" data-id="${m.id}" data-swdel="move:${m.id}"><div class="ico">🔁</div><div class="grow"><b class="sm">${accName(moneyKey(m.from) || 'bank')} → ${accName(moneyKey(m.to) || 'bank')}</b><div class="xs mut">${fd(m.date)}${m.note ? ' · ' + esc(m.note) : ''}</div></div><div class="price">${eur(num(m.amount))}</div></button>`).join('')}
  </div>`;
}
function recurAction(act, D, t){
  switch(act){
    case 'ri-new': incForm(); return true;
    case 'ri-edit': incForm(D.id); return true;
    case 'mv-new': moveForm(); return true;
    case 'mv-edit': moveForm(D.id); return true;
    case 'mv-rep': { const m = D.v === 'month'; document.querySelectorAll('#mv-rep button').forEach(b => b.classList.toggle('on', b === t)); $('#mv-once').hidden = m; $('#mv-month').hidden = !m; return true; }
    case 'ri-save': {
      const name = $('#ri-name').value.trim(), amount = num($('#ri-amt').value), day = parseInt($('#ri-day').value);
      if(!name){ toast('Scrivi da chi arrivano o per cosa'); return true; }
      if(badAmt(amount)) return true;
      if(!(day >= 1 && day <= 31)){ toast('Scrivi il giorno del mese (da 1 a 31)'); return true; }
      const v = { type: 'in', name, amount, day, to: $('#ri-to').value, start: $('#ri-start').value || todayStr(), manual: !$('#ri-auto').checked || undefined };
      S.recur = S.recur || [];
      const r = D.id && S.recur.find(x => x.id === D.id); if(r) Object.assign(r, v); else S.recur.push({ id: uid(), ...v });
      save(); closeModal(); ANIM = 'u'; render(); celebrate('📥', D.id ? 'Entrata modificata' : 'Entrata fissa aggiunta', `${esc(name)} · ogni mese il ${day}`, eur(amount), { burst: !D.id, ms: 1500 }); return true;
    }
    case 'mv-save': {
      const from = $('#mv-from').value, to = $('#mv-to').value, amount = num($('#mv-amt').value), note = $('#mv-note').value.trim(), m = $('#mv-month') && !$('#mv-month').hidden;
      if(from === to){ toast('Scegli due conti diversi'); return true; }
      if(badAmt(amount)) return true;
      S.recur = S.recur || []; S.moves = S.moves || [];
      S.recur = S.recur.filter(x => x.id !== D.id); S.moves = S.moves.filter(x => x.id !== D.id);  // se cambi da «una volta» a «ogni mese» (o viceversa)
      const id = D.id || uid();
      if(m){
        const day = parseInt($('#mv-day').value); if(!(day >= 1 && day <= 31)){ toast('Scrivi il giorno del mese (da 1 a 31)'); return true; }
        S.recur.push({ id, type: 'move', name: note, note, from, to, amount, day, start: $('#mv-start').value || todayStr(), manual: !$('#mv-auto').checked || undefined });
      } else S.moves.push({ id, from, to, amount, date: $('#mv-date').value || todayStr(), note });
      save(); closeModal(); ANIM = 'u'; render(); celebrate('🔁', 'Trasferimento salvato', `${accName(moneyKey(from) || 'bank')} → ${accName(moneyKey(to) || 'bank')}${m ? '<br>ogni mese' : ''}`, eur(amount), { burst: false, ms: 1500 }); return true;
    }
    case 'rec-del': askConfirm({ t: 'Eliminare?', s: 'I movimenti già passati non contano più nel saldo.', yes: () => { S.recur = (S.recur || []).filter(x => x.id !== D.id); S.moves = (S.moves || []).filter(x => x.id !== D.id); save(); render(); } }); return true;
  }
  return false;
}
function dueAction(act, D, t){
  if(act === 'corder-reset'){ UI.cardOrder = {}; saveUI(); refreshSettings(); render(); toast('↩️ Ordine di partenza rimesso', 1800); return true; }
  if(act === 'bday-ok'){ closeModal(); burst(50, ['💚', '🎉']); return true; }
  if(act === 'bday-del'){ delete S.bday; delete S.bdayShown; save(); refreshSettings(); toast('Compleanno tolto', 1500); return true; }
  if(act === 'sal-edit' || act === 'sal-busta' || act === 'sal-wait'){
    S.autoAns = S.autoAns || {}; S.autoWait = S.autoWait || {};
    if(act === 'sal-wait'){ S.autoWait[D.k] = todayStr(); save(); const r = t.closest('.autorow'); if(r) r.classList.add('done', 'no'); toast('⏳ Va bene, non lo conto. Te lo richiedo domani.', 2600); }
    else { salGotNow(D.k); S.autoAns[D.k] = 'ok'; delete S.autoWait[D.k]; salMark(D.k); save(); if(act === 'sal-busta') payslipQuick(D.m); closeModal(); ANIM = ''; render(); if(act === 'sal-edit') setTimeout(() => incomeForm(D.m), 360); return true; }
    if(!document.querySelector('#auto-list .autorow:not(.done)')) setTimeout(() => { closeModal(); ANIM = ''; render(); }, 500);
    return true;
  }
  if(act === 'inc-info'){ incInfo(D.m); return true; }
  if(act === 'info'){ infoShow(D.k, D.m, D.id); return true; }
  if(act === 'sal-set'){ salForm(); return true; }
  if(act === 'sf-mode'){ const r = D.v === 'rng'; document.querySelectorAll('#sf-mode button').forEach(b => b.classList.toggle('on', b === t)); $('#sf-day-box').style.display = r ? 'none' : ''; $('#sf-rng-box').style.display = r ? '' : 'none'; $('#sf-auto-box').style.display = r ? 'none' : ''; return true; }
  if(act === 'sal-save'){
    const rng = ($('#sf-mode .on') || {}).dataset.v === 'rng', day = id => parseInt(($('#' + id) || {}).value);
    let a = 0, b = 0;
    if(rng){ a = day('sf-a'); b = day('sf-b'); if(!(a >= 1 && a <= 31 && b >= 1 && b <= 31)){ toast('Scrivi il primo e l\'ultimo giorno (da 1 a 31)'); return true; } if(a >= b){ toast('Il primo giorno deve venire prima dell\'ultimo'); return true; } }
    else { b = day('sf-day'); if(!(b >= 1 && b <= 31)){ toast('Scrivi il giorno del mese (da 1 a 31)'); return true; } }
    // se lo stipendio di questo mese era già arrivato, resta arrivato anche con il giorno nuovo
    const M = ym(new Date()), oldD = S.payDay ? salDay(M) : '', had = !!oldD && oldD <= todayStr() && salHits(oldD), oldGot = oldD && S.salGot && S.salGot['sal|' + oldD];
    S.payDay = b; if(rng) S.payA = a; else delete S.payA; S.payTo = $('#sf-to').value;
    setPayMode(rng ? true : !$('#sf-auto').checked);
    const nd = salDay(M); if(had && nd !== oldD){ (S.duePaid = S.duePaid || {})['sal|' + nd] = Date.now(); (S.salGot = S.salGot || {})['sal|' + nd] = oldGot || oldD; }
    save(); closeModal(); ANIM = ''; render();
    toast(rng ? `✓ ${payName()} tra ${ilN(a)} e ${ilN(b)}: in quei giorni te lo ricordo e lo segni tu` : payManNow() ? '✓ ' + payName() + ' con la spunta: te lo ricordo e lo aggiungi tu quando arriva' : '⚡ ' + payName() + ' automatico: il ' + b + ' alle ore 11:00', 3000); return true;
  }
  if(act === 'sal-tick'){
    S.duePaid = S.duePaid || {}; S.duePaid[D.k] = Date.now(); (S.salGot = S.salGot || {})[D.k] = todayStr(); save();
    t.classList.add('on'); t.textContent = '✓'; const row = t.closest('.uprow');
    setTimeout(() => { if(row){ row.style.height = row.offsetHeight + 'px'; void row.offsetWidth; row.classList.add('gone'); } }, 380);
    setTimeout(() => { ANIM = ''; render(); }, 720);
    salMark(D.k); save(); typeof sfx === 'function' && sfx('money'); burst(50, ['💶', '✨', '💚']);
    toast(`💶 ${payName()} aggiunto al conto. Ti sei sbagliato? Hai 20 minuti per annullare (anche da «In arrivo») <button class="undo" data-act="sal-untick" data-k="${esc(D.k)}">Annulla</button>`, 6000); return true;
  }
  if(act === 'sal-untick'){ typeof sfx === 'function' && sfx('undo'); salUndo(D.k); save(); ANIM = ''; render(); document.querySelectorAll('.toast').forEach(x => x.remove()); toast('↩️ Annullato: ' + payWord() + ' torna «in arrivo», come prima', 2600); return true; }
  if(act === 'sal-undo-ask'){ const k = D.k; askConfirm({ e: '↩️', t: `${payName()} non ancora arrivato?`, s: 'Lo tolgo dal conto e torna «in arrivo», come se non l\'avessi mai segnato. Quando arriva davvero lo segni di nuovo con ✓.', yesTxt: 'Sì, toglilo', noTxt: 'No, è arrivato', yes: () => { salUndo(k); save(); ANIM = ''; render(); toast('↩️ Tolto: ' + payWord() + ' torna «in arrivo»', 2600); } }); return true; }
  if(act === 'goal-buy'){
    const g = goalById(D.id); if(!g) return true;
    if(D.v === 'later'){ g.buyLater = todayStr(); save(); closeModal(); return true; }
    g.buyDone = true;
    if(D.v === 'ok'){ const x = goalOne(g); if(x.left > 0) (S.deposits = S.deposits || []).push({ id: uid(), goalId: g.id, date: todayStr(), amount: x.left, note: 'Preso!' }); save(); closeModal(); TAB = 'goal'; ANIM = 'u'; render(); celebrate(g.emoji || '🎯', 'Obiettivo raggiunto!', esc(g.name), '', { burst: true, ms: 1900 }); setTimeout(() => toast('Quando paghi, segna la spesa con ＋', 3200), 2100); return true; }
    save(); closeModal(); return true;
  }
  if(act === 'goal-fix'){
    const g = goalById(D.id), cur = ym(new Date()); if(!g) return true;
    if(D.v === 'later'){ S.goalLater = todayStr(); save(); closeModal(); return true; }
    (S.goalAsk = S.goalAsk || {})[g.id] = cur;
    if(D.v === 'long'){ g.deadline = D.dl; save(); closeModal(); ANIM = ''; render(); celebrate(g.emoji || '🎯', 'Scadenza spostata', esc(g.name) + ': ' + mLabel(D.dl).toLowerCase(), '', { burst: false, ms: 1600 }); }
    else { save(); closeModal(); ANIM = ''; render(); celebrate('💪', 'Si recupera!', 'Da questo mese la quota di «' + esc(g.name) + '» è un po\' più alta', '', { burst: false, ms: 1800 }); }
    GOAL_T = setTimeout(goalAsk, 2200); return true;
  }
  if(act === 'auto-ans' || act === 'auto-all'){
    S.autoAns = S.autoAns || {};
    const rows = act === 'auto-all' ? [...document.querySelectorAll('#auto-list .autorow:not(.done)')] : [t.closest('.autorow')];
    rows.forEach(r => { if(!r) return; const b = r.querySelector('[data-k]'), v = act === 'auto-all' ? 'ok' : D.v; if(v === 'ok'){ salGotNow(b.dataset.k); if(String(b.dataset.k).indexOf('sal|') === 0){ salMark(b.dataset.k); setTimeout(() => toast(`💶 ${payName()} segnato come arrivato. Ti sei sbagliato? Hai 20 minuti per annullare (anche da «In arrivo») <button class="undo" data-act="sal-untick" data-k="${esc(b.dataset.k)}">Annulla</button>`, 7000), 650); } } S.autoAns[b.dataset.k] = v; if(S.autoWait) delete S.autoWait[b.dataset.k]; r.classList.add('done', v); });
    save();
    if(!document.querySelector('#auto-list .autorow:not(.done)')) setTimeout(() => { closeModal(); ANIM = ''; render(); }, act === 'auto-all' ? 150 : 500);
    else setTimeout(() => { ANIM = ''; render(); }, 500);   // la pagina dietro si aggiorna subito (conto e «In arrivo»)
    return true;
  }
  // pagamento che dovevi fare (avevi detto «No» o non l'hai ancora spuntato): lo paghi, lo togli o modifichi la spesa
  if(act === 'due-menu'){
    const it = S.items.find(x => x.id === D.id); if(!it) return true;
    const dd = new Date(D.d + 'T00:00:00'), i = Math.round((dd - new Date(todayStr() + 'T00:00:00')) / DAY), v = chargeIn(it, D.d.slice(0, 7));
    openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(255,92,122,.14)">⚠️</div><h3 style="font-size:20px;margin-top:12px">${esc(it.name)} · ${eur(v)}</h3>
      <div class="sm mut" style="margin-top:6px;line-height:1.45">Dovevi pagarla <b style="color:var(--red)">${lateWhen(i, dd)}</b>${it.manual ? '' : ' (avevi detto che non è scesa dal conto)'}. Finché non la paghi la tengo da parte: Spiccio non te la fa spendere.</div></div>
      <button class="btn pri full" style="margin-top:16px" data-act="due-pay2" data-id="${it.id}" data-d="${D.d}">✓ L'ho pagata</button>
      <div class="xs mut" style="text-align:center;margin-top:5px">${it.manual ? 'La segno come pagata e la tolgo dal conto' : 'La tolgo dal conto con la data di oggi'}</div>
      <button class="btn full danger" style="margin-top:10px" data-act="due-skip" data-id="${it.id}" data-d="${D.d}">Non la pago, toglila</button>
      <div class="xs mut" style="text-align:center;margin-top:5px">Per esempio se l'hai disdetta: sparisce da «In arrivo» e non la conto più</div>
      <button class="btn full ghost" style="margin-top:10px" data-edit="${it.id}">✏️ Modifica la spesa fissa</button>`);
    return true;
  }
  if(act === 'due-skip'){
    const it = S.items.find(x => x.id === D.id); if(!it) return true;
    const k = it.id + '|' + D.d; (S.dueSkip = S.dueSkip || {})[k] = Date.now(); DUE_SKIP = k; save(); typeof sfx === 'function' && sfx('undo');
    closeModal(); ANIM = ''; render();
    toast(`⏭️ «${esc(it.name)}» del ${dMon(D.d)} tolta: non la conto più <button class="undo" data-act="due-unskip">Annulla</button>`, 5000);
    return true;
  }
  if(act === 'due-unskip'){
    if(DUE_SKIP && S.dueSkip){ delete S.dueSkip[DUE_SKIP]; DUE_SKIP = null; save(); ANIM = ''; render(); }
    document.querySelectorAll('.toast').forEach(x => x.remove()); toast('↩️ Rimessa tra quelle da pagare', 1600);
    return true;
  }
  if(act === 'due-paid' || act === 'due-pay2'){
    const it = S.items.find(x => x.id === D.id) || (S.recur || []).find(x => x.id === D.id); if(!it) return true;
    S.duePaid = S.duePaid || {};
    const lim = dStr(new Date(Date.now() - 400 * DAY));
    for(const k of Object.keys(S.duePaid)) if(String(k.split('|')[1]) < lim) delete S.duePaid[k];
    const k = D.d ? it.id + '|' + D.d : dueKey(it, new Date()); S.duePaid[k] = Date.now(); DUE_UNDO = k;
    if(autoNo(k)) (S.duePaidLate = S.duePaidLate || {})[k] = 1;   // avevi detto «No»: la banca la scala adesso, la tolgo dal conto con la data di oggi
    save(); typeof sfx === 'function' && sfx(it.type === 'in' ? 'money' : 'tick');
    if(act === 'due-pay2') closeModal();
    t.classList.add('on'); t.textContent = '✓';
    const row = t.closest('.uprow');
    setTimeout(() => { if(row){ row.style.height = row.offsetHeight + 'px'; void row.offsetWidth; row.classList.add('gone'); } }, 380);
    setTimeout(() => { ANIM = ''; render(); }, 720);
    toast(`✅ «${esc(it.type === 'move' ? 'Trasferimento' : it.name)}» ${it.type === 'in' ? 'arrivato' : it.type === 'move' ? 'fatto' : 'pagato'}, lo tolgo da «In arrivo» <button class="undo" data-act="due-undo">Annulla</button>`, 4500);
    return true;
  }
  if(act === 'due-undo'){
    typeof sfx === 'function' && sfx('undo');
    if(DUE_UNDO && S.duePaid){ delete S.duePaid[DUE_UNDO]; if(S.duePaidLate) delete S.duePaidLate[DUE_UNDO]; DUE_UNDO = null; save(); render(); }
    document.querySelectorAll('.toast').forEach(x => x.remove()); toast('↩️ Rimesso tra quelli da pagare', 1600);
    return true;
  }
  // «Pago più avanti» in contanti: la paghi quando vuoi (con l'importo giusto e quello che hai vinto), non la paghi più, o modifichi la spesa
  if(act === 'wait-menu'){
    const it = S.items.find(x => x.id === D.id); if(!it) return true;
    const T = todayStr(), pd = it.payDate || T;
    openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(255,217,61,.14)">💵</div><h3 style="font-size:20px;margin-top:12px">${esc(it.name)} · ${eur(num(it.amount))}</h3>
      <div class="sm mut" style="margin-top:6px;line-height:1.45">Spesa del ${dMon(it.date)}, da pagare in contanti ${pd < T ? `(dovevi pagarla il <b style="color:var(--red)">${dMon(pd)}</b>)` : pd === T ? '<b>oggi</b>' : `il <b>${dMon(pd)}</b>`}. Dai contanti la tolgo solo quando tocchi «Pagata».</div></div>
      <label>Quanto hai pagato?</label><input id="wp-amt" inputmode="decimal" value="${num(it.amount).toFixed(2).replace('.', ',')}">
      <label>Hai vinto o ti hanno ridato dei soldi? <span class="xs mut">(se no, lascia vuoto)</span></label><input id="wp-win" inputmode="decimal" placeholder="Es. 1,20">
      <div class="xs mut" style="margin-top:5px;line-height:1.4">Li aggiungo ai contanti, tra i soldi ricevuti.</div>
      <button class="btn pri full" style="margin-top:16px" data-act="wait-ok" data-id="${it.id}">✓ Pagata, togli i contanti adesso</button>
      <button class="btn full danger" style="margin-top:10px" data-act="wait-del" data-id="${it.id}">Non la pago, eliminala</button>
      <div class="xs mut" style="text-align:center;margin-top:5px">I contanti restano come sono e la spesa sparisce</div>
      <button class="btn full ghost" style="margin-top:10px" data-edit="${it.id}">✏️ Modifica la spesa</button>`);
    return true;
  }
  if(act === 'wait-ok'){
    const it = S.items.find(x => x.id === D.id); if(!it) return true;
    const a = num(($('#wp-amt') || {}).value), w = num(($('#wp-win') || {}).value);
    if(!(a > 0)){ toast('✏️ Scrivi quanto hai pagato. Se non l\'hai pagata tocca «Non la pago, eliminala»', 3000); return true; }
    if(w < 0){ toast('✏️ I soldi vinti non possono essere sotto zero', 2500); return true; }
    WAIT_UNDO = { id: it.id, amount: it.amount, x: null };
    it.amount = Math.round(a * 100) / 100; it.paidOn = todayStr(); it.paidAt = Date.now();
    if(w > 0){ const x = { id: uid(), date: todayStr(), amount: Math.round(w * 100) / 100, note: `${it.name} · soldi vinti o ridati`, to: 'cash' }; (S.extraIncome = S.extraIncome || []).push(x); WAIT_UNDO.x = x.id; }
    save(); closeModal(); typeof sfx === 'function' && sfx('tick'); ANIM = ''; render();
    toast(`✅ «${esc(it.name)}» pagata: −${eur(it.amount)} dai contanti${w > 0 ? `, +${eur(w)} aggiunti` : ''} <button class="undo" data-act="wait-undo">Annulla</button>`, 6000);
    return true;
  }
  if(act === 'wait-undo'){
    const U = WAIT_UNDO, it = U && S.items.find(x => x.id === U.id);
    if(it){ it.amount = U.amount; delete it.paidOn; delete it.paidAt; if(U.x) S.extraIncome = (S.extraIncome || []).filter(x => x.id !== U.x); WAIT_UNDO = null; save(); typeof sfx === 'function' && sfx('undo'); ANIM = ''; render(); }
    document.querySelectorAll('.toast').forEach(x => x.remove()); toast('↩️ Rimessa tra quelle da pagare', 1600);
    return true;
  }
  if(act === 'wait-del'){
    const it = S.items.find(x => x.id === D.id); if(!it) return true;
    askConfirm({ t: `Eliminare «${esc(it.name)}»?`, s: 'Non l\'hai pagata: la tolgo da Spese e da «In arrivo». I contanti restano come sono.', yes: () => { S.items = S.items.filter(x => x.id !== it.id); save(); closeModal(); ANIM = ''; render(); toast(`🗑️ «${esc(it.name)}» eliminata`, 2200); } });
    return true;
  }
  return false;
}
/* ---------- devi dare: i soldi che devi ridare a qualcuno, con promemoria ---------- */
if(UI.dial.debt === undefined) UI.dial.debt = 1;
DIAL_ALL.splice(2, 0, ['debt', '🫴 Devo dei soldi']);
AI_CHIPS.splice(AI_CHIPS.length - 1, 0, ['debts', '🫴 A chi devo soldi?']);
let DEBT_UNDO = null, DEBT_LAST = 0;
function debtsOpen(){ return (S.debts || []).filter(x => !x.paid).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.at || 0) - (b.at || 0)); }
function debtTot(){ return Math.round(debtsOpen().reduce((s, x) => s + num(x.amt), 0) * 100) / 100; }
function debtDays(x){ if(!x.due) return null; const t = new Date(); t.setHours(0, 0, 0, 0); return Math.round((new Date(x.due + 'T00:00:00') - t) / DAY); }
function debtAge(x){ const t = new Date(); t.setHours(0, 0, 0, 0); const a = new Date(x.at || Date.now()); a.setHours(0, 0, 0, 0); return Math.round((t - a) / DAY); }
function debtIsDue(x){ const n = debtDays(x); return n !== null && n <= 0; }
function debtDueTxt(due){
  const n = debtDays({ due }); if(n === null) return '';
  if(n < 0) return n === -1 ? 'era per ieri' : `era per il ${spDay(due)}`;
  if(n === 0) return 'entro oggi';
  if(n === 1) return 'entro domani';
  const t = new Date(due + 'T00:00:00'); return `entro ${WD[t.getDay()]} ${t.getDate()}`;
}
function debtWhen(x){
  const n = debtDays(x);
  if(n === null){ const a = debtAge(x); return a >= 7 ? `<span class="pill soon">da ${a} giorni</span>` : `<span class="mut">${a <= 0 ? 'segnato oggi' : a === 1 ? 'da ieri' : 'da ' + a + ' giorni'} · quando capita</span>`; }
  if(n < 0) return `<span class="pill off">${n === -1 ? 'era per ieri' : 'scaduto da ' + (-n) + ' giorni'}</span>`;
  if(n === 0) return '<span class="pill soon">🔔 entro oggi</span>';
  if(n === 1) return '<span class="pill soon">entro domani</span>';
  return `<span class="mut">${debtDueTxt(x.due)}${n <= 7 ? ' · tra ' + n + ' giorni' : ''}</span>`;
}
function debtPeople(L){ return [...new Set(L.map(x => String(x.name).trim().toLowerCase()))].length; }
// riquadro "Devi dare" (Riepilogo e Conto)
function debtCard(){
  const L = debtsOpen(); if(!L.length) return '';
  const due = L.filter(debtIsDue), show = L.slice(0, 5), np = debtPeople(L);
  const head = due.length === 1 ? `🔔 ${debtDays(due[0]) < 0 ? 'È già passato il giorno: devi' : 'Oggi devi'} ridare <b>${eur(num(due[0].amt))}</b> a <b>${esc(due[0].name)}</b>`
    : due.length ? `🔔 Entro oggi devi ridare i soldi a <b>${debtPeople(due)} persone</b>`
    : `${np === 1 ? '1 persona' : np + ' persone'} · quando li ridai, tocca il cerchio`;
  return `<div class="card debt ${due.length ? 'due' : ''}" id="t-debt">
    <div class="row between"><b>${due.length ? '<span class="bell">🔔</span>' : '🫴'} Devi dare</b><b style="font-size:21px;color:var(--warn)">${eur(debtTot())}</b></div>
    <div class="xs ${due.length ? '' : 'mut'}" style="margin-top:3px;line-height:1.4">${head}</div>
    <div class="ow-exp">${show.map(x => `<div class="ow-p dbrow ${debtIsDue(x) ? 'late' : ''}">
      <button class="tick dbtick" data-act="debt-tick" data-id="${x.id}" aria-label="Li ho ridati"></button>
      ${spAv(x.name)}
      <button class="grow dbmain" data-act="debt-edit" data-id="${x.id}"><b>${esc(x.name)}</b>${x.what ? ` <span class="xs mut">· ${esc(x.what)}</span>` : ''}<div class="xs" style="margin-top:3px">${debtWhen(x)}</div></button>
      <b class="ow-a">${eur(num(x.amt))}</b></div>`).join('')}
      ${L.length > show.length ? `<div class="xs mut" style="margin-top:10px">…e altri ${L.length - show.length}: chiedi a Spiccio «a chi devo soldi?»</div>` : ''}</div>
    <div class="db-foot"><span class="xs mut">🔔 Per ora te lo ricordo qui. Con l'app ufficiale arriveranno le notifiche.</span><button class="btn sm" data-act="debt-new">＋ Aggiungi</button></div>
  </div>`;
}
// nel Riepilogo: se c'è da ridare qualcosa oggi va in cima
function debtsHome(){ return debtsOpen().some(debtIsDue) ? debtCard() + owedCard() : owedCard() + debtCard(); }
function debtNames(){
  const seen = new Set(), out = [];
  for(const n of [...(S.debts || []).slice().reverse().map(x => x.name), ...spRecent()]){ const v = String(n || '').trim(), k = v.toLowerCase(); if(v && !seen.has(k)){ seen.add(k); out.push(v); } }
  return out.slice(0, 8);
}
function debtForm(id){
  const x = id ? (S.debts || []).find(y => y.id === id) : null;
  const t0 = new Date(), dd = k => { const t = new Date(t0); t.setDate(t.getDate() + k); return dStr(t); };
  const due = x ? x.due || '' : '', W = [['', 'Quando capita'], [dd(0), 'Oggi'], [dd(1), 'Domani'], [dd(7), 'Tra una settimana']];
  const names = debtNames();
  openModal(`<h3 style="font-size:20px">🫴 ${x ? 'Soldi da ridare' : 'Devo dei soldi'}</h3>
    <div class="sm mut" style="margin-top:4px;line-height:1.45">Qualcuno ha pagato per te (pizza, cinema…) o ti ha prestato dei soldi? Segnalo qui: te lo ricordo io.</div>
    <label>A chi?</label><input id="db-name" placeholder="Es. Gianluca" autocomplete="off" value="${x ? esc(x.name) : ''}">
    ${names.length ? `<div class="sp-chips">${names.map(n => `<button type="button" class="chip" data-act="db-name" data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div>` : ''}
    <label>Quanto gli devi? (€)</label><input id="db-amt" inputmode="decimal" placeholder="Es. 15" value="${x ? esc(String(x.amt).replace('.', ',')) : ''}">
    <label>Per cosa? (facoltativo)</label><input id="db-what" placeholder="Es. Pizza, cinema, prestito" value="${x ? esc(x.what || '') : ''}">
    <label>Entro quando?</label>
    <div class="db-when">${W.map(([v, l]) => `<button type="button" class="chip ${v === due ? 'on' : ''}" data-act="db-when" data-v="${v}">${l}</button>`).join('')}</div>
    <input type="date" id="db-due" value="${due}">
    <div class="card db-note">🔔 Ogni volta che apri Resto ti ricordo i soldi da ridare, e il giorno della scadenza te li metto in evidenza.<div style="margin-top:6px"><b>Con l'app ufficiale arriveranno anche le notifiche sul telefono.</b></div></div>
    <div class="xs mut" style="margin-top:10px;line-height:1.4">Finché non li ridai, li tolgo da quello che puoi spendere: non sono soldi tuoi.</div>
    <button class="btn pri full" style="margin-top:16px" data-act="debt-save" data-id="${x ? x.id : ''}">${x ? 'Salva' : 'Ricordamelo'}</button>
    ${x ? `<button class="btn ghost sm full danger" style="margin-top:10px" data-act="debt-del" data-id="${x.id}">🗑️ Elimina promemoria</button>` : ''}`);
  const di = $('#db-due'); if(di) di.addEventListener('change', () => document.querySelectorAll('.db-when .chip').forEach(c => c.classList.toggle('on', c.dataset.v === di.value)));
  if(!x) { const n = $('#db-name'); if(n) n.focus(); }
}
function debtPayAsk(id){
  const x = (S.debts || []).find(y => y.id === id); if(!x) return;
  const opts = [['__cash', '💵', 'Contanti', S.cash ? 'li tolgo dai contanti' : 'li tolgo insieme alla banca']]
    .concat(S.cards.slice(0, 3).map(c => [c.id, '💳', esc(c.name), 'li tolgo ' + accFrom(accKeyOf({ cardId: c.id }))]))
    .concat([['__pos', '🏦', S.cards.length ? 'Bonifico o altro' : 'Carta o bonifico', 'anche Satispay, PayPal…']]);
  openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(255,201,77,.14)">🫴</div>
    <h3 style="font-size:20px;margin-top:12px">Hai ridato ${eur(num(x.amt))} a ${esc(x.name)}?</h3>
    ${x.what ? `<div class="sm mut" style="margin-top:4px">per «${esc(x.what)}»</div>` : ''}</div>
    <label style="margin-top:18px">Come glieli hai dati?</label>
    <div class="ityp">${opts.map(([v, e, l, s]) => `<button type="button" data-act="debt-paid" data-id="${x.id}" data-via="${v}"><span class="ie">${e}</span><span><b>${l}</b><small>${s}</small></span></button>`).join('')}</div>
    <div class="xs mut" style="margin-top:12px;line-height:1.4;text-align:center">La segno come spesa di oggi, così i conti tornano.</div>
    <button class="btn ghost sm full" style="margin-top:12px" data-act="close-modal">Non ancora</button>`);
}
function aiDebts(){
  const L = debtsOpen();
  if(!L.length) return aiSay('🫴 In questo momento non devi soldi a nessuno. 👌<div style="margin-top:6px">Se qualcuno paga per te (pizza, cinema…) o ti presta dei soldi, da <b>＋ → 🫴 Devo dei soldi</b> lo segni e te lo ricordo io ogni volta che apri Resto.</div>');
  const by = {};
  for(const x of L){ const k = String(x.name).trim().toLowerCase(); const r = by[k] = by[k] || { n: String(x.name).trim(), v: 0, w: [], due: '' }; r.v += num(x.amt); if(x.what) r.w.push(x.what); if(x.due && (!r.due || x.due < r.due)) r.due = x.due; }
  const rows = Object.values(by).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.v - a.v), tot = rows.reduce((s, r) => s + r.v, 0);
  aiSay(`🫴 Devi ridare in tutto <b>${eur(tot)}</b>:${rows.map(r => `<div style="margin-top:6px">• <b>${esc(r.n)}</b>: ${eur(r.v)}${r.w.length ? ` <span class="xs mut">(${esc([...new Set(r.w)].join(', '))})</span>` : ''}${r.due ? ` <span class="xs" style="color:var(--warn)">${debtDueTxt(r.due)}</span>` : ''}</div>`).join('')}<div class="xs mut" style="margin-top:8px">Li ho già tolti da quello che puoi spendere. Quando li ridai, tocca il cerchio in «Devi dare» nel Riepilogo. 🔔 Con l'app ufficiale arriveranno anche le notifiche.</div>`);
}
// promemoria quando apri Resto (le notifiche vere arriveranno con l'app ufficiale)
function debtRemind(){
  if(Date.now() - DEBT_LAST < 3 * 3600e3 || $('#modal')) return;
  const L = debtsOpen().filter(x => { const n = debtDays(x); return n !== null ? n <= 1 : debtAge(x) >= 7; }); if(!L.length) return;
  DEBT_LAST = Date.now();
  const x = L[0], n = debtDays(x), v = `<b>${eur(num(x.amt))}</b> a <b>${esc(x.name)}</b>`;
  toast(debtPeople(L) > 1 ? `🔔 Promemoria: devi ridare i soldi a <b>${esc([...new Set(L.map(y => String(y.name).trim()))].slice(0, 3).join(', '))}</b>`
    : n === null ? `🔔 Ricordati: devi ancora ridare ${v}` : n < 0 ? `🔔 Promemoria: dovevi ridare ${v}` : n === 0 ? `🔔 Promemoria: oggi devi ridare ${v}` : `🔔 Promemoria: domani devi ridare ${v}`, 4500);
}
whenUnlocked(debtRemind, 1500);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(debtRemind, 900); });
function debtAction(act, D, t){
  const find = () => (S.debts || []).find(x => x.id === D.id);
  switch(act){
    case 'debt-new': debtForm(); return true;
    case 'debt-edit': debtForm(D.id); return true;
    case 'db-name': { const n = $('#db-name'); if(n) n.value = D.name; const a = $('#db-amt'); if(a && !a.value) a.focus(); return true; }
    case 'db-when': { const di = $('#db-due'); if(di) di.value = D.v || ''; document.querySelectorAll('.db-when .chip').forEach(c => c.classList.toggle('on', c === t)); return true; }
    case 'debt-save': {
      const name = ($('#db-name').value || '').trim(), amt = num($('#db-amt').value), what = ($('#db-what').value || '').trim(), due = $('#db-due').value || '';
      if(!name){ toast('Scrivi a chi devi i soldi'); $('#db-name').focus(); return true; }
      if(!amt){ toast('Scrivi quanto gli devi'); $('#db-amt').focus(); return true; }
      S.debts = S.debts || [];
      let x = D.id ? find() : null;
      if(x) Object.assign(x, { name, amt, what, due }); else { x = { id: uid(), name, amt, what, due, at: Date.now(), paid: '' }; S.debts.push(x); }
      save(); closeModal(); ANIM = 'u'; render();
      celebrate('🫴', D.id ? 'Promemoria aggiornato' : 'Te lo ricordo io', esc(name) + (what ? ' · ' + esc(what) : '') + (due ? ' · ' + debtDueTxt(due) : ''), eur(amt), { burst: false, ms: 1700 });
      return true; }
    case 'debt-del': {
      const x = find(); if(!x) return true;
      askConfirm({ e: '🗑️', t: 'Eliminare questo promemoria?', s: `${eur(num(x.amt))} da ridare a ${esc(x.name)}. Non la segno come spesa.`, yesTxt: 'Sì, elimina', noTxt: 'No',
        yes: () => { S.debts = S.debts.filter(y => y.id !== x.id); save(); ANIM = 'u'; render(); toast('🗑️ Promemoria eliminato', 1600); }, no: () => debtForm(x.id) });
      return true; }
    case 'debt-tick': debtPayAsk(D.id); return true;
    case 'debt-paid': {
      const x = find(); if(!x) return true;
      const date = todayStr(), what = x.what || 'Soldi';
      const it = { id: uid(), name: `${what} · ridati a ${x.name}`, amount: num(x.amt), freq: 'una', cat: guessCat(what) || 'altro', cardId: D.via, day: Number(date.slice(8, 10)), start: date.slice(0, 7), date, time: nowHM(), place: '', months: 1, end: '', notes: `🫴 Soldi ridati a ${x.name}`, active: true, debt: x.id };
      S.items.push(it);
      Object.assign(x, { paid: D.via === '__cash' ? 'cash' : 'bank', paidAt: Date.now(), paidDate: date, itemId: it.id });
      const lim = Date.now() - 60 * DAY; S.debts = S.debts.filter(y => !y.paid || (y.paidAt || 0) > lim);
      DEBT_UNDO = x.id; save(); closeModal(); ANIM = 'u'; render();
      const where = D.via === '__cash' && S.cash ? 'tolti dai contanti 💵' : S.balance ? 'tolti dalla banca 🏦' : 'segnati come spesa di oggi';
      if(!debtsOpen().length && (S.debts || []).length > 1) celebrate('🎉', 'Non devi più niente a nessuno!', esc(x.name) + ' · ' + where, '−' + eur(num(x.amt)), { big: true, emojis: ['🎉', '🫴', '✨'], ms: 2200 });
      else celebrate('✅', 'Ridati a ' + esc(x.name), where, '−' + eur(num(x.amt)), { burst: false, ms: 1600 });
      setTimeout(() => toast(`✅ Soldi ridati a ${esc(x.name)} <button class="undo" data-act="debt-undo">Annulla</button>`, 4500), 1700);
      return true; }
    case 'debt-undo': {
      const x = (S.debts || []).find(y => y.id === DEBT_UNDO);
      if(x){ S.items = S.items.filter(it => it.id !== x.itemId); x.paid = ''; delete x.paidAt; delete x.paidDate; delete x.itemId; DEBT_UNDO = null; save(); ANIM = ''; render(); }
      document.querySelectorAll('.toast').forEach(y => y.remove()); toast('↩️ Rimesso tra i soldi da ridare', 1600);
      return true; }
  }
  return false;
}
