/* =========================================================
   📷 Scanner: scontrini, fatture e screenshot dei pagamenti
   La foto viene letta sul telefono: non va da nessuna parte.
   ========================================================= */
const ITEM_WORDS = {
  cibo: ['caff','cornett','brioche','cappucc','espresso','panin','pizz','birra','spritz','cocktail','gelat','ristor','trattoria','pranzo','cena','coperto','tramezz','succo','aperitiv','bar ','pasticc','kebab','sushi','hamburger','menu'],
  auto: ['benzin','gasolio','diesel','senza piombo','carburant','self service','erogator','litri','gpl','autostrad','pedaggio','parchegg'],
  spesa: ['supermerc','alimentari','frutta','verdura','latte ','pane ','salumeria','macelleria'],
  app: ['icloud','app store','apple music','apple tv','apple one','itunes'],
  palestra: ['palestr','proteine','integrator','creatina'],
  salute: ['farmac','tachipirina','ibuprofene','paracetamolo'],
  bollette: ['kwh','smc','energia elettrica','consumo gas','metri cubi'],
};
const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
function titleCase(s){ return String(s).toLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase()).replace(/icloud/gi, 'iCloud').replace(/\b(gb|tb)\b/gi, x => x.toUpperCase()); }
function parseReceipt(raw){
  const text = String(raw || '').replace(/\r/g, '');
  const lines = text.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const low = text.toLowerCase();
  // ---- importo totale: ogni riga "totale", "importo pagato", "subtotale", contanti − resto… dà un voto
  const amtRe = /(?<![\d,.])(\d{1,3}(?:[.\s]\d{3})+|\d+)\s?[,.]\s?(\d{2})(?![\d%])/g;
  const amountsIn = l => [...l.replace(/\b\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}\b/g, ' ').replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ').matchAll(amtRe)].map(m => parseFloat(m[1].replace(/[.\s]/g, '') + '.' + m[2])).filter(v => v > 0 && v < 50000);
  const nrm = l => l.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0]/g, 'o').replace(/[1|]/g, 'l');
  const lev = (x, y) => { if(Math.abs(x.length - y.length) > 2) return 9; let p = Array.from({ length: y.length + 1 }, (_, j) => j); for(let i = 1; i <= x.length; i++){ const q = [i]; for(let j = 1; j <= y.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1)); p = q; } return p[y.length]; };
  const hasW = (l, t) => nrm(l).split(/[^a-z]+/).some(w => w === t || (t.length >= 5 && w.length >= 4 && lev(w, t) <= (t.length >= 8 ? 2 : 1)));
  const kindOf = l => {
    const n = nrm(l);
    if(hasW(l, 'resto')) return 'resto';
    if(hasW(l, 'contante') || hasW(l, 'contanti')) return 'cash';
    if(/di cui|\biva\b|imponib|aliquot|sconto|buono|risparm|ventilaz/.test(n)) return 'skip';
    if(/sub\s?tot/.test(n) || hasW(l, 'subtotale')) return 'sub';
    if(hasW(l, 'complessivo') || (hasW(l, 'totale') && /eur|€|document|fattur|pagar|dovut/.test(n))) return 'tot1';
    if((hasW(l, 'importo') && hasW(l, 'pagato')) || /importo (totale|addebitato)/.test(n)) return 'paid';
    if(hasW(l, 'totale') || /\btotal\b/.test(n)) return 'tot';
    if(/elettronic|bancomat|\bpos\b|\bcarta\b|contactless/.test(n)) return 'card';
    if(hasW(l, 'importo') || hasW(l, 'pagato') || /addebit|amount/.test(n)) return 'imp';
    return '';
  };
  const WT = { tot1: 10, paid: 9, tot: 8, card: 6, imp: 5, sub: 4 };
  const votes = {}, vote = (v, w) => { if(v > 0){ const k = v.toFixed(2); votes[k] = (votes[k] || 0) + w; } };
  let cashGiven = 0, change = 0;
  lines.forEach((l, i) => {
    const kd = kindOf(l); if(!kd || kd === 'skip') return;
    let v = amountsIn(l);
    if(!v.length && lines[i + 1] && !kindOf(lines[i + 1])) v = amountsIn(lines[i + 1]);
    if(!v.length) return;
    const last = v[v.length - 1];
    if(kd === 'cash'){ cashGiven = cashGiven || last; return; }
    if(kd === 'resto'){ change = change || last; return; }
    vote(last, WT[kd]);
  });
  if(cashGiven && change && cashGiven > change) vote(Math.round((cashGiven - change) * 100) / 100, 7);
  let amount = 0, conf = 0;
  // alcune casse stampano lo zero barrato (Ø) e la lettura lo scambia per 9 o 8 (20,58 → 29,58):
  // metto insieme le cifre che differiscono solo per 0/8/9, sommo i voti, e nel gruppo preferisco lo 0
  const grp = {}, gk = k => k.replace(/[089]/g, '#');
  for(const [k, w] of Object.entries(votes)){ const g = grp[gk(k)] = grp[gk(k)] || { w: 0, L: [] }; g.w += w; g.L.push([k, w]); }
  for(const g of Object.values(grp)){
    g.L.sort((x, y) => y[1] - x[1] || +y[0] - +x[0]); let pick = g.L[0][0];
    for(const [k, w] of g.L) if(w >= 4 && k !== pick && [...k].every((ch, i) => ch === pick[i] || ch === '0')) pick = k;
    if(g.w > conf || (g.w === conf && +pick > amount)){ conf = g.w; amount = +pick; }
  }
  if(!amount){
    // screenshot dei pagamenti: di solito l'importo è quello con il simbolo €
    const eu = [...text.matchAll(/(?:€\s?((?:\d{1,3}(?:[.\s]\d{3})+|\d+)(?:[.,]\d{2})?)|((?:\d{1,3}(?:[.\s]\d{3})+|\d+)[.,]\d{2})\s?(?:€|eur\b))/gi)].map(m => num(m[1] || m[2])).filter(v => v > 0 && v < 50000);  // "1.234,56 €" = 1234,56
    if(eu.length){ amount = Math.max(...eu); conf = 5; }
  }
  if(!amount && cashGiven && !change){ amount = cashGiven; conf = 3; }
  if(!amount){ const all = lines.filter(l => !/tel|iva|resto|cf\b|cod|contant/i.test(l)).flatMap(amountsIn); if(all.length){ amount = Math.max(...all); conf = 1; } }
  // ---- data
  const MM = { gen:1, feb:2, mar:3, apr:4, mag:5, giu:6, lug:7, ago:8, set:9, ott:10, nov:11, dic:12, jan:1, may:5, jun:6, jul:7, aug:8, sep:9, oct:10, dec:12 };
  const okD = (d, m, y) => { y = y < 100 ? 2000 + y : y; if(!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2015 && y <= 2100)) return ''; const s = `${y}-${pad(m)}-${pad(d)}`; return s > dStr(new Date(Date.now() + 2 * 864e5)) ? '' : s; };
  let date = '', dateLine = -1, m;
  for(let i = 0; i < lines.length && !date; i++){
    const l = lines[i].toLowerCase();
    if((m = l.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4}|\d{2})\b/)) && (date = okD(+m[1], +m[2], +m[3]))) dateLine = i;
    else if((m = l.match(/\b(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic|jan|may|jun|jul|aug|sep|oct|dec)[a-z]*\.?\s+(\d{4})\b/)) && (date = okD(+m[1], MM[m[2]], +m[3]))) dateLine = i;
    else if((m = l.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/)) && (date = okD(+m[3], +m[2], +m[1]))) dateLine = i;
  }
  // anno letto male (2026 → 2020 o 2028): uno scontrino di anni fa è raro, se con l'anno di oggi torna una data degli ultimi 2 mesi uso quella
  if(date && +date.slice(0, 4) < new Date().getFullYear() - 1){ for(const y of [new Date().getFullYear(), new Date().getFullYear() - 1]){ const d2 = y + date.slice(4); if(d2 <= todayStr() && (new Date(todayStr()) - new Date(d2)) / 864e5 <= 62){ date = d2; break; } } }
  if(!date && /\boggi\b/.test(low)){ date = todayStr(); dateLine = lines.findIndex(l => /\boggi\b/i.test(l)); }
  if(!date && /\bieri\b/.test(low)){ const d = new Date(); d.setDate(d.getDate() - 1); date = dStr(d); dateLine = lines.findIndex(l => /\bieri\b/i.test(l)); }
  // ---- ora (salto l'orologio in alto negli screenshot)
  const tRe = /(?:\bore\s*|\bh\s*)?\b([01]?\d|2[0-3])[:.]([0-5]\d)(?::[0-5]\d)?\b/i;
  const timeIn = l => { const mm = l.match(/\bore\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b/i) || l.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?\b/); return mm ? `${pad(+mm[1])}:${mm[2]}` : ''; };
  let time = dateLine >= 0 ? timeIn(lines[dateLine]) : '';
  if(!time) for(let i = 0; i < lines.length; i++){ if(i < 2 && lines[i].length < 16) continue; const t = timeIn(lines[i]); if(t){ time = t; break; } }
  // ---- negozio
  const isApple = /icloud|app store|itunes|apple (music|tv\+?|one|arcade)/.test(low);
  const bad = /documento|commerciale|vendita|prestazione|scontrino|fattura|ricevuta|p\.?\s?iva|partita|c\.?\s?f\.?\b|codice|tel\b|telefono|www\.|http|@|^(via|viale|v\.le|piazza|p\.za|corso|c\.so|largo)\b|cassa|operatore|^\d|euro|totale|descrizione|matricola|grazie|benvenut|^n\.|\bcap\b|pagamento|oggi|ieri|transazion|dettagli|indietro|apple pay|google pay|wallet|completat|^ore\b/i;
  let name = '';
  if(isApple){ const a = lines.find(l => /icloud\+?|apple (music|tv|one|arcade)|app store/i.test(l)); name = a ? a.replace(/[^\p{L}\p{N}+ .-]/gu, '').trim().slice(0, 40) : 'Apple'; }
  else {
    // catene e app conosciute: le cerco in tutto il testo e uso il nome scritto bene
    const CHAINS = [
      [/esselunga/i,'Esselunga'],[/\bconad\b/i,'Conad'],[/\bcoop\b/i,'Coop'],[/carrefour/i,'Carrefour'],[/\blidl\b|\b[l1i|]?id[l1i|]{1,2}\s+italia/i,'Lidl'],[/eurospin/i,'Eurospin'],
      [/\bpam\b/i,'Pam'],[/despar/i,'Despar'],[/\bpenny\b/i,'Penny'],[/\btodis\b/i,'Todis'],[/\btigre\b/i,'Tigre'],[/\bfamila\b/i,'Famila'],[/auchan/i,'Auchan'],
      [/\bmd\s+(discount|spa|s\.p\.a)/i,'MD'],[/decathlon/i,'Decathlon'],[/\bikea\b/i,'IKEA'],[/\bzara\b/i,'Zara'],[/primark/i,'Primark'],[/\bovs\b/i,'OVS'],
      [/media ?world/i,'MediaWorld'],[/unieuro/i,'Unieuro'],[/euronics/i,'Euronics'],[/leroy ?merlin/i,'Leroy Merlin'],[/\bobi\b/i,'OBI'],[/mc ?donald/i,"McDonald's"],
      [/burger ?king/i,'Burger King'],[/\bkfc\b/i,'KFC'],[/old wild west/i,'Old Wild West'],[/roadhouse/i,'Roadhouse'],[/autogrill/i,'Autogrill'],
      [/starbucks/i,'Starbucks'],[/enilive/i,'Enilive'],[/\beni(station)?\b/i,'Eni'],[/servizio\s+ip\b|\bip\s+services|\bip\s?matic/i,'IP'],[/\bshell\b/i,'Shell'],[/total\s?erg|total\s?energies/i,'TotalEnergies'],[/repsol/i,'Repsol'],[/\bq8\b/i,'Q8'],[/tamoil/i,'Tamoil'],[/\besso\b/i,'Esso'],[/\bagip\b/i,'Agip'],[/tigot/i,'Tigotà'],
      [/acqua ?(&|e) ?sapone/i,'Acqua & Sapone'],[/sephora/i,'Sephora'],[/douglas/i,'Douglas'],[/\bkiko\b/i,'Kiko'],[/feltrinelli/i,'Feltrinelli'],
      [/mondadori/i,'Mondadori'],[/amazon/i,'Amazon'],[/zalando/i,'Zalando'],[/shein/i,'Shein'],[/temu\b/i,'Temu'],[/ryanair/i,'Ryanair'],[/trenitalia/i,'Trenitalia'],
      [/\bitalo\b/i,'Italo'],[/\buber\b/i,'Uber'],[/netflix/i,'Netflix'],[/spotify/i,'Spotify'],[/steam\b/i,'Steam'],[/playstation/i,'PlayStation'],
      [/nintendo/i,'Nintendo']];
    const APPS = [[/just ?eat/i,'Just Eat'],[/glovo/i,'Glovo'],[/deliveroo/i,'Deliveroo'],[/uber ?eats/i,'Uber Eats'],[/paypal/i,'PayPal'],[/satispay/i,'Satispay']];
    const GENERIC = /\b(farmacia|parafarmacia|tabacch\w*|bar|caff[eè]\w*|pizzeria|ristorante|trattoria|osteria|pasticceria|gelateria|panificio|forno|macelleria|supermercato|market|minimarket|alimentari|ferramenta|edicola|profumeria|ottica|libreria|pub|bistrot|sushi|kebab|rosticceria|friggitoria|enoteca|norcineria|pescheria|fruttivendolo|lavanderia|parrucchier\w*|barbier\w*|distributore|stazione di servizio)\b/i;
    // righe da non usare mai come nome: indirizzi, dati fiscali, testi delle app, righe degli articoli
    const bad = /documento|commerciale|vendita|prestazione|scontrino|fattura|ricevuta|p\.?\s?iva|partita|c\.?\s?f\.?\b|codice|\bcod\b|\brif\b|tel\b|telefono|www\.|http|@|^(via|viale|v\.le|piazza|p\.za|p\.zza|piazzale|corso|c\.so|largo|vicolo|strada|loc\.|localit)\b|cassa|operatore|^\d|euro\b|\beur\b|totale|subtotale|descrizione|matricola|grazie|benvenut|^n\.|\bcap\b|pagament|pagato|pagare|importo|oggi|ieri|domani|transazion|dettagli|indietro|apple pay|google pay|wallet|completat|^ore\b|ordin[eia]|consegn|riepilogo|conferm|ricevut|arriv|traccia|stato\b|approvat|\bil tuo\b|\bla tua\b|\bi tuoi\b|aiuto|chiudi|annulla|fatto\b|mancia|spedizion|articol|prodott|quantit|prezzo|\biva\b|sconto|carta\b|visa|mastercard|maestro|bancomat|contactless|cliente|tessera|punti\b|saldo|orario|aperto|chiuso|\bmenu\b|profilo|account|notifich|cerca\b|inviat|ristorante ha|valuta|recensione|hai (inviato|pagato|ricevuto)|resto\b|contant|coperto\b|moviment|estratto conto|storico|elenco|\blista\b|prenotazion/i;
    const BANK = /\b(fineco|hype|revolut|n26|postepay|poste ?italiane|bancoposta|intesa|unicredit|bnl|bper|mps|monte dei paschi|credem|mediolanum|widiba|isybank|buddybank|bbva|ing\b|webank|banca|bank|amex|american express|nexi|satispay|carta)\b/i;
    const VOW = /[aeiouàèéìòùy]/i;
    const goodWord = w => { const x = w.replace(/[^\p{L}]/gu, ''); if(x.length < 2) return false; if(x.length >= 3 && !VOW.test(x)) return false; if(/[bcdfghjklmnpqrstvwxz]{4,}/i.test(x)) return false; if(/\p{Ll}\p{Lu}/u.test(x.slice(1)) && !/^(mc|de|di|la|le|o)\p{Lu}/iu.test(x)) return false; if(/(.)\1\1/i.test(x)) return false; return true; };
    const quality = l => { const ws = l.split(/\s+/).filter(w => (w.match(/\p{L}/gu) || []).length >= 2); if(!ws.length) return 0; return ws.filter(goodWord).length / ws.length; };
    const isItem = l => /\d[.,]\s?\d{2}\b|\b\d+\s?%|^\s*\d+\s?[x×]\s|\s[x×]\s?\d|\d\s?(pz|kg|gr?|ml|cl|l)\b|€/i.test(l);
    const clean = l => l.replace(/^[^\p{L}\d]+/u, '').trim();
    const head = lines.slice(0, 15);
    const findIn = (list, ls) => { for(const l of ls) for(const [re, n] of list) if(re.test(l) && !/www\.|http|@/.test(l)) return n; return ''; };
    const chain = findIn(CHAINS, lines.slice(0, 25));
    const app = findIn(APPS, head);
    // schermate di pagamento (Wallet, banca): il negozio è la riga subito sopra l'importo scritto da solo
    const amtLine = head.findIndex(l => /^[-−]?\s*[€$]?\s*\d{1,3}(?:[.\s]\d{3})*[.,]\d{2}\s*(?:€|eur)?$/i.test(l.trim()));
    const aboveAmt = amtLine > 0 ? clean(head[amtLine - 1]) : '';
    const aboveApp = aboveAmt ? findIn(APPS, [aboveAmt]) : '';
    let best = -99, bestL = '';
    const allL = (text.match(/\p{L}/gu) || []).length, caps = allL ? (text.match(/\p{Lu}/gu) || []).length / allL > .5 : false;   // scontrino stampato (tutto maiuscolo) o schermata
    head.forEach((raw, i) => {
      const l = clean(raw), L = (l.match(/\p{L}/gu) || []).length;
      if(L < 3 || L > 45 || bad.test(l) || isItem(l) || /^\d{1,2}[:.]\d{2}/.test(l) || /\d{1,3}\s?%|\b[345]G\b|\bLTE\b/.test(l)) return;
      if(APPS.some(([re]) => re.test(l)) || BANK.test(l) || S.cards.some(c => { const k = String(c.name || '').toLowerCase().replace(/[^\p{L}\d ]/gu, '').trim(); return k.length >= 3 && l.toLowerCase().includes(k); })) return;   // la banca o la carta non sono il negozio
      const q = quality(l); if(q < .6) return;
      const words = l.split(/\s+/).filter(Boolean), up = (l.match(/\p{Lu}/gu) || []).length / L;
      let sc = q * 2 - i * .3;
      if(GENERIC.test(l)) sc += 4;
      if(/\b(s\.?\s?r\.?\s?l|s\.?p\.?a|s\.?n\.?c|s\.?a\.?s)\b/i.test(l)) sc += 5;
      if(caps) sc += up > .7 ? 2 : up < .3 ? -2 : 0;
      else if(/^\p{Lu}/u.test(l) && words.length <= 5) sc += 1.5;
      if(words.length > 6) sc -= 2;
      if(l === aboveAmt) sc += 3;
      if(/\d/.test(l)) sc -= 1.5;
      if(words.filter(w => w.replace(/[^\p{L}]/gu, '').length <= 2).length / words.length > .4) sc -= 3;
      if(sc > best){ best = sc; bestL = l; }
    });
    // ordine di preferenza: catena conosciuta, poi il negozio scritto sullo scontrino o il ristorante dell'app, poi l'app (Just Eat, PayPal…)
    if(chain) name = chain;
    else if(aboveApp) name = aboveApp;
    else if(bestL && (best >= 2 || (!app && best >= 1.2))) name = bestL;
    else name = app;
  }
  const keep = /^(McDonald's|IKEA|OVS|OBI|KFC|MD|Q8|IP|TotalEnergies|MediaWorld|PayPal|PlayStation|Uber Eats|Just Eat|Acqua & Sapone|Leroy Merlin|Old Wild West|Burger King|Tigotà)$/.test(name);
  if(!keep){
    name = name.replace(/[^\p{L}\p{N}&'’ .+-]/gu, '').replace(/\b(s\.?\s?r\.?\s?l\.?s?|s\.?n\.?c\.?|s\.?a\.?s\.?|s\.?p\.?a\.?|unipersonale)(?=[\s.,]|$)/gi, '').replace(/\s+/g, ' ').replace(/[\s.,-]+$/, '').replace(/^[\s.,-]+/, '').trim();
    name = name.replace(/^(.{3,}?)\s+di\s+\p{L}+\s+\p{L}+$/iu, (m, a) => /\b(bar|caff[eè]\w*|tabacch\w*|pizzeria|ristorante|trattoria|osteria|pasticceria|gelateria|panificio|forno|macelleria|alimentari|farmacia|edicola|pub)\b/i.test(a) ? a : m);   // «Bar Sport di Rossi Mario» → «Bar Sport»
    name = String(name).toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (m, a, c) => a + c.toUpperCase()).replace(/(['’])(\p{L}{3,})/gu, (m, a, w) => a + w[0].toUpperCase() + w.slice(1)).replace(/icloud/gi, 'iCloud').slice(0, 40);
  }
  // ---- luogo
  let place = '';
  const STREET = /^(via|viale|v\.le|piazza|p\.za|p\.zza|piazzale|corso|c\.so|largo|vicolo|strada|loc\.|localit\S*|contrada|lungotevere)\b/i;
  // l'indirizzo deve avere un nome vero dopo «Via di…» (non «Via Di Cas» o «Via Di Pa» letti a metà)
  const goodStreet = l => l.replace(STREET, '').split(/[\s,]+/).filter(w => !/^(di|de|del|dell|della|delle|dei|degli|dello|d|san|santa|s)$/i.test(w.replace(/[^\p{L}]/gu, ''))).some(w => { const x = w.replace(/[^\p{L}]/gu, ''); return x.length >= 4 && /[aeiouàèéìòù]/i.test(x) && !/[bcdfghjklmnpqrstvwxz]{4,}/i.test(x); });
  const ai = lines.findIndex(l => { const x = l.replace(/^[^\p{L}]+/u, ''); return STREET.test(x) && goodStreet(x); });
  if(ai >= 0){
    place = titleCase(lines[ai].replace(/^[^\p{L}]+/u, '').replace(/[^\p{L}\p{N}' ,./-]/gu, '').trim()).slice(0, 50);
    for(const l of [lines[ai], lines[ai + 1] || '', lines[ai + 2] || '']){
      const cm = l.match(/\b\d{5}\s*[-–]?\s*([\p{L}']+(?: [\p{L}']+){0,2})/u);
      if(!cm) continue;
      const city = titleCase(cm[1].replace(/\b(rm|mi|na|to|fi|bo)\b/gi, '').split(/\s+/).filter(w => w.length > 1).join(' ').trim());
      if(city && !place.toLowerCase().endsWith(city.toLowerCase())) place += ', ' + city;
      break;
    }
  }
  // ---- come hai pagato
  let cardId = '';
  for(const c of S.cards){
    const n = String(c.name || '').toLowerCase();
    if((n.length >= 3 && low.includes(n)) || (c.last4 && new RegExp('(?:[*x•·.]{2,}|carta[^\\n]{0,20})\\s?' + c.last4 + '\\b', 'i').test(text))){ cardId = c.id; break; }
  }
  if(!cardId){
    if(/contant/.test(low) && !/pagamento elettronico|carta|pos\b/.test(low)) cardId = '__cash';
    else if(/pagamento elettronico|bancomat|pagobancomat|\bpos\b|\bcarta\b|visa|mastercard|maestro|amex|american express|contactless|apple pay|google pay|debito|credito/.test(low)) cardId = '__pos';
  }
  // ---- categoria
  let cat = guessCat(name);
  if(!cat) for(const [c, ws] of Object.entries(ITEM_WORDS)) if(ws.some(w => low.includes(w))){ cat = c; break; }
  const upAll = (text.match(/\p{L}/gu) || []).length, upCaps = upAll ? (text.match(/\p{Lu}/gu) || []).length / upAll > .5 : false;
  const source = /fattura/.test(low) ? 'fattura' : isApple || (/transazion|apple pay|wallet/.test(low) && !upCaps) ? 'screenshot' : 'scontrino';
  return { amount, conf, date, time, name, place, cardId, cat: cat || 'altro', source };
}
function grayOf(c){
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, g = new Uint8ClampedArray(c.width * c.height);
  for(let i = 0, j = 0; i < d.length; i += 4, j++) g[j] = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
  return g;
}
function pctl(g, p){ const h = new Uint32Array(256); for(let i = 0; i < g.length; i++) h[g[i]]++; let a = 0; for(let v = 0; v < 256; v++){ a += h[v]; if(a >= g.length * p) return v; } return 255; }
function cropReceipt(c){
  // lo scontrino è la parte chiara della foto: tolgo il tavolo/lo sfondo intorno
  const W = c.width, H = c.height, g = grayOf(c), thr = Math.max(110, pctl(g, .6) * .85);
  const col = new Uint32Array(W), row = new Uint32Array(H);
  for(let y = 0; y < H; y++){ const o = y * W; for(let x = 0; x < W; x++) if(g[o + x] > thr){ col[x]++; row[y]++; } }
  let x0 = -1, x1 = -1, y0 = -1, y1 = -1;
  for(let x = 0; x < W; x++) if(col[x] > H * .35){ if(x0 < 0) x0 = x; x1 = x; }
  for(let y = 0; y < H; y++) if(row[y] > W * .25){ if(y0 < 0) y0 = y; y1 = y; }
  if(x0 < 0 || y0 < 0) return c;
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if(w < W * .2 || h < H * .2 || (w > W * .93 && h > H * .93)) return c;
  const m = Math.round(Math.min(W, H) * .012), sx = Math.max(0, x0 - m), sy = Math.max(0, y0 - m), sw = Math.min(W - sx, w + 2 * m), sh = Math.min(H - sy, h + 2 * m);
  const o = document.createElement('canvas'); o.width = sw; o.height = sh; o.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
  return o;
}
// lo scontrino è carta senza colore (bianca o grigia): lo trovo anche se intorno c'è una mano, un pavimento o un tavolo chiaro
function morph(a, w, h, r, grow){
  const t = new Uint8Array(a.length), o = new Uint8Array(a.length), ed = grow ? 0 : 1;
  for(let y = 0; y < h; y++){ const b = y * w; for(let x = 0; x < w; x++){ let v = grow ? 0 : 1; for(let k = -r; k <= r; k++){ const xx = x + k, q = xx < 0 || xx >= w ? ed : a[b + xx]; if(grow ? q : !q){ v = grow ? 1 : 0; break; } } t[b + x] = v; } }
  for(let y = 0; y < h; y++) for(let x = 0; x < w; x++){ let v = grow ? 0 : 1; for(let k = -r; k <= r; k++){ const yy = y + k, q = yy < 0 || yy >= h ? ed : t[yy * w + x]; if(grow ? q : !q){ v = grow ? 1 : 0; break; } } o[y * w + x] = v; }
  return o;
}
function cropPaper(c){
  const W = c.width, H = c.height, k = Math.min(1, 360 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), n = w * h;
  const s = document.createElement('canvas'); s.width = w; s.height = h; const sx = s.getContext('2d', { willReadFrequently: true }); sx.drawImage(c, 0, 0, w, h);
  const d = sx.getImageData(0, 0, w, h).data, v = new Uint8Array(n), sat = new Uint8Array(n);
  for(let i = 0, j = 0; j < n; i += 4, j++){ const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); v[j] = (r + g + b) / 3; sat[j] = mx - mn; }
  const top = pctl(v, .97);
  // carta bianca: chiara e senza colore. Se la luce è fredda (la sera, il riflesso dei jeans) la carta diventa un po' azzurra:
  // allora provo anche una regola più larga e la uso se trova uno scontrino più grande che contiene il primo
  const box = (vmin, smin, sk) => { const m = new Uint8Array(n); for(let j = 0; j < n; j++) m[j] = v[j] >= top * vmin && sat[j] <= Math.max(smin, v[j] * sk) ? 1 : 0; return paperBox(m, w, h, n); };
  const A = box(.45, 11, .075), B = box(.55, 18, .15);
  const inside = (o, i) => { const cx = (i.x0 + i.x1) / 2, cy = (i.y0 + i.y1) / 2; return cx >= o.x0 && cx <= o.x1 && cy >= o.y0 && cy <= o.y1; };
  const best = A && B && B.fill > .8 && B.area > A.area * 1.3 && inside(B, A) ? B : A || null;   // .8: la carta è un rettangolo pieno (non la carta più la mano)
  if(!best) return null;
  const mg = 4, X0 = Math.max(0, (best.x0 - mg) / k), Y0 = Math.max(0, (best.y0 - mg) / k), X1 = Math.min(W, (best.x1 + 1 + mg) / k), Y1 = Math.min(H, (best.y1 + 1 + mg) / k);
  const o = document.createElement('canvas'); o.width = Math.round(X1 - X0); o.height = Math.round(Y1 - Y0);
  o.getContext('2d').drawImage(c, X0, Y0, X1 - X0, Y1 - Y0, 0, 0, o.width, o.height);
  return o;
}
// la zona di carta più grande (null se non sembra uno scontrino)
function paperBox(m, w, h, n){
  const cl = morph(morph(m, w, h, 2, 1), w, h, 2, 0);   // chiudo i buchi lasciati dalle scritte
  const lab = new Int32Array(n), st = new Int32Array(n); let best = null, id = 0;
  for(let j = 0; j < n; j++){
    if(!cl[j] || lab[j]) continue;
    id++; let sp = 0, area = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; st[sp++] = j; lab[j] = id;
    while(sp){ const q = st[--sp], x = q % w, y = (q - x) / w; area++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y;
      if(x > 0 && cl[q - 1] && !lab[q - 1]){ lab[q - 1] = id; st[sp++] = q - 1; } if(x < w - 1 && cl[q + 1] && !lab[q + 1]){ lab[q + 1] = id; st[sp++] = q + 1; }
      if(y > 0 && cl[q - w] && !lab[q - w]){ lab[q - w] = id; st[sp++] = q - w; } if(y < h - 1 && cl[q + w] && !lab[q + w]){ lab[q + w] = id; st[sp++] = q + w; } }
    if(!best || area > best.area) best = { id, area, x0, x1, y0, y1 };
  }
  if(!best) return null;
  const fill = best.area / ((best.x1 - best.x0 + 1) * (best.y1 - best.y0 + 1));
  // se la carta si attacca a qualcosa di chiaro lì vicino (una mensola, la mano in controluce), tengo solo le colonne e le righe piene
  { const cc = new Uint32Array(w); for(let y = best.y0; y <= best.y1; y++) for(let x = best.x0; x <= best.x1; x++) if(lab[y * w + x] === best.id) cc[x]++;
    const cm = Math.max(...cc); let a0 = -1, a1 = -1; for(let x = best.x0; x <= best.x1; x++) if(cc[x] >= cm * .55){ if(a0 < 0) a0 = x; a1 = x; }
    const rc = new Uint32Array(h); for(let y = best.y0; y <= best.y1; y++) for(let x = a0; x <= a1; x++) if(lab[y * w + x] === best.id) rc[y]++;
    const rm = Math.max(...rc); let b0 = -1, b1 = -1; for(let y = best.y0; y <= best.y1; y++) if(rc[y] >= rm * .5){ if(b0 < 0) b0 = y; b1 = y; }
    let ar = 0; for(let y = b0; y <= b1; y++) ar += rc[y];
    best = { area: ar, x0: a0, x1: a1, y0: b0, y1: b1, fill }; }
  const bw = best.x1 - best.x0 + 1, bh = best.y1 - best.y0 + 1;
  if(best.area < n * .06 || bw < w * .15 || bh < h * .2 || best.area / (bw * bh) < .45 || (bw > w * .93 && bh > h * .93)) return null;
  return best;
}
// di quanto è storto lo scontrino: provo vari angoli e tengo quello in cui le righe di testo sono più dritte
function skewAngle(b){
  const k = Math.min(1, 800 / b.width), w = Math.max(1, Math.round(b.width * k)), h = Math.max(1, Math.round(b.height * k));
  const s = document.createElement('canvas'); s.width = w; s.height = h; const x = s.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(b, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, px = [];
  for(let y = 0; y < h; y += 2) for(let xx = 0; xx < w; xx += 2) if(d[(y * w + xx) * 4] < 110) px.push(xx, y);
  if(px.length < 400) return 0;
  const off = w + 2, bins = new Float64Array(h + 2 * off);
  const score = a => { bins.fill(0); const sn = Math.sin(a), cs = Math.cos(a); for(let i = 0; i < px.length; i += 2) bins[Math.round(px[i] * sn + px[i + 1] * cs) + off]++; let t = 0; for(let i = 0; i < bins.length; i++) t += bins[i] * bins[i]; return t; };
  let ba = 0, bs = -1;
  for(let a = -7; a <= 7.01; a += .5){ const v = score(a * Math.PI / 180); if(v > bs){ bs = v; ba = a; } }
  const c0 = ba; for(let a = c0 - .45; a <= c0 + .46; a += .1){ const v = score(a * Math.PI / 180); if(v > bs){ bs = v; ba = a; } }
  return ba * Math.PI / 180;
}
function rotateCanvas(c, a){
  const W = c.width, H = c.height, cs = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
  const o = document.createElement('canvas'); o.width = Math.round(W * cs + H * sn); o.height = Math.round(W * sn + H * cs);
  const x = o.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height);
  x.translate(o.width / 2, o.height / 2); x.rotate(a); x.drawImage(c, -W / 2, -H / 2);
  return o;
}
function binarize(src){
  // soglia adattiva (Sauvola): ogni pezzo della foto ha la sua soglia, così ombre e pieghe non danno fastidio
  let c = src; const MAXPX = 3.2e6;
  if(c.width * c.height > MAXPX){ const k = Math.sqrt(MAXPX / (c.width * c.height)), o = document.createElement('canvas'); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); c = o; }
  const W = c.width, H = c.height, g = grayOf(c);
  let lo = pctl(g, .02), hi = pctl(g, .98);
  const dark = pctl(g, .5) < 100;   // schermata scura: scritte chiare su fondo nero
  const k0 = 255 / Math.max(1, hi - lo);
  for(let i = 0; i < g.length; i++){ let v = (g[i] - lo) * k0; v = v < 0 ? 0 : v > 255 ? 255 : v; g[i] = dark ? 255 - v : v; }
  const W1 = W + 1, I = new Float64Array(W1 * (H + 1)), I2 = new Float64Array(W1 * (H + 1));
  for(let y = 1; y <= H; y++){ let s1 = 0, s2 = 0; const o = (y - 1) * W; for(let x = 1; x <= W; x++){ const v = g[o + x - 1]; s1 += v; s2 += v * v; const k = y * W1 + x; I[k] = I[k - W1] + s1; I2[k] = I2[k - W1] + s2; } }
  const r = Math.max(7, Math.round(Math.min(W, H) / 60)), K = .2, R = 128;
  const ctx = c === src ? (() => { const o = document.createElement('canvas'); o.width = W; o.height = H; c = o; return o.getContext('2d'); })() : c.getContext('2d');
  const im = ctx.createImageData(W, H), d = im.data;
  for(let y = 0; y < H; y++){
    const ya = Math.max(0, y - r), yb = Math.min(H, y + r + 1);
    for(let x = 0; x < W; x++){
      const xa = Math.max(0, x - r), xb = Math.min(W, x + r + 1), n = (yb - ya) * (xb - xa);
      const A = yb * W1 + xb, B = ya * W1 + xb, C = yb * W1 + xa, D = ya * W1 + xa;
      const mean = (I[A] - I[B] - I[C] + I[D]) / n, sq = (I2[A] - I2[B] - I2[C] + I2[D]) / n, sd = Math.sqrt(Math.max(0, sq - mean * mean));
      const v = g[y * W + x] > mean * (1 + K * (sd / R - 1)) ? 255 : 0, p = (y * W + x) * 4;
      d[p] = d[p + 1] = d[p + 2] = v; d[p + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  return c;
}
async function ocrReceiptImage(c, onP){
  // prima ritaglio lo scontrino (anche se lo tieni in mano o è su un pavimento chiaro) e lo raddrizzo
  // 1ª lettura: scontrino in bianco e nero, letto come un blocco unico
  // ricevuta della benzina: se litri e prezzo al litro non tornano, rileggo solo la parte destra (lì ci sono i numeri,
  //   e sulla carta un po' curva la colonna di destra non è alla stessa altezza delle scritte a sinistra)
  // ultima lettura (solo se manca ancora qualcosa): foto in scala di grigi, impaginazione automatica
  const crop0 = cropPaper(c) || cropReceipt(c), T = await loadTesseract();
  let bin = binarize(crop0), crop = crop0;
  const ang = skewAngle(bin);
  if(Math.abs(ang) > .004){ crop = rotateCanvas(crop0, ang); bin = binarize(crop); }
  // lettere piccole (scontrino lontano o foto rimpicciolita): ingrandisco, sennò 0 e 9 si confondono (20,58 letto 29,58)
  const gh = glyphH(bin);
  if(gh && gh < 30){ const z = Math.min(2, 38 / gh), u = document.createElement('canvas'); u.width = Math.round(crop.width * z); u.height = Math.round(crop.height * z); const ux = u.getContext('2d'); ux.imageSmoothingQuality = 'high'; ux.drawImage(crop, 0, 0, u.width, u.height); crop = u; bin = binarize(crop); }
  let pass = 0, passes = 1, shown = 0;
  const worker = await T.createWorker('ita', 1, { logger: m => { if(m.status === 'recognizing text' && onP){ shown = Math.max(shown, Math.min(.99, (pass + m.progress) / passes)); onP(shown); } } });
  const check = t => { const r = parseReceipt(t); return { r, fu: parseFuel(t, r), fuelish: RC_MODE === 'fuel' || /litr|carbur|pompa|erogat|benzin|gasolio|diesel|\bverde\b|eur\s*\/\s*l|€\s*\/\s*l/i.test(t) }; };
  let text = '';
  try{
    await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    text = (await worker.recognize(bin)).data.text;
    let st = check(text);
    if(st.fuelish && !st.fu.sure){
      pass = 1; passes = 3;
      const x0 = Math.round(bin.width * .4), rt = document.createElement('canvas'); rt.width = bin.width - x0; rt.height = bin.height;
      rt.getContext('2d').drawImage(bin, x0, 0, rt.width, rt.height, 0, 0, rt.width, rt.height);
      text += '\n' + (await worker.recognize(rt)).data.text;
      st = check(text);
    }
    if(!st.r.amount || st.r.conf < 7 || !st.r.date || !st.r.name || (st.fuelish && !st.fu.sure)){
      if(passes === 1){ pass = 1; passes = 2; } else pass = 2;
      await worker.setParameters({ tessedit_pageseg_mode: '4' });
      text += '\n' + (await worker.recognize(enhanceCanvas(crop === c ? c : crop))).data.text;
    }
  } finally { await worker.terminate(); }
  return text;
}
// altezza tipica delle lettere (in pixel) nello scontrino in bianco e nero
function glyphH(b){
  const w = b.width, h = b.height, d = b.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, n = w * h;
  const ink = new Uint8Array(n); for(let j = 0; j < n; j++) ink[j] = d[j * 4] < 128 ? 1 : 0;
  const seen = new Uint8Array(n), st = new Int32Array(n), hs = [];
  for(let j = 0; j < n && hs.length < 1500; j++){
    if(!ink[j] || seen[j]) continue;
    let sp = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, a = 0; st[sp++] = j; seen[j] = 1;
    while(sp){ const q = st[--sp], x = q % w, y = (q - x) / w; a++; if(x < x0) x0 = x; if(x > x1) x1 = x; if(y < y0) y0 = y; if(y > y1) y1 = y;
      if(x > 0 && ink[q - 1] && !seen[q - 1]){ seen[q - 1] = 1; st[sp++] = q - 1; } if(x < w - 1 && ink[q + 1] && !seen[q + 1]){ seen[q + 1] = 1; st[sp++] = q + 1; }
      if(y > 0 && ink[q - w] && !seen[q - w]){ seen[q - w] = 1; st[sp++] = q - w; } if(y < h - 1 && ink[q + w] && !seen[q + w]){ seen[q + w] = 1; st[sp++] = q + w; } }
    const gh = y1 - y0 + 1, gw = x1 - x0 + 1;
    if(gh >= 6 && gh <= 120 && gw >= 2 && gw <= gh * 1.5) hs.push(gh);   // sembra una lettera (non una riga o una macchia)
  }
  if(hs.length < 40) return 0;
  hs.sort((x, y) => x - y); return hs[hs.length >> 1];
}
function enhanceCanvas(c){
  // bianco e nero + contrasto: aiuta a leggere gli scontrini stropicciati
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data;
  let lo = 255, hi = 0; const g = new Uint8Array(d.length / 4);
  for(let i = 0, j = 0; i < d.length; i += 4, j++){ const v = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; g[j] = v; if(v < lo) lo = v; if(v > hi) hi = v; }
  const k = 255 / Math.max(1, hi - lo);
  for(let i = 0, j = 0; i < d.length; i += 4, j++){ const v = Math.max(0, Math.min(255, (g[j] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = v; }
  x.putImageData(im, 0, 0); return c;
}
let RC_MODE = '';
function receiptScan(mode){
  RC_MODE = mode || '';
  let inp = document.getElementById('rc-file');
  if(!inp){
    inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*,application/pdf,.pdf'; inp.id = 'rc-file'; inp.style.display = 'none';
    inp.addEventListener('change', () => { const f = inp.files[0]; inp.value = ''; if(f) readReceipt(f); });
    document.body.appendChild(inp);
  }
  inp.click();
}
async function readReceipt(file){
  window.__scanFile = null; window.__scanPhoto = null;
  openModal(`<div class="scan-wrap"><div class="scan-doc ${RC_MODE === 'fuel' ? 'fuel' : ''}"><i></i><i></i><i style="width:55%"></i><i></i><i style="width:40%"></i><i></i><b></b><div class="scan-line"></div></div>
    <h3 style="font-size:19px;margin-top:18px">${RC_MODE === 'fuel' ? '⛽ Leggo la ricevuta…' : '📷 Leggo lo scontrino…'}</h3><div class="sm mut" id="rc-info" style="margin-top:6px;min-height:20px">Preparo la foto</div>
    <div class="bar" style="margin-top:14px;height:8px"><i id="rc-bar" style="width:4%;transition:width .3s"></i></div>
    <div class="xs mut" style="margin-top:12px">🔒 La foto resta sul telefono: non la vede nessuno.</div></div>`);
  const info = $('#rc-info'), bar = $('#rc-bar');
  const prog = (p, t) => { if(bar) bar.style.width = Math.max(4, Math.round(p * 100)) + '%'; if(t && info) info.textContent = t; };
  let text = '';
  try{
    if(/^image\//.test(file.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(file.name)){
      prog(.08, 'Sistemo la foto…'); window.__scanFile = window.__scanPhoto = file;
      const c = await imageToCanvas(file);
      text = await ocrReceiptImage(c, p => prog(.1 + p * .85, `🔍 Leggo le scritte… ${Math.round(p * 100)}%`));
    } else {
      prog(.1, 'Apro il PDF…');
      const lib = await loadPdfJs();
      const pdf = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
      for(let i = 1; i <= Math.min(pdf.numPages, 3); i++){
        const tc = await (await pdf.getPage(i)).getTextContent();
        text += tc.items.map(it => it.str + (it.hasEOL ? '\n' : ' ')).join('') + '\n';
      }
      if(!parseReceipt(text).amount) text = await ocrCanvases((await pdfToCanvases(pdf, 2)).map(enhanceCanvas), null, p => prog(.15 + p * .8, `🔍 È una scansione, la leggo… ${Math.round(p * 100)}%`));
    }
  }catch(e){
    if(info) info.innerHTML = '⚠️ Non riesco a leggerlo (la prima volta serve internet).';
    const md = RC_MODE; RC_MODE = '';
    setTimeout(() => md === 'fuel' ? fuelForm(null, {}) : quickForm({}), 1600); return;
  }
  prog(1, 'Fatto!'); typeof sfx === 'function' && sfx('scan');
  const r = parseReceipt(text), fu = parseFuel(text, r), wantFuel = RC_MODE === 'fuel'; RC_MODE = '';
  if(wantFuel || fu.isFuel){
    setTimeout(() => {
      if(fu.fixAmt) r.amount = fu.fixAmt; else if(!r.amount && fu.amount) r.amount = fu.amount;   // fixAmt: il totale era letto male, prezzo × litri dice quello giusto
      fuelForm(null, { amount: r.amount ? r.amount.toFixed(2) : '', liters: fu.liters || '', ppl: fu.ppl || '', type: fu.type || '', date: r.date || todayStr(), time: r.time || '', name: r.name || '', place: r.place || '', cardId: r.cardId, scanned: true });
      const miss = [!r.amount && 'importo', !fu.liters && 'litri', !fu.ppl && 'prezzo al litro'].filter(Boolean);
      toast(miss.length ? `⛽ Letto! Non ho trovato: ${miss.join(', ')}. Completa tu e premi Salva` : '⛽ Letto! Controlla e premi Salva', 3200);
    }, 350);
    return;
  }
  setTimeout(() => {
    quickForm({ amount: r.amount ? r.amount.toFixed(2).replace('.', ',') : '', date: r.date || todayStr(), time: r.time, name: r.name, place: r.place, cardId: r.cardId, cat: r.cat, scanned: r });
    const miss = [!r.amount && 'importo', !r.date && 'data', !r.name && 'negozio'].filter(Boolean);
    toast(miss.length ? `🧾 Letto! Non ho trovato: ${miss.length > 1 ? miss.slice(0, -1).join(', ') + ' e ' + miss[miss.length - 1] : miss[0]}. Completa tu e premi Salva` : '🧾 Letto! Controlla e premi Salva', 3200);
  }, 350);
}

/* ---- da quando usi l'app (serve per medie e grafico) ---- */
if(!S.since){ S.since = [ym(new Date()), ...S.items.filter(isExtra).map(it => String(it.date || it.start).slice(0,7))].sort()[0]; save(); }
document.addEventListener('click', e => {
  // 📋 dal menu dei comandi: mando la domanda come se l'avessi scritta
  const q = e.target.closest('[data-aq]');
  if(q){ aiMenu(false); aiUser(q.textContent.trim()); AI.wait = null; aiResetPh(); aiChips(); return aiText(q.dataset.aq); }
  const b = e.target.closest('[data-ai]'); if(!b) return;
  aiMenu(false);
  aiUser(b.textContent.trim()); AI.wait = null; aiResetPh();
  if(!['save'].includes(b.dataset.ai) || b.dataset.v) aiChips();
  aiRun(b.dataset.ai, b.dataset.v, b.dataset.n);
});

/* ---------- tendine (si aprono e chiudono toccandole) ---------- */
function acc(id, title, sum, body, defOpen){
  const open = UI.open[id] !== undefined ? UI.open[id] : !!defOpen;
  // l'emoji a sinistra e il testo a destra: se il titolo va a capo, la seconda riga resta allineata al testo
  const tm = String(title).match(/^(\S+)\s+([\s\S]+)$/), tt = tm && /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator})/u.test(tm[1]) ? `<span class="acc-e">${tm[1]}</span><span class="acc-tt">${tm[2]}</span>` : title;
  return `<div class="acc ${open ? 'open' : ''}" data-acc="${id}"><button class="acc-h" data-act="acc" data-id="${id}"><span class="acc-t">${tt}</span>${sum ? `<span class="acc-s">${sum}</span>` : ''}<span class="acc-c">⌄</span></button><div class="acc-b"><div class="acc-in"><div class="acc-pad">${body}</div></div></div></div>`;
}
const homeSec = (id, title, sum, body) => UI.homeHidden.includes(id) ? '' : acc('h-' + id, title, sum, body, false);

/* ---------- obiettivi (anche più di uno) ---------- */
const goalList = () => S.goals || [];
const goalById = id => goalList().find(g => g.id === id);
function goalOne(g){
  const cur = ym(new Date());
  const deps = (S.deposits || []).filter(d => (d.goalId || 'g1') === g.id);
  const dIn = m => deps.filter(d => String(d.date).slice(0,7) === m).reduce((s,d) => s + num(d.amount), 0);
  const saved = deps.reduce((s,d) => s + num(d.amount), 0), target = num(g.target);
  const left = Math.max(0, Math.round((target - saved) * 100) / 100);  // arrotondo ai centesimi: 10,10 + 20,20 = 30,30 raggiunto
  const months = Math.max(1, ymIdx(g.deadline || addM(cur, 12)) - ymIdx(cur) + 1);
  const thisMonth = dIn(cur);
  const perMonth = Math.max(0, target - (saved - thisMonth)) / months;   // quota del mese, su quanto mancava a inizio mese
  const firstDep = deps.map(d => String(d.date).slice(0,7)).sort()[0];
  const span = firstDep ? Math.min(3, ymIdx(cur) - ymIdx(firstDep) + 1) : 3;
  const pace = Array.from({ length: span }, (_, i) => dIn(addM(cur, -i))).reduce((a,b) => a + b, 0) / span;
  return { g, saved, left, months, perMonth, pace, thisMonth, pct: target ? Math.min(100, saved / target * 100) : 0 };
}
function goalInfo(){
  const L = goalList().map(goalOne), sum = k => L.reduce((s,x) => s + x[k], 0), target = goalList().reduce((s,g) => s + num(g.target), 0);
  return { list: L, g: L[0] ? L[0].g : { name: 'Obiettivo', emoji: '🎯', target: 0, deadline: addM(ym(new Date()), 12) },
    saved: sum('saved'), left: sum('left'), perMonth: sum('perMonth'), pace: sum('pace'), thisMonth: sum('thisMonth'),
    months: L.length ? Math.max(...L.map(x => x.months)) : 1, pct: target ? Math.min(100, sum('saved') / target * 100) : 0 };
}
function paceTxt(x){
  const cur = ym(new Date());
  if(x.left <= 0) return '🏁 Obiettivo raggiunto! 🎉';
  if(x.pace > 0){ const when = addM(cur, Math.ceil(x.left / x.pace)); return ymIdx(when) <= ymIdx(x.g.deadline) ? `✅ Al ritmo attuale ci arrivi ${aMe(mLabel(when).toLowerCase())}: in tempo!` : `⚠️ Al ritmo attuale ci arrivi ${aMe(mLabel(when).toLowerCase())}: in ritardo, serve mettere da parte di più.`; }
  return '💡 Quando metti da parte dei soldi premi "Metti da parte": così ti dico se sei in tempo.';
}
function vGoal(){
  const G = goalInfo(), cur = ym(new Date());
  const salA = num(S.income), recA = recurInIn(cur), inc = salA + recA, avgF = fixedAvg(), free = inc - avgF - G.perMonth;
  const bon = incType() === 'stip' && num(S.bonus) > 0, incLbl = salA && recA ? `Entrate medie (${payName().toLowerCase()}${bon ? ' con bonus' : ''} + entrate fisse)` : salA ? `Entrate medie (${payName().toLowerCase()}${bon ? ' con bonus' : ''})` : 'Entrate medie (entrate fisse)';
  const incM = incomeIn(cur), fxM = fixedIn(cur), exM = extraIn(cur), canSpend = incM - fxM - exM - G.perMonth;
  const deps = (S.deposits || []).slice().sort((a,b) => String(b.date).localeCompare(String(a.date)));
  const sugg = [['🚗','Macchina'],['✈️','Viaggio'],['📱','Telefono nuovo'],['🏠','Casa'],['🛟','Fondo emergenze'],['🎁','Regali di Natale']];
  return `
  <h1>Obiettivi</h1>
  <p class="mut sm" style="margin:4px 0 12px">Metti da parte i soldi per le cose che vuoi. Puoi averne più di uno.</p>
  ${G.list.length ? `
  <div class="card hero">
    <div class="mut sm">Ogni mese metti da parte, in tutto ${ib('metti')}</div>
    <div class="amt" data-count="${G.perMonth}">${eur(G.perMonth)}</div>
    <div class="sm mut">${G.list.length === 1 ? '1 obiettivo' : G.list.length + ' obiettivi'} · già messi da parte ${eur(G.saved)}</div>
    ${noSal() ? `<div class="xs" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line);text-align:left;line-height:1.45">💡 Non hai entrate fisse: quando ricevi dei soldi (regali, lavoretti…) mettine da parte un po’ con «💰 Metti da parte». La cifra al mese è solo un’idea.</div>`
      : canSpend >= 0 ? `<div class="row between" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line);text-align:left"><span class="sm">Questo mese puoi ancora spendere per sfizi</span><b style="font-size:19px;color:var(--a1)">${eur(canSpend)}</b></div>`
      : `<div class="over-box"><div class="row between" style="gap:10px"><b class="sm">😬 Questo mese hai sforato</b><b style="font-size:19px;color:var(--red);white-space:nowrap">di ${eur(-canSpend)}</b></div><div class="xs" style="margin-top:6px;line-height:1.45;color:#ffc2cc">Per mettere da parte tutta la quota degli obiettivi ti mancano ${eur(-canSpend)}. Fino a fine mese meglio frenare con gli sfizi.</div></div>`}
  </div>
  ${G.list.map(x => `<div class="card">
    <div class="row between"><div class="row" style="gap:10px"><div class="ico" style="font-size:24px">${x.g.emoji || '🎯'}</div><div><b style="font-size:17px">${esc(x.g.name)}</b><div class="xs mut">entro ${mLabel(x.g.deadline).toLowerCase()} · ${x.months} ${x.months === 1 ? 'mese' : 'mesi'}</div></div></div><button aria-label="Modifica obiettivo" class="btn sm" data-act="goal-edit" data-id="${x.g.id}">✏️</button></div>
    <div class="row between" style="margin:14px 0 6px"><b style="font-size:24px" data-count="${x.saved}">${eur(x.saved)}</b><span class="sm mut">su ${eur(num(x.g.target))}</span></div>
    <div class="bar" style="height:11px"><i style="width:${x.pct}%"></i></div>
    <div class="row between xs mut" style="margin-top:6px"><span>${Math.round(x.pct)}%</span><span>mancano ${eur(x.left)}</span></div>
    <div class="row between sm" style="margin-top:10px"><span class="mut">Da mettere da parte al mese</span><b>${eur(x.perMonth)}</b></div>
    <div class="xs" style="margin-top:6px;line-height:1.4">${paceTxt(x)}</div>
    ${x.g.buyPay && !x.g.buyDone && x.left > 0 ? `<div class="xs" style="margin-top:6px;line-height:1.4">💶 Il piano: lo prendi appena arriva ${payWord()} (${+String(x.g.buyPay).slice(12)} ${MESI[+String(x.g.buyPay).slice(9, 11) - 1].toLowerCase()}). Quel giorno ti avviso.</div>` : ''}
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn pri sm grow" data-act="dep-new" data-id="${x.g.id}">💰 Metti da parte</button><button class="btn sm" data-act="goal-plan" data-from="card" data-id="${x.g.id}">🤖 Opzioni</button></div>
  </div>`).join('')}` : `<div class="card empty"><div class="e">🎯</div><b style="color:var(--txt)">Nessun obiettivo, per ora</b><br>Per cosa vuoi risparmiare?
    <div class="row wrap" style="gap:8px;justify-content:center;margin-top:14px">${sugg.map(([e, n]) => `<button class="chip" data-act="goal-new" data-e="${e}" data-n="${n}">${e} ${n}</button>`).join('')}</div></div>`}
  <button class="btn full" style="margin-bottom:14px" data-act="goal-new">＋ Nuovo obiettivo</button>
  ${(noSal() ? () => '' : acc)('g-mese', `📅 ${MESI[ymParse(cur).m-1]}: ${canSpend < 0 ? 'hai sforato' : 'quanto puoi spendere'}`, canSpend < 0 ? `<span style="color:var(--red)">di ${eur(-canSpend)}</span>` : eur(canSpend), `
    ${R('Entrate', eur(incM), 'color:var(--a1)')}${R('− Spese fisse', eur(fxM))}${R('− Spese extra', eur(exM))}${R('− Da mettere da parte', eur(G.perMonth))}
    <div class="row between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><b>${canSpend < 0 ? 'Hai sforato di' : 'Puoi ancora spendere per sfizi'}</b><b style="font-size:20px;color:${canSpend < 0 ? 'var(--red)' : 'var(--a1)'}">${eur(Math.abs(canSpend))}</b></div>
    ${canSpend < 0 ? `<div class="xs" style="color:var(--red);margin-top:6px;line-height:1.45">Hai speso più di quanto potevi: questo mese metti da parte ${eur(-canSpend)} in meno per gli obiettivi, oppure li recuperi il prossimo mese.</div>` : ''}`)}
  ${(inc ? acc : () => '')('g-tipo', '🧮 Il tuo mese tipo', free < 0 ? `<span style="color:var(--red)">mancano ${eur(-free)}</span>` : eur(free), `
    ${R(incLbl, eur(inc), 'color:var(--a1)')}${salA && recA ? `<div class="xs mut" style="margin:-4px 0 6px">${payName()} ${eur(salA)} + entrate fisse ${eur(recA)}</div>` : ''}${R('− Spese fisse (media)', eur(avgF))}${R('− Risparmio per gli obiettivi', eur(G.perMonth))}
    <div class="row between" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><b>${free < 0 ? 'Ogni mese ti mancano' : 'Soldi liberi al mese'} ${ib('liberi')}</b><b style="font-size:19px;color:${free < 0 ? 'var(--red)' : 'var(--a1)'}">${eur(Math.abs(free))}</b></div>
    <div class="xs mut" style="margin-top:4px">${free < 0 ? 'Spese fisse e risparmio superano le entrate: prova ad allungare la scadenza di un obiettivo o a togliere qualche abbonamento.' : `Circa ${eur(free / 4.33)} a settimana per uscite, giochi, vestiti…`}</div>
    <button class="btn sm full" style="margin-top:12px" data-act="income-edit" data-m="">✏️ Cambia entrate medie</button>`)}
  ${acc('g-vers', '💰 Versamenti', deps.length ? String(deps.length) : '', deps.length ? deps.map(d => { const g = goalById(d.goalId || 'g1'); return `<div class="item"><div class="ico">${g ? g.emoji || '🎯' : '💰'}</div><div class="grow"><b>${eur(num(d.amount))}</b><div class="xs mut">${esc(String(d.date).split('-').reverse().join('/'))} · ${esc(g ? g.name : 'Obiettivo')}${d.note ? ' · ' + esc(d.note) : ''}</div></div><button aria-label="Elimina versamento" class="btn sm danger" data-act="dep-del" data-id="${d.id}">✕</button></div>`; }).join('') : '<div class="empty" style="padding:14px 6px">Ancora nessun versamento.</div>')}`;
}
const GOAL_EMOJI = ['🚗','✈️','📱','🏠','🛟','🎁','💍','🎮','💻','🎓','🏍️','👶','🐶','🏖️','🎯'];
function goalForm(id, pre){
  const g = Object.assign({}, id ? goalById(id) : { name: '', emoji: '🎯', target: '', deadline: addM(ym(new Date()), 12) });
  if(pre){ if(pre.n) g.name = pre.n; if(pre.e) g.emoji = pre.e; if(pre.t) g.target = pre.t; }   // valori già scritti (es. tornando dalle opzioni di Spiccio)
  openModal(`<h3 style="font-size:20px">${id ? '✏️ Modifica obiettivo' : '🎯 Nuovo obiettivo'}</h3>
    <label>Per cosa risparmi?</label><input id="g-name" value="${esc(g.name)}" placeholder="Es. Macchina nuova, viaggio a Londra">
    <label>Icona</label><div class="emo" id="g-emo">${GOAL_EMOJI.map(e => `<button type="button" class="${g.emoji === e ? 'on' : ''}" data-emo="${e}">${e}</button>`).join('')}</div>
    <div class="inline"><div><label>Quanto ti serve (€)</label><input id="g-target" inputmode="decimal" value="${esc(g.target)}" placeholder="Es. 3000"></div><div><label>Entro</label><input id="g-deadline" type="month" value="${esc(g.deadline)}"></div></div>
    <button class="btn full" style="margin-top:12px" data-act="goal-plan" data-id="${id || ''}">🤖 Quando posso averlo?</button>
    <button class="btn pri full" style="margin-top:10px" data-act="goal-save" data-id="${id || ''}">Salva</button>
    ${id ? `<button class="btn ghost danger full" style="margin-top:6px" data-act="goal-del" data-id="${id}">Elimina obiettivo</button>` : ''}`);
  if(!id) { const n = $('#g-name'); if(n && !n.value) n.focus(); }
}
function depositForm(gid){
  const L = goalList();
  if(!L.length){ goalForm(); toast('Prima crea un obiettivo 🎯'); return; }
  const g = goalById(gid) || L[0], x = goalOne(g);
  openModal(`<h3 style="font-size:20px">💰 Metti da parte</h3>
    ${L.length > 1 ? `<label>Per quale obiettivo?</label><select id="d-goal">${L.map(o => `<option value="${o.id}" ${o.id === g.id ? 'selected' : ''}>${o.emoji || '🎯'} ${esc(o.name)}</option>`).join('')}</select>`
      : `<div class="sm mut" style="margin-top:6px">${g.emoji || '🎯'} ${esc(g.name)}</div><input type="hidden" id="d-goal" value="${g.id}">`}
    <div class="inline"><div><label>Importo (€)</label><input id="d-amount" inputmode="decimal" value="${x.perMonth ? Math.round(x.perMonth) : ''}"></div><div><label>Data</label><input id="d-date" type="date" value="${todayStr()}"></div></div>
    <label>Nota (facoltativa)</label><input id="d-note" placeholder="Es. stipendio di dicembre">
    <button class="btn pri full" style="margin-top:16px" data-act="dep-save">Salva</button>`);
}

/* ---------- 🤖 «Quando posso averlo?»: Spiccio propone i tempi per un obiettivo ---------- */
let PLAN = null;   // { id, name, emoji, target, from: 'form' | 'card' }
const PLAN_DPM = 30.4;   // giorni medi in un mese
function planData(P){
  const cur = ym(new Date()), g = P.id ? goalById(P.id) : null, x = g ? goalOne(g) : null, target = num(P.target);
  const leftNow = Math.max(0, Math.round((target - (x ? x.saved : 0)) * 100) / 100);
  const need = Math.max(0, target - (x ? x.saved - x.thisMonth : 0));   // come la quota del mese: su quanto mancava a inizio mese
  const other = goalList().filter(o => !g || o.id !== g.id).map(goalOne).reduce((s, o) => s + o.perMonth, 0);
  const inc = num(S.income) + recurInIn(cur), noInc = inc <= 0, free = inc - fixedAvg() - other;
  const H = habits(), usual = H.learning ? 0 : H.avgExtra / PLAN_DPM, ref = usual >= 5 ? usual : 15;   // quanto spendi di solito al giorno (se non lo so ancora: 15 €)
  const day = q => (free - q) / PLAN_DPM;   // quanto ti resta al giorno per le spese di tutti i giorni
  const tag = d => d < 0 ? ['off', 'non ci stai'] : d < ref * .85 ? ['soon', 'stretto'] : d < ref * 1.25 ? ['paid', 'ok'] : ['paid', 'comodo'];
  const pick = (from, min) => { for(let m = from; m <= 120; m++) if(day(need / m) >= min) return m; return 0; };
  let ms = [];
  if(need > 0){
    if(noInc) ms = [3, 6, 12];
    else { const f = pick(1, ref * .85); if(f){ const b = pick(f + 1, ref * 1.25) || Math.min(120, f * 2); ms = [f, b, Math.max(b + 2, Math.round(b * 1.5))]; } }
    ms = ms.filter((m, i) => m >= 1 && m <= 120 && (!i || m > ms[i - 1]));
  }
  // subito con i soldi che hai, oppure appena arriva lo stipendio
  const B = budgetInfo(); let now = null, miss = 0;
  if(leftNow > 0 && (B.how === 'conto' || B.how === 'soldi')){
    const after = B.base - leftNow;
    if(after >= 0) now = { k: 'now', pd: after / B.days, until: B.untilTxt };
    else if(B.how === 'conto'){
      const pay = nextPayDate(), n = B.days;
      const fx = upcomingCharges(n + 30).filter(u => u.i >= n).reduce((s, u) => s + u.v, 0), rin = upcomingIn(n + 30).filter(u => u.r.type === 'in' && u.i >= n).reduce((s, u) => s + u.v, 0);
      const after2 = B.base - ref * n + baseIncomeIn(ym(pay)) + rin - fx - other - leftNow;   // fino allo stipendio spendi come al solito, poi lo compri
      if(after2 >= 0) now = { k: 'pay', pd: after2 / PLAN_DPM, pay }; else miss = -after;
    } else miss = -after;
  }
  return { cur, g, x, target, leftNow, need, other, noInc, free, usual, ref, day, tag, ms, now, miss, H };
}
function planTip(D, q){
  if(D.H.learning || !q || D.noInc) return '';
  const skip = ['spesa', 'salute', 'bollette', 'casa', 'auto', 'telefono', 'assicurazioni', 'rate'];
  const c = D.H.list.filter(x => !skip.includes(x.c) && x.avg >= 20)[0];   // la categoria «sfizi» dove spendi di più
  if(!c) return '';
  const cut = Math.round(c.avg * .2), wk = Math.round((D.need / q - D.need / (q + cut)) * 4.33);
  if(cut < 1 || wk < 1) return '';
  return `<div class="xs mut" style="margin-top:12px;line-height:1.45">💡 In «${esc(catShort(cat(c.c)))}» spendi di solito ${eur(c.avg)} al mese. Se ne spendi ${eur(cut)} in meno e li metti qui, arrivi circa ${wk === 1 ? '1 settimana' : wk + ' settimane'} prima.</div>`;
}
function planSheet(){
  const P = PLAN; if(!P) return;
  const D = planData(P), mm = m => m + (m === 1 ? ' mese' : ' mesi'), dl = m => mLabel(addM(D.cur, m - 1)).toLowerCase();
  const head = `<h3 style="font-size:20px">🤖 Le opzioni di Spiccio</h3><div class="sm mut" style="margin-top:4px">${P.emoji || '🎯'} ${esc(P.name)} · ${eur(D.target)}${D.x && D.x.saved > 0 ? ` · mancano ${eur(D.leftNow)}` : ''}</div>`;
  const back = P.from === 'form' ? `<button class="btn ghost full" style="margin-top:10px" data-act="goal-plan-back">← Torna all'obiettivo</button>` : '';
  if(D.leftNow <= 0){ openModal(`${head}<div class="card" style="margin:14px 0 0;background:var(--card2);text-align:center">🏁 Hai già messo da parte tutto: puoi prenderlo quando vuoi!</div>${back}`); return; }
  const pill = t => t ? `<em class="pill ${t[0]}" style="font-style:normal;flex:none">${t[1]}</em>` : '';
  const opt = (data, title, t, txt) => `<button class="gopt" data-act="goal-plan-pick" ${data}><b style="display:flex;justify-content:space-between;align-items:center;gap:8px">${title}${pill(t)}</b><span>${txt}</span></button>`;
  const mTxt = m => { const q = D.need / m, d = D.day(q); return `Entro ${dl(m)}: ${eur(q)} al mese (${eur(q / 4.33)} a settimana).${D.noInc ? '' : d >= 0 ? ` Per le spese di tutti i giorni ti restano ${eur(d)} al giorno.` : ` Ogni mese ti mancherebbero ${eur(-d * PLAN_DPM)}.`}`; };
  const names = ['🚀 Veloce', '⚖️ Equilibrato', '🐢 Con calma'];
  let html = '';
  if(D.now) html += D.now.k === 'now'
    ? opt('data-k="now"', '⚡ Subito', D.tag(D.now.pd), `Lo prendi oggi con i soldi che hai. Poi ${D.now.until} ti restano ${eur(D.now.pd)} al giorno.`)
    : opt('data-k="pay"', `💶 Appena arriva ${payWord()}`, D.tag(D.now.pd), `Lo prendi con ${payWord()} ${delD(D.now.pay)}. Poi, fino a quello dopo, ti restano circa ${eur(D.now.pd)} al giorno. Quel giorno ti avviso.`);
  else if(D.miss > 0) html += `<div class="xs mut" style="margin-top:12px;line-height:1.45">⚡ Subito non ci stai: oggi ti mancherebbero ${eur(D.miss)}.</div>`;
  D.ms.forEach((m, i) => { html += opt(`data-m="${m}"`, `${D.noInc ? '📅 In' : names[i] || '📅'} ${D.noInc ? '' : '· '}${mm(m)}`, D.noInc ? null : D.tag(D.day(D.need / m)), mTxt(m)); });
  const mFe = !D.ms.length && !D.noInc && D.free > 0 ? Math.ceil(D.need / D.free) : 0;   // mesi mettendo da parte tutto quello che avanza
  if(!D.ms.length && !D.noInc) html += `<div class="card sm" style="margin:12px 0 0;background:var(--card2);line-height:1.45">${mFe ? `😬 È tanto: anche mettendo da parte tutto quello che ti avanza (${eur(D.free)} al mese) ti servirebbero circa ${mFe > 24 ? Math.round(mFe / 12) + ' anni' : mm(mFe)}. Con la barra puoi provare altri tempi.` : '😬 Con le entrate e le spese fisse di adesso non avanza niente da mettere da parte. Prova a rivedere le spese fisse.'}</div>`;
  const mx = Math.min(120, Math.max(24, (D.ms[D.ms.length - 1] || mFe || 12) * 2)), v0 = Math.min(mx, D.ms[1] || D.ms[0] || mFe || 12);
  html += `<div class="card" style="margin:12px 0 0;background:var(--card2)"><div class="row between"><b class="sm">🎚️ Scegli tu</b><b class="sm" id="pl-m"></b></div>
    <input type="range" class="pslide" id="pl-r" min="1" max="${mx}" step="1" value="${v0}" aria-label="Mesi">
    <div class="xs mut" id="pl-t" style="line-height:1.45;min-height:34px"></div><button class="btn sm full" style="margin-top:10px" data-act="goal-plan-pick" id="pl-go" data-m="${v0}">Scegli</button></div>`;
  html += planTip(D, D.need / (D.ms[1] || D.ms[0] || v0));
  if(D.leftNow >= 100) html += `<div class="xs mut" style="margin-top:10px;line-height:1.45">💳 A rate in 12 mesi sarebbero circa ${eur(D.leftNow / 12)} al mese (dipende dall'offerta: a volte ci sono interessi).<button class="btn sm full" style="margin-top:8px" data-act="goal-plan-rata">💳 Segnalo come rata nelle spese fisse</button></div>`;
  const intro = D.noInc ? 'Non hai entrate fisse: ti dico quanto mettere da parte al mese, poi decidi tu.'
    : `Ho guardato ${num(S.income) ? payWord() : 'le entrate fisse'}, le spese fisse${D.other > 0 ? ', gli altri obiettivi' : ''} e ${D.usual >= 5 ? `quanto spendi di solito (circa ${eur(D.usual)} al giorno)` : 'le spese di tutti i giorni (non so ancora quanto spendi di solito: conto 15 € al giorno)'}. Scegli il ritmo che ti va.`;
  openModal(`${head}<div class="sm mut" style="margin-top:10px;line-height:1.45">${intro}</div>${html}${back}`);
  const r = $('#pl-r'), upd = () => { const m = +r.value, d = D.day(D.need / m); $('#pl-m').innerHTML = mm(m) + ' ' + pill(D.noInc ? null : D.tag(d)); $('#pl-t').textContent = mTxt(m); $('#pl-go').dataset.m = m; $('#pl-go').textContent = 'Scegli: ' + mm(m) + ', entro ' + dl(m); };
  if(r){ r.addEventListener('input', upd); upd(); }
}

/* ---------- pagina Spese: filtri chiari ---------- */
let listCat = 'all', listQ = '';
const cardMatch = it => listFilter === 'all' || (it.cardId || '') === (listFilter === 'none' ? '' : listFilter);
// 📥 Spese → Ricevuti: entrate fisse e soldi ricevuti, con chi te li ha dati, quando arrivano e quando li hai segnati
function receivedHtml(){
  const R = (S.recur || []).filter(r => r.type === 'in'), X = (S.extraIncome || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const t = todayStr(), fd = d => String(d).split('-').reverse().join('/'), seg = x => { const c = createdAt(x); return c ? ' · segnati il ' + new Date(c).toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' }) : ''; };
  const M = ym(new Date()), monthTot = X.filter(x => String(x.date).slice(0, 7) === M && x.date <= t).reduce((s, x) => s + num(x.amount), 0);
  return `<div class="card"><div class="row between"><b>📥 Entrate fisse</b><button class="btn sm" data-act="ri-new">＋ Aggiungi</button></div>
    ${R.length ? R.map(r => `<button class="item" data-act="ri-edit" data-id="${r.id}" data-swdel="recur:${r.id}"><div class="ico">📥</div><div class="grow"><b class="sm">${esc(r.name)}</b><div class="xs mut">ogni mese il ${r.day} · su ${accName(moneyKey(r.to) || 'bank')} · ${r.manual ? 'con la spunta' : '⚡ automatica'}${r.start > t ? ' · dal ' + fd(r.start) : ''}</div></div><div class="price" style="color:var(--a1)">+${eur(num(r.amount))}</div></button>`).join('')
      : '<div class="xs mut" style="margin-top:8px;line-height:1.45">Soldi che arrivano ogni mese in un giorno preciso: lo stipendio, quelli che ti manda qualcuno, un affitto… Li aggiungo al conto solo da quel giorno.</div>'}
  </div>
  <div class="card"><div class="row between"><b>🎁 Soldi ricevuti</b><button class="btn sm" data-act="xinc-new">＋ Aggiungi</button></div>
    ${monthTot ? `<div class="xs mut" style="margin-top:4px">Questo mese: <b style="color:var(--a1)">+${eur(monthTot)}</b></div>` : ''}
    ${X.length ? X.map(x => `<button class="item" data-act="xinc-edit" data-id="${x.id}" data-swdel="xinc:${x.id}"><div class="ico">🎁</div><div class="grow"><b class="sm">${esc(x.note || 'Soldi in più')}</b><div class="xs mut">${x.date > t ? '<span class="pill soon">arrivano il ' + fd(x.date) + '</span>' : fd(x.date)} · su ${accName(xTo(x) || 'bank')}${seg(x)}</div></div><div class="price" style="color:var(--a1)">+${eur(num(x.amount))}</div></button>`).join('')
      : '<div class="xs mut" style="margin-top:8px">Regali, rimborsi, soldi che qualcuno ti ha mandato una volta.</div>'}
  </div>`;
}
const kindMatch = it => listKind === 'all' || (listKind === 'extra') === isExtra(it);
function listBody(){
  const M = ym(new Date()), q = listQ.trim().toLowerCase();
  const ok = it => cardMatch(it) && (listCat === 'all' || (it.cat || 'altro') === listCat) && (!q || [it.name, it.place, it.notes, cat(it.cat)[2]].join(' ').toLowerCase().includes(q));
  const extras = S.items.filter(it => isExtra(it) && ok(it)).sort((a,b) => (String(b.date || b.start) + (b.time || '')).localeCompare(String(a.date || a.start) + (a.time || '')));
  const fixed = S.items.filter(it => !isExtra(it) && ok(it));
  fixed.sort((a,b) => monthlyAvg(b) - monthlyAvg(a) || a.name.localeCompare(b.name));
  const showX = listKind !== 'fixed', showF = listKind !== 'extra';
  const c = listCat !== 'all' ? cat(listCat) : null;
  const MS = monthSplit(M, it => (isExtra(it) ? showX : showF) && ok(it)), mTot = MS.tot;
  const avgF = fixed.reduce((s,it) => s + monthlyAvg(it), 0);
  const nVoci = (showX ? extras.length : 0) + (showF ? fixed.length : 0);
  const head = `<div class="card filt-sum">
    <div class="row" style="gap:12px"><div class="ico" style="font-size:24px">${c ? c[1] : listKind === 'extra' ? '🛍️' : listKind === 'fixed' ? '🔁' : '🧾'}</div>
      <div class="grow"><b style="font-size:16px">${c ? esc(c[2]) : listKind === 'extra' ? 'Tutti gli acquisti' : listKind === 'fixed' ? 'Tutte le spese fisse' : 'Tutte le spese'}</b><div class="xs mut">${nVoci} ${nVoci === 1 ? 'voce' : 'voci'}${q ? ` · ricerca "${esc(listQ)}"` : ''}${listFilter !== 'all' ? ' · ' + esc(card(listFilter === 'none' ? '' : listFilter).name) : ''}</div></div></div>
    <div class="grid2" style="margin:12px 0 0"><div><div class="xs mut">${MESI[ymParse(M).m - 1].toUpperCase()} IN TUTTO</div><b style="font-size:20px">${eur(mTot)}</b></div>${showF ? `<div><div class="xs mut">FISSE, IN MEDIA</div><b style="font-size:20px">${eur(avgF)}<span class="xs mut">/mese</span></b></div>` : ''}</div>
    ${mTot ? `<div class="csplit" style="margin:10px 0 0"><span>✅ Già pagato<b>${eur(MS.tPaid)}</b></span><span>⏳ Ancora da pagare<b>${eur(MS.tNow + MS.tLater)}</b></span></div>` : ''}
  </div>`;
  const emptyBox = kind => `<div class="card empty"><div class="e">${c ? c[1] : kind === 'fixed' ? '🔁' : '🛍️'}</div>${q ? 'Nessun risultato per questa ricerca.' : c ? `Nessuna ${kind === 'fixed' ? 'spesa fissa' : 'spesa'} in <b style="color:var(--txt)">${esc(catShort(c))}</b>.` : kind === 'fixed' ? 'Nessuna spesa fissa.' : 'Nessun acquisto ancora.'}
    ${q ? '' : `<div style="margin-top:12px">${kind === 'fixed' ? `<button class="btn pri sm" data-act="fixed-new-cat" data-cat="${listCat}">＋ Aggiungi ${listCat === 'bollette' ? 'una bolletta' : 'una spesa fissa'}</button>` : `<button class="btn pri sm" data-act="quick-new-cat" data-cat="${listCat}">＋ Segna una spesa</button>`}</div>`}</div>`;
  const months = [...new Set(extras.map(it => String(it.date || it.start).slice(0,7)))];
  // ✅ sotto la tendina del mese: spese fisse e rate già pagate quel mese (solo quelle già uscite), divise per categoria
  const withP = listKind === 'all', T = todayStr();
  const paidOf = m => fixed.map(it => { const v = chargeIn(it, m), d = fixDay(it, m); return v && d <= T && fixHits(it, d) ? { it, d, v } : null; }).filter(Boolean).sort((a, b) => b.d.localeCompare(a.d));
  const sm = L => L.reduce((s, x) => s + x.v, 0);
  const paidAcc = (m, P) => {
    if(!P.length) return '';
    const mn = MESI[ymParse(m).m - 1].toLowerCase();
    const row = y => { const cd = card(y.it.cardId), a1 = num(y.it.amount); return `<button class="item" data-edit="${y.it.id}"><div class="ico">${cat(y.it.cat)[1]}</div><div class="grow"><b>${esc(y.it.name)}</b><div class="row wrap" style="gap:6px;margin-top:4px"><span class="cardtag"><span class="dot" style="width:8px;height:8px;border-radius:3px;background:${cd.color}"></span>${esc(cd.name)}</span><span class="pill paid">✅ pagata il ${dmy(y.d)}</span>${y.it.freq === 'rata' ? `<span class="xs mut">${a1 > 0 && y.v > a1 + 0.004 ? Math.round(y.v / a1) + ' rate insieme · ' : ''}rata ${rataPaid(y.it, m)}/${Math.max(1, y.it.months | 0)}</span>` : ''}${y.it.ovr && y.it.ovr[m] != null ? `<span class="xs mut">solo questo mese · di solito ${eur(chargeBase(y.it, m))}</span>` : ''}</div></div><div class="price">${eur(y.v)}</div></button>`; };
    const G = CATS.map(cc => ({ cc, L: P.filter(x => (x.it.cat || 'altro') === cc[0]) })).filter(g => g.L.length);
    const S2 = m === M ? monthSplit(m, it => !isExtra(it) && ok(it)) : null, nl = S2 ? S2.now.length + S2.later.length : 0;
    return acc('lp-' + m, `✅ Fisse e rate pagate ${aMe(mn)}`, `${P.length} · ${eur(sm(P))}`, G.map(g => `<div class="row between sm" style="margin:12px 0 0"><b>${g.cc[1]} ${esc(g.cc[2])}</b><span class="mut">${eur(sm(g.L))}</span></div>${g.L.map(row).join('')}`).join('')
      + (nl ? `<div class="xs mut" style="margin-top:10px;line-height:1.45">⏳ ${Cap(aMe(mn))} ne ${nl === 1 ? 'manca ancora 1' : `mancano ancora ${nl}`} (${eur(S2.tNow + S2.tLater)}): le vedi qui il giorno in cui escono.</div>` : ''), false);
  };
  const mList = withP ? [...new Set([...months, M])].sort((a, b) => b.localeCompare(a)) : months;
  let first = true;
  const xHtml = mList.map(m => {
    const its = extras.filter(it => String(it.date || it.start).slice(0,7) === m), P = withP ? paidOf(m) : [];
    if(!its.length && !P.length) return '';
    const sum = its.length ? `${its.length} · ${eur(its.reduce((s,it) => s + myAmt(it), 0))}` : `✅ ${P.length} · ${eur(sm(P))}`;
    const body = (its.length ? its.map(it => itemRow(it, m, false)).join('') : `<div class="sm mut" style="padding:2px 0 4px">Nessun acquisto segnato ${aMe(MESI[ymParse(m).m - 1].toLowerCase())}.</div>`) + paidAcc(m, P);
    const h = acc('lm-' + m, `📅 ${mLabel(m)}`, sum, body, first); first = false; return h;
  }).join('') || emptyBox('extra');
  let groups;
  if(listGroup === 'card') groups = [...S.cards, PAY_X.__pos, PAY_X.__cash, { id:'', name:'Non specificato', color:'#555' }].map(cd => ({ title: cd.name, color: cd.color, items: fixed.filter(it => (it.cardId || '') === cd.id) }));
  else if(listGroup === 'freq') groups = FREQ.filter(f => f[0] !== 'una').map(f => ({ title: f[1], items: fixed.filter(it => it.freq === f[0]) }));
  else if(listGroup === 'date'){
    const cur = ymIdx(M), st = it => ymIdx(it.start || M) * 100 + (+it.day || 0), done = it => endOf(it) && ymIdx(endOf(it)) < cur;
    const so = UI.fixSort || 'new', dd = it => +it.day || 99;
    const cmp = so === 'old' ? (a,b) => st(a) - st(b) : so === 'day' ? (a,b) => dd(a) - dd(b) || st(a) - st(b) : (a,b) => st(b) - st(a);
    groups = [
      { title: '▶️ In corso · ' + (so === 'old' ? 'dalla meno recente' : so === 'day' ? 'per giorno del mese' : 'dalla più recente'), items: fixed.filter(it => ymIdx(it.start || M) <= cur && !done(it)).sort(cmp) },
      { title: '⏳ In arrivo (non ancora iniziate)', items: fixed.filter(it => ymIdx(it.start || M) > cur).sort(cmp) },
      { title: '✔️ Terminate', items: fixed.filter(it => ymIdx(it.start || M) <= cur && done(it)).sort((a,b) => ymIdx(endOf(b)) - ymIdx(endOf(a))) },
    ];
  }
  else groups = CATS.map(cc => ({ title: `${cc[1]} ${cc[2]}`, items: fixed.filter(it => (it.cat || 'altro') === cc[0]) }));
  groups = groups.filter(g => g.items.length);
  const fHtml = fixed.length ? `
    <div class="seg" id="t-group" style="margin:2px 0 4px">
      <button class="${listGroup === 'cat' ? 'on' : ''}" data-group="cat">Categoria</button>
      <button class="${listGroup === 'card' ? 'on' : ''}" data-group="card">Carta</button>
      <button class="${listGroup === 'freq' ? 'on' : ''}" data-group="freq">Ogni quanto</button>
      <button class="${listGroup === 'date' ? 'on' : ''}" data-group="date">Data</button>
    </div>
    ${listGroup === 'date' ? `<div id="t-sort"><div class="xs mut" style="margin:14px 2px 6px;font-weight:800;letter-spacing:.3px">METTI IN ORDINE</div>
    <div class="seg">${[['new', '🆕 Più recenti', 'per data di inizio'], ['old', '📜 Meno recenti', 'per data di inizio'], ['day', '🗓️ Per giorno', 'dal 1 al 31 del mese']].map(([k, l, sub]) => `<button class="${(UI.fixSort || 'new') === k ? 'on' : ''}" data-act="fix-sort" data-id="${k}">${l}<span class="seg-sub">${sub}</span></button>`).join('')}</div></div>` : ''}
    ${groups.map(g => `<div class="row between" style="margin:16px 0 8px"><b class="sm row" style="gap:6px">${g.color ? `<span class="dot" style="background:${g.color}"></span>` : ''}${esc(g.title)}</b><span class="sm mut">${eur(g.items.reduce((s,it) => s + monthlyAvg(it), 0))}/mese</span></div>
    <div class="card" style="padding:4px 16px">${g.items.map(it => itemRow(it, M, false)).join('')}</div>`).join('')}` : emptyBox('fixed');
  if(listKind === 'all'){
    // con un filtro attivo mostro solo le sezioni che hanno qualcosa
    if(!extras.length && fixed.length) return head + (paidOf(M).length ? `<h2>✅ Già pagate</h2>${xHtml}` : '') + `<h2>🔁 Spese fisse</h2>${fHtml}`;
    if(extras.length && !fixed.length && (listCat !== 'all' || q)) return head + `<h2>🛍️ Acquisti</h2>${xHtml}`;
  }
  return head + (listKind === 'extra' ? xHtml : listKind === 'fixed' ? fHtml : `<h2>🛍️ Acquisti</h2>${xHtml}<h2>🔁 Spese fisse</h2>${fHtml}`);
}
function vList(){
  const pool = S.items.filter(it => kindMatch(it) && cardMatch(it));
  const n = id => pool.filter(it => (it.cat || 'altro') === id).length;
  const tab = (k, l, sub) => `<button class="${listKind === k ? 'on' : ''}" data-kind="${k}">${l}<span class="seg-sub">${sub}</span></button>`;
  if(listKind === 'in') return `<h1>Spese</h1><p class="mut sm" style="margin:4px 0 12px">Soldi che ti arrivano: tocca per modificarli</p>
  <div class="seg" id="t-kind" style="margin-bottom:12px">${tab('all', 'Tutte', 'tutto insieme')}${tab('extra', '🛍️ Acquisti', 'bar, negozi…')}${tab('fixed', '🔁 Fisse', 'abbonamenti, bollette')}${tab('in', '📥 Ricevuti', 'soldi arrivati')}</div>${receivedHtml()}`;
  const cardSel = [['all', '💳 Tutte le carte'], ...S.cards.map(c => [c.id, '💳 ' + c.name]), ['__pos', '💳 Carta / bancomat'], ['__cash', '💵 Contanti'], ['none', '❔ Non specificato']];
  return `
  <h1>Spese</h1>
  <p class="mut sm" style="margin:4px 0 12px">Tocca una spesa per modificarla · scorrila verso sinistra per eliminarla</p>
  ${listCat === '__fuel' ? '' : `<div class="seg" id="t-kind" style="margin-bottom:12px">${tab('all', 'Tutte', 'tutto insieme')}${tab('extra', '🛍️ Acquisti', 'bar, negozi…')}${tab('fixed', '🔁 Fisse', 'abbonamenti, bollette')}${tab('in', '📥 Ricevuti', 'soldi arrivati')}</div>`}
  <div class="chips catchips">
    <button class="chip ${listCat === 'all' ? 'on' : ''}" data-act="lcat" data-id="all">Tutte le categorie <span class="cnt">${pool.length}</span></button>
    <button class="chip fuelchip ${listCat === '__fuel' ? 'on' : ''}" data-act="lcat" data-id="__fuel">⛽ Benzina <span class="cnt">${fuelList().length}</span></button>
    ${catsVisible().map(c => { const k = n(c[0]); return `<button class="chip ${listCat === c[0] ? 'on' : ''} ${k ? '' : 'zero'}" data-act="lcat" data-id="${c[0]}">${c[1]} ${esc(catShort(c))} <span class="cnt">${k}</span></button>`; }).join('')}
    <button class="chip" data-act="cat-settings">⚙️ Personalizza</button>
  </div>
  ${listCat === '__fuel' ? '' : `<div class="row" id="t-search" style="gap:8px;margin-bottom:12px">
    <input id="lf-q" type="search" placeholder="🔍 Cerca (es. Netflix, bar)" value="${esc(listQ)}" autocomplete="off" style="flex:1.25;min-width:0">
    <select id="lf-card" style="flex:1;min-width:0">${cardSel.map(([v, l]) => `<option value="${v}" ${listFilter === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
  </div>`}
  <div id="lst">${listCat === '__fuel' ? fuelBody() : listBody()}</div>`;
}

/* ---------- ⛽ benzina: rifornimenti con litri, prezzo al litro e km ---------- */
const FUEL_T = [['benzina','⛽ Benzina'],['diesel','🛢️ Diesel'],['gpl','🔵 GPL'],['metano','🟢 Metano']];
const nIt = (v, d) => Number(v || 0).toLocaleString('it-IT', { minimumFractionDigits: d === 3 ? 3 : 0, maximumFractionDigits: d });
const fmtL = v => nIt(v, 2) + ' L', fmtPPL = v => nIt(v, 3) + ' €/L', fmtKml = v => nIt(v, 1) + ' km/L';
const fuelList = () => S.items.filter(it => it.fuel).sort((a,b) => (String(b.date) + (b.time || '')).localeCompare(String(a.date) + (a.time || '')));
function fuelStats(){
  const byM = {};
  for(const it of fuelList()){
    if(it.active === false) continue;
    const M = String(it.date).slice(0,7), o = byM[M] = byM[M] || { M, eur: 0, L: 0, n: 0, km: 0, Lkm: 0 };
    const L = num(it.fuel.liters), km = num(it.fuel.km);
    o.eur += num(it.amount); o.L += L; o.n++;
    if(km > 0 && L > 0){ o.km += km; o.Lkm += L; }
  }
  const months = Object.values(byM).sort((a,b) => a.M.localeCompare(b.M));
  months.forEach(o => { o.ppl = o.L ? o.eur / o.L : 0; o.kml = o.Lkm ? o.km / o.Lkm : 0; o.eurKm = o.kml && o.ppl ? o.ppl / o.kml : 0; });
  return { byM, months, withKm: months.filter(o => o.kml > 0) };
}
function fuelStyle(F){
  const W = F.withKm; if(!W.length) return null;
  const last = W[W.length - 1], ref = num(S.fuelRef), mon = MESI[ymParse(last.M).m - 1].toLowerCase();
  let kind = null, x = '';
  if(W.length >= 2){
    const prev = W.slice(0, -1), avg = prev.reduce((s,o) => s + o.kml, 0) / prev.length, d = (last.kml - avg) / avg;
    kind = d >= .05 ? 'eco' : d <= -.05 ? 'aggr' : 'reg';
    x = `A ${mon} hai fatto <b>${fmtKml(last.kml)}</b>: ${kind === 'eco' ? 'meglio' : kind === 'aggr' ? 'peggio' : 'più o meno come'} della tua media dei mesi prima (${fmtKml(avg)}).`;
  }
  if(ref > 0){
    const r = last.kml / ref, k2 = r >= .97 ? 'eco' : r >= .85 ? 'reg' : 'aggr';
    if(!kind) kind = k2;
    x += `${x ? ' ' : ''}${x ? 'La tua auto ne fa' : `A ${mon} hai fatto <b>${fmtKml(last.kml)}</b>. La tua auto ne fa`} circa ${fmtKml(ref)}.`;
  }
  if(!kind) return null;
  const T = { eco: ['🌱', 'Guida risparmiosa', 'Continua così: velocità costante e frenate dolci fanno risparmiare.'],
              reg: ['😌', 'Guida regolare', 'Nella media. Partenze più dolci e meno frenate brusche ti fanno fare qualche km in più.'],
              aggr: ['🔥', 'Guida più aggressiva', 'Consumi più del solito: accelerate forti, velocità alta o tanto traffico. Prova a guidare più fluido.'] }[kind];
  return { kind, e: T[0], t: T[1], x: x + ' ' + T[2], last };
}
function fuelRow(it){
  const f = it.fuel || {}, L = num(f.liters), km = num(f.km);
  return `<button class="item" data-edit="${it.id}"><div class="ico">⛽</div>
    <div class="grow"><b>${esc(it.name)}</b>
      <div class="row wrap" style="gap:6px;margin-top:4px">
        ${L ? `<span class="xs mut">${fmtL(L)}${num(f.ppl) ? ' · ' + fmtPPL(num(f.ppl)) : ''}</span>` : ''}
        ${km ? `<span class="pill">🛣️ ${nIt(km, 0)} km${L ? ' · ' + fmtKml(km / L) : ''}</span>` : '<span class="xs mut">km non segnati</span>'}
        ${timeTag(it)}
      </div></div>
    <div class="price">${eur(num(it.amount))}<div class="xs mut" style="font-weight:600">${String(it.date).slice(8)}/${String(it.date).slice(5,7)}</div></div></button>`;
}
function fuelBody(){
  const F = fuelStats(), M = ym(new Date()), cm = F.byM[M] || { eur: 0, L: 0, n: 0, km: 0, kml: 0, ppl: 0 }, st = fuelStyle(F), list = fuelList();
  const fixedB = S.items.find(it => !it.fuel && !isExtra(it) && /benzin|carburant|gasolio/i.test(it.name) && it.active !== false && !(endOf(it) && ymIdx(endOf(it)) < ymIdx(M)));
  const months = F.months.slice(-6), mx = Math.max(1, ...months.map(o => o.eur));
  const groups = {}; list.forEach(it => (groups[String(it.date).slice(0,7)] = groups[String(it.date).slice(0,7)] || []).push(it));
  return `<div class="card fuel-hero" id="t-fuel">
    <div class="row between"><b style="font-size:17px">⛽ Benzina · ${MESI[ymParse(M).m - 1]}</b><button class="btn sm" data-act="fuel-ref">🚗 La mia auto</button></div>
    <div class="fuel-big">${eur(cm.eur)}</div><div class="xs mut">${cm.n ? `${cm.n} ${cm.n === 1 ? 'rifornimento' : 'rifornimenti'} questo mese` : 'nessun rifornimento questo mese'}</div>
    <div class="fuel-st">
      <div><b>${cm.L ? fmtL(cm.L) : '—'}</b><span>litri messi</span></div>
      <div><b>${cm.ppl ? fmtPPL(cm.ppl) : '—'}</b><span>prezzo medio</span></div>
      <div><b>${cm.km ? nIt(cm.km, 0) + ' km' : '—'}</b><span>km fatti</span></div>
      <div><b>${cm.kml ? fmtKml(cm.kml) : '—'}</b><span>${cm.kml ? `consumo · ${nIt(cm.eurKm * 100, 2)} € ogni 100 km` : 'consumo'}</span></div>
    </div>
    <div class="row" style="gap:8px;margin-top:14px"><button class="btn pri grow" data-act="fuel-new">＋ Rifornimento</button><button class="btn grow" data-act="fuel-scan">📷 Ricevuta</button></div>
  </div>
  ${fixedB ? `<div class="card sm" style="border-color:rgba(255,184,0,.4);line-height:1.45">💡 Hai anche la spesa fissa <b>«${esc(fixedB.name)}»</b> (${eur(monthlyAvg(fixedB))} al mese). Ora che segni i rifornimenti, toglila così non la conto due volte.<button class="btn sm full" style="margin-top:10px" data-act="fuel-endfixed" data-id="${fixedB.id}">Toglila da questo mese</button></div>` : ''}
  ${st ? `<div class="card style-card ${st.kind}" id="t-style"><div class="sc-ico">${st.e}</div><div class="grow"><b style="font-size:16px">${st.t}</b><div class="sm" style="margin-top:4px;line-height:1.45">${st.x}</div></div></div>`
    : `<div class="card style-card" id="t-style"><div class="sc-ico">📊</div><div class="grow"><b style="font-size:16px">Che guidatore sei?</b><div class="sm mut" style="margin-top:4px;line-height:1.45">Segna i <b style="color:var(--txt)">km</b> che fai con ogni pieno: dopo 2 mesi ti dico se guidi in modo risparmioso o più aggressivo. Se scrivi quanto consuma la tua auto (🚗 La mia auto) te lo dico già da questo mese.</div></div></div>`}
  ${months.length ? `<div class="card"><b>📅 Mese per mese</b>${months.slice().reverse().map(o => `<div class="fm-row"><span class="fm-m">${MESI[ymParse(o.M).m - 1].slice(0,3)} ${o.M.slice(2,4)}</span><div class="bar"><i style="width:${Math.round(o.eur / mx * 100)}%"></i></div><b>${eur(o.eur)}</b></div><div class="xs mut fm-sub">${fmtL(o.L)} · ${fmtPPL(o.ppl)}${o.kml ? ' · <b style="color:var(--txt)">' + fmtKml(o.kml) + '</b>' : ''}</div>`).join('')}</div>` : ''}
  <h2>🧾 Rifornimenti</h2>
  ${list.length ? Object.keys(groups).map(k => `<div class="xs mut" style="font-weight:800;letter-spacing:.4px;margin:12px 4px 6px">${MESI[ymParse(k).m - 1].toUpperCase()} ${k.slice(0,4)}</div><div class="card" style="padding:4px 16px">${groups[k].map(fuelRow).join('')}</div>`).join('')
    : `<div class="card empty"><div class="e">⛽</div>Nessun rifornimento ancora.<br>Premi <b>＋ Rifornimento</b> o fotografa la ricevuta del distributore.</div>`}`;
}
function fuelForm(id, pre){
  const it = id ? S.items.find(x => x.id === id) : null, f = it ? it.fuel || {} : {};
  pre = pre || {};
  const v = (k, d) => pre[k] !== undefined && pre[k] !== '' && pre[k] !== 0 ? pre[k] : d;
  const fx = x => x ? String(x).replace('.', ',') : '';
  const ty = v('type', f.type || S.fuelType || 'benzina'), fl = k => pre.scanned && pre[k] ? 'flash' : '';
  attInit(it);
  openModal(`<h3 style="font-size:20px">⛽ ${it ? 'Modifica rifornimento' : 'Rifornimento'}</h3>
    ${pre.scanned ? `<div class="scan-ok">⛽ Letto dalla ricevuta: controlla e premi <b>Salva</b></div>${scanPhotoBtn()}` : it ? '' : `<button class="btn pri sm full" style="margin-top:12px" data-act="fuel-scan">📷 Fotografa la ricevuta del distributore</button>`}
    <div class="chips" id="f-type" style="margin-top:12px">${FUEL_T.map(([k, l]) => `<button type="button" class="chip ${ty === k ? 'on' : ''}" data-act="fuel-type" data-id="${k}">${l}</button>`).join('')}</div>
    <div class="fuel3">
      <div><label>Prezzo al litro</label><input id="fu-ppl" class="${fl('ppl')}" inputmode="decimal" placeholder="1,789" value="${fx(v('ppl', f.ppl))}"></div>
      <div><label>Litri</label><input id="fu-l" class="${fl('liters')}" inputmode="decimal" placeholder="25" value="${fx(v('liters', f.liters))}"></div>
      <div><label>Speso (€)</label><input id="fu-amt" class="${fl('amount')}" inputmode="decimal" placeholder="45" value="${fx(v('amount', it ? it.amount : ''))}"></div>
    </div>
    <div class="xs mut" style="margin-top:6px">✨ Scrivine due: il terzo lo calcolo io.</div>
    <label>🛣️ Km fatti con questa benzina <span class="mut">(facoltativo)</span></label>
    <input id="fu-km" inputmode="numeric" placeholder="Es. 520" value="${esc(v('km', f.km || ''))}">
    <div class="xs mut" style="margin-top:6px;line-height:1.4">Guarda il contachilometri parziale. Puoi aggiungerli anche dopo, quando finisci il pieno: servono per capire come guidi.</div>
    <div class="inline"><div><label>Data</label><input id="fu-date" class="${fl('date')}" type="date" value="${esc(v('date', it ? it.date : todayStr()))}"></div><div><label>Ora</label><input id="fu-time" class="${fl('time')}" type="time" value="${esc(v('time', it ? it.time || '' : nowHM()))}"></div></div>
    <label>Distributore</label><input id="fu-name" class="${fl('name')}" placeholder="Es. Eni, Q8, IP…" value="${esc(v('name', it && !/^(benzina|diesel|gpl|metano)$/i.test(it.name) ? it.name : ''))}">
    <label>Pagato con</label><select id="fu-card">${cardOpts(v('cardId', it ? it.cardId : (S.cards[0] ? S.cards[0].id : '__pos')))}</select>
    <label>Note <span class="mut">(facoltativo)</span></label><input id="fu-note" placeholder="Es. viaggio a Napoli, autostrada" value="${esc(v('notes', it ? it.notes || '' : ''))}">
    ${accToggle(it)}
    ${attSection('Es. la ricevuta del distributore. Resta solo sul tuo telefono.')}
    <button class="btn pri full" style="margin-top:16px" data-act="fuel-save" data-id="${it ? it.id : ''}" data-place="${esc(v('place', it ? it.place || '' : ''))}">Salva</button>
    ${it ? `<button class="btn ghost danger sm full" style="margin-top:6px" data-act="fuel-del" data-id="${it.id}">🗑️ Elimina rifornimento</button>` : ''}`);
  attBind();
  if(pre.scanned && window.__scanFile){ const sf = window.__scanFile; window.__scanFile = null; attAdd([sf], { scan: 1, silent: 1 }); }   // la foto della ricevuta resta nel rifornimento
  // ne scrivi due, il terzo lo calcolo io
  const ids = ['fu-ppl', 'fu-l', 'fu-amt'], P = x => { const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : 0; }, touched = [];
  ids.forEach(i => { const el = $('#' + i); if(!el) return; el.addEventListener('input', () => {
    const k = touched.indexOf(i); if(k >= 0) touched.splice(k, 1); touched.push(i);
    const two = touched.slice(-2).filter(j => P($('#' + j).value) > 0); if(two.length < 2) return;
    const tg = ids.find(j => !two.includes(j)), ppl = P($('#fu-ppl').value), L = P($('#fu-l').value), A = P($('#fu-amt').value);
    const out = tg === 'fu-amt' ? (ppl * L).toFixed(2) : tg === 'fu-l' ? (ppl ? (A / ppl).toFixed(2) : '') : (L ? (A / L).toFixed(3) : '');
    if(out){ const t = $('#' + tg); t.value = out.replace('.', ','); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); }
  }); });
}
function fuelRefForm(){
  openModal(`<h3 style="font-size:20px">🚗 La mia auto</h3>
    <div class="xs mut" style="margin-top:4px;line-height:1.45">Quanti km fa la tua auto con un litro? Lo trovi sul libretto o cercando il modello su internet (es. «Panda 1.2 consumo km/l»). Serve per dirti subito come guidi.</div>
    <label>Km con un litro</label><input id="fr-v" inputmode="decimal" placeholder="Es. 18" value="${S.fuelRef ? String(S.fuelRef).replace('.', ',') : ''}">
    <button class="btn pri full" style="margin-top:16px" data-act="fuel-ref-save">Salva</button>`);
  { const a = $('#fr-v'); if(a) a.focus(); }
}
function parseFuel(raw, r){
  const low = String(raw || '').toLowerCase().replace(/\r/g, '');
  const N = x => parseFloat(String(x).replace(',', '.'));
  let liters = 0, ppl = 0, m;
  // litri: «Litri 25,13», «Quantità' L 21,66», «Lt 31,20», «25,13 l»
  m = low.match(/(?:litri|lt\.?|quantit[aà]\S*|qta\.?|volume|erogat[io]|q\.t[aà])\s*[:=]?\s*(?:l[t.]?\s+|lt\.?\s*)?(\d{1,3}[.,]\d{1,3})(?!\d)/) || low.match(/(?<![\d.,])(\d{1,3}[.,]\d{1,3})\s*(?:lt\.?|litri|l)(?![a-z\d])/) || low.match(/(?:^|\s)l\s+(\d{1,3}[.,]\d{2})(?!\d)/m);
  if(m) liters = N(m[1]);
  // prezzo al litro: «Prezzo 1,789», «Prezzo Eur/L 1,849», «€/l 1,699», «1,699 €/l»
  m = low.match(/(?:prezzo|p\.\s*u\.)[^\d\n]{0,20}(\d[.,]\d{2,3})(?!\d)/) || low.match(/(?:€|eur(?:o)?)\s*\/\s*l\w*\s*[:=]?\s*(\d[.,]\d{2,3})(?!\d)/) || low.match(/(\d[.,]\d{3})\s*(?:€|eur(?:o)?)?\s*\/\s*l/);
  if(m) ppl = N(m[1]);
  if(!(liters >= 1 && liters <= 200)) liters = 0;
  if(!(ppl >= .4 && ppl <= 4)) ppl = 0;
  let A = r && r.amount || 0, sure = false, fixAmt = 0;
  // controllo: prezzo al litro × litri deve dare quanto hai speso. Se le scritte sono venute storte, cerco tra tutti i numeri la coppia giusta
  const tol = v => Math.max(.03, v * .002);
  const all = [...low.matchAll(/(?<![\d.,])(\d{1,3})(?:[.,]|\s)(\d{2,3})(?![\d.,])/g)].map(x => ({ v: N(x[1] + '.' + x[2]), d: x[2].length }));
  const pC = [...new Set(all.filter(x => x.d === 3 && x.v >= .8 && x.v <= 3.5).map(x => x.v))], lC = [...new Set(all.filter(x => x.d === 2 && x.v >= 1 && x.v <= 150).map(x => x.v))];
  if(A){
    if(ppl && liters && Math.abs(ppl * liters - A) <= tol(A)) sure = true;
    else {
      let pair = null;
      for(const p of (ppl ? [ppl, ...pC] : pC)) for(const l of (liters ? [liters, ...lC] : lC)) if(l !== A){ const e = Math.abs(p * l - A); if(e <= tol(A) && (!pair || e < pair.e)) pair = { p, l, e }; }
      if(pair){ ppl = pair.p; liters = pair.l; sure = true; }
      else if(!ppl && pC.length === 1) ppl = pC[0];
      // prezzo × litri non torna con il totale: spesso è il totale letto male (3 scambiato per 8, 0 per 9…).
      // Se prezzo × litri è un importo scritto altrove sulla ricevuta, o differisce dal totale solo per cifre che si confondono, correggo il totale
      if(!sure && ppl && liters){
        const P = Math.round(ppl * liters * 100) / 100;
        const CF = ['08', '09', '06', '38', '56', '58', '68', '89', '17', '14', '27', '59', '35'];
        const look = (x, y) => { x = x.toFixed(2); y = y.toFixed(2); if(x.length !== y.length) return false; let k = 0; for(let i = 0; i < x.length; i++) if(x[i] !== y[i]){ k++; if(!CF.includes([x[i], y[i]].sort().join(''))) return false; } return k > 0 && k <= 2; };
        const seen = all.filter(x => x.d === 2).map(x => x.v).find(v => v !== A && Math.abs(v - P) <= tol(P)), near = [P, Math.round(P * 10) / 10].find(v => look(v, A));
        if(seen || near){ fixAmt = seen || near; A = fixAmt; sure = true; }
      }
      if(!sure && ppl && liters) liters = 0;   // non tornano: tengo il prezzo al litro e ricalcolo i litri
    }
  } else if(!ppl || !liters){
    // manca il totale: provo comunque a trovare prezzo e litri, e il totale lo calcolo
    if(!ppl && pC.length === 1) ppl = pC[0];
  }
  if(A && liters && !ppl) ppl = Math.round(A / liters * 1000) / 1000;
  if(A && ppl && !liters) liters = Math.round(A / ppl * 100) / 100;
  if(!(liters >= 1 && liters <= 200)) liters = 0;
  if(!(ppl >= .4 && ppl <= 4)) ppl = 0;
  const amount = !A && ppl && liters ? Math.round(ppl * liters * 100) / 100 : 0;
  const type = /gasolio|diesel/.test(low) ? 'diesel' : /\bgpl\b/.test(low) ? 'gpl' : /metano/.test(low) ? 'metano' : /benzin|senza\s*piombo|s\.\s*piombo|\bsp\s?95|\bverde\b/.test(low) ? 'benzina' : '';
  const isFuel = !!(liters || ppl) && (!!type || /carbur|distribut|erogat|pompa|self|litr/.test(low));
  return { liters, ppl, type, isFuel, sure, amount, fixAmt };
}
function aiFuel(){
  const F = fuelStats(), M = ym(new Date()), cm = F.byM[M], st = fuelStyle(F);
  if(!F.months.length) return aiSay('⛽ Non hai ancora segnato rifornimenti.<div style="margin-top:6px">Vai in <b>Spese → ⛽ Benzina</b> e segna prezzo al litro, litri e km (o fotografa la ricevuta): ti dico quanto consumi e come guidi.</div>');
  aiSay(`⛽ ${cm ? `Questo mese di benzina hai speso <b>${eur(cm.eur)}</b> (${fmtL(cm.L)}, in media ${fmtPPL(cm.ppl)}).` : 'Questo mese non hai ancora fatto benzina.'}${st ? `<div style="margin-top:8px">${st.e} <b>${st.t}</b>: ${st.x}</div>` : '<div style="margin-top:8px">📊 Segna i km di ogni pieno: dopo 2 mesi ti dico se guidi in modo risparmioso o aggressivo.</div>'}`);
}

/* ---------- conferma prima di eliminare + elimina con lo swipe ---------- */
let CONFIRM = null, LAST_DEL = null;
const ROWOPEN = 104;
function askConfirm(o){
  CONFIRM = o;
  openModal(`<div style="text-align:center;padding:4px 4px 0"><div class="cf-ico">${o.e || '🗑️'}</div><h3 style="font-size:20px;margin-top:12px">${o.t}</h3>${o.s ? `<div class="sm mut" style="margin-top:6px;line-height:1.45">${o.s}</div>` : ''}</div>
    <div class="row" style="gap:10px;margin-top:20px"><button class="btn grow" data-act="cf-no">${o.noTxt || 'No'}</button><button class="btn grow danger-fill" data-act="cf-yes">${o.yesTxt || 'Sì, elimina'}</button></div>`);
  $('#modal').dataset.cf = '1';
}
function closeRowSwipe(){
  document.querySelectorAll('.item.swiping').forEach(x => {
    x.classList.add('snap'); x.style.setProperty('--dx', '0px'); x.classList.remove('open-del');
    setTimeout(() => { if(!x.classList.contains('open-del')) x.classList.remove('swiping', 'snap'); }, 240);
  });
}
function deleteItem(id){
  const it = S.items.find(x => x.id === id); if(!it) return;
  askConfirm({ e: cat(it.cat)[1], t: 'Vuoi eliminare questa spesa?', s: `<b style="color:var(--txt)">${esc(it.name)}</b> · ${eur(num(it.amount))}${isExtra(it) ? '' : ' ' + freqShort(it)}`,
    yes: () => {
      const row = document.querySelector(`#app .item[data-edit="${id}"]`);
      const done = () => {
        const i = S.items.findIndex(x => x.id === id); if(i < 0) return;
        LAST_DEL = { it: S.items[i], i }; S.items.splice(i, 1); save(); render(); typeof sfx === 'function' && sfx('del');
        toast(`🗑️ Eliminata «${esc(it.name)}» <button class="undo" data-act="undo-del">Annulla</button>`, 5000);
      };
      if(row){ row.style.height = row.offsetHeight + 'px'; requestAnimationFrame(() => row.classList.add('gone')); setTimeout(done, 330); } else done();
    },
    no: () => closeRowSwipe() });
}

function rowDelete(row){ if(row.dataset.edit) return deleteItem(row.dataset.edit); const [k, id] = String(row.dataset.swdel).split(':'); deleteMoney(k, id); }
let LAST_MDEL = null;
function deleteMoney(kind, id){
  const L = { xinc: 'extraIncome', recur: 'recur', move: 'moves' }[kind], x = (S[L] || []).find(y => y.id === id); if(!x){ closeRowSwipe(); return; }
  const mv = kind === 'move' || x.type === 'move', nm = kind === 'xinc' ? (x.note || 'Soldi ricevuti') : mv ? 'Trasferimento' : x.name;
  askConfirm({ e: kind === 'xinc' ? '🎁' : mv ? '🔁' : '📥', t: 'Vuoi eliminarlo?', s: `<b style="color:var(--txt)">${esc(nm)}</b> · ${eur(num(x.amount))}`,
    yes: () => {
      const row = document.querySelector(`#app .item[data-swdel="${kind}:${id}"]`);
      const done = () => {
        const i = (S[L] || []).findIndex(y => y.id === id); if(i < 0) return;
        LAST_MDEL = { L, x: S[L][i], i }; S[L].splice(i, 1); save(); render(); typeof sfx === 'function' && sfx('del');
        toast(`🗑️ Eliminato «${esc(nm)}» <button class="undo" data-act="undo-mdel">Annulla</button>`, 5000);
      };
      if(row){ row.style.height = row.offsetHeight + 'px'; requestAnimationFrame(() => row.classList.add('gone')); setTimeout(done, 330); } else done();
    },
    no: () => closeRowSwipe() });
}

/* ---------- conti (profili) ---------- */
function topBar(){
  const p = curProf();
  return `<div class="topbar"><button class="prof-chip" data-act="prof-menu"><span style="font-size:17px">${p.emoji}</span><b>${esc(p.name)}</b><span class="mut" style="font-size:11px">▾</span></button><button class="gear" data-act="settings" aria-label="Impostazioni">⚙️</button></div>`;
}
function profMenu(){
  const p = curProf();
  openModal(`<h3 style="font-size:20px">👤 Conti</h3><div class="xs mut" style="margin-top:4px">Tocca un conto per aprirlo. Ognuno ha spese, entrate e obiettivi suoi.</div>
    <div style="margin-top:12px">${PROF.list.map(pp => `<button class="prof-row ${pp.id === p.id ? 'on' : ''}" data-act="prof-use" data-id="${pp.id}"><span style="font-size:30px">${pp.emoji}</span><span class="grow" style="text-align:left"><b style="font-size:17px">${esc(pp.name)}</b><div class="xs mut">${pp.id === p.id ? 'aperto adesso' : 'tocca per aprire'}</div></span>${pp.id === p.id ? '<span style="color:var(--a1);font-size:20px">✓</span>' : '<span class="mut" style="font-size:22px">›</span>'}</button>`).join('')}</div>
    <button class="btn full" style="margin-top:6px;flex-direction:column;gap:2px" data-act="prof-add">＋ Aggiungi un conto<span class="xs mut" style="font-weight:600">es. per mamma o per la nonna</span></button>
    <button class="btn ghost full sm" style="margin-top:6px" data-act="settings">⚙️ Gestisci conti e impostazioni</button>`);
}
/* ---------- 🎂 compleanno: quel giorno Spiccio ti fa gli auguri ---------- */
function isBday(){
  if(!S.bday) return false;
  const [y, m, d] = String(S.bday).split('-').map(Number), t = new Date(), leap = new Date(t.getFullYear(), 1, 29).getMonth() === 1;
  const dd = m === 2 && d === 29 && !leap ? 28 : d;
  return t.getMonth() + 1 === m && t.getDate() === dd;
}
let BDAY_TRY = 0, BDAY_T = 0;
function bdayAsk(){
  clearTimeout(BDAY_T);
  if(!isBday() || S.bdayShown === new Date().getFullYear()) return;
  if(TOUR || document.getElementById('splash') || $('#modal') || RESTORING){ if(BDAY_TRY++ < 60) BDAY_T = setTimeout(bdayAsk, 2500); return; }
  BDAY_TRY = 0; S.bdayShown = new Date().getFullYear(); save();
  bdayShow();
}
function bdayShow(){   // la sorpresa (anche come anteprima dalle impostazioni)
  const y = +String(S.bday).slice(0, 4), age = y > 1900 ? new Date().getFullYear() - y : 0, nm = curProf().name === 'Io' ? '' : ', ' + esc(curProf().name);
  openModal(`<div class="bday fest-on"><div class="bd-balloons">${['🎈','🎉','🎈','🎊','🎈','🥳','🎈'].map((e, i) => `<span style="left:${4 + i * 14}%;animation-delay:${(i * .45) % 2.4}s;font-size:${26 + (i % 3) * 6}px">${e}</span>`).join('')}</div>
    <div class="bd-orb"><div class="orb"><div class="eyes"><i></i><i></i></div></div><span class="bd-hat">🎉</span></div>
    <div class="bd-cake">🎂</div>
    <h3>Tanti auguri${nm}!</h3>
    <div class="sm" style="line-height:1.55;margin-top:6px">Oggi è il tuo compleanno${age > 0 && age < 120 ? ` e compi <b>${age} anni</b>` : ''}! 🥳<br><span class="mut">Da parte mia, Spiccio: che sia una giornata bellissima. Oggi uno sfizio te lo sei meritato 😉</span></div>
    <button class="btn pri full" style="margin-top:18px" data-act="fest-ok">Grazie Spiccio! 💚</button>
    ${typeof sndOn === 'function' && sndOn() ? '<button class="btn ghost full sm" style="margin-top:6px" data-act="fest-replay" data-id="bday">🔊 Risenti la canzoncina</button>' : ''}</div>`);
  if(typeof festSound === 'function') festSound('bday');
  burst(120, ['🎉', '🎂', '🎈', '🥳']); setTimeout(() => burst(90, ['🎈', '🎊', '💚']), 1400); setTimeout(() => burst(70, ['🎉', '🎂']), 2900);
  if(navigator.vibrate) try{ navigator.vibrate([30, 60, 30]); }catch(e){}
}
// mentre scorri giorni, mesi e anni l'iPhone avvisa a ogni scatto: salvo in silenzio, senza ridisegnare (così il calendario resta aperto)
document.addEventListener('change', e => {
  if(!e.target || e.target.id !== 'bday-in') return;
  const v = e.target.value; if(!v) return;
  S.bday = v; delete S.bdayShown; save();
  const d = new Date(v + 'T12:00:00'), msg = document.getElementById('bday-msg'), del = document.getElementById('bday-del');
  if(msg) msg.textContent = `✓ Salvato: il ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()} Spiccio ti fa gli auguri`;
  if(del) del.style.display = '';
  clearTimeout(BDAY_T); if(isBday()) BDAY_T = setTimeout(bdayAsk, 1500);   // aspetta che chiudi le impostazioni
});
/* ---------- 🎨 stili dell'app: cambiano scritte, emoji, colori e animazioni ---------- */
const STYLES = [
  ['friendly', '🙂', 'Amichevole', 'Com\'è adesso: emoji, colori e animazioni. Spiccio ti dà del tu e scherza un po\'.'],
  ['pro', '💼', 'Professionale', 'Niente emoji nelle scritte, icone in grigio, colori sobri, niente coriandoli, frasi più asciutte.'],
  ['calm', '🌿', 'Essenziale', 'Il minimo: niente emoji, niente animazioni, colori tenui. Solo i numeri.'],
  ['fun', '🎉', 'Vivace', 'Più colori e più feste: coriandoli quando segni o metti da parte qualcosa.'],
];
// 🎄 stili delle feste: si scelgono solo dall'8 dicembre al 6 gennaio; il 7 gennaio torna da solo lo stile di prima (UI.styleBefore)
const FEST_STYLES = [
  ['xmas', '🎄', 'Natale', 'Neve che cade, lucine e palline, Spiccio con il cappello di Babbo Natale e i campanelli quando salvi.'],
  ['newyr', '🎆', 'Anno nuovo', 'Oro e viola, brillantini, fuochi d\'artificio, il cappellino da festa e il «pop» dello spumante quando salvi.'],
];
const festSeason = () => { const t = new Date(), m = t.getMonth(), d = t.getDate(); return (m === 11 && d >= 8) || (m === 0 && d <= 6); };
const allStyles = () => festSeason() ? STYLES.concat(FEST_STYLES) : STYLES;
const curStyle = () => allStyles().some(s => s[0] === UI.style) ? UI.style : STYLES.some(s => s[0] === UI.styleBefore) && FEST_STYLES.some(s => s[0] === UI.style) ? UI.styleBefore : 'friendly';
const festStyle = () => FEST_STYLES.some(s => s[0] === curStyle()) ? curStyle() : '';
const curStyleBefore = () => STYLES.some(s => s[0] === UI.styleBefore) ? UI.styleBefore : 'friendly';
const stOpt = ([k, e, n, d]) => `<button class="stopt ${curStyle() === k ? 'on' : ''}" data-act="style-set" data-id="${k}"><span class="ste">${e}</span><b>${n}${k === 'friendly' ? ' <small>predefinito</small>' : ''}</b><span class="xs">${d}</span></button>`;
const noEmoji = () => curStyle() === 'pro' || curStyle() === 'calm';
const EMO_RX = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|[#*0-9]️⃣)(?:️|‍(?:\p{Extended_Pictographic}|[♀♂])️?|[\u{1F3FB}-\u{1F3FF}])*️?/gu;
// frasi più asciutte nello stile Professionale
const PRO_MAP = [[/Vai tranquillo!?/g, 'Puoi procedere.'], [/Niente drammi: /g, ''], [/Figurati!?/g, 'Prego.'], [/Sono qui quando vuoi\.?/g, 'Sono a disposizione.'], [/Grande!/g, 'Ottimo.'], [/\bCiao\b/g, 'Salve'], [/!(?=\s|$)/g, '.'], [/\.\.(?!\.)/g, '.']];
const STYLE_SKIP = '.ico,.e,.set-e,.emo,.ie,.ste,input,textarea,script,style,.cf-ico,.orb,.bday,.ny,.yr,.yr-ask,.cele-ring,.keep-emo,#splash';
function styleText(t){
  const p = t.parentElement; if(!p || p.closest(STYLE_SKIP)) return;
  const o = t.data; let s = o.replace(EMO_RX, '');
  if(s !== o && !s.trim() && !p.textContent.replace(EMO_RX, '').trim()){ p.classList.add('emo-gray'); return; }   // pulsante o segno fatto solo di un'icona: la lascio, in grigio
  if(s !== o){ s = s.replace(/[  ]{2,}/g, ' '); if(o.search(EMO_RX) === 0) s = s.replace(/^\s+/, ''); }
  if(curStyle() === 'pro') for(const [rx, r] of PRO_MAP) s = s.replace(rx, r);
  if(s !== o) t.data = s;
}
function styleTree(root){
  if(!noEmoji() || !root) return;
  if(root.nodeType === 3) return styleText(root);
  if(root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = []; let n;
  while((n = w.nextNode())) L.push(n);
  L.forEach(styleText);
}
new MutationObserver(ms => { if(!noEmoji()) return; for(const m of ms) m.addedNodes.forEach(styleTree); }).observe(document.body, { childList: true, subtree: true });
function applyStyle(){
  const k = curStyle(); ['pro', 'calm', 'fun', 'xmas', 'newyr'].forEach(x => document.body.classList.toggle('st-' + x, k === x));
  styleTree(document.body);
  if(typeof festDeco === 'function') festDeco();   // neve, lucine e fuochi degli stili delle feste
}
applyStyle();
/* ---------- ✋ barra in basso: tieni premuta una scheda e spostala a destra o a sinistra ---------- */
const NAV_DEF = ['home', 'list', 'goal', 'conto', 'cards'];
(function(){
  const nav = document.getElementById('nav'); if(!nav) return;
  nav.setAttribute('data-noswipe', '');   // sulla barra il dito non cambia scheda
  let tm = 0, sx = 0, sy = 0, cur = null, nat = 0, on = false, mouse = false;
  const busy = () => CDRAG.on || document.querySelector('.modal-bg,.cele,.dial.open,#tour,#splash');
  function down(t, x, y){
    if(on || busy()) return;
    const b = t.closest && t.closest('#nav [data-tab]'); if(!b) return;
    cur = b; sx = x; sy = y; clearTimeout(tm); tm = setTimeout(start, 430);
  }
  function start(){
    tm = 0; if(!cur || !cur.isConnected || nav.querySelectorAll('[data-tab]').length < 2) return;
    on = true; nat = cur.offsetLeft; cur.classList.add('ndrag'); document.body.classList.add('cdragging');
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(e){}
  }
  function flip(el, fn){
    const x0 = el.getBoundingClientRect().left; fn(); const d = x0 - el.getBoundingClientRect().left; if(!d) return;
    el.classList.remove('nflip'); el.style.transform = `translateX(${d}px)`; void el.offsetWidth; el.classList.add('nflip'); el.style.transform = '';
  }
  function move(x, y, e){
    if(on){
      if(e && e.cancelable) e.preventDefault();
      const max = nav.clientWidth - cur.offsetWidth, left = Math.max(0, Math.min(max, nat + x - sx)), mid = left + cur.offsetWidth / 2;
      const pv = cur.previousElementSibling, nx = cur.nextElementSibling;
      if(pv && mid < pv.offsetLeft + pv.offsetWidth / 2) flip(pv, () => pv.before(cur));
      else if(nx && mid > nx.offsetLeft + nx.offsetWidth / 2) flip(nx, () => nx.after(cur));
      cur.style.transform = `translateX(${left - cur.offsetLeft}px)`;
      return;
    }
    if(tm && (Math.abs(x - sx) > 9 || Math.abs(y - sy) > 9)){ clearTimeout(tm); tm = 0; }
  }
  function up(){
    clearTimeout(tm); tm = 0; if(!on) return;
    on = false; const el = cur; el.classList.add('ndrop'); el.style.transform = '';
    setTimeout(() => { el.classList.remove('ndrag', 'ndrop'); document.body.classList.remove('cdragging'); }, 220);
    const vis = [...nav.querySelectorAll('[data-tab]')].map(b => b.dataset.tab); let k = 0;
    UI.navOrder = UI.navOrder.map(t => vis.includes(t) ? vis[k++] : t);   // le schede spente restano al loro posto
    TAB_ORDER.splice(0, TAB_ORDER.length, ...vis); saveUI();
    CDRAG.eat = true; setTimeout(() => { CDRAG.eat = false; }, 450);   // lasciare il dito non apre la scheda
    if(!UI.navTip){ UI.navTip = 1; saveUI(); toast('✋ Fatto! Ricordo questo ordine. Per tornare com\'era: ⚙️ → Barra in basso', 3200); }
  }
  nav.addEventListener('touchstart', e => { mouse = false; if(e.touches.length === 1) down(e.target, e.touches[0].clientX, e.touches[0].clientY); else { clearTimeout(tm); tm = 0; } }, { passive: true });
  nav.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false });
  nav.addEventListener('touchend', up); nav.addEventListener('touchcancel', up);
  nav.addEventListener('mousedown', e => { if(e.button === 0 && !('ontouchstart' in window && !mouse)){ mouse = true; down(e.target, e.clientX, e.clientY); } });
  document.addEventListener('mousemove', e => { if(mouse) move(e.clientX, e.clientY, e); });
  document.addEventListener('mouseup', () => { if(mouse){ mouse = false; up(); } });
  nav.addEventListener('contextmenu', e => { if(on || tm) e.preventDefault(); });
})();
function switchProf(id, isNew){
  save(); PROF.cur = id; saveProf(); S = load();
  if(isNew){ S.since = ym(new Date()); save(); }
  viewMonth = ym(new Date()); TAB = 'home'; listCat = 'all'; listFilter = 'all'; listQ = '';
  closeModal(); ANIM = 'u'; render(); window.scrollTo(0, 0);
  const p = curProf();
  if(isNew) setTimeout(welcomeForm, 350); else { celebrate(p.emoji, `Conto di ${esc(p.name)}`, '', '', { burst: false, ms: 1100 }); BDAY_T = setTimeout(bdayAsk, 1600); }
}
function welcomeForm(){
  const p = curProf(), askName = p.name === 'Io';
  openModal(`<div style="text-align:center">${askName ? '<img src="img/resto-180.png" class="wel-logo" alt="">' : `<div style="font-size:54px;animation:emPop .6s cubic-bezier(.3,1.8,.5,1) both">${p.emoji}</div>`}<h3 style="font-size:22px;margin-top:${askName ? 12 : 6}px">${askName ? 'Benvenuto in Resto! 👋' : `Benvenuto nel conto di ${esc(p.name)}!`}</h3><div class="sm mut" style="margin-top:6px">Qualche domanda veloce. È tutto facoltativo e puoi cambiarlo quando vuoi.</div></div>
    ${askName ? `<label>Come ti chiami?</label><input id="w-name" placeholder="Es. Stefania" maxlength="20">` : ''}
    <label style="color:var(--txt);font-weight:700;margin-top:16px">Come ti entrano i soldi?</label>
    <div class="xs mut">Scegli quella più simile a te. Va benissimo anche se non hai uno stipendio.</div>
    ${incTypeChips('w-t', '')}
    <div class="it-sec" data-for="stip"><label>Quanto ti entra al mese, più o meno?</label><input id="w-inc" inputmode="decimal" placeholder="Es. 1400">
      <label>In che giorno arriva? (facoltativo)</label><input id="w-day" inputmode="numeric" placeholder="Es. 10"></div>
    <div class="it-sec" data-for="pag"><label>Quanto ti danno al mese?</label><input id="w-pinc" inputmode="decimal" placeholder="Es. 50">
      <label>In che giorno? (facoltativo)</label><input id="w-pday" inputmode="numeric" placeholder="Es. 1"></div>
    <div class="it-sec" data-for="var none"><label style="color:var(--txt);font-weight:700;margin-top:16px">Quanti soldi hai adesso? (facoltativo)</label>
      <div class="inline" style="margin-top:0"><div><label>🏦 Conto o carta</label><input id="w-bal" inputmode="decimal" placeholder="Es. 80"></div><div><label>💵 Contanti</label><input id="w-cash" inputmode="decimal" placeholder="Es. 40"></div></div>
      <div class="xs mut" style="margin-top:6px;line-height:1.45">Così ti dico quanto puoi spendere al giorno. Quando ricevi dei soldi (regali, lavoretti…) li segni con ＋ → Soldi in più.</div></div>
    <button class="btn pri full" style="margin-top:18px" data-act="welcome-save">Inizia 🚀</button>
    <button class="btn full sm" style="margin-top:8px" data-act="imp-open">🤖 Hai già parlato dei tuoi soldi con un\'IA? Importali</button>
    <button class="btn ghost full sm" style="margin-top:6px" data-act="close-modal">Lo faccio dopo</button>`);
}

/* ---------- impostazioni ---------- */
let SET = { edit: null };
const NAV_ALL = { home: ['📊','Riepilogo'], list: ['🧾','Spese'], goal: ['🎯','Obiettivi'], conto: ['🏦','Conto'], cards: ['💳','Carte'] };
const HOME_SECS = [['appay','💳 Riquadro «Hai pagato con Apple Pay?» (in cima)'],['extra','🛍️ Spese extra del mese'],['carta','💳 Per carta'],['addebiti','📅 Addebiti del mese'],['categorie','📊 Per categoria'],['rate','💳 Rate in corso'],['grafico','📈 Entrate e uscite (grafico)'],['prossimi','🔮 Prossimi 6 mesi']];
const DIAL_ALL = [['scan','📷 Scansiona scontrino'],['new','📥 Aggiungi altro'],['privacy','🙈 Nascondi gli importi'],['calc','🧮 Calcolatrice'],['ai','🤖 Spiccio, l\'assistente']];
const PROF_EMOJI = ['😎','🙂','👩','👨','👵','👴','👧','👦','🧑','💼','🏠','🐶'];
const CAT_EMO = ['🍔','☕','🛒','💡','🔥','💧','🏠','📱','🚗','⛽','🚌','📺','💻','🎮','👕','🏋️','💊','🛡️','💳','🎁','✈️','🐶','👶','🎓','💇','🍺','🚬','📦'];
const swBtn = (on, act, id) => `<button class="sw ${on ? 'on' : ''}" data-act="${act}" data-id="${id}" aria-label="Attiva o disattiva"><i></i></button>`;
// le impostazioni sono divise in pagine: tocchi una riga con › e si apre, con «‹ Impostazioni» torni indietro
// dal 29 dicembre al 4 gennaio la pagina del compleanno diventa «Compleanno e Capodanno» e mostra il riepilogo dell'anno
const nySeason = () => { const t = new Date(); return (t.getMonth() === 11 && t.getDate() >= 29) || (t.getMonth() === 0 && t.getDate() <= 4); };
const setV = v => typeof v === 'function' ? v() : v;   // emoji e nome di una pagina possono cambiare col periodo
const SET_PAGES = [
  ['prof', '👤', 'Conti', () => PROF.list.length > 1 ? `${PROF.list.length} conti · in uso: ${esc(curProf().name)}` : 'Il tuo conto e quelli dei familiari'],
  ['feste', () => nySeason() ? '🎉' : '🎂', () => nySeason() ? 'Compleanno e Capodanno' : 'Compleanno', () => (S.bday ? (d => `Compleanno il ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()}`)(new Date(S.bday + 'T12:00:00')) : 'Scrivi il tuo compleanno') + (nySeason() ? ' · riepilogo dell\'anno' : '')],
  ['look', '🎨', 'Aspetto', () => `Stile «${(allStyles().find(s => s[0] === curStyle()) || [])[2] || ''}» · testo ${UI.big ? 'grande' : 'normale'}`],
  ['fx', '🔊', 'Suoni ed effetti', () => `Suoni ${UI.sndOff ? 'spenti' : 'accesi'} · effetti ${UI.fxOff ? 'spenti' : 'accesi'}`],
  ['screens', '🧭', 'Schermate e menu', () => 'Barra in basso, sezioni del Riepilogo, menu ＋'],
  ['cats', '🏷️', 'Categorie', () => `${CATS.length - UI.catHidden.length} in uso · nomi, icone e ordine`],
  ['imp', '🤖', 'Importa dalla tua IA', () => 'ChatGPT, Claude, Gemini…'],
  ['backup', '💾', 'Backup', () => 'Salva o ripristina tutti i dati'],
  ['help', '❓', 'Come funziona', () => 'Le cose principali in breve'],
];
const SET_GROUPS = [['Tu', ['prof', 'feste']], ['L\'app', ['look', 'fx', 'screens', 'cats']], ['I tuoi dati', ['imp', 'backup']], ['Aiuto', ['help']]];
function settingsBody(){
  const p = curProf(), E = SET.edit;
  const profEditor = pp => `<div class="set-edit"><label style="margin-top:0">Nome del conto</label><input id="pe-name" value="${esc(pp ? pp.name : '')}" placeholder="Es. Mamma, Nonna Rita" maxlength="20">
    <div class="emo" id="pe-emo" style="margin-top:10px">${PROF_EMOJI.map(e => `<button type="button" class="${(pp ? pp.emoji : '🙂') === e ? 'on' : ''}" data-emo="${e}">${e}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm grow" data-act="set-cancel">Annulla</button><button class="btn pri sm grow" data-act="prof-save" data-id="${pp ? pp.id : ''}">Salva</button></div>
    ${pp && PROF.list.length > 1 ? `<button class="btn ghost danger sm full" style="margin-top:6px" data-act="prof-del" data-id="${pp.id}">Elimina questo conto</button>` : ''}</div>`;
  const catEditor = c => `<div class="set-edit"><label style="margin-top:0">Nome della categoria</label><input id="ce-name" value="${esc(c ? c[2] : '')}" placeholder="Es. Sigarette, Animali, Scuola" maxlength="30">
    <label>Icona</label><div class="emo" id="ce-emo">${CAT_EMO.map(e => `<button type="button" class="${(c ? c[1] : '📦') === e ? 'on' : ''}" data-emo="${e}">${e}</button>`).join('')}</div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm grow" data-act="set-cancel">Annulla</button><button class="btn pri sm grow" data-act="cat-save" data-id="${c ? c[0] : ''}">Salva</button></div>
    ${c && UI.customCats.some(x => x[0] === c[0]) ? `<button class="btn ghost danger sm full" style="margin-top:6px" data-act="cat-del" data-id="${c[0]}">Elimina categoria</button>` : ''}</div>`;
  const PG = {
    prof: () => `
  <div class="set-sec" id="set-prof"><div class="set-t">👤 Conti</div>
    <div class="xs mut" style="margin-bottom:6px">Ogni conto ha spese, entrate e obiettivi separati. Comodo per seguire anche i soldi di un familiare.</div>
    ${PROF.list.map(pp => E && E.t === 'prof' && E.id === pp.id ? profEditor(pp) : `<div class="set-row"><span class="set-e">${pp.emoji}</span><span class="grow"><b>${esc(pp.name)}</b>${pp.id === p.id ? ' <span class="pill paid">in uso</span>' : ''}</span>${pp.id !== p.id ? `<button class="btn sm" data-act="prof-use" data-id="${pp.id}">Apri</button>` : ''}<button aria-label="Modifica conto" class="btn sm arr" data-act="prof-edit" data-id="${pp.id}">✏️</button></div>`).join('')}
    ${E && E.t === 'prof' && E.id === 'new' ? profEditor(null) : `<button class="btn full sm" style="margin-top:8px" data-act="prof-new">＋ Nuovo conto</button>`}
  </div>`,
    look: () => `
  <div class="set-sec" id="set-style"><div class="set-t">🎨 Stile dell'app</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Cambia scritte, emoji, colori e animazioni di tutta l'app. Puoi cambiarlo quando vuoi.</div>
    <div class="stgrid">${STYLES.map(stOpt).join('')}</div>
    ${festSeason() ? `<div class="set-t" style="margin-top:16px">✨ Stili delle feste</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Ci sono solo <b>dall'8 dicembre al 6 gennaio</b>. L'8 dicembre metto da solo «Natale» e il 27 dicembre «Anno nuovo», ma puoi sempre cambiarlo. Il 7 gennaio torna da solo lo stile «${(STYLES.find(s => s[0] === (festStyle() ? curStyleBefore() : curStyle())) || STYLES[0])[2]}».</div>
    <div class="stgrid fest">${FEST_STYLES.map(stOpt).join('')}</div>` : ''}</div>
  <div class="set-sec"><div class="set-row" style="border:0;padding:2px 0"><span class="set-e">🔠</span><span class="grow"><b>Testo più grande</b><div class="xs mut">Scritte e pulsanti più grandi, più facili da leggere</div></span>${swBtn(UI.big, 'big', '1')}</div></div>`,
    fx: () => `
  <div class="set-sec"><div class="xs mut" style="margin-bottom:4px;line-height:1.4">Sono due interruttori separati: puoi tenere i suoni e togliere gli effetti, o il contrario.</div>
    <div class="set-row"><span class="set-e">🔊</span><span class="grow"><b>Suoni</b><div class="xs mut" style="line-height:1.4">Un piccolo suono quando salvi, elimini, ricevi soldi, metti da parte, raggiungi un obiettivo, scansioni uno scontrino o Spiccio ti risponde. Anche la musica delle sorprese. Con il tasto silenzioso dell\'iPhone attivo non si sentono.</div></span>${swBtn(!UI.sndOff, 'fest-snd', '1')}</div>
    <div class="set-row" style="border:0"><span class="set-e">✨</span><span class="grow"><b>Effetti</b><div class="xs mut" style="line-height:1.4">Coriandoli, fuochi d\'artificio e animazioni. Se li spegni, tutto compare subito, senza movimenti.</div></span>${swBtn(!UI.fxOff, 'fest-fx', '1')}</div></div>`,
    feste: () => `
  <div class="set-sec" id="set-bday"><div class="set-t">🎂 Il tuo compleanno</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Scrivi quando sei nato: il giorno del tuo compleanno Spiccio ti fa gli auguri con una sorpresa (vale per il conto «${esc(p.name)}»). Resta solo sul telefono.${nySeason() ? '<br>🎆 Gli auguri di buon anno a Capodanno arrivano da soli, non devi segnare niente.' : ''}</div>
    <div class="row" style="gap:8px"><input id="bday-in" type="date" value="${esc(S.bday || '')}" style="margin:0" class="grow"><button class="btn sm" id="bday-del" data-act="bday-del" style="${S.bday ? '' : 'display:none'}">Togli</button></div>
    <div class="xs mut" id="bday-msg" style="margin-top:6px">${S.bday ? (d => `🎂 Il ${d.getDate()} ${MESI[d.getMonth()].toLowerCase()} Spiccio ti fa gli auguri`)(new Date(S.bday + 'T12:00:00')) : ''}</div>
    <div class="xs mut" style="margin-top:8px;line-height:1.4">${nySeason() ? '🤫 Le sorprese arrivano solo nei giorni giusti: il giorno del compleanno e il 1° gennaio a mezzanotte.' : '🤫 La sorpresa arriva solo nel giorno giusto: il giorno del tuo compleanno.'}</div></div>
  ${nySeason() ? `<div class="set-sec" id="set-yr"><div class="set-t">📊 Il riepilogo del tuo anno</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Come le «storie»: quanto ti è entrato e quanto hai speso, mese per mese, le categorie, i posti dove vai più spesso, le spese fisse, i tuoi obiettivi e qualche curiosità. Spiccio te lo propone a Capodanno, dopo gli auguri, e lo puoi rivedere fino al 4 gennaio. Conta solo i mesi in cui hai segnato le spese.</div>
    ${(() => { const y = typeof yrWin === 'function' ? yrWin() : 0; return y && yrOk(y) ? `<button class="btn pri sm full" data-act="yr-open" data-id="${y}">📊 Rivedi il tuo ${y}</button><div class="xs mut" style="margin-top:6px">${yrLastDay() ? '⏳ Oggi è l\'ultimo giorno: fino alle 23:59.' : 'Quante volte vuoi, fino al 4 gennaio alle 23:59.'}</div>` : '<div class="sm mut">🔒 Si sblocca a Capodanno: dal 1° al 4 gennaio puoi rivedere com\'è andato l\'anno appena finito.</div>'; })()}<div class="xs mut" style="margin-top:8px">Questo riquadro c\'è solo dal 29 dicembre al 4 gennaio.</div></div>` : ''}`,
    screens: () => `
  <div class="set-sec"><div class="set-t">🧭 Barra in basso</div><div class="xs mut" style="margin-bottom:6px">Sposta le schede con le frecce, oppure tieni premuta una scheda nella barra in basso e trascinala a destra o a sinistra. Spegni quelle che non usi.</div>
    ${UI.navOrder.map((k, i) => `<div class="set-row ${k !== 'home' && UI.navHidden.includes(k) ? 'off' : ''}"><span class="set-e">${NAV_ALL[k][0]}</span><span class="grow"><b>${NAV_ALL[k][1]}</b></span><button aria-label="Sposta su" class="btn sm arr" data-act="nav-mv" data-id="${k}" data-d="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button aria-label="Sposta giù" class="btn sm arr" data-act="nav-mv" data-id="${k}" data-d="1" ${i === UI.navOrder.length - 1 ? 'disabled' : ''}>↓</button>${k === 'home' ? '<span style="width:50px"></span>' : swBtn(!UI.navHidden.includes(k), 'nav-toggle', k)}</div>`).join('')}
    ${UI.navOrder.join() !== NAV_DEF.join() ? '<button class="btn sm full" style="margin-top:8px" data-act="nav-reset">↩️ Rimetti l\'ordine di partenza</button>' : ''}
  </div>
  <div class="set-sec"><div class="set-t">📊 Riepilogo</div><div class="xs mut" style="margin-bottom:6px">Le sezioni in basso si aprono a tendina. Qui scegli quali mostrare.</div>
    <div class="xs" style="margin:2px 0 8px;line-height:1.45">✋ <b>Vuoi un altro ordine?</b> In ogni scheda tieni premuta una sezione e trascinala più su o più giù.</div>
    ${UI.cardOrder && Object.values(UI.cardOrder).some(x => x && x.length) ? '<button class="btn sm full" style="margin-bottom:8px" data-act="corder-reset">↩️ Rimetti l\'ordine di partenza</button>' : ''}
    ${HOME_SECS.map(([k, l]) => `<div class="set-row ${UI.homeHidden.includes(k) ? 'off' : ''}"><span class="grow"><b class="sm">${l}</b></span>${swBtn(!UI.homeHidden.includes(k), 'home-toggle', k)}</div>`).join('')}</div>
  <div class="set-sec"><div class="set-t">➕ Menu del pulsante ＋</div><div class="xs mut" style="margin-bottom:6px">Sono in ordine come li vedi nel menu, dall'alto in basso. Sposta i pulsanti con le frecce, oppure apri il menu ＋, tieni premuto un pulsante e trascinalo più su o più giù. "Spesa veloce" c'è sempre. Spegnendo Spiccio sparisce anche dal Riepilogo.</div>
    ${(() => { const V = dialOrd().reverse(), lab = k => k === 'quick' ? '🛍️ Spesa veloce' : ((DIAL_ALL.find(x => x[0] === k) || [])[1] || k); return V.map((k, i) => `<div class="set-row ${k === 'quick' || UI.dial[k] ? '' : 'off'}"><span class="grow"><b class="sm">${lab(k)}</b></span><button aria-label="Sposta su" class="btn sm arr" data-act="dial-mv" data-id="${k}" data-d="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button aria-label="Sposta giù" class="btn sm arr" data-act="dial-mv" data-id="${k}" data-d="1" ${i === V.length - 1 ? 'disabled' : ''}>↓</button>${k === 'quick' ? '<span style="width:50px"></span>' : swBtn(!!UI.dial[k], 'dial-toggle', k)}</div>`).join(''); })()}
    ${dialOrd().join() !== DIAL_DEF.join() ? '<button class="btn sm full" style="margin-top:8px" data-act="dial-reset">↩️ Rimetti l\'ordine di partenza</button>' : ''}</div>`,
    cats: () => `
  <div class="set-sec" id="set-cats"><div class="set-t">🏷️ Categorie</div><div class="xs mut" style="margin-bottom:6px">Cambia nome e icona, mettile nell'ordine che vuoi, spegni quelle che non ti servono o creane di nuove.</div>
    ${CATS.map((c, i) => E && E.t === 'cat' && E.id === c[0] ? catEditor(c) : `<div class="set-row ${UI.catHidden.includes(c[0]) ? 'off' : ''}"><span class="set-e">${c[1]}</span><span class="grow"><b class="sm">${esc(c[2])}</b></span>${c[0] === 'altro' ? '' : `<button aria-label="Sposta su" class="btn sm arr" data-act="cat-mv" data-id="${c[0]}" data-d="-1" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn sm arr" data-act="cat-mv" data-id="${c[0]}" data-d="1" ${i >= CATS.length - 2 ? 'disabled' : ''}>↓</button>`}<button aria-label="Modifica categoria" class="btn sm arr" data-act="cat-edit" data-id="${c[0]}">✏️</button>${c[0] === 'altro' ? '<span style="width:50px"></span>' : swBtn(!UI.catHidden.includes(c[0]), 'cat-toggle', c[0])}</div>`).join('')}
    ${E && E.t === 'cat' && E.id === 'new' ? catEditor(null) : `<button class="btn full sm" style="margin-top:8px" data-act="cat-new">＋ Nuova categoria</button>`}
  </div>`,
    imp: () => `
  <div class="set-sec" id="set-imp"><div class="set-t">🤖 Importa dalla tua IA</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Hai già parlato dei tuoi soldi con ChatGPT, Claude, Gemini, DeepSeek o un\'altra IA? Copi un messaggio, lo mandi alla tua IA e incolli qui la risposta: saldo, entrate, spese fisse, rate e spese si compilano da sole.</div>
    <button class="btn sm full" data-act="imp-open">🤖 Importa dalla tua IA</button>
    <button class="btn ghost sm full" style="margin-top:6px" data-act="imp-open" data-help="1">❓ Come funziona e chi lo può usare</button></div>`,
    backup: () => `
  <div class="set-sec"><div class="set-t">💾 Backup</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Salva in un file tutti i conti, le impostazioni e le foto delle spese (es. su File o iCloud). Serve se cambi telefono o reinstalli l'app: i dati restano solo su questo telefono.</div>
    <div class="row" style="gap:8px"><button class="btn sm grow" data-act="export">⬇️ Salva backup</button><button class="btn sm grow" data-act="set-import">⬆️ Ripristina</button></div></div>
  <div class="set-sec"><div class="set-t">🚚 Trasferisci nella nuova RESTO</div><div class="xs mut" style="margin-bottom:8px;line-height:1.4">Crea un file da caricare nella nuova app RESTO, quella definitiva: saldi, spese, entrate, giroconti, spese fisse e rate. Il backup qui sopra resta com'è.</div>
    <button class="btn sm full" data-act="tr-open">🚚 Crea il file per la nuova app</button></div>`,
    help: () => `
  <div class="set-sec"><div class="set-t">❓ Come funziona</div><div class="sm" style="line-height:1.55">
    • <b>＋</b> in basso a destra: segni una spesa, scansioni uno scontrino, aggiungi abbonamenti e bollette.<br>
    • <b>Riepilogo</b>: quanto entra, quanto esce e quanto puoi spendere oggi.<br>
    • <b>Spese</b>: tutte le spese, con i filtri per categoria. Scorri una spesa verso sinistra per eliminarla.<br>
    • <b>Obiettivi</b>: metti da parte i soldi per le cose che vuoi.<br>
    • Scorri col dito a destra e a sinistra per cambiare scheda.<br>
    • Vuoi il giro completo? Tocca <b>Avvia il tutorial</b> qui in alto.</div></div>`
  };
  const pg = SET_PAGES.find(x => x[0] === SET.page);
  if(pg) return `<div class="set-head"><button class="set-back" data-act="set-page" data-id="">‹ Impostazioni</button></div><h3 class="set-ptitle"><span>${setV(pg[1])}</span> ${setV(pg[2])}</h3>${PG[pg[0]]()}`;
  return `<h3 style="font-size:22px">⚙️ Impostazioni</h3>
  <div class="set-sec tour-cta"><div class="row" style="gap:12px;align-items:center"><img src="img/resto-180.png" class="set-logo" alt=""><span class="grow"><b>🎓 Tutorial guidato</b><div class="xs mut" style="line-height:1.4;margin-top:2px">Ti mostro come funziona l'app, passo per passo. Scegli tu cosa vedere e salti il resto.</div></span></div><button class="btn pri full sm" style="margin-top:10px" data-act="tour-pick">▶️ Avvia il tutorial</button><button class="btn ghost full sm" style="margin-top:6px" data-act="news-open">📣 Le novità dell'app</button></div>
  ${SET_GROUPS.map(([g, ks]) => `<div class="set-gt">${g}</div><div class="set-menu">${ks.map(k => { const x = SET_PAGES.find(y => y[0] === k); return `<button class="set-go" data-act="set-page" data-id="${k}"><span class="set-e">${setV(x[1])}</span><span class="grow"><b>${setV(x[2])}</b><small>${x[3]()}</small></span><span class="set-chev">›</span></button>`; }).join('')}</div>`).join('')}
  <div class="about"><img src="img/resto-word.png" alt="Resto"><div class="sm" style="margin-top:6px">Sai quanto puoi spendere.</div><div class="xs mut" style="margin-top:4px">Con Spiccio 🤖, il tuo assistente · i dati restano sul telefono</div></div>`;
}
function openSettings(page){
  SET.page = ({ 'set-cats': 'cats' })[page] || page || '';
  openModal(`<div id="set-body">${settingsBody()}</div>`);
}
function refreshSettings(){ const b = $('#set-body'); if(!b) return; const m = b.closest('.modal'), st = m.scrollTop; b.innerHTML = settingsBody(); m.scrollTop = st; }
// cambio pagina delle impostazioni, con l'animazione da destra (avanti) o da sinistra (indietro)
function setPage(k){
  const b = $('#set-body'); SET.page = k; SET.edit = null; if(!b) return openSettings(k);
  const m = b.closest('.modal'); b.innerHTML = settingsBody(); m.scrollTop = 0;
  b.classList.remove('set-in-r', 'set-in-l'); void b.offsetWidth; b.classList.add(k ? 'set-in-r' : 'set-in-l');
}
function pickImport(){
  let inp = document.getElementById('imp-file2');
  if(!inp){ inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json'; inp.id = 'imp-file2'; inp.style.display = 'none'; inp.addEventListener('change', e => { importData(e); inp.value = ''; }); document.body.appendChild(inp); }
  inp.click();
}
/* gestione dei tocchi per impostazioni, conti, obiettivi, eliminazioni */
function v2Action(act, D, t){
  switch(act){
    case 'acc': { const el = t.closest('.acc'); const open = !el.classList.contains('open'); el.classList.toggle('open', open); UI.open[D.id] = open; saveUI(); return true; }
    case 'settings': SET.edit = null; openSettings(); return true;
    case 'set-page': setPage(D.id || ''); return true;
    case 'cat-settings': SET.edit = null; openSettings('set-cats'); return true;
    case 'set-cancel': SET.edit = null; refreshSettings(); return true;
    case 'style-set': {
      const fest = FEST_STYLES.some(s => s[0] === D.id);
      if(fest){ if(!festSeason()) return true; if(!festStyle()) UI.styleBefore = curStyle(); }   // ricordo lo stile di prima, per il 7 gennaio
      else delete UI.styleBefore;
      UI.style = D.id; saveUI(); applyStyle(); refreshSettings(); ANIM = ''; render(); const st = allStyles().find(s => s[0] === D.id); toast(`${st ? st[1] : ''} Stile «${st ? st[2] : ''}» attivo`, 1800); if(D.id === 'fun') burst(80);
      if(fest && typeof festHello === 'function') festHello(D.id);
      return true; }
    case 'set-import': pickImport(); return true;
    case 'big': UI.big = !UI.big; saveUI(); document.body.classList.toggle('big', UI.big); refreshSettings(); return true;
    case 'nav-mv': { const a = UI.navOrder, i = a.indexOf(D.id), j = i + (+D.d); if(j >= 0 && j < a.length){ [a[i], a[j]] = [a[j], a[i]]; saveUI(); render(); refreshSettings(); } return true; }
    case 'nav-reset': UI.navOrder = NAV_DEF.filter(k => UI.navOrder.includes(k)).concat(UI.navOrder.filter(k => !NAV_DEF.includes(k))); saveUI(); render(); refreshSettings(); toast('↩️ Ordine di partenza rimesso', 1800); return true;
    case 'nav-toggle': { const h = UI.navHidden; if(h.includes(D.id)) h.splice(h.indexOf(D.id), 1); else h.push(D.id); saveUI(); render(); refreshSettings(); return true; }
    case 'cat-mv': { const ids = CATS.map(c => c[0]).filter(x => x !== 'altro'), i = ids.indexOf(D.id), j = i + (+D.d); if(j >= 0 && j < ids.length){ [ids[i], ids[j]] = [ids[j], ids[i]]; UI.catOrder = ids; saveUI(); rebuildCats(); render(); refreshSettings(); } return true; }
    case 'cat-toggle': { const h = UI.catHidden; if(h.includes(D.id)) h.splice(h.indexOf(D.id), 1); else h.push(D.id); if(listCat === D.id) listCat = 'all'; saveUI(); render(); refreshSettings(); return true; }
    case 'cat-edit': SET.edit = { t: 'cat', id: D.id }; refreshSettings(); return true;
    case 'cat-new': SET.edit = { t: 'cat', id: 'new' }; refreshSettings(); { const n = $('#ce-name'); if(n) n.focus(); } return true;
    case 'cat-save': {
      const name = $('#ce-name').value.trim(); if(!name){ toast('Scrivi un nome'); return true; }
      const on = $('#ce-emo .on'), emoji = on ? on.dataset.emo : '📦';
      if(D.id){ const cu = UI.customCats.find(x => x[0] === D.id); if(cu){ cu[1] = emoji; cu[2] = name; } else { UI.catNames[D.id] = name; if(on) UI.catEmoji[D.id] = emoji; } }
      else UI.customCats.push(['c_' + uid(), emoji, name]);
      saveUI(); rebuildCats(); SET.edit = null; render(); refreshSettings(); toast('✅ Categoria salvata', 1500); return true; }
    case 'cat-del': askConfirm({ e: '🏷️', t: 'Eliminare questa categoria?', s: 'Le spese che la usano finiranno in "Altro".',
      yes: () => { UI.customCats = UI.customCats.filter(x => x[0] !== D.id); S.items.forEach(it => { if(it.cat === D.id) it.cat = 'altro'; }); if(listCat === D.id) listCat = 'all'; saveUI(); save(); rebuildCats(); SET.edit = null; render(); openSettings('set-cats'); },
      no: () => openSettings('set-cats') }); return true;
    case 'home-toggle': { const h = UI.homeHidden; if(h.includes(D.id)) h.splice(h.indexOf(D.id), 1); else h.push(D.id); saveUI(); render(); refreshSettings(); return true; }
    case 'dial-toggle': UI.dial[D.id] = UI.dial[D.id] ? 0 : 1; saveUI(); render(); refreshSettings(); return true;
    case 'dial-mv': { const V = dialOrd().reverse(), i = V.indexOf(D.id), j = i + (+D.d); if(i >= 0 && j >= 0 && j < V.length){ [V[i], V[j]] = [V[j], V[i]]; UI.dialOrder = V.reverse(); saveUI(); drawDial(); refreshSettings(); } return true; }
    case 'dial-reset': UI.dialOrder = DIAL_DEF.slice(); saveUI(); drawDial(); refreshSettings(); toast('↩️ Ordine di partenza rimesso', 1800); return true;
    case 'prof-menu': profMenu(); return true;
    case 'prof-use': if(D.id === PROF.cur) dismissModal(); else switchProf(D.id); return true;
    case 'prof-add': openSettings('prof'); SET.edit = { t: 'prof', id: 'new' }; refreshSettings(); { const n = $('#pe-name'); if(n) n.focus(); } return true;
    case 'prof-new': SET.edit = { t: 'prof', id: 'new' }; refreshSettings(); { const n = $('#pe-name'); if(n) n.focus(); } return true;
    case 'prof-edit': SET.edit = { t: 'prof', id: D.id }; refreshSettings(); return true;
    case 'prof-save': {
      const name = $('#pe-name').value.trim(); if(!name){ toast('Scrivi un nome'); return true; }
      const on = $('#pe-emo .on'), emoji = on ? on.dataset.emo : '🙂';
      if(D.id){ Object.assign(PROF.list.find(x => x.id === D.id), { name, emoji }); saveProf(); SET.edit = null; render(); refreshSettings(); }
      else { const id = 'p' + uid(); PROF.list.push({ id, name, emoji }); saveProf(); SET.edit = null; switchProf(id, true); }
      return true; }
    case 'prof-del': { const pp = PROF.list.find(x => x.id === D.id); if(!pp) return true;
      askConfirm({ e: pp.emoji, t: `Eliminare il conto "${esc(pp.name)}"?`, s: 'Spese, entrate e obiettivi di questo conto verranno cancellati da questo telefono. Se vuoi tenerli, prima fai un backup.',
        yes: () => { try{ localStorage.removeItem(keyOf(pp.id)); }catch(e){} chatDel(pp.id); PROF.list = PROF.list.filter(x => x.id !== pp.id); if(PROF.cur === pp.id){ PROF.cur = PROF.list[0].id; S = load(); viewMonth = ym(new Date()); TAB = 'home'; } saveProf(); SET.edit = null; render(); openSettings(); },
        no: () => { const e = SET.edit; openSettings('prof'); SET.edit = e; refreshSettings(); } }); return true; }
    case 'welcome-save': {
      const n = $('#w-name'); if(n && n.value.trim()){ curProf().name = n.value.trim(); saveProf(); }
      const wtb = $('#w-t .on'), wty = wtb ? wtb.dataset.id : '', wday = v => { const x = parseInt(v); return x >= 1 && x <= 31 ? x : ''; };
      if(wty) S.incType = wty;
      if(wty === 'stip'){ S.income = num($('#w-inc').value); S.payDay = wday($('#w-day').value); }
      else if(wty === 'pag'){ S.income = num($('#w-pinc').value); S.payDay = wday($('#w-pday').value); }
      else if(wty){ S.income = 0; S.payDay = ''; const wb = $('#w-bal').value.trim(), wc = $('#w-cash').value.trim(); if(wb !== '') S.balance = { amount: num(wb), date: todayStr(), at: Date.now() }; if(wc !== '') S.cash = { amount: num(wc), date: todayStr(), at: Date.now() }; }
      save(); closeModal(); ANIM = 'u'; render(); celebrate('🎉', 'Tutto pronto!', 'Premi ＋ per segnare la prima spesa', '', { burst: true, ms: 1900 }); setTimeout(() => { if(!$('#modal') && !TOUR) tourOffer(); }, 2300); return true; }
    case 'lcat': listCat = D.id; render(); return true;
    case 'cat-go': listCat = D.id; listKind = 'all'; go('list'); return true;
    case 'fixed-new-cat': itemForm(null, D.cat && D.cat !== 'all' ? { cat: D.cat } : null); return true;
    case 'quick-new-cat': quickForm(D.cat && D.cat !== 'all' ? { cat: D.cat } : {}); return true;
    case 'goal-new': goalForm(null, D.e || D.n || D.t ? { e: D.e, n: D.n, t: D.t } : null); return true;
    case 'goal-edit': goalForm(D.id); return true;
    case 'goal-plan': {
      if(D.from === 'card'){ const g = goalById(D.id); if(!g) return true; PLAN = { id: g.id, name: g.name, emoji: g.emoji || '🎯', target: num(g.target), from: 'card' }; }
      else {
        const name = $('#g-name').value.trim(), target = num($('#g-target').value), on = $('#g-emo .on');
        if(!name){ toast('Dai un nome all\'obiettivo'); return true; } if(!target){ toast('Scrivi quanto ti serve'); return true; }
        PLAN = { id: D.id || '', name, emoji: on ? on.dataset.emo : '🎯', target, from: 'form' };
      }
      planSheet(); return true; }
    case 'goal-plan-back': { const P = PLAN; if(!P){ closeModal(); return true; } goalForm(P.id || null, { n: P.name, e: P.emoji, t: P.target }); return true; }
    case 'goal-plan-rata': { const P = PLAN; if(!P) return true; const L = planData(P).leftNow; itemForm(null, { cat: 'rate', it: { name: P.name, amount: String(Math.round(L / 12 * 100) / 100).replace('.', ','), freq: 'rata', months: 12 } }); return true; }
    case 'goal-plan-pick': {
      const P = PLAN; if(!P) return true;
      const cur = ym(new Date()), PD = planData(P); let deadline, pay = null;
      if(D.k === 'now') deadline = cur;
      else if(D.k === 'pay'){ pay = PD.now && PD.now.pay; if(!pay) return true; deadline = ym(pay); }
      else deadline = addM(cur, Math.max(1, Math.min(120, parseInt(D.m) || 12)) - 1);
      S.goals = S.goals || [];
      let g = P.id ? goalById(P.id) : null;
      if(g) Object.assign(g, { name: P.name, emoji: P.emoji, target: P.target, deadline });
      else { g = { id: uid(), name: P.name, emoji: P.emoji, target: P.target, deadline, since: cur }; S.goals.push(g); }
      ['buyPay', 'buyDone', 'buyLater'].forEach(f => delete g[f]);
      if(pay) g.buyPay = 'sal|' + dStr(pay);
      save(); closeModal(); PLAN = null; TAB = 'goal'; ANIM = 'u'; render();
      if(!P.id) celebrate(g.emoji, 'Nuovo obiettivo!', esc(g.name), eur(num(g.target)), { burst: true, ms: 1700 });
      const x = goalOne(g);
      setTimeout(() => toast(pay ? `💶 Fatto: ${payWord()} arriva ${delD(pay)}, quel giorno ti avviso` : D.k === 'now' ? '⚡ Fatto: lo prendi questo mese' : `📅 Fatto: entro ${mLabel(deadline).toLowerCase()}, ${eur(x.perMonth)} al mese`, 3400), P.id ? 150 : 1900);
      return true; }
    case 'goal-save': {
      const name = $('#g-name').value.trim(), target = num($('#g-target').value);
      if(!name){ toast('Dai un nome all\'obiettivo'); return true; } if(!target){ toast('Scrivi quanto ti serve'); return true; }
      const on = $('#g-emo .on'), emoji = on ? on.dataset.emo : '🎯', deadline = $('#g-deadline').value || addM(ym(new Date()), 12);
      S.goals = S.goals || [];
      if(D.id){ const g0 = goalById(D.id); if(g0.deadline !== deadline) delete g0.buyPay; Object.assign(g0, { name, emoji, target, deadline }); } else S.goals.push({ id: uid(), name, emoji, target, deadline, since: ym(new Date()) });
      save(); closeModal(); TAB = 'goal'; ANIM = 'u'; render(); if(!D.id) celebrate(emoji, 'Nuovo obiettivo!', esc(name), eur(target), { burst: true, ms: 1700 }); return true; }
    case 'goal-del': { const g = goalById(D.id); if(!g) return true;
      askConfirm({ e: g.emoji || '🎯', t: `Eliminare "${esc(g.name)}"?`, s: 'Spariranno anche i soldi messi da parte per questo obiettivo (solo dal conteggio dell\'app).',
        yes: () => { S.goals = S.goals.filter(x => x.id !== g.id); S.deposits = (S.deposits || []).filter(d => (d.goalId || 'g1') !== g.id); save(); TAB = 'goal'; render(); },
        no: () => goalForm(g.id) }); return true; }
    case 'dep-new': depositForm(D.id); return true;
    case 'item-del': deleteItem(D.id); return true;
    case 'cf-yes': { const c = CONFIRM; CONFIRM = null; closeModal(); if(c && c.yes) c.yes(); return true; }
    case 'cf-no': dismissModal(); return true;
    case 'fix-sort': UI.fixSort = D.id; saveUI(); render(); return true;
    case 'go-conto': closeModal(); go('conto'); return true;
    case 'fuel-new': fuelForm(); return true;
    case 'fuel-scan': receiptScan('fuel'); return true;
    case 'fuel-type': { const box = t.closest('#f-type'); if(box) box.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === t)); return true; }
    case 'fuel-ref': fuelRefForm(); return true;
    case 'fuel-ref-save': { const r = parseFloat(String($('#fr-v').value).replace(',', '.')); S.fuelRef = r > 0 ? r : 0; save(); closeModal(); render(); toast(S.fuelRef ? '🚗 Salvato: ' + fmtKml(S.fuelRef) : '🚗 Consumo tolto'); return true; }
    case 'fuel-endfixed': { const it = S.items.find(x => x.id === D.id); if(!it) return true; askConfirm({ e: '⛽', t: 'Togliere la benzina fissa?', s: `<b style="color:var(--txt)">${esc(it.name)}</b> non verrà più contata da questo mese. Quella dei mesi passati resta.`, yesTxt: 'Sì, toglila', noTxt: 'No', yes: () => { it.end = addM(ym(new Date()), -1); if(it.freq === 'una') it.active = false; save(); render(); toast('⛽ Fatto: ora contano solo i rifornimenti'); } }); return true; }
    case 'fuel-del': deleteItem(D.id); return true;
    case 'fuel-save': {
      const P = x => { const n = parseFloat(String(x).replace(',', '.')); return isFinite(n) ? n : 0; };
      let ppl = P($('#fu-ppl').value), L = P($('#fu-l').value), A = P($('#fu-amt').value);
      if(!A && ppl && L) A = Math.round(ppl * L * 100) / 100;
      if(!L && A && ppl) L = Math.round(A / ppl * 100) / 100;
      if(!ppl && A && L) ppl = Math.round(A / L * 1000) / 1000;
      if(!A){ toast('Scrivi almeno quanto hai speso'); return true; }
      if(A < 0 || L < 0 || ppl < 0){ toast('⚠️ Gli importi non possono essere negativi'); return true; }
      const date = $('#fu-date').value || todayStr(), tb = $('#f-type .on'), type = tb ? tb.dataset.id : 'benzina'; S.fuelType = type;
      const km = Math.round(P($('#fu-km').value)) || 0;
      const name = $('#fu-name').value.trim() || ({ diesel: 'Diesel', gpl: 'GPL', metano: 'Metano' }[type] || 'Benzina');
      const data = { name, amount: A, freq: 'una', cat: 'auto', date, day: +date.slice(8), start: date.slice(0,7), time: $('#fu-time').value || '', cardId: $('#fu-card').value, notes: $('#fu-note').value.trim(), active: true, months: 1, end: '', fuel: { ppl, liters: L, km, type } };
      if(D.place) data.place = D.place;
      if($('#acct-sw')){ data.noAcc = accTogOff() || undefined; data.payDate = pdtRead(date); }
      const old = D.id && S.items.find(x => x.id === D.id);
      if(old) Object.assign(old, data); else { S.items.push(Object.assign({ id: uid() }, data)); attCommit(S.items[S.items.length - 1]); }
      save(); closeModal(); listCat = '__fuel'; listKind = 'all'; TAB = 'list'; ANIM = 'u'; render();
      celebrate('⛽', old ? 'Rifornimento aggiornato' : 'Rifornimento segnato', L ? fmtL(L) + (ppl ? ' · ' + fmtPPL(ppl) : '') : '', eur(A), { burst: false, ms: 1500 }); return true; }
    case 'cash-edit': cashForm(); return true;
    case 'cash-save': { const v = $('#k-amount').value.trim(); if(v === ''){ toast('Scrivi quanti contanti hai'); return true; }
      S.cash = { amount: num(v), date: $('#k-date').value || todayStr(), at: Date.now() }; save(); closeModal(); ANIM = 'u'; render(); celebrate('💵', 'Contanti aggiornati', '', eur(num(v)), { burst: false, ms: 1300 }); return true; }
    case 'cash-del': askConfirm({ e: '💵', t: 'Smettere di contare i contanti?', s: 'Le spese in contanti torneranno a scendere dal conto, come prima.', yesTxt: 'Sì', noTxt: 'No', yes: () => { S.cash = null; save(); render(); }, no: () => cashForm() }); return true;
    case 'atm-new': atmForm(D.k); return true;
    case 'close': closeModal(); return true;
    case 'atm-q': { const a = $('#w-amount'); if(a) a.value = D.v; return true; }
    case 'atm-save': { const v = num($('#w-amount').value); if(badAmt(v, D.k === 'in' ? 'Scrivi quanto hai versato' : 'Scrivi quanto hai prelevato')) return true;
      if(D.k === 'in'){ const to = $('#w-from') && $('#w-from').value; (S.atmIn = S.atmIn || []).push({ id: uid(), date: $('#w-date').value || todayStr(), amount: v, ...(to ? { to } : {}) }); save(); closeModal(); ANIM = 'u'; render(); celebrate('🏧', 'Deposito segnato', 'dai contanti a ' + accName(to || 'bank').replace(/<[^>]+>/g, ''), eur(v), { burst: false, ms: 1500 }); return true; }
      (S.withdrawals = S.withdrawals || []).push({ id: uid(), date: $('#w-date').value || todayStr(), amount: v, ...($('#w-from') && $('#w-from').value ? { from: $('#w-from').value } : {}) }); save(); closeModal(); ANIM = 'u'; render(); celebrate('🏧', 'Prelievo segnato', 'dalla banca ai contanti', eur(v), { burst: false, ms: 1500 }); return true; }
    case 'inc-type': { const box = t.closest('.ityp'); if(!box) return true; box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); const sc = t.closest('.modal') || document; sc.querySelectorAll('.it-sec').forEach(x => x.classList.toggle('show', x.dataset.for.split(' ').includes(D.id))); const f = sc.querySelector('.it-sec.show input'); if(f && !/var|none/.test(D.id)) setTimeout(() => f.focus(), 150); return true; }
    case 'tour-pick': tourPick(); return true;
    case 'tour-all': tourStart(TOUR_T.filter(tp => !tpHidden(tp)).map(tp => tp.id)); return true;  // primo avvio: tutto il giro, senza scegliere
    case 'tour-go': { const ids = TOUR_T.filter(tp => TP_SEL.has(tp.id)).map(tp => tp.id); if(!ids.length){ toast('Scegli almeno un argomento 🙂'); return true; } tourStart(ids); return true; }
    case 'tp-toggle': { if(TP_SEL.has(D.id)) TP_SEL.delete(D.id); else TP_SEL.add(D.id); t.classList.toggle('on', TP_SEL.has(D.id)); const g = $('#tp-go'); if(g) g.textContent = tpLabel(); return true; }
    case 'tp-all': { TOUR_T.forEach(tp => { if(D.id === '1') TP_SEL.add(tp.id); else TP_SEL.delete(tp.id); }); document.querySelectorAll('[data-act="tp-toggle"]').forEach(x => x.classList.toggle('on', TP_SEL.has(x.dataset.id))); const g = $('#tp-go'); if(g) g.textContent = tpLabel(); return true; }
    case 'undo-mdel': if(LAST_MDEL){ typeof sfx === 'function' && sfx('undo'); const u = LAST_MDEL; LAST_MDEL = null; (S[u.L] = S[u.L] || []).splice(Math.min(u.i, S[u.L].length), 0, u.x); save(); render(); document.querySelectorAll('.toast').forEach(x => x.remove()); toast('↩️ Ripristinato', 1500); } return true;
    case 'undo-del': if(LAST_DEL){ typeof sfx === 'function' && sfx('undo'); S.items.splice(Math.min(LAST_DEL.i, S.items.length), 0, LAST_DEL.it); LAST_DEL = null; save(); render(); document.querySelectorAll('.toast').forEach(x => x.remove()); toast('↩️ Ripristinata', 1500); } return true;
  }
  return false;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-emo]'); if(!b) return; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); });

/* ---------- dividi una spesa: pizza in gruppo, cene, regali… ---------- */
if(UI.dial.split === undefined) UI.dial.split = 1;
DIAL_ALL.splice(1, 0, ['split', '👥 Spesa di gruppo']);
AI_CHIPS.splice(AI_CHIPS.length - 1, 0, ['owed', '🤝 Chi mi deve soldi?']);
let SPST = null, SP_CARRY = null;
// la parte che hai pagato davvero tu (il resto te lo devono gli altri)
function myAmt(it){
  const a = num(it.amount), P = it.split && it.split.people;
  if(!P || !P.length) return a;
  return Math.max(0, Math.round((a - P.reduce((s, p) => s + num(p.amt), 0)) * 100) / 100);
}
// cambia il totale di una spesa divisa: le quote uguali (non personalizzate) e non ancora pagate si ricalcolano,
// i centesimi che avanzano restano nella tua parte. Torna true se le quote degli altri superano il totale.
function spRescale(it, oldTot, newTot){
  const P = it.split.people, even0 = oldTot / (P.length + 1);
  const fixed = P.filter(p => p.paid || Math.abs(num(p.amt) - even0) > 0.011), free = P.filter(p => !fixed.includes(p));
  const rest = newTot - fixed.reduce((s, p) => s + num(p.amt), 0);
  const each = Math.max(0, Math.floor(rest / (free.length + 1) * 100) / 100);
  free.forEach(p => { p.amt = each; });
  return P.reduce((s, p) => s + num(p.amt), 0) > newTot + 0.004;
}
function spOwedOf(it){ return it.split ? Math.round(it.split.people.filter(p => !p.paid).reduce((s, p) => s + num(p.amt), 0) * 100) / 100 : 0; }
function spDay(d){ return d ? String(d).split('-').reverse().slice(0, 2).join('/') : ''; }
// i soldi che ti hanno ridato: entrano in banca o nei contanti
function refundsMv(cash){
  const out = [];
  for(const it of S.items){
    if(!it.split) continue;
    for(const p of it.split.people){
      if(!p.paid || !p.date) continue;
      if((p.paid === 'cash' && !!S.cash) !== cash) continue;
      out.push(Object.assign({ d: p.date, name: `🤝 ${p.name} ti ha ridato i soldi · ${it.name}`, v: num(p.amt), x: { id: (p.at || 0).toString(36) + '_r' } }, cash ? { cash: 1 } : {}));
    }
  }
  return out;
}
function owedList(){
  return S.items.filter(it => it.split && it.split.people.some(p => !p.paid)).sort((a, b) => (String(b.date) + (b.time || '')).localeCompare(String(a.date) + (a.time || '')));
}
function spColor(n){ let h = 0; for(const ch of String(n).trim().toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; }
function spAv(n, alt){ const s = String(n || '').trim() || String(alt || '?'); return `<span class="sp-av" style="background:${spColor(s)}">${esc(s[0].toUpperCase())}</span>`; }
function splitTag(it){
  if(!it.split) return '';
  const o = spOwedOf(it);
  return o ? `<span class="sptag">👥 ti devono ${eur(o)}</span>` : '<span class="sptag ok">👥 pagato da tutti ✓</span>';
}
function splitPrice(it){ return `<div class="price">${eur(myAmt(it))}${it.split ? `<div class="xs mut" style="font-weight:600">su ${eur(num(it.amount))}</div>` : ''}</div>`; }
function spPeopleBox(it, head){
  return `<div class="ow-exp">
    ${head ? `<button class="ow-t" data-edit="${it.id}"><span>${cat(it.cat)[1]} ${esc(it.name)}${it.date ? ` <span class="xs mut">· ${spDay(it.date)}</span>` : ''}</span><span class="xs mut" style="white-space:nowrap">${eur(num(it.amount))} ›</span></button>` : ''}
    ${it.split.people.map((p, i) => `<div class="ow-p ${p.paid ? 'done' : ''}">
      <button class="tick ${p.paid ? 'on' : ''}" data-act="sp-tick" data-id="${it.id}" data-p="${p.id}" aria-label="Ti ha pagato">${p.paid ? '✓' : ''}</button>
      ${spAv(p.name, i + 1)}
      <div class="grow" style="min-width:0"><b>${esc(p.name)}</b><div class="xs mut">${p.paid ? `${p.paid === 'cash' ? '💵 in contanti' : '💳 con carta o bonifico'}${p.date ? ' · il ' + spDay(p.date) : ''}` : 'ti deve ancora'}</div></div>
      <b class="ow-a">${eur(num(p.amt))}</b></div>`).join('')}
  </div>`;
}
// riquadro "Ti devono" (Riepilogo e Conto)
function owedCard(){
  const L = owedList(); if(!L.length) return '';
  const tot = L.reduce((s, it) => s + spOwedOf(it), 0);
  const np = new Set(L.flatMap(it => it.split.people.filter(p => !p.paid).map(p => p.name.trim().toLowerCase()))).size;
  const show = L.slice(0, 4);
  return `<div class="card owed" id="t-owed">
    <div class="row between"><b>🤝 Ti devono</b><b style="font-size:21px;color:var(--a1)">${eur(tot)}</b></div>
    <div class="xs mut" style="margin-top:3px;line-height:1.4">${np === 1 ? '1 persona' : np + ' persone'} · quando qualcuno ti ridà i soldi, tocca il suo cerchio</div>
    ${show.map(it => spPeopleBox(it, true)).join('')}
    ${L.length > show.length ? `<div class="xs mut" style="margin-top:10px">…e altre ${L.length - show.length} spese divise: le trovi in Spese.</div>` : ''}
  </div>`;
}
// dentro la scheda della spesa
function splitBlock(it){
  if(!it.split) return `<button type="button" class="spbtn" data-act="sp-edit" data-id="${it.id}"><span class="ie">👥</span><span class="grow"><b>Dividi con altri</b><small>Hai pagato tu per tutti? Ti calcolo chi ti deve quanto</small></span><span class="mut" style="font-size:20px">›</span></button>`;
  const o = spOwedOf(it);
  return `<div class="spbox">
    <div class="row between"><b>👥 Spesa divisa</b><button type="button" class="btn sm" data-act="sp-edit" data-id="${it.id}">✏️ Modifica</button></div>
    <div class="sp-sum">${o ? `Ti devono ancora <b style="color:var(--a1)">${eur(o)}</b>` : '🎉 Ti hanno ridato tutti i soldi'} · la tua parte <b>${eur(myAmt(it))}</b> su ${eur(num(it.amount))}</div>
    ${spPeopleBox(it, false)}
  </div>`;
}
/* --- le persone e le quote --- */
function spBoxHTML(){
  return `<div class="spbox" id="sp-box">
    <div class="sp-head"><span>Quanti siete, tu compreso?</span><div class="stepper"><button type="button" data-act="sp-n" data-d="-1" aria-label="Meno">−</button><b id="sp-n">3</b><button type="button" data-act="sp-n" data-d="1" aria-label="Più">＋</button></div></div>
    <div class="sp-sum" id="sp-sum"></div>
    <div class="xs mut" style="margin-top:10px">Chi ti deve i soldi (scrivi i nomi, così li riconosci):</div>
    <div id="sp-rows"></div>
    <div class="sp-chips" id="sp-chips"></div>
    <div class="xs mut" style="margin-top:10px;line-height:1.4">Qualcuno ha preso di più? Cambia la sua cifra: il resto lo ricalcolo io.</div>
  </div>`;
}
function splitUI(){
  return `<button type="button" class="spbtn" id="q-spbtn" data-act="q-split"><span class="ie">👥</span><span class="grow"><b>Dividi con altri</b><small>Pizza in gruppo, cena, regalo… hai pagato tu per tutti</small></span><span class="sw"><i></i></span></button>
    <div id="sp-wrap" hidden>${spBoxHTML()}</div>`;
}
const spFmt = v => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
const spNew = () => ({ pid: uid(), name: '', amt: 0, custom: false, paid: '' });
function spInit(totalFn, people, raw){
  let P;
  if(raw) P = people.map(p => Object.assign({}, p));
  else if(people && people.length){
    const T = totalFn(), eq = Math.floor(T / (people.length + 1) * 100 + 1e-6) / 100;
    P = people.map(p => ({ pid: p.id, name: p.name, amt: num(p.amt), custom: Math.abs(num(p.amt) - eq) > 0.009, paid: p.paid || '', date: p.date, at: p.at }));
  } else P = [spNew(), spNew()];
  SPST = { tot: totalFn, ppl: P };
  const box = $('#sp-box'); if(!box) return;
  box.addEventListener('input', spOnInput);
  box.addEventListener('focusout', e => { if(e.target.classList.contains('sp-name')) spChips(); else if(e.target.classList.contains('sp-amt')) spCalc(); });
  spRows();
}
function spRows(){
  const box = $('#sp-rows'); if(!box || !SPST) return;
  const ex = ['Marco', 'Giulia', 'Luca', 'Sara', 'Ale', 'Fede'];
  box.innerHTML = SPST.ppl.map((p, i) => `<div class="sp-row">${spAv(p.name, i + 1)}<input class="sp-name" data-pid="${p.pid}" value="${esc(p.name)}" placeholder="Nome (es. ${ex[i % ex.length]})" autocomplete="off" autocapitalize="words"><input class="sp-amt ${p.custom ? 'cu' : ''}" data-pid="${p.pid}" inputmode="decimal" value="${p.custom ? spFmt(p.amt) : ''}" placeholder="0,00"></div>${p.paid ? '<div class="xs" style="color:var(--a1);margin:3px 0 0 42px">✓ ti ha già pagato</div>' : ''}`).join('');
  $('#sp-n').textContent = SPST.ppl.length + 1;
  spChips(); spCalc();
}
function spOnInput(e){
  const el = e.target, p = SPST && SPST.ppl.find(x => x.pid === el.dataset.pid); if(!p) return;
  if(el.classList.contains('sp-name')){
    p.name = el.value;
    const av = el.parentElement.querySelector('.sp-av'), s = el.value.trim() || String(SPST.ppl.indexOf(p) + 1);
    if(av){ av.textContent = s[0].toUpperCase(); av.style.background = spColor(s); }
    return;
  }
  const v = el.value.trim(); p.custom = v !== ''; p.amt = p.custom ? Math.max(0, num(v)) : 0; el.classList.toggle('cu', p.custom); spCalc();
}
function spCalc(){
  if(!SPST) return;
  const T = Math.max(0, SPST.tot() || 0), P = SPST.ppl, cu = P.filter(p => p.custom), fr = P.filter(p => !p.custom);
  const rest = T - cu.reduce((s, p) => s + p.amt, 0);
  const share = Math.max(0, Math.floor(rest / (fr.length + 1) * 100 + 1e-6) / 100);
  fr.forEach(p => { p.amt = share; });
  P.forEach(p => { const el = document.querySelector(`.sp-amt[data-pid="${p.pid}"]`); if(el && !p.custom && document.activeElement !== el) el.value = T ? spFmt(p.amt) : ''; });
  const others = Math.round(P.reduce((s, p) => s + p.amt, 0) * 100) / 100, mine = Math.round((T - others) * 100) / 100;
  const s = $('#sp-sum'); if(!s) return;
  s.classList.toggle('bad', !!T && mine < -0.004);
  s.innerHTML = !T ? 'Scrivi quanto hai speso in tutto e ti calcolo quanto deve darti ognuno.'
    : mine < -0.004 ? `⚠️ Le cifre degli altri superano il totale di ${eur(-mine)}`
    : `${cu.length ? '' : `Ognuno paga <b>${eur(share)}</b><br>`}Ti devono <b style="color:var(--a1)">${eur(others)}</b> · la tua parte <b>${eur(mine)}</b>`;
}
function spRecent(){
  const seen = new Set(), out = [];
  for(const it of S.items.filter(x => x.split).sort((a, b) => String(b.date).localeCompare(String(a.date))))
    for(const p of it.split.people){ const n = String(p.name).trim(), k = n.toLowerCase(); if(n && !/^persona \d+$/.test(k) && !seen.has(k)){ seen.add(k); out.push(n); } }
  return out.slice(0, 10);
}
function spChips(){
  const box = $('#sp-chips'); if(!box || !SPST) return;
  const used = new Set(SPST.ppl.map(p => p.name.trim().toLowerCase())), L = spRecent().filter(n => !used.has(n.toLowerCase()));
  box.innerHTML = L.length ? '<div class="xs mut" style="width:100%">Amici delle altre volte, tocca per aggiungerli:</div>' + L.map(n => `<button type="button" class="chip" data-act="sp-chip" data-name="${esc(n)}">${esc(n)}</button>`).join('') : '';
}
function splitRead(total, force){
  if(!force){ const w = $('#sp-wrap'); if(!w || w.hidden) return null; }
  if(!SPST || !SPST.ppl.length) return null;
  spCalc();
  const P = SPST.ppl, others = P.reduce((s, p) => s + p.amt, 0);
  if(others > total + 0.004){ toast('⚠️ Le cifre degli altri superano il totale'); return false; }
  if(others <= 0){ toast('Scrivi quanto deve darti ognuno'); return false; }
  return { people: P.map((p, i) => Object.assign({ id: p.pid, name: p.name.trim() || 'Persona ' + (i + 1), amt: Math.round(p.amt * 100) / 100, paid: p.paid || '' }, p.paid ? { date: p.date, at: p.at } : {})) };
}
function spOpen(on, carry){
  const w = $('#sp-wrap'), b = $('#q-spbtn'); if(!w) return;
  w.hidden = !on;
  if(b){ b.classList.toggle('on', on); const sw = b.querySelector('.sw'); if(sw) sw.classList.toggle('on', on); }
  if(on && (carry || !$('#sp-rows').children.length)) spInit(() => num(($('#q-amount') || {}).value), carry, !!carry);
}
function splitQuickInit(pre){
  const carry = SP_CARRY && Date.now() - SP_CARRY.t < 180000 ? SP_CARRY.ppl : null; SP_CARRY = null;
  const qa = $('#q-amount'); if(qa) qa.addEventListener('input', () => { const w = $('#sp-wrap'); if(w && !w.hidden) spCalc(); });
  if(pre.split || carry){ spOpen(true, carry); const h = $('#modal h3'); if(h && pre.split && !pre.scanned) h.textContent = '👥 Spesa di gruppo'; }
}
function splitForm(id){
  const it = S.items.find(x => x.id === id); if(!it) return;
  const T = num(it.amount);
  openModal(`<h3 style="font-size:20px">👥 Dividi la spesa</h3>
    <div class="sm mut" style="margin-top:4px">${cat(it.cat)[1]} ${esc(it.name)} · in tutto <b style="color:var(--txt)">${eur(T)}</b></div>
    ${spBoxHTML()}
    <button class="btn pri full" style="margin-top:16px" data-act="sp-save" data-id="${id}">Salva</button>
    ${it.split ? `<button class="btn ghost danger sm full" style="margin-top:6px" data-act="sp-off" data-id="${id}">Non dividere più</button>` : ''}
    <button class="btn ghost sm full" style="margin-top:4px" data-act="sp-back" data-id="${id}">‹ Torna alla spesa</button>`);
  spInit(() => T, it.split ? it.split.people : null);
}
function paidAsk(id, pid, back){
  const it = S.items.find(x => x.id === id), p = it && it.split && it.split.people.find(x => x.id === pid); if(!p) return;
  const b = back ? '1' : '';
  openModal(`<div style="text-align:center"><div class="cf-ico" style="background:rgba(25,227,161,.14)">🤝</div>
    <h3 style="font-size:20px;margin-top:12px">${esc(p.name)} ti ha ridato ${eur(num(p.amt))}?</h3>
    <div class="sm mut" style="margin-top:4px">per «${esc(it.name)}»</div></div>
    <label style="margin-top:18px">Come te li ha dati?</label>
    <div class="ityp">
      <button type="button" data-act="sp-paid" data-id="${id}" data-p="${pid}" data-via="cash" data-back="${b}"><span class="ie">💵</span><span><b>Contanti</b><small>${S.cash ? 'li aggiungo ai tuoi contanti' : 'li conto insieme alla banca'}</small></span></button>
      <button type="button" data-act="sp-paid" data-id="${id}" data-p="${pid}" data-via="bank" data-back="${b}"><span class="ie">💳</span><span><b>Carta o bonifico</b><small>anche Satispay, PayPal… li aggiungo in banca</small></span></button>
    </div>
    <button class="btn ghost sm full" style="margin-top:12px" data-act="${back ? 'sp-back' : 'close-modal'}" data-id="${id}">Non ancora</button>`);
}
function aiOwed(){
  const L = owedList();
  if(!L.length) return aiSay('🤝 In questo momento nessuno ti deve soldi.<div style="margin-top:6px">Quando paghi tu per tutti (pizza, cena…), da <b>＋ → 👥 Spesa di gruppo</b> scrivi il totale e quanti siete: calcolo le quote e ti ricordo chi deve ancora ridarteli.</div>');
  const by = {};
  for(const it of L) for(const p of it.split.people) if(!p.paid){ const k = p.name.trim().toLowerCase(); (by[k] = by[k] || { n: p.name.trim(), v: 0, w: [] }).v += num(p.amt); by[k].w.push(it.name); }
  const rows = Object.values(by).sort((a, b) => b.v - a.v), tot = rows.reduce((s, r) => s + r.v, 0);
  aiSay(`🤝 Ti devono in tutto <b>${eur(tot)}</b>:${rows.map(r => `<div style="margin-top:6px">• <b>${esc(r.n)}</b>: ${eur(r.v)} <span class="xs mut">(${esc([...new Set(r.w)].join(', '))})</span></div>`).join('')}<div class="xs mut" style="margin-top:8px">Quando qualcuno ti paga, spuntalo nel Riepilogo o nella scheda Conto: i soldi tornano da soli in banca o nei contanti.</div>`);
}
function splitAction(act, D, t){
  const find = () => { const it = S.items.find(x => x.id === D.id), p = it && it.split && it.split.people.find(x => x.id === D.p); return { it, p }; };
  switch(act){
    case 'scan': case 'paste-pay': { const w = $('#sp-wrap'); SP_CARRY = w && !w.hidden && SPST ? { ppl: SPST.ppl.map(p => Object.assign({}, p)), t: Date.now() } : null; return false; }
    case 'split-new': quickForm({ split: 1 }); return true;
    case 'q-split': { const w = $('#sp-wrap'); if(!w) return true; spOpen(w.hidden); if(!w.hidden) setTimeout(() => { const b = $('#sp-box'); if(b) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60); return true; }
    case 'sp-n': {
      if(!SPST) return true;
      if(+D.d > 0){ if(SPST.ppl.length >= 30) return true; SPST.ppl.push(spNew()); }
      else { if(SPST.ppl.length <= 1){ toast('Almeno una persona deve ridarti i soldi'); return true; } let k = SPST.ppl.length - 1; while(k >= 0 && SPST.ppl[k].paid) k--; if(k < 0){ toast('Hanno già pagato tutti'); return true; } SPST.ppl.splice(k, 1); }
      spRows(); return true; }
    case 'sp-chip': {
      if(!SPST) return true;
      let p = SPST.ppl.find(x => !x.name.trim()); if(!p){ p = spNew(); SPST.ppl.push(p); }
      p.name = D.name; spRows(); return true; }
    case 'sp-edit': splitForm(D.id); return true;
    case 'sp-back': itemForm(D.id); return true;
    case 'sp-save': {
      const it = S.items.find(x => x.id === D.id); if(!it) return true;
      const sp = splitRead(num(it.amount), true); if(sp === false || !sp) return true;
      it.split = sp; save(); closeModal(); ANIM = 'u'; render(); itemForm(it.id); toast(`👥 Fatto: ti devono ${eur(spOwedOf(it))}`, 2000); return true; }
    case 'sp-off': {
      const it = S.items.find(x => x.id === D.id); if(!it) return true;
      const anyPaid = it.split && it.split.people.some(p => p.paid);
      askConfirm({ e: '👥', t: 'Non dividere più questa spesa?', s: 'Torna a contare tutta la cifra come spesa tua.' + (anyPaid ? ' I soldi che ti avevano già ridato spariscono dal conto.' : ''), yesTxt: 'Sì, non dividere', noTxt: 'No',
        yes: () => { delete it.split; save(); render(); itemForm(it.id); }, no: () => splitForm(it.id) });
      return true; }
    case 'sp-tick': {
      const { it, p } = find(); if(!p) return true;
      const back = !!t.closest('.modal');
      if(!p.paid){ paidAsk(it.id, p.id, back); return true; }
      askConfirm({ e: '↩️', t: `${esc(p.name)} non ti ha ancora pagato?`, s: `Tolgo la spunta e i ${eur(num(p.amt))} che avevo aggiunto ${p.paid === 'cash' && S.cash ? 'ai contanti' : 'alla banca'}.`, yesTxt: 'Sì, togli la spunta', noTxt: 'No',
        yes: () => { p.paid = ''; delete p.date; delete p.at; save(); ANIM = 'u'; render(); if(back) itemForm(it.id); }, no: () => { if(back) itemForm(it.id); } });
      return true; }
    case 'sp-paid': {
      const { it, p } = find(); if(!p) return true;
      Object.assign(p, { paid: D.via === 'cash' ? 'cash' : 'bank', date: todayStr(), at: Date.now() });
      save(); closeModal(); ANIM = 'u'; render(); if(D.back) itemForm(it.id);
      const where = D.via === 'cash' && S.cash ? 'aggiunti ai contanti 💵' : S.balance ? 'aggiunti alla banca 🏦' : 'segnato come pagato ✓';
      if(!spOwedOf(it) && it.split.people.length > 1) celebrate('🎉', 'Ti hanno pagato tutti!', esc(it.name) + ' · ' + where, '+' + eur(num(p.amt)), { big: true, emojis: ['🎉', '💶', '🤝'], ms: 2200 });
      else celebrate('🤝', esc(p.name) + ' ti ha pagato', where, '+' + eur(num(p.amt)), { burst: false, ms: 1600 });
      return true; }
  }
  return false;
}
