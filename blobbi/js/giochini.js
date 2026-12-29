// Pluriball, Sabbia e Sapone: tre passatempi senza punteggio da battere.
{
const $ = id => document.getElementById(id), cv = $('toy'), c = cv.getContext('2d'), box = $('toyBox');
const TOYS = { pluriball: ['Pluriball', 'Nuovo'], sabbia: ['Sabbia', 'Liscia'], sapone: ['Sapone', 'Nuovo'] };
const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), y = p(b); return '#' + p(a).map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
let view = 'home', w = 0, h = 0, D = 1, count = { pluriball: 0, sapone: 0 }, running = false, last = 0;
try { count = { ...count, ...JSON.parse(localStorage.getItem('blobbi-giochini')) }; } catch {}
const keep = () => { try { localStorage.setItem('blobbi-giochini', JSON.stringify(count)); } catch {} };
const pan = x => x / w * 1.4 - .7, buzz = n => { try { navigator.vibrate?.(n); } catch {} };
const label = () => $('toyCount').textContent = view === 'pluriball' ? count.pluriball.toLocaleString('it') + ' bolle' : view === 'sapone' ? count.sapone.toLocaleString('it') + ' cubetti' : view === 'sabbia' ? 'Rastrella o sposta' : toys[view]?.label?.() ?? '';

// ---------- Pluriball ----------
const FILMS = ['#3f93b5', '#c25f86', '#6a9a5b', '#8568b8', '#c98545'];
let bubbles = [], film = 0, slide = 0, leaving = 0, br = 26;
function sheet(first) {
  bubbles = []; if (!first) film = (film + 1) % FILMS.length; slide = first ? 0 : 1; leaving = 0;
  const cols = Math.max(5, Math.round(w / 58)), dx = w / (cols + .5), dy = dx * .87, rows = Math.floor((h - dx) / dy) + 1, top = (h - (rows - 1) * dy) / 2; br = dx * .45;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) bubbles.push({ x: dx * (i + .5 + (j % 2) / 2), y: top + j * dy, p: 0, t: 0, s: Math.random() * 6.28 });
}
const pluriball = {
  init: () => sheet(true), action: () => { if (!leaving) leaving = .01; Suoni.sand(.5); setTimeout(() => Suoni.sand(0), 260); },
  touch(q) {
    if (slide > .1 || leaving) return;
    for (const b of bubbles) if (!b.p && Math.hypot(b.x - q.x, b.y - q.y) < br * 1.02) { b.p = 1; b.t = 1; count.pluriball++; Suoni.pop(pan(b.x)); buzz(8); }
    label(); if (bubbles.every(b => b.p)) setTimeout(() => { if (view === 'pluriball' && bubbles.every(b => b.p) && !leaving) pluriball.action(); }, 500);
  },
  up: keep,
  draw(dt) {
    slide = Math.max(0, slide - dt * 3); if (leaving) { leaving += dt * 3; if (leaving >= 1) sheet(false); }
    const col = FILMS[film], lite = mix(col, '#ffffff', .55), dark = mix(col, '#1a0510', .45);
    c.fillStyle = '#1a0510'; c.fillRect(0, 0, w, h); c.save(); c.translate(0, leaving ? -h * leaving ** 2 : h * slide ** 2);
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    let busy = slide > 0 || leaving > 0;
    for (const b of bubbles) {
      const r = br;
      if (b.t > 0) { b.t = Math.max(0, b.t - dt * 6); busy = true; }
      if (!b.p) {
        c.fillStyle = '#0000002e'; c.beginPath(); c.ellipse(b.x + 2, b.y + 5, r, r, 0, 0, 7); c.fill();
        const g = c.createRadialGradient(b.x - r * .35, b.y - r * .4, r * .05, b.x, b.y, r); g.addColorStop(0, '#fff'); g.addColorStop(.22, lite); g.addColorStop(.7, mix(col, '#ffffff', .18)); g.addColorStop(1, dark);
        c.fillStyle = g; c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.fill();
        c.strokeStyle = '#ffffff70'; c.lineWidth = 2; c.beginPath(); c.arc(b.x, b.y, r * .8, .5, 1.5); c.stroke();
      } else {
        c.fillStyle = mix(col, '#1a0510', .22); c.beginPath(); c.arc(b.x, b.y, r * (1 + b.t * .12), 0, 7); c.fill();
        c.strokeStyle = dark; c.lineWidth = 1.5; c.beginPath(); c.arc(b.x, b.y, r, 0, 7); c.stroke();
        for (let i = 0; i < 4; i++) { const a = b.s + i * 1.7, q = r * (.25 + (i * .37 + b.s) % .4); c.strokeStyle = i % 2 ? lite + '99' : dark; c.beginPath(); c.moveTo(b.x + Math.cos(a) * r * .85, b.y + Math.sin(a) * r * .85); c.quadraticCurveTo(b.x + Math.cos(a + .8) * q, b.y + Math.sin(a + .8) * q, b.x + Math.cos(a + 1.5) * r * .6, b.y + Math.sin(a + 1.5) * r * .6); c.stroke(); }
        if (b.t) { c.strokeStyle = '#ffffff'; c.globalAlpha = b.t; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, r * (1.5 - b.t * .5), 0, 7); c.stroke(); c.globalAlpha = 1; }
      }
    }
    c.restore(); return busy;
  }
};

// ---------- Sabbia ----------
const sand = document.createElement('canvas'), sc = sand.getContext('2d'), tile = document.createElement('canvas');
let stones = [], wipe = 0, pattern;
function grains() {
  tile.width = tile.height = 256; const t = tile.getContext('2d'), im = t.createImageData(256, 256);
  for (let i = 0; i < im.data.length; i += 4) { const n = (Math.random() - .5) * 30 + (Math.random() < .03 ? -34 : 0); im.data[i] = 214 + n; im.data[i + 1] = 174 + n; im.data[i + 2] = 124 + n; im.data[i + 3] = 255; }
  t.putImageData(im, 0, 0); pattern = sc.createPattern(tile, 'repeat');
}
function flat(y0, y1) { sc.fillStyle = pattern; sc.fillRect(0, y0, w, y1 - y0); }
function rake(x0, y0, x1, y1, a) {
  const nx = -Math.sin(a), ny = Math.cos(a), gap = 9, lines = [-2, -1, 0, 1, 2];
  sc.strokeStyle = pattern; sc.lineWidth = gap * 5.4; sc.lineCap = 'butt'; line(x0, y0, x1, y1);
  sc.lineCap = 'round';
  for (const [o, col, lw] of [[1.7, '#fbe0b2', 3.4], [-1.5, '#8d6238', 3.6], [0, '#b98a57', 3]]) { sc.strokeStyle = col; sc.lineWidth = lw; for (const i of lines) { const ox = nx * i * gap + o, oy = ny * i * gap + o; line(x0 + ox, y0 + oy, x1 + ox, y1 + oy); } }
}
const line = (a, b, d, e) => { sc.beginPath(); sc.moveTo(a, b); sc.lineTo(d, e); sc.stroke(); };
const sabbia = {
  init() {
    sand.width = cv.width; sand.height = cv.height; sc.setTransform(D, 0, 0, D, 0, 0); grains(); flat(0, h); wipe = 0;
    stones = [[.7, .3, 38, '#6d6470'], [.27, .62, 28, '#8b7f82'], [.44, .69, 18, '#574d5c']].map(([x, y, r, k]) => ({ x: x * w, y: y * h, r, k }));
    // cerchi già rastrellati attorno ai sassi, come in un giardino zen
    for (const s of stones.slice(0, 2)) for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, b = (i + 1.15) / 60 * 6.2832, q = s.r + 30; rake(s.x + Math.cos(a) * q, s.y + Math.sin(a) * q, s.x + Math.cos(b) * q, s.y + Math.sin(b) * q, a + 1.5708); }
  },
  action() { if (!wipe) wipe = .001; },
  down(q) { q.stone = stones.findLast(s => Math.hypot(s.x - q.x, s.y - q.y) < s.r + 6); q.ang = null; q.lx = q.x; q.ly = q.y; },
  touch(q) {
    const dx = q.x - q.lx, dy = q.y - q.ly, d = Math.hypot(dx, dy); if (d < 3 || wipe) return;
    if (q.stone) { const s = q.stone; sc.fillStyle = '#a87c4c'; sc.beginPath(); sc.arc(s.x, s.y, s.r * .92, 0, 7); sc.fill(); s.x = Math.max(s.r, Math.min(w - s.r, s.x + dx)); s.y = Math.max(s.r, Math.min(h - s.r, s.y + dy)); }
    else {
      const a = Math.atan2(dy, dx); if (q.ang == null) q.ang = a; const from = q.ang; let e = a - from; e = Math.atan2(Math.sin(e), Math.cos(e)); q.ang = from + e * Math.min(1, d / 26);
      const n = Math.ceil(d / 5); for (let i = 0; i < n; i++) rake(q.lx + dx * i / n, q.ly + dy * i / n, q.lx + dx * (i + 1.1) / n, q.ly + dy * (i + 1.1) / n, from + (q.ang - from) * (i + 1) / n);
    }
    const now = performance.now(), v = d / Math.max(8, now - (q.lt || now - 16)); q.lt = now; q.moved = now;
    Suoni.sand(.25 + v * .55, !!q.stone); if (Math.random() < .6) Suoni.grain(pan(q.x)); q.lx = q.x; q.ly = q.y;
  },
  up: () => { if (!fingers.size) Suoni.sand(0); },
  draw(dt) {
    if (wipe) { const a = wipe; wipe = Math.min(1, wipe + dt * .9); flat(a * h - 2, wipe * h); Suoni.sand(.7); }
    c.drawImage(sand, 0, 0, w, h);
    for (const s of stones) {
      c.fillStyle = '#5b391d66'; c.beginPath(); c.ellipse(s.x + s.r * .18, s.y + s.r * .24, s.r * 1.05, s.r * .92, .2, 0, 7); c.fill();
      const g = c.createRadialGradient(s.x - s.r * .4, s.y - s.r * .45, s.r * .1, s.x, s.y, s.r * 1.1); g.addColorStop(0, mix(s.k, '#ffffff', .5)); g.addColorStop(.5, s.k); g.addColorStop(1, mix(s.k, '#1a0510', .55));
      c.fillStyle = g; c.beginPath(); c.ellipse(s.x, s.y, s.r, s.r * .86, .2, 0, 7); c.fill();
    }
    if (wipe) { c.fillStyle = '#6b4326'; c.fillRect(0, wipe * h - 7, w, 14); c.fillStyle = '#a06c42'; c.fillRect(0, wipe * h - 7, w, 5); if (wipe >= 1) { wipe = 0; Suoni.sand(0); } return true; }
    let still = true; for (const q of fingers.values()) if (performance.now() - (q.moved || 0) < 90) still = false;
    if (still) Suoni.sand(0); return fingers.size > 0;
  }
};

// ---------- Sapone ----------
const SOAP = ['#f590a8', '#a994ea', '#7fd0b0', '#f2cf94', '#7fbfe8', '#f2a07a'];
let cells = [], chips = [], cs = 48, cols = 7, rows = 9, x0 = 0, y0 = 0;
const sapone = {
  init() { cols = Math.max(6, Math.round(w / 52)); cs = w / cols; rows = Math.floor(h / cs); x0 = 0; y0 = (h - rows * cs) / 2; cells = Array.from({ length: cols * rows }, () => ({ d: 0, t: 0 })); chips = []; },
  action() { const m = Math.max(...cells.map(q => q.d)) + 1; cells.forEach((q, i) => setTimeout(() => { if (view === 'sapone') { q.d = m; q.t = 1; go(); } }, (i % cols + (i / cols | 0)) * 28)); for (let i = 0; i < 7; i++) setTimeout(() => view === 'sapone' && Suoni.crunch(i / 5 - .6), i * 65); },
  down(q) { q.cell = -1; q.lx = q.x; q.ly = q.y; },
  touch(q) { // controlla tutti i cubetti attraversati dal dito
    const n = Math.ceil(Math.hypot(q.x - q.lx, q.y - q.ly) / (cs * .4)) || 1;
    for (let s = 1; s <= n; s++) {
      const x = q.lx + (q.x - q.lx) * s / n, y = q.ly + (q.y - q.ly) * s / n, i = Math.floor((x - x0) / cs), j = Math.floor((y - y0) / cs), k = j * cols + i;
      if (i < 0 || j < 0 || i >= cols || j >= rows || k === q.cell) continue;
      q.cell = k; const e = cells[k], col = SOAP[e.d % 6]; e.d++; e.t = 1; count.sapone++; Suoni.crunch(pan(x)); buzz(10);
      for (let m = 0; m < 9; m++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 190; chips.push({ x: x0 + (i + Math.random()) * cs, y: y0 + (j + Math.random()) * cs, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 130, r: 2 + Math.random() * cs * .16, a: Math.random() * 6, s: (Math.random() - .5) * 14, l: 1.2, c: Math.random() < .4 ? mix(col, '#ffffff', .4) : col }); }
    }
    q.lx = q.x; q.ly = q.y; chips = chips.slice(-260); label();
  },
  up: keep,
  draw(dt) {
    c.fillStyle = '#1a0510'; c.fillRect(0, 0, w, h); let busy = chips.length > 0;
    cells.forEach((q, k) => {
      const i = k % cols, j = k / cols | 0, x = x0 + i * cs, y = y0 + j * cs, col = mix(SOAP[q.d % 6], '#1a0510', .06), b = cs * .09;
      if (q.t > 0) { q.t = Math.max(0, q.t - dt * 7); busy = true; }
      c.fillStyle = mix(col, '#1a0510', .3); c.fillRect(x, y, cs + .5, cs + .5); c.fillStyle = mix(col, '#ffffff', .5); c.beginPath(); c.moveTo(x + 1, y + cs - 1); c.lineTo(x + 1, y + 1); c.lineTo(x + cs - 1, y + 1); c.lineTo(x + cs - b, y + b); c.lineTo(x + b, y + cs - b); c.fill();
      c.fillStyle = col; c.fillRect(x + b, y + b, cs - b * 2, cs - b * 2);
      // più è scavato, più i vicini gli fanno ombra
      const up = j && cells[k - cols].d < q.d, le = i && cells[k - 1].d < q.d; c.fillStyle = '#1a051055'; if (up) c.fillRect(x, y, cs, cs * .24); if (le) c.fillRect(x, y, cs * .18, cs);
      if (q.t) { c.fillStyle = '#fff'; c.globalAlpha = q.t * .6; c.fillRect(x, y, cs, cs); c.globalAlpha = 1; }
    });
    for (const p of chips) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.s * dt; p.l -= dt; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.globalAlpha = Math.max(0, Math.min(1, p.l * 2)); c.fillStyle = p.c; c.beginPath(); c.moveTo(-p.r, -p.r * .6); c.lineTo(p.r * .7, -p.r); c.lineTo(p.r, p.r * .5); c.lineTo(-p.r * .4, p.r); c.fill(); c.restore(); }
    chips = chips.filter(p => p.l > 0 && p.y < h + 30); return busy;
  }
};
const toys = { pluriball, sabbia, sapone };

// ---------- Dita, ciclo e barra in basso ----------
const fingers = new Map(), at = (e, q) => { const r = cv.getBoundingClientRect(); q.x = e.clientX - r.left; q.y = e.clientY - r.top; return q; };
cv.addEventListener('pointerdown', e => { const q = at(e, {}), t = toys[view]; if (!t) return; fingers.set(e.pointerId, q); try { cv.setPointerCapture(e.pointerId); } catch {} t.down?.(q); t.touch(q); go(); });
cv.addEventListener('pointermove', e => { const q = fingers.get(e.pointerId); if (!q || !toys[view]) return; for (const m of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) { at(m, q); toys[view].touch(q); } go(); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (fingers.delete(e.pointerId)) toys[view]?.up(); });
function go() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
function frame(now) { running = false; if (!toys[view] || !w) return; const dt = Math.min(.04, Math.max(0, now - last) / 1000); last = now; c.setTransform(D, 0, 0, D, 0, 0); if (toys[view].draw(dt)) { running = true; requestAnimationFrame(frame); } }
const made = {};
function fit() {
  const nw = box.clientWidth, nh = box.clientHeight; if (!nw || !nh) return;
  if (nw !== w || nh !== h) { w = nw; h = nh; D = Math.min(3, devicePixelRatio || 1); cv.width = w * D; cv.height = h * D; for (const k in made) delete made[k]; }
  if (toys[view] && !made[view]) { toys[view].init(); made[view] = true; } go();
}
function show(v) {
  if (toys[view]) { toys[view].up(); toys[view].leave?.(); fingers.clear(); Suoni.sand(0); }
  view = v; const toy = !!toys[v]; $('home').hidden = v !== 'home'; $('blobbi').hidden = v !== 'blobbi'; $('giochino').hidden = !toy;
  dispatchEvent(new CustomEvent('vista', { detail: v }));
  if (toy) { $('toyName').textContent = TOYS[v][0]; $('toyAct').textContent = TOYS[v][1]; label(); fit(); }
}
$('toyAct').onclick = () => { toys[view].action(); label(); go(); };
document.querySelectorAll('.casa').forEach(b => b.onclick = () => show('home'));
const spk = () => document.querySelectorAll('.mute').forEach(b => { b.setAttribute('aria-pressed', Suoni.on); b.setAttribute('aria-label', Suoni.on ? 'Spegni i suoni' : 'Accendi i suoni'); });
document.querySelectorAll('.mute').forEach(b => b.onclick = () => Suoni.on = !Suoni.on); addEventListener('suoni', spk); spk();
const boxWatch = new ResizeObserver(fit); boxWatch.observe(box);

// Attrezzi per aggiungere altri giochini (vedi altri.js)
window.Giochi = {
  c, fingers, mix, pan, buzz, count, keep, go, show, get w() { return w; }, get h() { return h; }, get view() { return view; },
  add(id, name, act, toy) { TOYS[id] = [name, act]; toys[id] = { up() {}, ...toy }; }
};
}
