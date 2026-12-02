/* =========================================================
   🤖 Importa dalla tua IA (ChatGPT, Claude, Gemini, DeepSeek…)
   Chi ha già parlato dei suoi soldi con un'IA copia il nostro messaggio, lo manda alla sua IA
   e incolla qui la risposta (o sceglie il file): Resto si compila da solo.
   Tutto resta sul telefono: il testo lo legge solo l'app.
   ========================================================= */
const IMP_FREQ = { settimanale: 'settimanale', settimana: 'settimanale', weekly: 'settimanale', mensile: 'mensile', mese: 'mensile', monthly: 'mensile',
  bimestrale: 'bimestrale', bimestre: 'bimestrale', trimestrale: 'trimestrale', trimestre: 'trimestrale', quarterly: 'trimestrale',
  semestrale: 'semestrale', semestre: 'semestrale', annuale: 'annuale', anno: 'annuale', annuo: 'annuale', yearly: 'annuale' };
const IMP_INC = { stipendio: 'stip', pensione: 'stip', paghetta: 'pag', ogni_tanto: 'var', 'ogni tanto': 'var', niente: 'none', nessuna: 'none' };
let IMP = null;   // dati letti, in attesa di conferma
let IMP_UNDO = null;   // per annullare l'ultima importazione
let IMP_RAW = '';   // il testo incollato (per tornare indietro)

function impPrompt(){
  return `Ciao! Mi serve un riassunto completo dei miei soldi da importare nell'app «Resto». Usa tutto quello che sai di me dalle nostre chat e dalla tua memoria: saldo in banca, contanti, altri conti, entrate, spese fisse, rate, spese fatte, carte, obiettivi di risparmio e soldi che devo ridare.

Rispondi con UN SOLO blocco di codice JSON, senza testo prima o dopo, con esattamente questa struttura.

REGOLE
- Importi in euro come numeri, con il punto per i decimali (es. 13.99), senza il simbolo €.
- Date nel formato AAAA-MM-GG, mesi nel formato AAAA-MM.
- Se un dato non lo conosci lascia "" oppure 0 oppure la lista vuota []. NON inventare niente.
- Delle carte scrivi solo il nome (es. "Postepay") e al massimo le ultime 4 cifre. MAI il numero intero, MAI CVV, PIN o IBAN.
- "frequenza" deve essere una di: settimanale, mensile, bimestrale, trimestrale, semestrale, annuale.
- "categoria" deve essere una di: cibo, spesa, bollette, casa, telefono, auto, streaming, app, gaming, shopping, palestra, salute, assicurazioni, rate, regali, altro.
- "carta" è il nome di una carta della lista "carte", oppure "contanti".
- "conto" è "banca" oppure il nome di uno degli "altri_conti".
- "entrata.tipo" è uno di: stipendio, pensione, paghetta, ogni_tanto, niente.
- "giorno" è il giorno del mese (da 1 a 31) in cui arriva o si paga.
- "dal" è il mese da cui pago quella spesa fissa.
- "aggiornato_al" è la data a cui si riferiscono i saldi.
- In "spese" metti quelle degli ultimi 3 mesi che conosci (massimo 300).
- I nomi negli esempi (Netflix, Conad, Gianluca…) sono solo esempi: metti i miei dati veri e togli le righe che non mi riguardano.

{
  "formato": "resto-import",
  "versione": 1,
  "nome": "Mamma",
  "aggiornato_al": "${todayStr()}",
  "soldi": {
    "banca": 0,
    "contanti": 0,
    "altri_conti": [ { "nome": "PostePay", "saldo": 0 } ]
  },
  "entrata": { "tipo": "pensione", "importo": 0, "giorno": 0 },
  "entrate_fisse": [ { "nome": "Affitto del box", "importo": 0, "giorno": 0, "conto": "banca" } ],
  "carte": [ { "nome": "Postepay", "ultime4": "", "conto": "banca" } ],
  "spese_fisse": [ { "nome": "Netflix", "importo": 0, "frequenza": "mensile", "giorno": 0, "dal": "2025-01", "categoria": "streaming", "carta": "Postepay" } ],
  "rate": [ { "nome": "Lavatrice", "importo": 0, "giorno": 0, "prima_rata": "2026-01", "numero_rate": 12, "carta": "Postepay" } ],
  "spese": [ { "data": "2026-11-28", "ora": "10:30", "nome": "Conad", "importo": 0, "categoria": "spesa", "carta": "contanti" } ],
  "obiettivi": [ { "nome": "Regali di Natale", "emoji": "🎁", "obiettivo": 0, "entro": "2026-12", "messi_da_parte": 0 } ],
  "devo_dare": [ { "nome": "Gianluca", "importo": 0, "per": "cinema", "entro": "" } ]
}

Dopo il blocco di codice non scrivere altro: tocco «Copia» e lo incollo nell'app.`;
}

/* ---------- la finestra: copia il messaggio, incolla la risposta ---------- */
const IMP_APPS = { chatgpt: ['ChatGPT', 'https://chatgpt.com/'], claude: ['Claude', 'https://claude.ai/new'], gemini: ['Gemini', 'https://gemini.google.com/app'], deepseek: ['DeepSeek', 'https://chat.deepseek.com/'] };

// la spiegazione: come funziona, chi lo può usare, cosa non fa
function impHelp(){
  return `<div class="card imp-help">
    <b>⚙️ Come funziona</b>
    <ol>
      <li>Resto ti prepara un messaggio già pronto.</li>
      <li>Tu lo incolli nella chat della tua IA (ChatGPT, Claude, Gemini, DeepSeek, Copilot… va bene qualsiasi).</li>
      <li>L\'IA usa quello che sa già di te e ti risponde con un blocco di testo con tutti i tuoi dati in ordine.</li>
      <li>Incolli la risposta qui. Prima di salvare ti faccio vedere tutto, scegli se metterlo in un conto nuovo o in quello di adesso, e puoi sempre annullare.</li>
    </ol>
    <b>✅ Chi lo può usare</b>
    <ul>
      <li>Chi ha <b>già parlato dei suoi soldi con l\'IA</b>: saldo, stipendio, abbonamenti, rate, spese, obiettivi…</li>
      <li>E l\'IA se lo ricorda: ha la <b>memoria</b> accesa, oppure incolli il messaggio <b>nella stessa chat</b> dove ne avete parlato.</li>
    </ul>
    <b>❌ Quando non serve</b>
    <ul>
      <li>Se all\'IA non hai mai detto niente dei tuoi soldi, non li sa: ti risponde con tutto vuoto.</li>
      <li>Lo stesso se apri una chat nuova con la memoria spenta: per lei sei uno sconosciuto.</li>
      <li>In questi casi fai prima a segnare tutto a mano in Resto. Oppure scrivi tu i tuoi dati sotto il messaggio (anche una lista di spese) e l\'IA li mette in ordine.</li>
    </ul>
    <b>🔒 Da sapere</b>
    <ul>
      <li>Resto non si collega all\'IA e non legge le tue chat: sei tu a copiare e incollare.</li>
      <li>Quello che l\'IA non sa resta vuoto: le chiedo di non inventare niente.</li>
      <li>Numeri di carta, IBAN e PIN non entrano mai: anche se l\'IA li scrivesse, li cancello.</li>
      <li>L\'IA può sbagliare: controlla sempre il riepilogo prima di salvare.</li>
    </ul></div>`;
}

function impOpen(help){
  IMP = null;
  openModal(`<h3 style="font-size:21px">🤖 Importa dalla tua IA</h3>
    <div class="sm mut" style="margin-top:6px;line-height:1.45">Hai già parlato dei tuoi soldi con ChatGPT, Claude, Gemini, DeepSeek o un'altra IA? In 3 passi Resto si compila da solo: saldo, entrate, spese fisse, rate, spese e obiettivi.</div>
    <button class="btn sm full" style="margin-top:10px" data-act="imp-help">❓ Come funziona e chi lo può usare</button>
    <div id="imp-help" hidden>${impHelp()}</div>
    <div class="card imp-step"><b>1 · Copia il messaggio per la tua IA</b>
      <div class="xs mut" style="margin-top:3px">Le chiede di prepararti tutti i tuoi dati nel formato giusto. Toccando un\'IA qui sotto lo copio e te la apro.</div>
      <button class="btn pri sm full" style="margin-top:10px" data-act="imp-copy">📋 Copia il messaggio</button>
      <div class="imp-apps">${Object.entries(IMP_APPS).map(([k, a]) => `<button class="btn sm" data-act="imp-app" data-k="${k}">${a[0]} ↗</button>`).join('')}</div></div>
    <div class="card imp-step"><b>2 · Incollalo nella chat della tua IA e invia</b>
      <div class="xs mut" style="margin-top:3px">Meglio nella chat dove le hai già parlato dei tuoi soldi. Ti risponde con un blocco di testo che inizia con <code>{</code>. Tocca <b>«Copia»</b> sopra il blocco.</div></div>
    <div class="card imp-step"><b>3 · Incolla qui la risposta</b>
      <textarea id="imp-txt" spellcheck="false" autocomplete="off" placeholder="Tieni premuto qui e scegli «Incolla»" style="width:100%;height:120px;margin-top:10px;font-size:16px;line-height:1.4;border-radius:12px;padding:10px;background:var(--card2);color:var(--txt);border:1px solid var(--line);resize:vertical"></textarea>
      <button class="btn sm full" style="margin-top:8px" data-act="imp-file">📂 Oppure scegli il file che ti ha dato l\'IA</button>
      <input type="file" id="imp-gfile" accept=".json,.txt,application/json,text/plain" style="display:none"></div>
    <button class="btn pri full" style="margin-top:14px" data-act="imp-check">👀 Controlla i dati</button>
    <div class="xs mut" style="margin-top:10px;line-height:1.45;text-align:center">🔒 Il testo lo legge solo Resto, sul tuo telefono. Prima di salvare ti faccio vedere tutto.</div>`);
  if(help){ const h = $('#imp-help'); if(h){ h.hidden = false; setTimeout(() => h.scrollIntoView({ block: 'start', behavior: 'smooth' }), 120); } }
  const f = $('#imp-gfile');
  if(f) f.addEventListener('change', () => { const x = f.files[0]; if(!x) return; const r = new FileReader(); r.onload = () => { const ta = $('#imp-txt'); if(ta) ta.value = String(r.result || ''); impCheck(); }; r.readAsText(x); f.value = ''; });
}

/* ---------- pulizia: niente numeri di carta, IBAN o testi lunghissimi ---------- */
const impClean = (s, max = 60) => String(s ?? '').replace(/\bIT\s?\d{2}\s?[A-Z]\s?(?:[0-9A-Z]\s?){22}\b/gi, '').replace(/(?:\d[ -]?){12,}\d/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const impLong = s => /(?:\d[ -]?){12,}\d/.test(String(s ?? '')) || /\bIT\s?\d{2}\s?[A-Z]/i.test(String(s ?? ''));
const impAmt = v => { const n = typeof v === 'number' ? v : num(v); return n > 0 && n < 1e7 ? Math.round(n * 100) / 100 : 0; };
const impDay = v => { const n = parseInt(v); return n >= 1 && n <= 31 ? n : ''; };
const impYM = v => { const s = String(v ?? '').trim(); if(!/^\d{4}-\d{2}$/.test(s)) return ''; const m = +s.slice(5); return m >= 1 && m <= 12 ? s : ''; };
const impDate = v => { const s = String(v ?? '').trim(); if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return ''; const d = new Date(s + 'T12:00:00'); return !isNaN(d) && dStr(d) === s ? s : ''; };
const impTime = v => { const m = String(v ?? '').trim().match(/^(\d{1,2})[:.](\d{2})/); return m && +m[1] < 24 && +m[2] < 60 ? pad(+m[1]) + ':' + m[2] : ''; };
const impKey = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const impArr = v => Array.isArray(v) ? v : [];
function impCat(c, name){
  const k = impKey(c);
  if(CATS.some(x => x[0] === k)) return k;
  const f = CATS.find(x => impKey(x[2]).startsWith(k) && k.length > 3); if(f) return f[0];
  return guessCat(name) || 'altro';
}

// legge il testo incollato: tollera ```json, testo intorno, virgolette "curve" e virgole in più
function impParse(txt){
  let s = String(txt || '').replace(/[\u201c\u201d\u201e\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019]/g, "'");
  const a = s.indexOf('{'), b = s.lastIndexOf('}'); if(a < 0 || b <= a) return null;
  s = s.slice(a, b + 1);
  try{ return JSON.parse(s); }catch(e){}
  try{ return JSON.parse(s.replace(/,\s*([}\]])/g, '$1').replace(/\/\/[^\n"]*\n/g, '\n')); }catch(e){}
  return null;
}

// dal JSON dell'IA ai dati di Resto (ancora da salvare)
function impBuild(d){
  const W = { skip: 0, cardNum: false, future: 0 }, today = todayStr(), cur = ym(new Date());
  const sold = d.soldi || {};
  if(impLong(JSON.stringify(d))) W.cardNum = true;
  const date = (() => { const x = impDate(d.aggiornato_al); return x && x <= today ? x : today; })();
  const name = impClean(d.nome, 20);
  // altri conti
  const accs = [];
  for(const a of impArr(sold.altri_conti)){ const n = impClean(a && a.nome, 24); if(!n){ W.skip++; continue; } if(accs.some(x => impKey(x.name) === impKey(n))) continue; accs.push({ id: 'a' + uid(), name: n, emoji: '🏦', amount: impAmt(a.saldo), date }); }
  const accOf = v => { const k = impKey(v); if(!k || k === 'banca' || k === 'bank' || k === 'conto') return 'bank'; if(k === 'contanti') return 'cash'; const a = accs.find(x => impKey(x.name) === k); return a ? a.id : 'bank'; };
  // carte (solo nome e ultime 4 cifre)
  const cards = [], COLS = ['#19e3a1', '#0bb5ff', '#a66bff', '#ffd166', '#ff7ab6', '#ff9f43'];
  for(const c of impArr(d.carte)){
    const l4 = String(c && c.ultime4 || '').replace(/\D/g, '').slice(-4);
    let n = impClean(c && c.nome, 24); if(!n && l4) n = 'Carta ' + l4; if(!n){ W.skip++; continue; }
    if(l4 && !n.includes(l4)) n += ' ••' + l4;
    if(cards.some(x => impKey(x.name) === impKey(n))) continue;
    const card = { id: 'c' + uid(), name: n, color: COLS[cards.length % COLS.length], _k: impKey(impClean(c.nome, 24)) };
    const ak = accOf(c.conto); if(ak !== 'bank' && ak !== 'cash') card.acc = ak;
    cards.push(card);
  }
  const cardOf = v => {
    const k = impKey(v); if(!k) return '';
    if(k === 'contanti' || k === 'cash') return '__cash';
    const c = cards.find(x => x._k === k || impKey(x.name) === k) || cards.find(x => k.length > 2 && (impKey(x.name).includes(k) || k.includes(x._k))); return c ? c.id : '';
  };
  const items = [];
  // spese fisse
  for(const f of impArr(d.spese_fisse)){
    const n = impClean(f && (f.nome || f.name)), amount = impAmt(f && f.importo), freq = IMP_FREQ[impKey(f && f.frequenza)] || 'mensile';
    if(!n || !amount){ W.skip++; continue; }
    items.push({ name: n, amount, freq, cat: impCat(f.categoria, n), cardId: cardOf(f.carta), day: impDay(f.giorno), start: impYM(f.dal) || cur, months: 1, end: '', notes: '', active: true });
  }
  // rate
  for(const r of impArr(d.rate)){
    const n = impClean(r && r.nome), amount = impAmt(r && r.importo), months = parseInt(r && r.numero_rate);
    if(!n || !amount || !(months >= 1 && months <= 600)){ W.skip++; continue; }
    items.push({ name: n, amount, freq: 'rata', cat: 'rate', cardId: cardOf(r.carta), day: impDay(r.giorno), start: impYM(r.prima_rata) || cur, months, end: '', notes: '', active: true });
  }
  // spese fatte
  for(const x of impArr(d.spese).slice(0, 500)){
    const n = impClean(x && x.nome), amount = impAmt(x && x.importo), dt = impDate(x && x.data);
    if(!n || !amount || !dt){ W.skip++; continue; }
    if(dt > today){ W.future++; continue; }
    items.push({ name: n, amount, freq: 'una', cat: impCat(x.categoria, n), cardId: cardOf(x.carta), day: +dt.slice(8), start: dt.slice(0, 7), date: dt, time: impTime(x.ora), place: '', months: 1, end: '', notes: '', active: true });
  }
  // entrate
  const e = d.entrata || {}, incType = IMP_INC[impKey(e.tipo).replace(/ /g, '_')] || IMP_INC[impKey(e.tipo)] || '';
  const inc = { type: incType, amount: impAmt(e.importo), day: impDay(e.giorno), label: impKey(e.tipo) === 'pensione' ? 'Pensione' : '' };
  if(inc.amount && !inc.type) inc.type = 'stip';
  const recur = [];
  for(const r of impArr(d.entrate_fisse)){ const n = impClean(r && r.nome), amount = impAmt(r && r.importo), day = impDay(r && r.giorno); if(!n || !amount || !day){ W.skip++; continue; } const to = accOf(r.conto); recur.push({ id: uid(), type: 'in', name: n, amount, day, to: to === 'cash' ? 'bank' : to, start: today }); }
  // obiettivi e soldi da ridare
  const goals = [], deposits = [];
  for(const g of impArr(d.obiettivi)){
    const n = impClean(g && g.nome, 30), target = impAmt(g && g.obiettivo); if(!n || !target){ W.skip++; continue; }
    const id = 'g' + uid(), em = String(g.emoji || '').trim();
    goals.push({ id, name: n, emoji: em && [...em].length <= 3 && !/[<>"]/.test(em) ? em : '🎯', target, deadline: impYM(g.entro) || addM(cur, 12) });
    const saved = impAmt(g.messi_da_parte); if(saved) deposits.push({ id: uid(), goalId: id, date, amount: Math.min(saved, target), note: 'Importato dalla tua IA' });
  }
  const debts = [];
  for(const x of impArr(d.devo_dare)){ const n = impClean(x && x.nome, 24), amt = impAmt(x && x.importo); if(!n || !amt){ W.skip++; continue; } debts.push({ id: uid(), name: n, amt, what: impClean(x.per, 40), due: impDate(x.entro), paid: false, at: Date.now() }); }
  return { name, date, bank: impAmt(sold.banca), cash: impAmt(sold.contanti), hasCash: sold.contanti !== undefined && sold.contanti !== '' && sold.contanti !== null && impAmt(sold.contanti) > 0,
    accs, cards, items, inc, recur, goals, deposits, debts, W };
}

function impCheck(raw){
  const ta = $('#imp-txt'), txt = String(raw !== undefined ? raw : ta ? ta.value : '').trim(); IMP_RAW = txt;
  if(!txt){ toast('Incolla prima la risposta della tua IA'); return; }
  const d = impParse(txt);
  if(!d || typeof d !== 'object' || (d.formato && d.formato !== 'resto-import') || !(d.soldi || d.spese_fisse || d.spese || d.entrata || d.carte)){
    toast('⚠️ Non riesco a leggere questo testo. Controlla di aver copiato tutto il blocco della tua IA, dalla { iniziale alla } finale.', 5000); return;
  }
  IMP = impBuild(d);
  const B = IMP, fixed = B.items.filter(it => it.freq !== 'una' && it.freq !== 'rata'), rate = B.items.filter(it => it.freq === 'rata'), ex = B.items.filter(it => it.freq === 'una');
  const perM = fixed.reduce((s, it) => s + monthlyOf(it), 0);
  if(!B.items.length && !B.bank && !B.cash && !B.accs.length && !B.inc.amount && !B.goals.length && !B.recur.length){ toast('⚠️ Nel testo non ho trovato dati da importare.', 4000); IMP = null; return; }
  const row = (e, t, v) => `<div class="imp-row"><span class="imp-e">${e}</span><span class="grow">${t}</span>${v ? `<b>${v}</b>` : ''}</div>`;
  const incName = B.inc.label || { stip: 'Stipendio o pensione', pag: 'Paghetta', var: 'Soldi ogni tanto', none: 'Nessuna entrata fissa' }[B.inc.type] || '';
  const p = curProf(), empty = !S.items.length && !S.balance && !accList().length;
  const L = [
    B.bank ? row('🏦', 'In banca', eur(B.bank)) : '',
    B.hasCash ? row('💵', 'Contanti', eur(B.cash)) : '',
    ...B.accs.map(a => row('🏦', esc(a.name), a.amount ? eur(a.amount) : '')),
    incName ? row('💶', incName + (B.inc.day ? ` · il giorno ${B.inc.day}` : ''), B.inc.amount ? eur(B.inc.amount) : '') : '',
    B.recur.length ? row('📥', `${B.recur.length} ${B.recur.length === 1 ? 'entrata fissa' : 'entrate fisse'}`, eur(B.recur.reduce((s, r) => s + r.amount, 0)) + '/mese') : '',
    B.cards.length ? row('💳', `${B.cards.length} ${B.cards.length === 1 ? 'carta' : 'carte'}: ${B.cards.map(c => esc(c.name)).join(', ')}`) : '',
    fixed.length ? row('🔁', `${fixed.length} ${fixed.length === 1 ? 'spesa fissa' : 'spese fisse'}<div class="xs mut">${fixed.slice(0, 6).map(it => esc(it.name)).join(', ')}${fixed.length > 6 ? '…' : ''}</div>`, eur(perM) + '/mese') : '',
    rate.length ? row('💳', `${rate.length} ${rate.length === 1 ? 'rata' : 'rate'}<div class="xs mut">${rate.map(it => esc(it.name)).join(', ')}</div>`) : '',
    ex.length ? row('🧾', `${ex.length} ${ex.length === 1 ? 'spesa fatta' : 'spese fatte'}`, eur(ex.reduce((s, it) => s + it.amount, 0))) : '',
    B.goals.length ? row('🎯', `${B.goals.length} ${B.goals.length === 1 ? 'obiettivo' : 'obiettivi'}: ${B.goals.map(g => esc(g.name)).join(', ')}`) : '',
    B.debts.length ? row('🫴', `Soldi da ridare a ${B.debts.map(x => esc(x.name)).join(', ')}`, eur(B.debts.reduce((s, x) => s + x.amt, 0))) : ''
  ].join('');
  const warn = [
    B.W.skip ? `⚠️ ${B.W.skip} ${B.W.skip === 1 ? 'riga saltata perché incompleta' : 'righe saltate perché incomplete'} (senza nome, importo o data).` : '',
    B.W.future ? `📅 ${B.W.future} ${B.W.future === 1 ? 'spesa con una data futura saltata' : 'spese con una data futura saltate'}.` : '',
    B.W.cardNum ? '🔒 Nel testo c\'era un numero di carta o un IBAN: non l\'ho salvato, tengo al massimo le ultime 4 cifre.' : ''
  ].filter(Boolean).map(w => `<div class="xs" style="margin-top:6px;line-height:1.4">${w}</div>`).join('');
  const nm = B.name || 'Importato';
  openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(25,227,161,.14)">✅</div><h3 style="font-size:20px;margin-top:10px">Ho letto i dati${B.name ? ` di ${esc(B.name)}` : ''}</h3>
      <div class="xs mut" style="margin-top:4px">Saldi aggiornati al ${B.date.split('-').reverse().join('/')}. Controlla che sia tutto giusto.</div></div>
    <div class="card" style="margin-top:14px;padding:6px 12px">${L}</div>${warn}
    <label style="color:var(--txt);font-weight:700;margin-top:16px">Dove li metto?</label>
    <div class="ityp" id="imp-where">
      <button type="button" class="${empty ? '' : 'on'}" data-act="imp-where" data-v="new"><span class="ie">➕</span><span><b>In un conto nuovo</b><small>«${esc(nm)}», separato dagli altri</small></span></button>
      <button type="button" class="${empty ? 'on' : ''}" data-act="imp-where" data-v="cur"><span class="ie">${p.emoji}</span><span><b>Nel conto di ${esc(p.name)}</b><small>quello che stai usando adesso</small></span></button>
    </div>
    <label class="row between imp-wipe" id="imp-wipe-row" style="color:var(--txt);margin-top:14px;gap:12px;${empty ? '' : 'display:none'}"><span>🗑️ Cancella tutto e ricomincia da zero<small class="xs mut" style="display:block;font-weight:400;margin-top:2px;line-height:1.35">Tolgo spese, entrate, carte, conti e obiettivi che ci sono adesso nel conto di ${esc(p.name)} e metto solo questi. Spenta: aggiungo solo quello che manca, senza doppioni.</small></span><input type="checkbox" id="imp-wipe" style="width:24px;height:24px;flex-shrink:0;-webkit-appearance:checkbox;appearance:auto;accent-color:#ff5c7a"></label>
    <button class="btn pri full" style="margin-top:16px" data-act="imp-save">Importa ✅</button>
    <button class="btn ghost sm full" style="margin-top:8px" data-act="imp-back">← Torna indietro</button>`);
}
const monthlyOf = it => { const a = num(it.amount); return { settimanale: a * 52 / 12, mensile: a, bimestrale: a / 2, trimestrale: a / 3, semestrale: a / 6, annuale: a / 12 }[it.freq] || a; };

/* ---------- salvataggio ---------- */
// mette i dati letti dentro uno stato di Resto: s = dati di un conto, wipe = parte da zero
function impApply(s, B, merge){
  const at = () => Date.now() + 1;
  s.cards = s.cards || []; s.items = s.items || []; s.accounts = s.accounts || []; s.goals = s.goals || []; s.deposits = s.deposits || []; s.debts = s.debts || []; s.recur = s.recur || [];
  const kc = x => impKey(x.name);
  // carte: in aggiunta tengo quelle che hanno lo stesso nome
  const cardMap = {};
  // la carta di partenza ("Carta 1") mai usata non serve più se l'IA mi dà le carte vere
  const unused = c => !s.items.some(it => it.cardId === c.id) && !(s.fuelCard === c.id);
  if(B.cards.length && (!merge || (s.cards.length === 1 && s.cards[0].name === 'Carta 1' && unused(s.cards[0])))) s.cards = [];
  for(const c of B.cards){ const old = s.cards.find(x => kc(x) === kc(c)); if(old){ cardMap[c.id] = old.id; continue; } const n = Object.assign({}, c); delete n._k; s.cards.push(n); cardMap[c.id] = c.id; }
  if(!s.cards.length) s.cards = [{ id: 'c1', name: 'Carta 1', color: '#19e3a1' }];
  const defC = s.defCard && s.cards.find(x => x.id === s.defCard) ? s.defCard : s.cards[0].id;
  // conti
  const accMap = {};
  for(const a of B.accs){ const old = s.accounts.find(x => kc(x) === kc(a)); if(old){ accMap[a.id] = old.id; if(a.amount){ old.amount = a.amount; old.date = a.date; old.at = at(); } continue; } s.accounts.push(Object.assign({}, a)); accMap[a.id] = a.id; }
  s.cards.forEach(c => { if(c.acc && accMap[c.acc]) c.acc = accMap[c.acc]; });
  // spese (senza doppioni quando aggiungo)
  const same = (x, y) => kc(x) === kc(y) && Math.abs(num(x.amount) - num(y.amount)) < .005 && x.freq === y.freq && (x.freq !== 'una' || x.date === y.date);
  let added = 0, dup = 0;
  for(const it of B.items){
    const n = Object.assign({ id: uid() }, it, { cardId: cardMap[it.cardId] || (it.cardId === '__cash' ? '__cash' : defC) });
    if(merge && s.items.some(x => same(x, n))){ dup++; continue; }
    s.items.push(n); added++;
  }
  for(const r of B.recur){ if(merge && s.recur.some(x => x.type === 'in' && kc(x) === kc(r) && num(x.amount) === r.amount)) continue; s.recur.push(Object.assign({}, r, { to: accMap[r.to] || r.to })); }
  for(const g of B.goals){ if(merge && s.goals.some(x => kc(x) === kc(g))) continue; s.goals.push(Object.assign({}, g)); s.deposits.push(...B.deposits.filter(p => p.goalId === g.id)); }
  for(const x of B.debts){ if(merge && s.debts.some(y => !y.paid && kc(y) === kc(x) && num(y.amt) === x.amt)) continue; s.debts.push(Object.assign({}, x)); }
  // entrate e soldi di adesso
  if(B.inc.type){ s.incType = B.inc.type; if(B.inc.type === 'stip' || B.inc.type === 'pag'){ if(B.inc.amount) s.income = B.inc.amount; if(B.inc.day) s.payDay = B.inc.day; } else { s.income = 0; s.payDay = ''; } }
  if(B.bank) s.balance = { amount: B.bank, date: B.date, at: at() };
  if(B.hasCash) s.cash = { amount: B.cash, date: B.date, at: at() };
  // da quando conto le spese: dal mese della spesa più vecchia
  const first = B.items.filter(it => it.freq === 'una').map(it => it.start).sort()[0];
  if(first && (!s.since || first < s.since)) s.since = first;
  return { added, dup };
}

function impSave(){
  const B = IMP; if(!B) return;
  const w = $('#imp-where .on'), where = w ? w.dataset.v : 'new', wipe = where === 'cur' && $('#imp-wipe') && $('#imp-wipe').checked;
  const run = () => {
    const today = todayStr(), base = () => ({ goalCheckFrom: ym(new Date()), salFrom: today, autoFrom: today, since: ym(new Date()) });
    if(where === 'new'){
      save();
      const id = 'p' + uid(), name = B.name || 'Importato';
      const s = Object.assign(clone(DEF), base()); impApply(s, B, false);
      try{ localStorage.setItem(keyOf(id), JSON.stringify(s)); }catch(e){ toast('⚠️ Non riesco a salvare: la memoria del telefono potrebbe essere piena', 5000); return; }
      const back = PROF.cur;
      PROF.list.push({ id, name, emoji: /mamm|madre/i.test(name) ? '👩' : /nonn/i.test(name) ? '👵' : /pap|padre/i.test(name) ? '👨' : '🙂' }); saveProf();
      IMP_UNDO = { kind: 'new', id, back };
      switchProf(id, false); impDone(B, s.items.length, 0, name);
      return;
    }
    const before = JSON.stringify(S);
    IMP_UNDO = { kind: 'cur', id: PROF.cur, raw: before };
    let r;
    if(wipe){ const s = Object.assign(clone(DEF), base()); r = impApply(s, B, false); S = migrate(s); }
    else r = impApply(S, B, true);
    if(B.name && curProf().name === 'Io'){ IMP_UNDO.name = 'Io'; curProf().name = B.name; saveProf(); }
    save(); closeModal(); viewMonth = ym(new Date()); TAB = 'home'; ANIM = 'u'; render(); window.scrollTo(0, 0);
    impDone(B, r.added, r.dup, curProf().name);
  };
  if(wipe) askConfirm({ e: '🗑️', t: `Cancellare tutto nel conto di ${esc(curProf().name)}?`, s: 'Spese, entrate, carte, conti e obiettivi di adesso vengono tolti e sostituiti con quelli della tua IA. Subito dopo puoi ancora annullare.', yesTxt: 'Sì, cancella e importa', noTxt: 'No', yes: run, no: () => impCheck(IMP_RAW) });
  else run();
}

function impDone(B, added, dup, name){
  celebrate('🤖', 'Importato!', `${added} ${added === 1 ? 'voce' : 'voci'} nel conto di ${esc(name)}`, '', { burst: true, ms: 1600 });
  setTimeout(() => {
    if($('#modal')) return;
    openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(25,227,161,.14)">🎉</div><h3 style="font-size:20px;margin-top:10px">Fatto! Resto è pronto</h3>
      <div class="sm mut" style="margin-top:6px;line-height:1.45">Ho aggiunto ${added} ${added === 1 ? 'voce' : 'voci'}${dup ? ` (${dup} ${dup === 1 ? 'c\'era già' : 'c\'erano già'}, non le ho doppiate)` : ''}. Quanto puoi spendere oggi lo calcolo io dai tuoi dati.</div></div>
      <div class="card" style="margin-top:14px;line-height:1.5" ><div class="sm">👀 Dai un'occhiata alle <b>spese fisse</b>: se manca il giorno di una bolletta, aprila e aggiungilo.</div></div>
      <button class="btn pri full" style="margin-top:16px" data-act="close-modal">Perfetto 👍</button>
      <button class="btn ghost sm full" style="margin-top:8px" data-act="imp-undo">↩️ Annulla l'importazione</button>`);
  }, 1700);
}
function impUndo(){
  const U = IMP_UNDO; if(!U) return; IMP_UNDO = null;
  if(U.kind === 'new'){
    try{ localStorage.removeItem(keyOf(U.id)); }catch(e){}
    PROF.list = PROF.list.filter(p => p.id !== U.id); PROF.cur = PROF.list.some(p => p.id === U.back) ? U.back : PROF.list[0].id; saveProf();
    S = load();
  } else if(U.id === PROF.cur){ try{ S = migrate(JSON.parse(U.raw)); }catch(e){} save(); if(U.name){ curProf().name = U.name; saveProf(); } }
  closeModal(); viewMonth = ym(new Date()); TAB = 'home'; ANIM = 'u'; render(); toast('↩️ Importazione annullata: è tutto come prima');
}

function importAction(act, D, t){
  switch(act){
    case 'imp-open': { const h = !!D.help; closeModal(); setTimeout(() => impOpen(h), 60); return true; }
    case 'imp-help': { const h = $('#imp-help'); if(h){ h.hidden = !h.hidden; if(!h.hidden) h.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return true; }
    case 'imp-copy': proCopy(impPrompt()); toast('📋 Messaggio copiato: incollalo nella chat della tua IA'); return true;
    case 'imp-app': { const a = IMP_APPS[D.k]; if(!a) return true; proCopy(impPrompt()); toast(`📋 Copiato. Incollalo in ${a[0]} e invia`, 3000); window.open(a[1], '_blank'); return true; }
    case 'imp-file': { const f = $('#imp-gfile'); if(f) f.click(); return true; }
    case 'imp-check': impCheck(); return true;
    case 'imp-where': {
      document.querySelectorAll('#imp-where button').forEach(b => b.classList.toggle('on', b === t.closest('button')));
      const r = $('#imp-wipe-row'); if(r) r.style.display = D.v === 'cur' ? '' : 'none'; return true; }
    case 'imp-save': impSave(); return true;
    case 'imp-back': { const keep = IMP_RAW; impOpen(); const ta = $('#imp-txt'); if(ta) ta.value = keep; return true; }
    case 'imp-undo': impUndo(); return true;
  }
  return false;
}
// fine del file
