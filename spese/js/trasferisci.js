/* =========================================================
   🚚 Trasferisci i dati nella nuova RESTO (quella di papà, formato «resto-senior-copia»)
   Crea un file da caricare nella nuova app: Impostazioni → Copia completa → Ripristina da una copia.
   Il backup normale (💾) resta com'è: questo è un file in più, solo per il trasloco.
   Regole della nuova app scoperte provando il ripristino:
   - spese: tipo 'spesa' · entrate: tipo 'entrata' con sottotipo ('stipendio' o 'regalo') · giroconti: tipo 'spostamento'
   - spese fisse: verso 'spesa' · entrate fisse: verso 'entrata' con tipo_entrata
   - i movimenti vecchi hanno tocca_saldo 0: i saldi di partenza sono quelli di oggi, così niente viene contato due volte
   ========================================================= */
const TR_CAT_K = ["id", "nome", "collegata_a", "nascosta", "di_sistema", "ordine", "colore", "icona", "unita_a"];
const TR_CATS = [["partenza-spesa-alimentare", "Spesa alimentare", null, 0, null, 0, "blu", "carrello", null], ["partenza-ristoranti-e-bar", "Risto e bar", null, 0, null, 1, "ocra", "posate", null], ["partenza-casa", "Casa", null, 0, null, 2, "azzurro", "casa", null], ["partenza-affitto", "Affitto", "partenza-casa", 0, null, 0, "azzurro", "chiave", null], ["partenza-condominio", "Condominio", "partenza-casa", 0, null, 1, "azzurro", "casa", null], ["partenza-luce", "Luce", "partenza-casa", 0, null, 2, "arancio", "lampadina", null], ["partenza-gas", "Gas", "partenza-casa", 0, null, 3, "arancio", "fiamma", null], ["partenza-acqua", "Acqua", "partenza-casa", 0, null, 4, "blu", "goccia", null], ["partenza-telefono-e-internet", "Telefono e internet", "partenza-casa", 0, null, 5, "petrolio", "telefono", null], ["partenza-manutenzione", "Manutenzione", "partenza-casa", 0, null, 6, "azzurro", "attrezzi", null], ["partenza-auto", "Auto", null, 0, null, 3, "bordeaux", "auto", null], ["partenza-carburante", "Carburante", "partenza-auto", 0, null, 0, "arancio", "pompa", null], ["partenza-pedaggi-e-telepass", "Pedaggi e Telepass", "partenza-auto", 0, null, 1, "indaco", "strada", null], ["partenza-parcheggi", "Parcheggi", "partenza-auto", 0, null, 2, "indaco", "parcheggio", null], ["partenza-meccanico-e-ricambi", "Meccanico e ricambi", "partenza-auto", 0, null, 3, "indaco", "attrezzi", null], ["partenza-lavaggi", "Lavaggi", "partenza-auto", 0, null, 4, "indaco", "goccia", null], ["partenza-trasporti", "Trasporti", null, 0, null, 4, "blu-notte", "bus", null], ["partenza-figli", "Famiglia", null, 0, null, 5, "petrolio", "bambino", null], ["partenza-scuola-e-mensa", "Scuola e mensa", "partenza-figli", 0, null, 0, "petrolio", "scuola", null], ["partenza-sport-e-corsi", "Sport e corsi", "partenza-svago-e-vacanze", 0, null, 0, "petrolio", "palla", null], ["partenza-libri", "Libri", "partenza-figli", 0, null, 1, "petrolio", "libro", null], ["partenza-salute", "Salute", null, 0, null, 6, "bordeaux", "salute", null], ["partenza-farmacia", "Farmacia", "partenza-salute", 0, null, 0, "verde", "croce", null], ["partenza-medico-e-dentista", "Medico e dentista", "partenza-salute", 0, null, 1, "verde", "salute", null], ["partenza-cura-della-persona", "Cura della persona", null, 0, null, 7, "lampone", "mani_cuore", null], ["partenza-animali", "Animali", null, 0, null, 8, "arancio", "zampa", null], ["partenza-abbigliamento", "Vestiti", null, 0, null, 9, "bordeaux", "maglietta", null], ["partenza-abbonamenti", "Abbonamenti", "partenza-svago-e-vacanze", 0, null, 1, "viola", "play", null], ["partenza-mutuo-e-prestiti", "Mutuo e prestiti", null, 0, null, 10, "blu-notte", "banca", null], ["partenza-tasse", "Tasse", null, 0, null, 12, "viola", "documento", null], ["partenza-regali", "Regali", null, 0, null, 13, "rosso", "regalo", null], ["partenza-svago-e-vacanze", "Svago e tempo libero", null, 0, null, 14, "verde", "sorriso", null], ["partenza-altro", "Varie", null, 0, null, 15, "arancio", "chiave", null], ["partenza-da-classificare", "Da classificare", null, 0, "da_classificare", 17, "arancio", "domanda", null], ["partenza-banca-e-commissioni", "Banca e commissioni", null, 0, null, 11, "ardesia", "banca", null], ["partenza-multe", "Multe", "partenza-auto", 0, null, 5, "rosso", "fiamma", null], ["partenza-giocattoli", "Giocattoli", "partenza-figli", 0, null, 2, "blu", "bambino", null], ["partenza-ospedale", "Ospedale", "partenza-salute", 0, null, 2, "lampone", "croce", null], ["partenza-scarpe", "Scarpe", "partenza-abbigliamento", 0, null, 0, "bordeaux", "impronte", null], ["partenza-rate", "Rate", "partenza-mutuo-e-prestiti", 0, null, 0, "blu-notte", "monete", null], ["partenza-scommesse", "Scommesse", "partenza-svago-e-vacanze", 0, null, 2, "rosso", "mano_monete", null], ["partenza-donazioni", "Donazioni", "partenza-altro", 0, null, 0, "blu-notte", "salute", null], ["partenza-viaggi", "Viaggi", null, 0, null, 16, "verde", "auto", null], ["partenza-hotel", "Hotel", "partenza-viaggi", 0, null, 0, "verde", "banca", null], ["partenza-escursioni", "Escursioni", "partenza-viaggi", 0, null, 1, "verde", "palma", null]];
const TR_FMT = { formato: 'resto-senior-copia', versione_formato: 1, versione_schema: 47 };
const TR_TAB = ['impostazioni','conti','categorie','movimenti','punti_vendita','persone','ricorrenti','eccezioni_scadenze','budget','obiettivi','versamenti_obiettivo','nomi_banca','righe_banca','saldi_scritti','marchi_nomi','pagamenti_wallet','carte_wallet'];
// categorie di Resto → categorie della nuova app
const TR_CATMAP = { cibo:'partenza-ristoranti-e-bar', spesa:'partenza-spesa-alimentare', bollette:'partenza-casa', casa:'partenza-casa', telefono:'partenza-telefono-e-internet',
  auto:'partenza-auto', streaming:'partenza-abbonamenti', app:'partenza-abbonamenti', gaming:'partenza-svago-e-vacanze', shopping:'partenza-abbigliamento',
  palestra:'partenza-sport-e-corsi', salute:'partenza-salute', assicurazioni:'partenza-altro', rate:'partenza-rate', regali:'partenza-regali', altro:'partenza-altro' };
const trUuid = () => (crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const trC = v => Math.round(num(v) * 100);   // euro → centesimi
const trOk = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d || ''));
const trEnd = M => `${M}-${pad(new Date(ymParse(M).y, ymParse(M).m, 0).getDate())}`;   // ultimo giorno del mese
const trT = x => { const t = createdAt(x); return t > 1.6e12 && t < 4e12 ? new Date(t).toISOString() : null; };

function trBuild(){
  const now = new Date().toISOString(), today = todayStr(), cm = ym(new Date());
  const T = {}; TR_TAB.forEach(k => T[k] = []);
  const out = { spese: 0, entrate: 0, giro: 0, fisse: 0, entrateFisse: 0, foto: 0, saltate: [], nonConto: [], obiettivi: (S.goals || []).length, versamenti: (S.deposits || []).length, debiti: (S.debts || []).length };
  const row = t => Object.assign({ id: trUuid(), creato_il: t || now, aggiornato_il: t || now, eliminato_il: null });
  // ---- conti: il conto principale, i contanti e gli altri conti, con i saldi di oggi calcolati da Resto ----
  const C = typeof contoInfo === 'function' ? contoInfo() : null, K = typeof cashInfo === 'function' ? cashInfo() : null;
  const bankCard = S.cards.find(c => !(c.acc && accById(c.acc)));
  const ACC = {};
  const conto = (key, id, nome, tipo, saldo, ordine, colore, principale) => {
    ACC[key] = id;
    T.conti.push(Object.assign(row(), { id, nome, tipo, principale: principale ? 1 : 0, tieni_saldo: 1, saldo_iniziale: Math.round(saldo * 100), saldo_dal: today, archiviato: 0, ordine, colore, allineato_il: null, nel_disponibile: 1, dentro_di: null, icona: null }));
    T.saldi_scritti.push(Object.assign(row(), { conto_id: id, giorno: today, movimento_id: null, valore: Math.round(saldo * 100), iniziale: 1 }));
  };
  conto('bank', trUuid(), bankCard ? bankCard.name : 'Conto', 'corrente', C ? C.est : 0, 0, 'blu', true);
  accList().forEach((a, i) => conto(a.id, trUuid(), a.name || 'Conto', 'corrente', accInfo(a).est, i + 1, 'azzurro'));
  conto('cash', 'partenza-contanti', 'Contanti', 'contanti', K ? K.est : 0, accList().length + 1, 'viola');
  const accOf = k => ACC[k] || ACC.bank;
  const accItem = it => { if(['', '__pos'].includes(it.cardId || '') && !it.noAcc && !out.nonConto.includes(it.name)) out.nonConto.push(it.name); return accOf(accKeyOf(it)); };   // carta non scelta: va sul conto principale
  // ---- categorie: quelle della nuova app ----
  TR_CATS.forEach((r, i) => { const c = row(); TR_CAT_K.forEach((k, j) => c[k] = r[j]); T.categorie.push(c); });
  const catOf = id => TR_CATMAP[id] || 'partenza-altro';
  const catNote = id => TR_CATMAP[id] ? '' : 'Categoria in Resto: ' + cat(id)[2];
  const join = (...a) => a.filter(Boolean).join(' · ');
  // ---- movimenti ----
  const mov = (tipo, importo, data, ora, conto_id, categoria_id, descrizione, nota, t, extra) => {
    if(!(importo > 0) || !trOk(data)){ out.saltate.push(descrizione || tipo); return; }
    T.movimenti.push(Object.assign(row(t), { tipo, importo, data, ora: ora || null, conto_id, conto_destinazione_id: null, categoria_id, descrizione: String(descrizione || '').slice(0, 200), nota: nota || '',
      tocca_saldo: 0, sottotipo: null, latitudine: null, longitudine: null, punto_vendita_id: null, persona_id: null, ricorrente_id: null, scadenza: null, non_e_di: null, automatico: 0, origine: 'manuale', importato_il: null, pagata_con: null }, extra || {}));
    out[tipo === 'spesa' ? 'spese' : tipo === 'entrata' ? 'entrate' : 'giro']++;
  };
  const debtOf = {}; (S.debts || []).forEach(d => { if(d.itemId) debtOf[d.itemId] = d; });
  for(const it of S.items){
    if(!isExtra(it)) continue;
    if(it.active === false){ out.saltate.push(it.name + ' (disattivata)'); continue; }
    if(it.att && it.att.length) out.foto += it.att.length;
    const d = debtOf[it.id], P = it.split && it.split.people;
    const nota = join(it.notes, it.place, d && `Debito con ${d.name}${d.what ? ' (' + d.what + ')' : ''}${d.paidDate ? ' già saldato il ' + d.paidDate.split('-').reverse().join('/') : ''}`,
      P && P.length && `Divisa: la tua parte è ${myAmt(it).toFixed(2).replace('.', ',')} €`, waitPay(it) && 'Da pagare il ' + it.payDate.split('-').reverse().join('/'),
      it.noAcc && 'In Resto non toglieva i soldi dal conto', ['', '__pos'].includes(it.cardId || '') && !it.noAcc && 'In Resto la carta non era indicata', catNote(it.cat));
    mov('spesa', trC(it.amount), it.date || (it.start + '-' + pad(it.day || 1)), it.time, accItem(it), it.fuel || /^benzina/i.test(it.name) ? 'partenza-carburante' : catOf(it.cat), it.name, nota, trT(it));
  }
  const sottotipo = n => /stipend|13|14|tredicesim|quattordicesim|busta/i.test(n || '') ? 'stipendio' : 'regalo';
  for(const x of S.extraIncome || []) mov('entrata', trC(x.amount), x.date, null, accOf(xTo(x)), null, x.note || 'Soldi in più', '', trT(x), { sottotipo: sottotipo(x.note) });
  // spese fisse, stipendio ed entrate fisse già pagati: quelli che hai confermato (spunta ✓ o «Sì» alla domanda)
  const keys = new Set([...Object.keys(S.duePaid || {}), ...Object.keys(S.autoAns || {}).filter(k => S.autoAns[k] === 'ok')]);
  for(const k of keys){
    const p = k.lastIndexOf('|'), id = k.slice(0, p), d = k.slice(p + 1); if(!trOk(d)) continue;
    if(id === 'sal'){ mov('entrata', trC(baseIncomeIn(d.slice(0, 7))), (S.salGot && S.salGot[k]) || d, null, accOf(payKey()), null, payName(), payName() + ' di ' + MESI[+d.slice(5, 7) - 1].toLowerCase(), null, { sottotipo: incType() === 'pag' ? 'regalo' : 'stipendio' }); continue; }
    const it = S.items.find(x => x.id === id);
    if(it && !isExtra(it)){ mov('spesa', trC(chargeIn(it, d.slice(0, 7)) || it.amount), d, null, accItem(it), catOf(it.cat), it.name, join('Spesa fissa pagata', catNote(it.cat)), null); continue; }
    const r = (S.recur || []).find(x => x.id === id); if(!r) continue;
    if(r.type === 'in') mov('entrata', trC(r.amount), d, null, accOf(moneyKey(r.to)), null, r.name, '', null, { sottotipo: sottotipo(r.name) });
    else if(r.type === 'move') mov('spostamento', trC(r.amount), d, null, accOf(moneyKey(r.from)), null, 'Giroconto fisso', r.name || '', null, { conto_destinazione_id: accOf(moneyKey(r.to)) });
  }
  const nm = k => (T.conti.find(c => c.id === accOf(k)) || {}).nome || 'Conto';
  const giro = (from, to, a, d, note, x) => { if(accOf(from) === accOf(to)) return; mov('spostamento', trC(a), d, null, accOf(from), null, `Giroconto ${nm(from)} → ${nm(to)}`, note || '', trT(x), { conto_destinazione_id: accOf(to) }); };
  for(const m of S.moves || []) giro(moneyKey(m.from) || 'bank', moneyKey(m.to) || 'bank', m.amount, m.date, m.note, m);
  for(const w of S.withdrawals || []) giro(w.from && accById(w.from) ? w.from : 'bank', 'cash', w.amount, w.date, 'Prelievo', w);
  for(const w of S.atmIn || []) giro('cash', w.to && accById(w.to) ? w.to : 'bank', w.amount, w.date, 'Deposito', w);
  // ---- spese ed entrate fisse: dalla prossima data in poi (quelle già passate sono nei movimenti) ----
  const base = { tipo_importo: 'fisso', frequenza: 'mensile', rinnovo_automatico: 0, persona_id: null, gruppo: null, avviso_fine_giorni: null, sospesa: 0, testi_banca: '[]', fonte: null, prestito: null, finanziaria: null, finanziato: null,
    estinto_il: null, estinzione_id: null, rate_metodo: null, rate_numero: null, rate_prezzo: null, rate_totale: null, rate_acquisto: null, rate_saldato_il: null, rate_saldo_id: null, rate_prima_pagata: null,
    addebito_dal: null, accredito_dal: null, a_rate: 0, rate_pagate_prima: 0, rate_totali: null, marchio: null, icona: null, colore: 'viola', rate_libere: null, rate_ogni_anno: 0 };
  const ric = o => T.ricorrenti.push(Object.assign(row(), base, o));
  const done = k => (S.duePaid && S.duePaid[k]) || (S.autoAns && S.autoAns[k] === 'ok');
  const EVERY = { mensile: 1, rata: 1, bimestrale: 2, trimestrale: 3, semestrale: 6, annuale: 12 };
  for(const it of S.items){
    if(isExtra(it) || it.active === false) continue;
    const ev = EVERY[it.freq]; if(!ev){ out.saltate.push(it.name + ' (ogni settimana: in RESTO nuova non c\'è)'); continue; }
    let M = cm, d = null, v = 0;
    for(let i = 0; i < 36; i++, M = addM(M, 1)){ v = chargeIn(it, M); if(!v) continue; const x = fixDay(it, M); if(x < today || done(it.id + '|' + x)) continue; d = x; break; }
    if(!d) continue;   // già finita
    let mesi = 4095;
    if(ev > 1){ const s = ymParse(it.start).m - 1; mesi = 0; for(let m = 0; m < 12; m++) if(((m - s) % ev + ev) % ev === 0) mesi |= 1 << m; }
    const e = endOf(it), left = it.freq === 'rata' ? Math.max(1, it.months | 0) - rataPaid(it, addM(M, -1)) : 0;
    ric({ verso: 'spesa', nome: it.name, importo: trC(v), inizio: d, giorno: +d.slice(8), fine: e ? trEnd(e) : null, mesi_attivi: mesi, conto_id: accItem(it), categoria_id: catOf(it.cat),
      nota: join(it.notes, left && `Rata: ne mancano ${left} (totale ${(left * num(it.amount)).toFixed(2).replace('.', ',')} €)`, ev > 1 && `Ogni ${ev} mesi`, catNote(it.cat)), tipo_entrata: null });
    out.fisse++;
  }
  if(S.payDay && num(S.income) > 0){
    let M = cm, d = salDay(M); if(d < today || salHits(d) || done('sal|' + d)){ M = addM(M, 1); d = salDay(M); }
    ric({ verso: 'entrata', nome: payName(), importo: trC(S.income), inizio: d, giorno: +S.payDay, fine: null, mesi_attivi: 4095, conto_id: accOf(payKey()), categoria_id: null, nota: '', tipo_entrata: incType() === 'pag' ? 'regalo' : 'stipendio', accredito_dal: today });
    out.entrateFisse++;
  }
  for(const r of S.recur || []){
    if(r.type !== 'in'){ out.saltate.push((r.name || 'Giroconto fisso') + ' (giroconto fisso)'); continue; }
    const ds = recurDates(r, today, dStr(new Date(Date.now() + 400 * DAY))).filter(x => x >= today && !done(r.id + '|' + x));
    if(!ds.length) continue;
    ric({ verso: 'entrata', nome: r.name, importo: trC(r.amount), inizio: ds[0], giorno: +r.day || +ds[0].slice(8), fine: r.end ? (trOk(r.end) ? r.end : trEnd(r.end)) : null, mesi_attivi: 4095, conto_id: accOf(moneyKey(r.to)), categoria_id: null, nota: '', tipo_entrata: 'regalo', accredito_dal: today });
    out.entrateFisse++;
  }
  // ---- impostazioni ----
  const imp = (chiave, valore) => T.impostazioni.push({ chiave, valore: JSON.stringify(valore), aggiornato_il: now, eliminato_il: null });
  imp('benvenuto', 5); imp('nome', (curProf() && curProf().name) || ''); imp('tetto_fino', null);
  return { file: Object.assign({}, TR_FMT, { creata_il: now, tabelle: T }), out, saldi: T.conti.map(c => [c.nome, c.saldo_iniziale / 100]) };
}
const trEur = v => v.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
function trOpen(){
  openModal(`<h3>🚚 Trasferisci nella nuova RESTO</h3>
    <div class="sm" style="line-height:1.5;margin-top:8px">Creo un file con i dati di <b>${esc((curProf() && curProf().name) || 'questo conto')}</b> da caricare nella nuova app RESTO. Il tuo backup normale non cambia.</div>
    <div class="sm mut" style="line-height:1.5;margin-top:10px">Nella nuova app: <b>Impostazioni → Copia completa → Ripristina da una copia → Scegli il file → Sostituisci</b>. Attenzione: sostituisce i dati che ci sono già nella nuova app.</div>
    <div class="xs mut" style="line-height:1.45;margin-top:10px">Passano: saldi di oggi, spese, entrate, giroconti, spese fisse, rate, stipendio ed entrate fisse. Restano qui: foto degli scontrini, obiettivi e soldi messi da parte.</div>
    <button class="btn full" style="margin-top:16px" data-act="tr-go">⬇️ Crea il file</button>`);
}
async function trGo(){
  save();
  let r; try{ r = trBuild(); }catch(e){ toast('⚠️ Non sono riuscito a creare il file. Riprova.'); return; }
  const json = JSON.stringify(r.file), name = `resto-trasferimento-${todayStr()}.json`, o = r.out;
  const left = [o.foto && `${o.foto} foto degli scontrini`, o.obiettivi && `${o.obiettivi} obiettivi`, o.versamenti && `${o.versamenti} soldi messi da parte`, ...o.saltate].filter(Boolean);
  openModal(`<h3>✅ File pronto</h3>
    <div class="sm" style="line-height:1.6;margin-top:8px">🧾 ${o.spese} spese · 📥 ${o.entrate} entrate · 🔁 ${o.giro} giroconti<br>📅 ${o.fisse} spese fisse · 💶 ${o.entrateFisse} entrate fisse</div>
    <div class="sm" style="line-height:1.6;margin-top:8px">${r.saldi.map(([n, v]) => `${esc(n)}: <b>${trEur(v)}</b>`).join('<br>')}<br>Totale: <b>${trEur(r.saldi.reduce((s, x) => s + x[1], 0))}</b></div>
    ${o.nonConto.length ? `<div class="xs mut" style="line-height:1.45;margin-top:10px">Senza carta indicata, le ho messe sul conto principale: ${o.nonConto.map(esc).join(', ')}.</div>` : ''}
    ${left.length ? `<div class="xs mut" style="line-height:1.45;margin-top:10px">Non passano: ${left.map(esc).join(', ')}.</div>` : ''}
    <div class="xs mut" style="line-height:1.45;margin-top:10px">Dopo il ripristino controlla che i saldi nella nuova app siano questi.</div>
    <button class="btn full" style="margin-top:14px" data-act="modal-x">Ok</button>`);
  try{ const f = new File([json], name, { type:'application/json' }); if(navigator.canShare && navigator.canShare({ files:[f] })){ await navigator.share({ files:[f], title:'Trasferimento RESTO' }); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type:'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
