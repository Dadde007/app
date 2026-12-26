/* ---------- foto e screenshot nelle spese: restano solo sul telefono (IndexedDB) ---------- */
const ATT_MAX = 12, ATT_URL = {};
let attDbP = null, ATTW = null, AV = null;
function attDb(){
  if(attDbP) return attDbP;
  attDbP = new Promise((ok, ko) => {
    if(!window.indexedDB){ ko(new Error('idb')); return; }
    const r = indexedDB.open('resto_foto', 1);
    r.onupgradeneeded = () => { if(!r.result.objectStoreNames.contains('f')) r.result.createObjectStore('f', { keyPath: 'id' }); };
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); attDbP = null; }; ok(db); };
    r.onerror = () => ko(r.error); r.onblocked = () => ko(new Error('blocked'));
  }).catch(e => { attDbP = null; throw e; });
  return attDbP;
}
async function attTx(mode, fn){
  const db = await attDb();
  return new Promise((ok, ko) => {
    const tx = db.transaction('f', mode), req = fn(tx.objectStore('f'));
    tx.oncomplete = () => ok(req ? req.result : undefined);
    tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error || new Error('abort'));
  });
}
const attPut = recs => attTx('readwrite', st => { for(const r of recs) st.put(r); }).then(() => { try{ localStorage.setItem('resto_foto', '1'); }catch(e){} });
const attGet = id => attTx('readonly', st => st.get(id));
const attDelIds = ids => ids.length ? attTx('readwrite', st => { for(const id of ids) st.delete(id); }) : Promise.resolve();
const attAb = b => b.arrayBuffer ? b.arrayBuffer() : new Response(b).arrayBuffer();
function attLoadImg(file){ return new Promise((ok, ko) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => ok({ im, u }); im.onerror = () => { URL.revokeObjectURL(u); ko(new Error('img')); }; im.src = u; }); }
function attCanvas(im, max){
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = Math.min(1, max / Math.max(W, H));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return c;
}
const attBlob = (c, q) => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error('blob')), 'image/jpeg', q));
// la foto viene rimpicciolita (max 2000 px) e compressa: uno screenshot pesa circa 200-400 KB
async function attMake(file){
  const { im, u } = await attLoadImg(file);
  let c, t;
  try{
    c = attCanvas(im, 2000); t = attCanvas(im, 360);
    const b = await attBlob(c, .82), tb = await attBlob(t, .72);
    return { id: uid(), type: 'image/jpeg', buf: await attAb(b), tbuf: await attAb(tb), w: c.width, h: c.height, kb: Math.max(1, Math.round(b.size / 1024)), at: Date.now() };
  } finally { URL.revokeObjectURL(u); if(c) c.width = c.height = 0; if(t) t.width = t.height = 0; }
}
const attMeta = r => Object.assign({ id: r.id, w: r.w, h: r.h, kb: r.kb }, r.scan ? { scan: 1 } : {});
function attThumbUrl(rec){ if(!ATT_URL[rec.id]) ATT_URL[rec.id] = URL.createObjectURL(new Blob([rec.tbuf || rec.buf], { type: rec.type })); return ATT_URL[rec.id]; }
// stato della finestra aperta: per una spesa che esiste già le foto si salvano subito, per una nuova quando premi Salva
function attInit(it){ ATTW = { it: it || null, list: it && it.att ? it.att.slice() : [], pend: {} }; }
function attGrid(){
  const L = ATTW ? ATTW.list : [];
  return `<div class="att-grid">${L.map((a, i) => `<button type="button" class="att-th" data-act="att-open" data-i="${i}" aria-label="Apri la foto"><img data-att="${a.id}" alt="">${ATTW.pend[a.id] ? `<span class="att-new">${a.scan ? '🧾 scontrino' : 'nuova'}</span>` : ''}</button>`).join('')}${L.length < ATT_MAX ? `<label class="att-add" id="att-add"><span>📎</span><small>${L.length ? 'Aggiungi' : 'Aggiungi foto'}</small><input type="file" accept="image/*" multiple id="att-inp" style="display:none"></label>` : ''}</div>`;
}
function attSection(hint){
  return `<label>📎 Foto e screenshot <span class="xs">(facoltativo)</span></label><div id="att-box">${attGrid()}</div><div class="xs mut" style="margin-top:6px;line-height:1.4">${hint}</div>`;
}
async function attFill(root){
  for(const im of (root || document).querySelectorAll('img[data-att]:not(.ok)')){
    const id = im.dataset.att;
    try{
      let u = ATT_URL[id];
      if(!u){ const rec = (ATTW && ATTW.pend[id]) || await attGet(id); if(!rec){ const b = im.closest('.att-th'); if(b) b.classList.add('miss'); continue; } u = attThumbUrl(rec); }
      im.onload = () => im.classList.add('ok'); im.src = u;
    }catch(e){ const b = im.closest('.att-th'); if(b) b.classList.add('miss'); }
  }
}
function attBind(){
  const inp = $('#att-inp');
  if(inp) inp.addEventListener('change', () => { const fs = [...inp.files]; inp.value = ''; if(fs.length) attAdd(fs); });
  attFill($('#att-box'));
}
function attRefresh(){ const b = $('#att-box'); if(!b) return; b.innerHTML = attGrid(); attBind(); }
async function attAdd(files, opt){
  if(!ATTW) return; opt = opt || {};
  const W = ATTW, room = ATT_MAX - W.list.length;
  if(room <= 0){ toast(`Al massimo ${ATT_MAX} foto per spesa`); return; }
  if(files.length > room) toast(`Ne aggiungo ${room}: al massimo ${ATT_MAX} foto per spesa`);
  const btn = $('#att-add'); if(btn){ btn.classList.add('busy'); btn.querySelector('small').textContent = 'Un attimo…'; }
  const recs = [];
  for(const f of files.slice(0, room)){
    if(f.type && !/^image\//.test(f.type)) continue;
    try{ const r = await attMake(f); if(opt.scan) r.scan = 1; recs.push(r); }catch(e){}
  }
  if(ATTW !== W) return;   // nel frattempo la finestra è stata chiusa
  if(!recs.length){ attRefresh(); if(!opt.silent) toast('⚠️ Non riesco ad aprire questa immagine'); return; }
  try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}
  if(W.it){
    try{ await attPut(recs); }catch(e){ attRefresh(); toast('⚠️ Non sono riuscito a salvare la foto: forse il telefono è pieno', 3200); return; }
    W.it.att = (W.it.att || []).concat(recs.map(attMeta)); W.list = W.it.att.slice(); save();
    recs.forEach(attThumbUrl); render();
  } else {
    recs.forEach(r => { W.pend[r.id] = r; attThumbUrl(r); }); W.list = W.list.concat(recs.map(attMeta));
  }
  attRefresh();
  if(!opt.silent) toast(recs.length === 1 ? (W.it ? '📎 Foto salvata nella spesa' : '📎 Foto pronta: si salva quando premi Salva') : `📎 ${recs.length} foto ${W.it ? 'salvate nella spesa' : 'pronte: si salvano quando premi Salva'}`, 2000);
}
// spesa nuova: salvo le foto insieme alla spesa
async function attCommit(it){
  const W = ATTW; ATTW = null;
  if(!W || !it || W.it) return;
  const keep = W.list.filter(a => W.pend[a.id]); if(!keep.length) return;
  it.att = keep; save();
  try{ await attPut(keep.map(a => W.pend[a.id])); }
  catch(e){ delete it.att; save(); render(); toast('⚠️ La spesa è salvata, ma le foto no: forse il telefono è pieno', 3500); }
}
/* --- foto a schermo intero --- */
function closeAV(){ const el = $('#attv'); if(el) el.remove(); if(AV && AV.url) URL.revokeObjectURL(AV.url); AV = null; }
function attOpen(i){
  if(!ATTW || !ATTW.list[i]) return;
  closeAV();
  AV = { i, sc: 1, bw: 0, bh: 0, url: '', lt: 0, arm: 0, rec: null };
  const el = document.createElement('div'); el.id = 'attv'; document.body.appendChild(el);
  attShow();
}
function attStep(d){ if(!AV || !ATTW || ATTW.list.length < 2) return; AV.i = (AV.i + d + ATTW.list.length) % ATTW.list.length; attShow(); }
async function attShow(){
  const el = $('#attv'); if(!el || !AV || !ATTW) return;
  const L = ATTW.list, a = L[AV.i]; if(!a){ closeAV(); return; }
  if(AV.url){ URL.revokeObjectURL(AV.url); AV.url = ''; }
  Object.assign(AV, { sc: 1, bw: 0, bh: 0, arm: 0, rec: null }); el.classList.remove('zoom');
  el.innerHTML = `<div class="av-top"><div><b>${a.scan ? '🧾 Scontrino' : '📎 Foto'}${L.length > 1 ? ` <span style="opacity:.6;font-weight:600">· ${AV.i + 1} di ${L.length}</span>` : ''}</b><div class="xs" style="opacity:.55;margin-top:2px">Due dita o doppio tocco per ingrandire</div></div><button class="xbtn sm" data-act="att-close" aria-label="Chiudi">✕</button></div>
    <div class="av-img" id="av-box"><div class="av-load">Apro la foto…</div></div>
    ${L.length > 1 ? `<button class="av-nav l" data-act="att-prev" aria-label="Foto prima">‹</button><button class="av-nav r" data-act="att-next" aria-label="Foto dopo">›</button>` : ''}
    <div class="av-bar"><button class="btn" data-act="att-ocr">🔤 Copia testo</button><button class="btn" data-act="att-share">📤 Salva / invia</button><button class="btn danger" data-act="att-del" id="av-del">🗑️ Elimina</button></div>`;
  let rec = ATTW.pend[a.id]; if(!rec){ try{ rec = await attGet(a.id); }catch(e){} }
  if(!AV || $('#attv') !== el || !ATTW || ATTW.list[AV.i] !== a) return;
  const box = $('#av-box');
  if(!rec){ box.innerHTML = '<div class="av-load">⚠️ Questa foto non c\'è più su questo telefono</div>'; return; }
  AV.rec = rec; AV.url = URL.createObjectURL(new Blob([rec.buf], { type: rec.type }));
  box.innerHTML = '<img id="av-im" alt="">';
  const im = $('#av-im'); im.onload = () => { if(AV){ AV.bw = im.clientWidth; AV.bh = im.clientHeight; } }; im.src = AV.url;
  attTouch(box);
}
function avZoom(sc, cx, cy){
  const box = $('#av-box'), im = $('#av-im'); if(!AV || !box || !im || !AV.bw) return;
  sc = Math.max(1, Math.min(5, sc));
  const ir = im.getBoundingClientRect(), br = box.getBoundingClientRect();
  const rx = ir.width ? (cx - ir.left) / ir.width : .5, ry = ir.height ? (cy - ir.top) / ir.height : .5;
  AV.sc = sc; const z = sc > 1.01;
  $('#attv').classList.toggle('zoom', z);
  if(z){ im.style.width = AV.bw * sc + 'px'; im.style.height = AV.bh * sc + 'px'; box.scrollLeft = rx * AV.bw * sc - (cx - br.left); box.scrollTop = ry * AV.bh * sc - (cy - br.top); }
  else { im.style.width = im.style.height = ''; AV.sc = 1; }
}
function attTouch(box){
  let sx = 0, sy = 0, one = false;
  box.addEventListener('touchstart', e => {
    if(!AV) return;
    if(e.touches.length === 2){ const [a, b] = e.touches; AV.pd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); AV.ps = AV.sc; one = false; e.preventDefault(); }
    else if(e.touches.length === 1){ sx = e.touches[0].clientX; sy = e.touches[0].clientY; one = AV.sc <= 1.01; }
  }, { passive: false });
  box.addEventListener('touchmove', e => {
    if(AV && e.touches.length === 2 && AV.pd){ const [a, b] = e.touches; avZoom(AV.ps * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / AV.pd, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); e.preventDefault(); }
  }, { passive: false });
  box.addEventListener('touchend', e => {
    if(!AV) return;
    if(e.touches.length < 2) AV.pd = 0;
    if(one && !e.touches.length && e.changedTouches.length){
      one = false; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if(Math.abs(dx) > 60 && Math.abs(dy) < 60) attStep(dx < 0 ? 1 : -1);
    }
  });
  box.addEventListener('click', e => {
    if(!AV || !e.target.closest('#av-im')) return;
    const n = Date.now();
    if(n - AV.lt < 320){ AV.lt = 0; avZoom(AV.sc > 1.01 ? 1 : 2.5, e.clientX, e.clientY); } else AV.lt = n;
  });
}
// legge il testo della foto (es. il numero di tracking) per copiarlo: la foto non esce dal telefono
async function attOcr(){
  if(!AV || !AV.rec) return;
  const el = $('#attv'); const old = el.querySelector('.av-txt'); if(old) old.remove();
  const head = '<div class="row between"><b>🔤 Testo della foto</b><button class="xbtn sm" data-act="att-ocr-x" aria-label="Chiudi">✕</button></div>';
  el.insertAdjacentHTML('beforeend', `<div class="av-txt">${head}<div class="xs mut" id="av-ocr-i" style="margin-top:8px">🔍 Leggo il testo… La foto non esce dal telefono.</div><div class="bar" style="margin-top:10px;height:6px"><i id="av-ocr-b" style="width:5%;transition:width .3s"></i></div></div>`);
  const rec = AV.rec;
  try{
    const { im, u } = await attLoadImg(new Blob([rec.buf], { type: rec.type }));
    const c = attCanvas(im, 2400); URL.revokeObjectURL(u);
    const txt = (await ocrCanvases([binarize(c)], $('#av-ocr-i'), p => { const b = $('#av-ocr-b'); if(b) b.style.width = Math.max(5, Math.round(p * 100)) + '%'; })).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    const box = el.querySelector('.av-txt'); if(!box || !AV || AV.rec !== rec) return;
    box.innerHTML = head + (txt ? `<div class="xs mut" style="margin-top:6px;line-height:1.4">Tieni premuto per selezionare solo una parte (es. il numero di tracking), oppure copia tutto.</div><textarea id="av-ocr-t" readonly>${esc(txt)}</textarea><button class="btn pri full sm" style="margin-top:10px" data-act="att-copy">📋 Copia tutto</button>`
      : '<div class="sm mut" style="margin-top:10px">Non ho trovato scritte in questa foto.</div>');
  }catch(e){ const i = $('#av-ocr-i'); if(i) i.textContent = '⚠️ Non riesco a leggerlo (la prima volta serve internet).'; }
}
async function attCopy(){
  const t = $('#av-ocr-t'); if(!t) return;
  try{ await navigator.clipboard.writeText(t.value); }
  catch(e){ t.removeAttribute('readonly'); t.select(); try{ document.execCommand('copy'); }catch(e2){} t.setAttribute('readonly', ''); }
  toast('📋 Testo copiato', 1500);
}
async function attShare(){
  if(!AV || !AV.rec) return;
  const nm = (String((ATTW && ATTW.it && ATTW.it.name) || ($('#f-name') || $('#q-name') || {}).value || 'resto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 30)) || 'resto';
  const f = new File([AV.rec.buf], `${nm}-${AV.i + 1}.jpg`, { type: AV.rec.type });
  try{ if(navigator.canShare && navigator.canShare({ files: [f] })){ await navigator.share({ files: [f] }); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = AV.url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
}
// la foto scattata con lo scanner: l'iPhone non la mette in galleria da solo (le app web non possono farlo), con «Salva immagine» la salvi tu
async function scanPhotoSave(){
  const f0 = window.__scanPhoto; if(!f0) return;
  const ext = /png/.test(f0.type) ? 'png' : /heic|heif/.test(f0.type) ? 'heic' : 'jpg';
  const f = new File([f0], `scontrino-${todayStr()}.${ext}`, { type: f0.type || 'image/jpeg' });
  try{ if(navigator.canShare && navigator.canShare({ files: [f] })){ await navigator.share({ files: [f] }); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
const scanPhotoBtn = () => window.__scanPhoto ? '<button class="btn sm full" style="margin-top:8px" data-act="scan-photo">📥 Salva la foto nella galleria</button><div class="xs mut" style="margin-top:4px;line-height:1.4">Poi scegli «Salva immagine». La foto resta comunque anche qui, nella spesa (📎).</div>' : '';
function attDelete(){
  if(!AV || !ATTW) return;
  const btn = $('#av-del');
  if(!AV.arm){
    const t0 = AV.arm = Date.now();
    if(btn){ btn.textContent = 'Tocca ancora per eliminare'; btn.classList.add('armed'); }
    setTimeout(() => { if(AV && AV.arm === t0){ AV.arm = 0; if(btn){ btn.textContent = '🗑️ Elimina'; btn.classList.remove('armed'); } } }, 2800);
    return;
  }
  const W = ATTW, a = W.list[AV.i]; if(!a) return;
  W.list.splice(AV.i, 1);
  if(W.pend[a.id]) delete W.pend[a.id];
  else if(W.it){
    W.it.att = W.list.slice(); if(!W.it.att.length) delete W.it.att; save();
    if(!S.items.some(x => (x.att || []).some(y => y.id === a.id))) attDelIds([a.id]).catch(() => {});
    render();
  }
  if(ATT_URL[a.id]){ URL.revokeObjectURL(ATT_URL[a.id]); delete ATT_URL[a.id]; }
  attRefresh(); toast('🗑️ Foto eliminata', 1500);
  if(!W.list.length){ closeAV(); return; }
  AV.i = Math.min(AV.i, W.list.length - 1); attShow();
}
function attAction(act, D, t){
  switch(act){
    case 'att-open': attOpen(+D.i); return true;
    case 'att-close': closeAV(); return true;
    case 'att-prev': attStep(-1); return true;
    case 'att-next': attStep(1); return true;
    case 'att-ocr': attOcr(); return true;
    case 'att-ocr-x': { const p = document.querySelector('#attv .av-txt'); if(p) p.remove(); return true; }
    case 'att-copy': attCopy(); return true;
    case 'att-share': attShare(); return true;
    case 'att-del': attDelete(); return true;
    case 'scan-photo': scanPhotoSave(); return true;
  }
  return false;
}
/* --- backup: le foto vanno anche nel file di backup --- */
function attB64(buf){ const u = new Uint8Array(buf); let s = ''; for(let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function attUnB64(s){ const b = atob(s), u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
async function attExport(){
  if(!localStorage.getItem('resto_foto')) return null;
  const recs = await attTx('readonly', st => st.getAll()), out = {};
  for(const r of recs || []) out[r.id] = { type: r.type, w: r.w, h: r.h, kb: r.kb, at: r.at, d: attB64(r.buf), t: r.tbuf ? attB64(r.tbuf) : '' };
  return Object.keys(out).length ? out : null;
}
async function attImport(files){
  if(!files || typeof files !== 'object') return { n: 0, fail: 0 };
  const list = Object.entries(files).filter(([, f]) => f && f.d); let ok = 0;
  try{
    const recs = list.map(([id, f]) => ({ id, type: f.type || 'image/jpeg', w: f.w, h: f.h, kb: f.kb, at: f.at, buf: attUnB64(f.d), tbuf: f.t ? attUnB64(f.t) : null }));
    for(let i = 0; i < recs.length; i += 10){ await attPut(recs.slice(i, i + 10)); ok += recs.slice(i, i + 10).length; }
  }catch(e){}
  return { n: list.length, fail: list.length - ok };
}
// pulizia: tolgo le foto che non appartengono più a nessuna spesa (spese eliminate, conti eliminati…)
setTimeout(async () => {
  if(DATA_BROKEN || !localStorage.getItem('resto_foto') || (ATTW && Object.keys(ATTW.pend).length)) return;
  try{
    const used = new Set(), add = it => { for(const a of (it && it.att) || []) used.add(a.id); };
    for(const p of PROF.list){ const raw = localStorage.getItem(keyOf(p.id)); if(!raw) continue; const dd = JSON.parse(raw); (dd.items || []).forEach(add); }
    S.items.forEach(add); if(LAST_DEL && LAST_DEL.it) add(LAST_DEL.it);
    const keys = await attTx('readonly', st => st.getAllKeys());
    const gone = (keys || []).filter(k => !used.has(k)); if(gone.length) await attDelIds(gone);
  }catch(e){}
}, 9000);
/* ---------- più conti, carta predefinita, "togli dal conto" e avvisi saldo ---------- */
function accList(){ return S.accounts || []; }
function accById(id){ return id ? accList().find(a => a.id === id) || null : null; }
function defCardId(){ const c = S.defCard && S.cards.find(x => x.id === S.defCard); return c ? c.id : (S.cards[0] ? S.cards[0].id : ''); }
// da quale "salvadanaio" escono i soldi di una spesa: 'bank' (conto principale), 'cash', l'id di un altro conto, '' = da nessuna parte
function accKeyOf(it){
  if(!it || it.noAcc || (it.active === false && isExtra(it))) return '';  // spesa singola disattivata: non tocca il saldo
  if(it.cardId === '__cash' && S.cash) return 'cash';
  const c = it.cardId && S.cards.find(x => x.id === it.cardId);
  return c && c.acc && accById(c.acc) ? c.acc : 'bank';
}
function xTo(x){ if(x.to === 'cash') return S.cash ? 'cash' : 'bank'; if(x.to) return accById(x.to) ? x.to : ''; return 'bank'; }
function accInfo(a){
  const from = a.date, to = todayStr(), mv = [];
  const inRange = (d, x) => (d > from && d <= to) || !!(x && d === from && from <= to && a.at && createdAt(x) > a.at);
  for(let M = addM(from.slice(0,7), -1); ymIdx(M) <= ymIdx(to.slice(0,7)); M = addM(M, 1)){   // anche il mese prima: una spesa pagata in ritardo scende il giorno della spunta
    for(const it of S.items){
      if(accKeyOf(it) !== a.id) continue;
      if(isExtra(it)){ const d = payD(it); if(String(d).slice(0,7) === M && inRange(d, it)) mv.push({ d, name: mvName(it), v: -num(it.amount), acc: a.id }); continue; }
      const c = chargeIn(it, M); if(!c) continue;
      const d = fixDay(it, M), bd = fixHits(it, d) && fixBookD(it, d, from, to, a.at, inRange); if(bd) mv.push({ d: bd, name: it.name, v: -c, acc: a.id });
    }
  }
  for(const w of S.withdrawals || []) if(w.from === a.id && inRange(w.date, w)) mv.push({ d: w.date, name: '🏧 Prelievo (in contanti)', v: -num(w.amount), acc: a.id });
  for(const w of S.atmIn || []) if(w.to === a.id && inRange(w.date, w)) mv.push({ d: w.date, name: '🏧 Deposito (dai contanti)', v: num(w.amount), acc: a.id });
  for(const x of S.extraIncome || []) if(xTo(x) === a.id && inRange(x.date, x)) mv.push({ d: x.date, name: '🎁 ' + (x.note || 'Soldi in più'), v: num(x.amount), acc: a.id });
  mv.push(...recurMv(a.id, from, inRange), ...salMv(a.id, from, inRange));
  mv.sort((p, q) => q.d.localeCompare(p.d));
  return { a, mv, est: num(a.amount) + mv.reduce((s, m) => s + m.v, 0) };
}
function accInfos(){ return accList().map(accInfo); }
function moneyTracked(){ return !!(S.balance || S.cash || accList().length); }
function accName(k){ if(k === 'bank') return noSal() ? '🏦 Conto / carta' : '🏦 In banca'; if(k === 'cash') return '💵 Contanti'; const a = accById(k); return a ? (a.emoji || '🏦') + ' ' + esc(a.name) : '🏦 Conto'; }
function accFrom(k){ if(k === 'cash') return 'dai contanti'; const a = accById(k); return a ? 'da ' + esc(a.name) : 'dalla banca'; }
function accTag(k){ const a = accById(k); return a ? `<span class="cashtag acctag">${a.emoji || '🏦'} ${esc(a.name)}</span>` : ''; }
function accCardsLine(k){
  const L = S.cards.filter(c => k === 'bank' ? !(c.acc && accById(c.acc)) : c.acc === k);
  return L.length ? `<span class="ps acc-cards">💳 ${L.map(c => esc(c.name) + (defCardId() === c.id ? ' ⭐' : '')).join(', ')}</span>` : '';
}
// le carte che usano il conto principale ("In banca"): di solito la carta predefinita
function bankCards(){ const L = S.cards.filter(c => !(c.acc && accById(c.acc))), d = L.find(c => c.id === defCardId()) || null; return { L, d, o: L.filter(c => c !== d) }; }
function bankCardsLine(){
  const { L, d, o } = bankCards(); if(!L.length) return '';
  return `<span class="ps acc-cards">${d ? `⭐ <b>${esc(d.name)}</b> · carta predefinita` : ''}${d && o.length ? '<br>' : ''}${o.length ? '💳 ' + o.map(c => esc(c.name)).join(', ') : ''}</span>`;
}
function bankNote(){
  const { L, d, o } = bankCards(); if(!L.length) return '';
  const nm = a => a.map(c => `<b>${esc(c.name)}</b>`).join(', ');
  const t = d ? `È il conto della tua carta predefinita ⭐ ${nm([d])}: qui scendono le sue spese${o.length ? ' e quelle di ' + nm(o) : ''}.${S.cards.length > 1 ? ' Per cambiare carta predefinita vai in <b>Carte</b> e tocca «☆ Rendi predefinita».' : ''}`
    : `Qui scendono le spese di ${nm(o)}, le carte che non hai collegato a un altro conto.`;
  return `<div class="xs" style="margin-top:10px;padding:10px 12px;border-radius:12px;background:var(--card2);border:1px solid var(--line);line-height:1.45">🏦 ${t}</div>`;
}
/* ---------- riquadri del Conto: tieni premuto e trascina per spostarli ---------- */
function potSort(list){
  const O = S.potOrder || [], ix = k => { const i = O.indexOf(k); return i < 0 ? 1000 + list.findIndex(p => p[0] === k) : i; };
  return list.slice().sort((a, b) => ix(a[0]) - ix(b[0]));
}
let POT = null, POT_NOCLICK = 0;
function potFlip(box, change){
  const kids = [...box.children].filter(k => k.classList.contains('pot') && !k.classList.contains('lift'));
  const before = new Map(kids.map(k => [k, k.getBoundingClientRect()]));
  change();
  kids.forEach(k => { k.style.transition = 'none'; k.style.transform = ''; });
  kids.forEach(k => {
    const a = before.get(k), b = k.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if(Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    k.style.transform = `translate(${dx}px,${dy}px)`; k.getBoundingClientRect();
    k.style.transition = 'transform .22s cubic-bezier(.2,.8,.2,1)'; k.style.transform = '';
  });
}
function potPos(){
  const st = POT; if(!st) return;
  const el = st.el, br = st.box.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
  let tx = st.x - (br.left + el.offsetLeft + st.gx * w), ty = st.y - (br.top + el.offsetTop + st.gy * h);
  tx = Math.max(-el.offsetLeft - 12, Math.min(br.width - el.offsetLeft - w + 12, tx));
  ty = Math.max(-el.offsetTop - 12, Math.min(br.height - el.offsetTop - h + 12, ty));
  el.style.setProperty('--px', tx + 'px'); el.style.setProperty('--py', ty + 'px');
}
function potLift(st){
  if(POT !== st || !st.el.isConnected || document.querySelector('.modal-bg,#tour,#splash')){ POT = null; return; }
  const r = st.el.getBoundingClientRect();
  st.on = true; st.gx = (st.x - r.left) / r.width; st.gy = (st.y - r.top) / r.height; st.cool = 0;
  POT_NOCLICK = Date.now() + 600000;
  st.el.style.transition = 'none'; st.box.classList.add('moving'); st.el.classList.add('lift');
  try{ navigator.vibrate && navigator.vibrate(12); }catch(e){}
  potPos();
}
function potMove(){
  const st = POT, box = st.box, el = st.el;
  if(Date.now() > st.cool){
    for(const p of box.children){
      if(p === el || !p.classList.contains('pot')) continue;
      const r = p.getBoundingClientRect(), mx = r.width * .18, my = r.height * .18;
      if(st.x > r.left + mx && st.x < r.right - mx && st.y > r.top + my && st.y < r.bottom - my){
        const kids = [...box.children], i = kids.indexOf(el), j = kids.indexOf(p);
        potFlip(box, () => box.insertBefore(el, i < j ? p.nextSibling : p));
        st.cool = Date.now() + 260;
        try{ navigator.vibrate && navigator.vibrate(6); }catch(e){}
        break;
      }
    }
  }
  potPos();
}
function potDrop(){
  const st = POT; POT = null; if(!st) return;
  const el = st.el, box = st.box;
  el.style.transition = ''; el.classList.add('drop');
  setTimeout(() => { el.classList.remove('lift', 'drop'); el.style.removeProperty('--px'); el.style.removeProperty('--py'); box.classList.remove('moving'); [...box.children].forEach(k => { k.style.transition = ''; k.style.transform = ''; }); }, 220);
  S.potOrder = [...box.children].map(p => p.dataset.pot).filter(Boolean); save();
  if(!UI.potsMoved){ UI.potsMoved = 1; saveUI(); const h = document.querySelector('#app .pots-hint'); if(h) h.remove(); }
  POT_NOCLICK = Date.now() + 450;
}
document.addEventListener('pointerdown', e => {
  const p = e.target.closest && e.target.closest('#t-pots > .pot');
  if(!p || POT || (e.pointerType === 'mouse' && e.button !== 0) || document.querySelector('.modal-bg,#tour,#splash')) return;
  const st = { el: p, box: p.parentElement, pid: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, on: false };
  st.t = setTimeout(() => potLift(st), 420);
  POT = st;
}, true);
document.addEventListener('pointermove', e => {
  const st = POT; if(!st || e.pointerId !== st.pid) return;
  st.x = e.clientX; st.y = e.clientY;
  if(!st.on){ if(Math.hypot(st.x - st.x0, st.y - st.y0) > 9){ clearTimeout(st.t); POT = null; } return; }
  e.preventDefault(); potMove();
}, true);
const potEnd = e => { const st = POT; if(!st || e.pointerId !== st.pid) return; clearTimeout(st.t); if(st.on) potDrop(); else POT = null; };
document.addEventListener('pointerup', potEnd, true);
document.addEventListener('pointercancel', potEnd, true);
// mentre trascini: niente scroll, niente cambio scheda, niente tocco sul tasto sotto il dito
document.addEventListener('touchmove', e => { if(POT && POT.on){ e.preventDefault(); e.stopPropagation(); } }, { passive: false, capture: true });
window.addEventListener('click', e => { if(Date.now() < POT_NOCLICK){ e.preventDefault(); e.stopPropagation(); POT_NOCLICK = 0; } }, true);
window.addEventListener('contextmenu', e => { if(e.target.closest && e.target.closest('#t-pots')) e.preventDefault(); }, true);
function accPot(x){
  const a = x.a, f = s => String(s).split('-').reverse().join('/');
  return `<div class="pot accp" id="t-acc-${a.id}" data-pot="${a.id}">
        <span class="pt">${a.emoji || '🏦'} ${esc(a.name)}</span>
        <b class="pa" style="${x.est < 0 ? 'color:var(--red)' : ''}">${eur(x.est)}</b>
        <span class="ps">aggiornato il ${f(a.date)}: ${eur(num(a.amount))}</span>
        ${accCardsLine(a.id)}
        <button class="btn sm full" data-act="acc-edit" data-id="${a.id}">🔄 Aggiorna</button>
      </div>`;
}
function accForm(id){
  const a = id ? accById(id) : null, x = a ? accInfo(a) : null;
  const EM = ['🏦', '💳', '🟣', '🟠', '🔵', '🟢', '🐷', '📱'];
  const em = a ? a.emoji || '🏦' : EM[(accList().length + 1) % EM.length];
  openModal(`<h3 style="font-size:20px">${a ? (a.emoji || '🏦') + ' ' + esc(a.name) : '🏦 Nuovo conto'}</h3>
    <div class="sm mut" style="margin-top:4px;line-height:1.45">${a ? 'Aggiorna i soldi che ci sono adesso, oppure cambia nome e carte.' : 'Hai più conti o carte con soldi separati (es. Revolut, PostePay, un secondo conto)? Ognuno ha il suo saldo: le spese pagate con le sue carte scendono da lì.'}</div>
    <label>Nome</label><input id="ac-name" value="${a ? esc(a.name) : ''}" placeholder="Es. Revolut, PostePay, Conto 2" maxlength="24" autocomplete="off">
    <label>Icona</label><div class="emo" id="ac-emo">${EM.map(e => `<button type="button" data-emo="${e}" class="${e === em ? 'on' : ''}">${e}</button>`).join('')}</div>
    <div class="inline"><div><label>Soldi adesso (€)</label><input id="ac-amt" inputmode="decimal" value="${x ? esc(String(Math.round(x.est * 100) / 100).replace('.', ',')) : ''}" placeholder="Es. 300"></div><div><label>Data</label><input id="ac-date" type="date" value="${todayStr()}"></div></div>
    <div class="xs mut" style="margin-top:4px">Guarda l'app di questo conto e scrivi quanto c'è.</div>
    <label>Quali carte prendono i soldi da qui?</label>
    <div class="sp-chips" id="ac-cards">${S.cards.map(c => { const on = a ? c.acc === a.id : false, other = !on && c.acc && accById(c.acc); return `<button type="button" class="chip ${on ? 'on' : ''}" data-act="ac-card" data-id="${c.id}">💳 ${esc(c.name)}${other ? ` <span class="xs" style="opacity:.6">(ora ${esc(accById(c.acc).name)})</span>` : ''}</button>`; }).join('')}<button type="button" class="chip" data-act="ac-card" data-id="__new">＋ Nuova carta</button></div>
    <div class="xs mut" style="margin-top:6px;line-height:1.4">Le carte che non scegli restano su 🏦 In banca. «＋ Nuova carta» ne crea una con lo stesso nome del conto.</div>
    <button class="btn pri full" style="margin-top:16px" data-act="acc-save" data-id="${a ? a.id : ''}">Salva</button>
    ${a ? `<button class="btn ghost danger sm full" style="margin-top:8px" data-act="acc-del" data-id="${a.id}">🗑️ Elimina conto</button>` : ''}`);
  if(!a) { const n = $('#ac-name'); if(n) n.focus(); }
}
function cardAccFields(c, id){
  const A = accList(); let h = '';
  if(A.length) h += `<label>I soldi escono da</label><select id="f-cacc"><option value="">🏦 In banca (conto principale)</option>${A.map(a => `<option value="${a.id}" ${c.acc === a.id ? 'selected' : ''}>${a.emoji || '🏦'} ${esc(a.name)}</option>`).join('')}</select>`;
  const isDef = id ? defCardId() === id : !S.cards.length;
  h += `<label class="row between" style="color:var(--txt);margin-top:14px;gap:12px"><span>⭐ Carta predefinita<small class="xs mut" style="display:block;font-weight:400;margin-top:2px;line-height:1.35">La uso quando non riconosco la carta di uno scontrino o di Apple Pay. I suoi soldi sono quelli «${accName('bank')}» nella scheda Conto${A.length ? ', se sopra non scegli un altro conto' : ''}.</small></span><input type="checkbox" id="f-cdef" ${isDef ? 'checked' : ''} style="width:24px;height:24px;-webkit-appearance:checkbox;appearance:auto;flex-shrink:0"></label>`;
  return h;
}
function cardAccSave(c){
  const s = $('#f-cacc'); if(s){ if(s.value && accById(s.value)) c.acc = s.value; else delete c.acc; }
  const d = $('#f-cdef'); if(d){ if(d.checked) S.defCard = c.id; else if(S.defCard === c.id) S.defCard = ''; }
}
function cardAccLabel(c){ return c.acc && accById(c.acc) ? accName(c.acc) : accName('bank'); }
// carta da proporre nella spesa veloce: se lo scontrino non dice quale carta, la predefinita
function qCardPick(pre){
  if(pre.cardId === undefined) return defCardId();
  if(pre.scanned && (!pre.cardId || pre.cardId === '__pos') && S.cards.length){ pre.defUsed = 1; return defCardId(); }
  return pre.cardId;
}
/* --- interruttore "Togli dal conto" --- */
function accToggle(it){
  if(!moneyTracked()) return '';
  const on = !(it && it.noAcc);
  setTimeout(accTogRefresh, 0);
  return `<div class="acct" id="acct-row">
      <button type="button" class="acct-main" data-act="acc-tog"><span class="ie">🏦</span><span class="acct-t"><b>Togli dal conto</b><small id="acct-sub">${on ? 'I soldi scendono dal conto' : 'Resta nelle statistiche, ma i soldi del conto non cambiano'}</small></span><span class="sw ${on ? 'on' : ''}" id="acct-sw"><i></i></span></button>
      <button type="button" class="acct-q" data-act="acc-help" aria-label="Cosa vuol dire?">?</button>
    </div>
    <div class="acct-help" id="acct-help" hidden>
      <div><b>🟢 Acceso</b> (normale): la spesa fa scendere i soldi del conto o dei contanti con cui hai pagato. È quello che vuoi per le spese di oggi.</div>
      <div style="margin-top:8px"><b>⚪ Spento</b>: la spesa resta nelle statistiche (quanto spendi al mese, categorie, Spiccio), ma i soldi in <b>Conto</b> non cambiano. Usalo per le cose comprate tempo fa, già uscite dal conto: per esempio il PC preso un mese fa, quando il saldo che hai scritto è già quello di oggi.</div>
      <div style="margin-top:8px">💡 Se la data della spesa è <b>prima</b> dell'ultimo aggiornamento del saldo, la considero già compresa e non la tolgo comunque.</div>
    </div>${pdtBox(it)}`;
}
/* --- "Addebito più avanti": compri oggi, la banca scala i soldi un altro giorno (es. carta di credito) --- */
// il giorno in cui la spesa scende davvero dal conto (it.payDate se è dopo la data della spesa)
const payD = it => { const d = it.date || (it.start + '-' + pad(it.day || 1)); if(it.paidOn) return it.paidOn > d ? it.paidOn : d; return it.payDate && it.payDate > d ? it.payDate : d; };
// «Pago più avanti» in contanti: i contanti non escono da soli, ma solo quando tocchi ✓ in «In arrivo» (it.paidOn = il giorno in cui l'hai pagata)
const waitPay = it => !!(it && isExtra(it) && it.active !== false && !it.noAcc && !it.paidOn && it.payDate && it.payDate > (it.date || '') && accKeyOf(it) === 'cash');
const mvName = it => it.payDate && it.payDate > (it.date || '') ? `${it.name} · spesa del ${dMon(it.date)}` : it.name;
function pdtNext(d){ const t = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : todayStr(), M = addM(t.slice(0, 7), 1), last = new Date(+M.slice(0, 4), +M.slice(5, 7), 0).getDate(); return `${M}-${pad(Math.min(+t.slice(8), last))}`; }
function pdtBox(it){
  const on = !!(it && it.payDate && it.payDate > (it.date || ''));
  return `<div class="acct" id="pdt-row">
      <button type="button" class="acct-main" data-act="pdt-tog"><span class="ie">🗓️</span><span class="acct-t"><b id="pdt-t">Addebito più avanti</b><small id="pdt-sub">La banca la scala un altro giorno (es. carta di credito)</small></span><span class="sw ${on ? 'on' : ''}" id="pdt-sw"><i></i></span></button>
    </div>
    <div id="pdt-box" ${on ? '' : 'hidden'} style="margin-top:8px"><label style="margin-top:0" id="pdt-lbl">Giorno in cui la banca scala i soldi</label><input id="pdt-date" type="date" value="${esc(on ? it.payDate : '')}">
      <div class="xs mut" id="pdt-info" style="margin-top:4px;line-height:1.4">La spesa resta nel giorno in cui l'hai fatta (statistiche, mese, Spiccio). Dal conto la tolgo solo quel giorno, e fino ad allora la vedi in «In arrivo».</div></div>`;
}
const pdtOn = () => { const s = $('#pdt-sw'), r = $('#pdt-row'); return !!(s && s.classList.contains('on') && r && !r.hidden); };
// da salvare nella spesa: il giorno dell'addebito, solo se è dopo la data della spesa
function pdtRead(date){ if(!pdtOn() || accTogOff()) return undefined; const v = ($('#pdt-date') || {}).value || ''; return /^\d{4}-\d{2}-\d{2}$/.test(v) && v > (date || todayStr()) ? v : undefined; }
function accTogOff(){ const s = $('#acct-sw'); return !!(s && !s.classList.contains('on')); }
function accTogRefresh(){
  const sw = $('#acct-sw'), sub = $('#acct-sub'); if(!sw || !sub) return;
  const cs = $('#q-card') || $('#fu-card') || $('#f-card'), am = $('#q-amount') || $('#fu-amt') || $('#f-amount'), dt = $('#q-date') || $('#fu-date') || $('#f-date'), fq = $('#f-freq');
  const k = accKeyOf({ cardId: cs ? cs.value : '' }), v = num(am ? am.value : 0), d0 = dt ? dt.value : '', one = !fq || fq.value === 'una';
  // «Addebito più avanti» (con la carta) o «Pago più avanti» (in contanti): solo per le spese singole tolte dal conto
  const pr = $('#pdt-row'), pb = $('#pdt-box'), ps = $('#pdt-sub'), pin = $('#pdt-date'), kc = k === 'cash';
  if(pr){ pr.hidden = !(one && sw.classList.contains('on')); if(pb) pb.hidden = pr.hidden || !pdtOn(); }
  { const T = $('#pdt-t'), L = $('#pdt-lbl'), I = $('#pdt-info');
    if(T) T.textContent = kc ? 'Pago più avanti' : 'Addebito più avanti';
    if(L) L.textContent = kc ? 'Giorno in cui pensi di pagarla' : 'Giorno in cui la banca scala i soldi';
    if(I) I.textContent = kc ? 'La spesa resta nel giorno in cui l\'hai fatta (statistiche, mese, Spiccio). I contanti non escono da soli: la trovi in «In arrivo» e quando la paghi tocchi ✓, anche prima di quel giorno. Lì puoi cambiare quanto hai pagato, aggiungere quello che hai vinto o dire che non la paghi.' : 'La spesa resta nel giorno in cui l\'hai fatta (statistiche, mese, Spiccio). Dal conto la tolgo solo quel giorno, e fino ad allora la vedi in «In arrivo».'; }
  const late = pdtOn() && pin && pin.value && pin.value > (d0 || todayStr()), d = late ? pin.value : d0;
  if(ps) ps.innerHTML = late ? `${kc ? 'Da pagare il' : 'La banca scala i soldi il'} <b>${dMon(pin.value)} ${pin.value.slice(0, 4)}</b>${kc ? ' · confermi tu con ✓' : ''}` : pdtOn() && pin && pin.value ? '⚠️ Scegli un giorno dopo la data della spesa' : kc ? 'Li paghi un altro giorno (es. un debito da saldare)' : 'La banca la scala un altro giorno (es. carta di credito)';
  if(!sw.classList.contains('on')){ sub.textContent = 'Resta nelle statistiche, ma i soldi del conto non cambiano'; return; }
  const ref = k === 'cash' ? S.cash : k === 'bank' ? S.balance : accById(k);
  if(!ref){ sub.textContent = 'Questa carta usa la banca, ma il saldo della banca non c\'è ancora'; return; }
  if(one && d && ref.date && d < ref.date){ sub.textContent = `La data è prima dell'ultimo saldo (${String(ref.date).split('-').reverse().join('/')}): è già compresa, non la tolgo`; return; }
  sub.innerHTML = `Tolgo ${v ? '<b>' + eur(v) + '</b> ' : ''}${accFrom(k)}${late ? (kc ? ' quando tocchi ✓ in «In arrivo»' : ' il ' + dMon(d)) : ''}`;
}
['input', 'change'].forEach(ev => document.addEventListener(ev, e => { if($('#acct-sw') && e.target && e.target.closest && e.target.closest('.modal')) accTogRefresh(); }));
/* --- avvisi: conto a zero o in negativo, soldi spostati da un conto all'altro --- */
function accSnap(){ const o = {}, C = contoInfo(), K = cashInfo(); if(C) o.bank = C.est; if(K) o.cash = K.est; for(const x of accInfos()) o[x.a.id] = x.est; return o; }
function moneyWarn(snap, kind){
  const now = accSnap(), r = n => Math.round(n * 100) / 100, up = [], down = [], lines = [];
  for(const k of Object.keys(now)){ if(!(k in snap)) continue; const dl = r(now[k] - snap[k]); if(dl > 0) up.push([k, dl]); else if(dl < 0) down.push([k, -dl]); }
  if(!down.length) return;
  if(up.length === 1 && down.length === 1 && Math.abs(up[0][1] - down[0][1]) < .01) lines.push(`↔️ Rimessi <b>${eur(up[0][1])}</b> su ${accName(up[0][0])} e tolti da ${accName(down[0][0])}`);
  const word = kind === 'atm' ? 'Con questo prelievo' : 'Con questa spesa';
  let lvl = '';
  for(const [k] of down){
    const v = r(now[k]);
    if(v < 0){ lvl = 'neg'; lines.push(r(snap[k]) < 0 ? `⚠️ ${accName(k)} resta in negativo: <b>−${eur(-v)}</b>` : `⚠️ ${word} ${accName(k)} va in negativo: <b>−${eur(-v)}</b>`); }
    else if(v === 0){ lvl = lvl || 'zero'; lines.push(`🔔 ${word} ${accName(k)} arriva a zero: <b>${eur(0)}</b>`); }
  }
  if(!lines.length) return;
  document.querySelectorAll('.toast.mwarn').forEach(x => x.remove());
  const t = document.createElement('div');
  t.className = 'toast mwarn' + (lvl === 'neg' ? ' neg' : lvl === 'zero' ? ' zero' : ' move');
  t.innerHTML = lines.map(x => `<div>${x}</div>`).join('') + (lvl === 'neg' ? '<div class="xs" style="opacity:.75;font-weight:600;margin-top:4px">Se è giusto così va bene: con alcune carte di debito si può andare sotto zero, se la banca te lo concede.</div>' : '');
  t.addEventListener('click', () => t.remove());
  document.body.appendChild(t); setTimeout(() => t.remove(), lvl ? 6500 : 3500);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-act]'); if(!b) return;
  const kind = { 'quick-save': 'spesa', 'item-save': 'spesa', 'fuel-save': 'spesa', 'debt-paid': 'spesa', 'atm-save': 'atm' }[b.dataset.act];
  if(!kind || !moneyTracked()) return;
  const snap = accSnap(); setTimeout(() => moneyWarn(snap, kind), 1900);
}, true);
function accAction(act, D, t){
  switch(act){
    case 'acc-new': accForm(); return true;
    case 'acc-edit': accForm(D.id); return true;
    case 'ac-card': t.classList.toggle('on'); return true;
    case 'acc-save': {
      const name = ($('#ac-name').value || '').trim();
      if(!name){ toast('Dai un nome al conto'); $('#ac-name').focus(); return true; }
      if(/\d{6,}/.test(name.replace(/\s/g, ''))){ toast('Meglio non mettere numeri di conto o di carta: usa solo un nome'); return true; }
      const v = ($('#ac-amt').value || '').trim(); if(v === ''){ toast('Scrivi quanti soldi ci sono adesso'); $('#ac-amt').focus(); return true; }
      const eb = document.querySelector('#ac-emo .on'), emoji = eb ? eb.dataset.emo : '🏦', amount = num(v), date = $('#ac-date').value || todayStr();
      S.accounts = S.accounts || [];
      let a = D.id ? accById(D.id) : null;
      if(a) Object.assign(a, { name, emoji, amount, date, at: Date.now() });
      else { a = { id: uid(), name, emoji, amount, date, at: Date.now() }; S.accounts.push(a); }
      const sel = [...document.querySelectorAll('#ac-cards .chip.on')].map(x => x.dataset.id);
      for(const c of S.cards){ if(sel.includes(c.id)) c.acc = a.id; else if(c.acc === a.id) delete c.acc; }
      if(sel.includes('__new')) S.cards.push({ id: uid(), name: name.slice(0, 24), color: COLORS[S.cards.length % COLORS.length], last4: '', acc: a.id });
      save(); closeModal(); ANIM = 'u'; render();
      celebrate(emoji, D.id ? 'Conto aggiornato' : 'Conto aggiunto', esc(name), eur(amount), { burst: !D.id, ms: 1500 });
      return true; }
    case 'acc-del': {
      const a = accById(D.id); if(!a) return true;
      askConfirm({ e: '🗑️', t: `Eliminare «${esc(a.name)}»?`, s: 'Le carte collegate torneranno su 🏦 In banca. Le spese restano tutte.', yesTxt: 'Sì, elimina', noTxt: 'No',
        yes: () => { S.accounts = accList().filter(x => x.id !== a.id); S.cards.forEach(c => { if(c.acc === a.id) delete c.acc; }); save(); ANIM = 'u'; render(); toast('🗑️ Conto eliminato', 1600); },
        no: () => accForm(a.id) });
      return true; }
    case 'card-def': { const c = S.cards.find(x => x.id === D.id); if(!c) return true; S.defCard = c.id; save(); render(); toast(`⭐ ${esc(c.name)} ora è la tua carta predefinita: i suoi soldi sono quelli ${defAccName()} nella scheda Conto`, 3600); return true; }
    case 'acc-tog': { const s = $('#acct-sw'); if(s){ s.classList.toggle('on'); accTogRefresh(); } return true; }
    case 'pdt-tog': {
      const s = $('#pdt-sw'), pin = $('#pdt-date'); if(!s) return true;
      s.classList.toggle('on');
      if(s.classList.contains('on') && pin && !pin.value){ const dt = $('#q-date') || $('#fu-date') || $('#f-date'); pin.value = pdtNext(dt ? dt.value : ''); }
      accTogRefresh(); return true; }
    case 'acc-help': { const h = $('#acct-help'); if(h) h.hidden = !h.hidden; return true; }
  }
  return false;
}
