// Altri otto giochini + la mini home con le icone.
{
const G = window.Giochi, { c, fingers, mix, pan, buzz, count, go } = G, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const later = (id, ms, f) => setTimeout(() => { if (G.view === id) { f(); go(); } }, ms);
const line = (x, y, u, v) => { c.beginPath(); c.moveTo(x, y); c.lineTo(u, v); c.stroke(); };
const disc = (x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); c.fill(); };
const box = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };

// ---------- Slime: strisce marmorizzate che il dito trascina ----------
const GOO = [['#ff74b8', '#ffb3dc', '#b34be0', '#ffe9c7'], ['#35d6a0', '#a9f5d3', '#1b8fb0', '#f4ffb8'], ['#ff8a2b', '#ffd27a', '#ff4f6d', '#fff0d0'], ['#6f7bff', '#b9c4ff', '#35c8e8', '#ffffff']];
let rowsS = [], glit = [], goo = 0, trail = 0;
G.add('slime', 'Slime', 'Colore', {
  label: () => 'Impastalo piano',
  init() { const n = 26; rowsS = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: 57 }, (_, i) => { const x = -30 + i / 56 * (G.w + 60), y = -50 + j / n * (G.h + 100) + Math.sin(i / 7 + j * .8) * 13; return { x, y, X: x, Y: y }; })); glit = Array.from({ length: 90 }, () => { const x = Math.random() * G.w, y = Math.random() * G.h; return { x, y, X: x, Y: y, s: Math.random() * 6 }; }); },
  action() { goo = (goo + 1) % GOO.length; Suoni.squish(); this.init(); },
  down(q) { q.lx = q.x; q.ly = q.y; Suoni.squish(pan(q.x)); },
  touch(q) {
    const dx = q.x - q.lx, dy = q.y - q.ly, d = Math.hypot(dx, dy); if (d < 1) return; const R = 74, steps = Math.ceil(d / 16);
    for (let s = 0; s < steps; s++) { const cx = q.lx + dx * s / steps, cy = q.ly + dy * s / steps; for (const p of [...rowsS.flat(), ...glit]) { const e = (p.x - cx) ** 2 + (p.y - cy) ** 2; if (e < R * R * 4) { const f = Math.exp(-e / (R * R * .55)) / steps; p.x += dx * f; p.y += dy * f; } } }
    trail += d; if (trail > 34) { trail = 0; Suoni.squish(pan(q.x)); buzz(4); } q.lx = q.x; q.ly = q.y;
  },
  draw(dt) {
    const P = GOO[goo], k = 1 - Math.exp(-dt * .22); let far = 0; c.fillStyle = P[0]; c.fillRect(0, 0, G.w, G.h);
    for (const p of [...rowsS.flat(), ...glit]) { p.x += (p.X - p.x) * k; p.y += (p.Y - p.y) * k; far = Math.max(far, Math.abs(p.x - p.X) + Math.abs(p.y - p.Y)); }
    for (let j = 0; j < rowsS.length - 1; j++) {
      const a = rowsS[j], b = rowsS[j + 1]; c.fillStyle = P[[0, 1, 0, 2, 0, 1, 3, 1][j % 8]]; c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)); for (let i = b.length - 1; i >= 0; i--) c.lineTo(b[i].x, b[i].y + 1); c.fill();
      c.strokeStyle = '#ffffff50'; c.lineWidth = 2; c.beginPath(); a.forEach((p, i) => i ? c.lineTo(p.x, p.y + 3) : c.moveTo(p.x, p.y + 3)); c.stroke();
    }
    c.fillStyle = '#fff'; for (const p of glit) { c.globalAlpha = .35 + .6 * Math.abs(Math.sin(p.s + p.x * .06 + p.y * .05)); disc(p.x, p.y, 1.4 + p.s * .2); } c.globalAlpha = 1;
    for (const q of fingers.values()) { const g = c.createRadialGradient(q.x, q.y, 8, q.x, q.y, 78); g.addColorStop(0, '#2b0a1870'); g.addColorStop(.55, '#2b0a1820'); g.addColorStop(.75, '#ffffff55'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; disc(q.x, q.y, 78); }
    const g = c.createLinearGradient(0, 0, G.w, G.h); g.addColorStop(0, '#ffffff66'); g.addColorStop(.25, '#ffffff00'); g.addColorStop(.8, '#2b0a1800'); g.addColorStop(1, '#2b0a1866'); c.fillStyle = g; c.fillRect(0, 0, G.w, G.h);
    return fingers.size > 0 || far > 2;
  }
});

// ---------- Vetro: il primo colpo crepa, il secondo fa cadere i pezzi ----------
let shards = [], cracks = [], pane = 0; const SKY = [['#ff7a59', '#7a2f7f'], ['#2fb8c9', '#27408f'], ['#ffb84d', '#c93a6b']];
count.vetri ||= 0;
G.add('vetro', 'Vetro', 'Nuovo', {
  label: () => count.vetri + (count.vetri === 1 ? ' vetro rotto' : ' vetri rotti'),
  init() {
    const n = 8, s = G.w / n, m = Math.ceil(G.h / s), pt = Array.from({ length: m + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => [i && i < n ? i * s + rnd(-.38, .38) * s : i * s, j && j < m ? j * s + rnd(-.38, .38) * s : j === m ? G.h : 0]));
    shards = []; cracks = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = pt[j][i], b = pt[j][i + 1], d = pt[j + 1][i + 1], e = pt[j + 1][i]; for (const t of Math.random() < .5 ? [[a, b, d], [a, d, e]] : [[a, b, e], [b, d, e]]) { const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3; shards.push({ x, y, p: t.map(v => [v[0] - x, v[1] - y]), s: 0, vx: 0, vy: 0, a: 0, w: 0, l: rnd(0, .22) }); } }
  },
  action() { pane = (pane + 1) % SKY.length; if (shards.some(s => s.s < 2)) { this.fall(shards.filter(s => s.s < 2), G.w / 2, G.h / 2); later('vetro', 900, () => this.init()); } else this.init(); },
  fall(list, x, y) { for (const s of list) { s.s = 2; s.vx = (s.x - x) * rnd(.6, 2.4); s.vy = rnd(-190, -20); s.w = rnd(-5, 5); } Suoni.glass(pan(x), true); buzz(18); },
  down(q) {
    const near = shards.filter(s => s.s < 2 && Math.hypot(s.x - q.x, s.y - q.y) < 78), old = near.filter(s => s.s === 1); if (!near.length) return;
    if (old.length > near.length * .45) this.fall(old, q.x, q.y); else Suoni.glass(pan(q.x));
    near.forEach(s => { if (!s.s) s.s = 1; }); buzz(10);
    cracks.push({ x: q.x, y: q.y, r: Array.from({ length: 11 }, (_, i) => { const a = i / 11 * TAU + rnd(-.2, .2), n = rnd(60, 125); return [a, n, a + rnd(-.2, .2)]; }) });
    if (shards.filter(s => s.s < 2).length < shards.length * .1) { this.fall(shards.filter(s => s.s < 2), q.x, q.y); count.vetri++; G.keep(); pane = (pane + 1) % SKY.length; later('vetro', 1100, () => this.init()); }
    document.getElementById('toyCount').textContent = this.label();
  },
  touch() {},
  draw(dt) {
    const g = c.createLinearGradient(0, 0, 0, G.h); g.addColorStop(0, SKY[pane][1]); g.addColorStop(1, SKY[pane][0]); c.fillStyle = g; c.fillRect(0, 0, G.w, G.h);
    c.fillStyle = '#ffe9c7'; disc(G.w * .68, G.h * .66, G.w * .17); c.fillStyle = '#2b0a18'; c.beginPath(); c.moveTo(0, G.h); for (let i = 0; i <= 12; i++) c.lineTo(G.w * i / 12, G.h * (.86 - .07 * Math.abs(Math.sin(i * 1.9)))); c.lineTo(G.w, G.h); c.fill();
    let busy = false; c.lineJoin = 'round';
    c.save(); c.beginPath(); for (const s of shards) if (s.s < 2) { c.moveTo(s.x + s.p[0][0], s.y + s.p[0][1]); c.lineTo(s.x + s.p[1][0], s.y + s.p[1][1]); c.lineTo(s.x + s.p[2][0], s.y + s.p[2][1]); c.closePath(); }
    c.fillStyle = '#dff6ff4d'; c.fill(); c.clip(); c.fillStyle = '#ffffff3d'; for (const x of [.1, .3, .75]) { c.beginPath(); c.moveTo(G.w * x + 130, 0); c.lineTo(G.w * x + 130 + (x === .3 ? 20 : 58), 0); c.lineTo(G.w * x - 180 + (x === .3 ? 20 : 58), G.h); c.lineTo(G.w * x - 180, G.h); c.fill(); }
    c.strokeStyle = '#ffffffd0'; c.lineWidth = 1.4; for (const k of cracks) for (const [a, n, b] of k.r) { c.beginPath(); c.moveTo(k.x, k.y); c.lineTo(k.x + Math.cos(b) * n * .5, k.y + Math.sin(b) * n * .5); c.lineTo(k.x + Math.cos(a) * n, k.y + Math.sin(a) * n); c.stroke(); } c.restore();
    for (const s of shards) {
      if (s.s === 0 || s.y > G.h + 90) continue; if (s.s === 2) { busy = true; s.vy += 1300 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.w * dt; }
      c.save(); c.translate(s.x, s.y); c.rotate(s.a); c.beginPath(); s.p.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.closePath(); c.fillStyle = `rgba(255,255,255,${s.l + (s.s === 2 ? .25 : .03)})`; c.fill(); c.strokeStyle = '#ffffff99'; c.lineWidth = 1; c.stroke(); c.restore();
    }
    return busy;
  }
});

// ---------- Stagno: gocce intonate, cerchi e pesci che seguono il dito ----------
let waves = [], koi = [], pads = [], pt = 0, rain = false, next = 1;
const drip = (x, y, v = 1) => { waves.push({ x, y, r: 2, v }); if (waves.length > 40) waves.shift(); Suoni.drop(Math.floor((1 - y / G.h) * 9.9), pan(x)); };
G.add('stagno', 'Stagno', 'Pioggia', {
  label: () => rain ? 'Piove' : 'Tocca l\u2019acqua',
  init() { waves = []; koi = ['#ff8a2b', '#ffe9c7', '#e8303f', '#ffc233'].map((k, i) => ({ x: rnd(60, G.w - 60), y: rnd(60, G.h - 60), a: rnd(0, 6), k, t: i * 2, s: rnd(.85, 1.2) })); pads = [[.16, .14, 46], [.86, .3, 34], [.1, .8, 38], [.8, .88, 52]].map(([x, y, r], i) => ({ x: x * G.w, y: y * G.h, r, a: i * 1.7 })); },
  action() { rain = !rain; next = 0; }, down(q) { q.lx = q.x; q.ly = q.y; drip(q.x, q.y); buzz(6); },
  touch(q) { if (Math.hypot(q.x - q.lx, q.y - q.ly) > 46) { q.lx = q.x; q.ly = q.y; drip(q.x, q.y, .6); } },
  draw(dt) {
    pt += dt; if (rain && (next -= dt) < 0) { next = rnd(.12, .5); drip(rnd(0, G.w), rnd(0, G.h), .5); }
    const g = c.createRadialGradient(G.w * .4, G.h * .35, 20, G.w * .5, G.h * .5, G.h * .75); g.addColorStop(0, '#2a9c96'); g.addColorStop(1, '#0d4358'); c.fillStyle = g; c.fillRect(0, 0, G.w, G.h);
    const f = [...fingers.values()][0];
    for (const k of koi) {
      let tx = G.w / 2 + Math.cos(pt * .21 * k.s + k.t) * G.w * .4, ty = G.h / 2 + Math.sin(pt * .27 * k.s + k.t * 2) * G.h * .4; if (f) { tx = f.x; ty = f.y; }
      let e = Math.atan2(ty - k.y, tx - k.x) - k.a; e = Math.atan2(Math.sin(e), Math.cos(e)); const d = Math.hypot(tx - k.x, ty - k.y), v = (f ? 105 : 44) * k.s * (d < 40 ? .4 : 1); k.a += e * dt * 1.8; k.x += Math.cos(k.a) * v * dt; k.y += Math.sin(k.a) * v * dt;
      c.save(); c.translate(k.x, k.y); c.rotate(k.a); c.scale(k.s, k.s); const w = i => Math.sin(pt * (f ? 11 : 6) + k.t - i * .7) * i * 1.5;
      for (const [o, col] of [[9, '#0a2f3f66'], [0, k.k]]) { c.fillStyle = col; c.beginPath(); c.moveTo(27, o); c.quadraticCurveTo(14, -13 + o, -8, -8 + w(1) + o); c.lineTo(-28, w(3) - 2 + o); c.lineTo(-46, w(5) - 11 + o); c.lineTo(-41, w(4) + o); c.lineTo(-46, w(5) + 11 + o); c.lineTo(-28, w(3) + 2 + o); c.lineTo(-8, 8 + w(1) + o); c.quadraticCurveTo(14, 13 + o, 27, o); c.fill(); }
      c.fillStyle = mix(k.k, '#ffffff', .5); c.beginPath(); c.ellipse(-2, w(.6), 9, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#2b0a18'; disc(18, -5, 1.7); disc(18, 5, 1.7); c.restore();
    }
    for (const o of waves) { o.r += 78 * dt; for (let i = 0; i < 3; i++) { const r = o.r - i * 15, a = (1 - o.r / 190) * o.v * (1 - i * .25); if (r > 0 && a > 0) { c.strokeStyle = `rgba(223,255,250,${a * .75})`; c.lineWidth = 2.6 - i * .6; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.stroke(); } } } waves = waves.filter(o => o.r < 190);
    for (const p of pads) { let ox = Math.sin(pt * .6 + p.a) * 3, oy = Math.cos(pt * .5 + p.a) * 3; for (const o of waves) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (Math.abs(d - o.r) < 26) { ox += (p.x - o.x) / d * 4 * o.v; oy += (p.y - o.y) / d * 4 * o.v; } }
      const wedge = (x, y, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.arc(x, y, p.r, p.a + .25, p.a + TAU - .25); c.fill(); }; wedge(p.x + ox + 5, p.y + oy + 9, '#08303f80'); wedge(p.x + ox, p.y + oy, '#4f9e54'); c.strokeStyle = '#7cc472'; c.lineWidth = 1.5; for (let i = 1; i < 8; i++) { const a = p.a + .25 + i * .72; line(p.x + ox, p.y + oy, p.x + ox + Math.cos(a) * p.r * .8, p.y + oy + Math.sin(a) * p.r * .8); }
      if (p.r > 45) for (let i = 0; i < 8; i++) { const a = i * TAU / 8; c.save(); c.translate(p.x + ox, p.y + oy); c.rotate(a); c.fillStyle = i % 2 ? '#ffb3d1' : '#ffe0ec'; c.beginPath(); c.ellipse(11, 0, 11, 5, 0, 0, TAU); c.fill(); c.restore(); } }
    return true;
  }
});

// ---------- Tastiera ----------
let keys = []; const CAPS = ['#ffe9c7', '#8fd3c1', '#ff8f7a', '#b7a3e8']; let cap = 0; count.tasti ||= 0;
G.add('tastiera', 'Tastiera', 'Colore', {
  label: () => count.tasti.toLocaleString('it') + ' tasti',
  init() { const n = 5, m = 7, g = 8, s = (G.w - 24 - g * (n - 1)) / n, hh = (G.h - 34 - g * (m - 1)) / m, T = 'QWERTASDFGYUIOPHJKLZXCVBNM♥★?!'; keys = [];
    for (let j = 0; j < m; j++) { if (j === m - 1) { keys.push({ x: 12, y: 14 + j * (hh + g), w: s, h: hh, t: '←', k: 2 }, { x: 12 + s + g, y: 14 + j * (hh + g), w: s * 3 + g * 2, h: hh, t: '', k: 1 }, { x: 12 + (s + g) * 4, y: 14 + j * (hh + g), w: s, h: hh, t: '↵', k: 2 }); continue; } for (let i = 0; i < n; i++) keys.push({ x: 12 + i * (s + g), y: 14 + j * (hh + g), w: s, h: hh, t: T[j * n + i], k: (i + j) % 7 === 3 ? 1 : 0 }); }
    keys.forEach(k => { k.d = k.p = 0; k.on = false; }); },
  action() { cap = (cap + 1) % 4; keys.forEach((k, i) => { later('tastiera', i * 22, () => { k.p = 1; if (i % 3 === 0) Suoni.key(true, pan(k.x)); }); }); },
  down(q) { q.key = null; },
  touch(q) { const k = keys.find(k => q.x > k.x - 4 && q.x < k.x + k.w + 4 && q.y > k.y - 4 && q.y < k.y + k.h + 4); if (k === q.key) return; if (q.key) Suoni.key(false, pan(q.key.x)); q.key = k; if (k) { count.tasti++; Suoni.key(true, pan(k.x + k.w / 2)); buzz(7); document.getElementById('toyCount').textContent = this.label(); } },
  up() { Suoni.key(false); G.keep(); },
  draw(dt) {
    c.fillStyle = '#251d33'; c.fillRect(0, 0, G.w, G.h); let busy = false; const held = new Set([...fingers.values()].map(q => q.key)); c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const k of keys) {
      if (held.has(k)) k.p = 1; else k.p = Math.max(0, k.p - dt * 9); k.d += (k.p - k.d) * Math.min(1, dt * 45); if (Math.abs(k.p - k.d) > .01 || k.p > 0 && !held.has(k)) busy = true;
      const col = CAPS[(cap + k.k) % 4], y = k.y + k.d * 10; c.fillStyle = '#120a1c'; box(k.x - 2, k.y + 4, k.w + 4, k.h + 5, 13); if (k.d > .1) { c.globalAlpha = k.d * .6; c.fillStyle = col; box(k.x - 5, k.y, k.w + 10, k.h + 12, 15); c.globalAlpha = 1; }
      c.fillStyle = mix(col, '#2b0a18', .38); box(k.x, y, k.w, k.h, 12); const g = c.createLinearGradient(0, y, 0, y + k.h - 12); g.addColorStop(0, mix(col, '#2b0a18', .06)); g.addColorStop(1, mix(col, '#ffffff', .28)); c.fillStyle = g; box(k.x + 6, y + 3, k.w - 12, k.h - 16, 10);
      c.fillStyle = '#2b0a18'; c.font = '24px "Lilita One",sans-serif'; c.fillText(k.t, k.x + k.w / 2, y + k.h / 2 - 5);
    }
    c.textBaseline = 'alphabetic'; return busy || held.size > 0;
  }
});

// ---------- Luci: un quadro di interruttori ----------
let sw = []; const BULB = ['#ffc233', '#ff74b8', '#52d6ff', '#8df07a'];
G.add('luci', 'Luci', 'Tutte', {
  label: () => sw.filter(s => s.on).length + ' accese su ' + sw.length,
  init() { const n = 3, m = 4, W = G.w / n, H = G.h / m; sw = Array.from({ length: n * m }, (_, i) => ({ x: (i % n + .5) * W, y: ((i / n | 0) + .5) * H, on: false, p: 0, g: 0, W, H, c: BULB[(i + (i / n | 0)) % 4] })); },
  action() { const v = !sw.every(s => s.on); sw.filter(s => s.on !== v).forEach((s, i) => later('luci', i * 75, () => { this.flip(s, v); })); },
  flip(s, v = !s.on) { if (s.on === v) return; s.on = v; Suoni.clack(v, pan(s.x)); buzz(12); document.getElementById('toyCount').textContent = this.label(); },
  down(q) { q.s = null; }, touch(q) { const s = sw.find(s => Math.abs(q.x - s.x) < s.W * .45 && Math.abs(q.y - s.y) < s.H * .46); if (s && s !== q.s) this.flip(s); q.s = s; },
  draw(dt) {
    const lit = sw.reduce((a, s) => a + s.g, 0) / sw.length; c.fillStyle = mix('#1d1420', '#7b5648', lit); c.fillRect(0, 0, G.w, G.h); let busy = false;
    c.globalCompositeOperation = 'lighter'; for (const s of sw) if (s.g > .01) { const y = s.y - s.H * .27, g = c.createRadialGradient(s.x, y, 4, s.x, y, s.W * 1.05); g.addColorStop(0, s.c + 'aa'); g.addColorStop(1, s.c + '00'); c.globalAlpha = s.g * .7; c.fillStyle = g; c.fillRect(s.x - s.W * 1.05, y - s.W * 1.05, s.W * 2.1, s.W * 2.1); } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    for (const s of sw) {
      s.p += (s.on - s.p) * Math.min(1, dt * 30); s.g += (s.on - s.g) * Math.min(1, dt * (s.on ? 16 : 7)); if (Math.abs(s.g - s.on) > .01) busy = true; else s.g = +s.on;
      const by = s.y - s.H * .27, r = Math.min(20, s.H * .14); c.fillStyle = '#564a55'; box(s.x - r * .5, by + r * .7, r, r * .75, 3); c.fillStyle = mix('#4a3d48', s.c, s.g); disc(s.x, by, r); c.fillStyle = '#ffffff'; c.globalAlpha = .25 + s.g * .7; disc(s.x - r * .3, by - r * .3, r * (.2 + s.g * .25)); c.globalAlpha = 1;
      const w = Math.min(62, s.W * .55), h = s.H * .44, y = s.y - s.H * .02; c.fillStyle = '#0000004d'; box(s.x - w / 2 - 9, y - 5, w + 18, h + 18, 14); c.fillStyle = '#ece2d3'; box(s.x - w / 2 - 10, y - 9, w + 20, h + 18, 14); c.fillStyle = '#9d8f84'; box(s.x - w / 2, y, w, h, 8);
      const t = s.p, half = h / 2; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mix('#ffffff', '#b9aa9c', t)); g.addColorStop(.49, mix('#efe6da', '#d8cabb', t)); g.addColorStop(.51, mix('#d8cabb', '#efe6da', t)); g.addColorStop(1, mix('#b9aa9c', '#ffffff', t)); c.fillStyle = g; box(s.x - w / 2 + 2, y + 2 + 3 * t, w - 4, h - 7, 7);
      c.fillStyle = mix('#a08f82', s.c, s.g); box(s.x - 2.5, y + half * .35, 5, 12, 2);
    }
    return busy;
  }
});

// ---------- Spinner ----------
let ang = 0, om = 0, top = 0, tk = 0, skin = 0; const SK = [['#e8303f', '#ffc233'], ['#3cb9ff', '#ffe9c7'], ['#8f7bff', '#7ef0c0'], ['#ff8a2b', '#5a1531']];
const rpm = () => Math.round(Math.abs(om) / TAU * 60);
G.add('spinner', 'Spinner', 'Colore', {
  label: () => rpm() + ' giri/min', init() {}, action() { skin = (skin + 1) % 4; Suoni.clack(true); },
  down(q) { q.a = Math.atan2(q.y - G.h / 2, q.x - G.w / 2); q.tt = performance.now(); if (Math.abs(om) > 1) Suoni.tap(3); om *= .5; q.spin = 0; },
  touch(q) { const a = Math.atan2(q.y - G.h / 2, q.x - G.w / 2), d = Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a)), now = performance.now(), dt = Math.max(4, now - q.tt) / 1000; if (!d) return; ang += d; q.a = a; q.tt = now; om += (Math.max(-60, Math.min(60, d / dt * 1.5)) - om) * .4; },
  leave() { om = 0; },
  draw(dt) {
    if (!fingers.size) { ang += om * dt; om *= Math.exp(-dt * .22); om -= Math.sign(om) * Math.min(Math.abs(om), dt * .25); }
    const v = Math.min(1, Math.abs(om) / 45); Suoni.sand(fingers.size ? 0 : v * .5, true); tk += Math.abs(om) * dt; if (tk > 2.094) { tk %= 2.094; if (v > .01) Suoni.tick(v); }
    document.getElementById('toyCount').textContent = rpm() + ' giri/min';
    const x = G.w / 2, y = G.h / 2, R = Math.min(G.w * .47, G.h * .4), [A, B] = SK[skin]; c.fillStyle = mix(A, '#1a0510', .78); c.fillRect(0, 0, G.w, G.h);
    c.lineWidth = 3; for (let i = 1; i < 6; i++) { c.strokeStyle = mix(A, '#1a0510', .62); c.globalAlpha = .4 + v * .6; c.beginPath(); c.arc(x, y, R * (.75 + i * .24 + Math.sin(performance.now() / 160 - i) * .03 * v), 0, TAU); c.stroke(); } c.globalAlpha = 1;
    const n = 1 + Math.round(v * 9), r = R * .36, L = R - r;
    for (let k = n - 1; k >= 0; k--) {
      c.save(); c.translate(x, y); c.rotate(ang - k * om * .0042); c.globalAlpha = k ? .16 : n > 5 ? .6 : 1;
      c.fillStyle = A; for (let i = 0; i < 3; i++) { c.save(); c.rotate(i * TAU / 3); c.beginPath(); c.moveTo(0, -r * .85); c.quadraticCurveTo(L * .55, -r * .45, L, -r); c.arc(L, 0, r, -Math.PI / 2, Math.PI / 2); c.quadraticCurveTo(L * .55, r * .45, 0, r * .85); c.fill(); c.restore(); }
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3, X = Math.cos(a) * L, Y = Math.sin(a) * L; c.fillStyle = mix(A, '#1a0510', .4); disc(X, Y, r * .74); c.fillStyle = B; disc(X, Y, r * .62); c.fillStyle = mix(B, '#1a0510', .5); disc(X, Y, r * .3); c.fillStyle = '#ffffff66'; disc(X - r * .25, Y - r * .3, r * .12); } c.restore();
    }
    c.fillStyle = mix(A, '#1a0510', .45); disc(x, y, r * .86); const g = c.createRadialGradient(x - r * .3, y - r * .3, 2, x, y, r * .8); g.addColorStop(0, '#fff'); g.addColorStop(.35, B); g.addColorStop(1, mix(B, '#1a0510', .4)); c.fillStyle = g; disc(x, y, r * .7);
    return fingers.size > 0 || Math.abs(om) > .02;
  }
});

// ---------- Fuochi ----------
let rockets = [], sparks = [], idle = 0; const FIRE = ['#ff5473', '#ffc233', '#52d6ff', '#8df07a', '#ff8a2b', '#c79bff', '#ffffff'];
const launch = (x, y) => { if (rockets.length < 14) { rockets.push({ x: x + rnd(-30, 30), y: G.h, tx: x, ty: y, t: 0 }); Suoni.whistle(pan(x)); } };
G.add('fuochi', 'Fuochi', 'Finale', {
  label: () => 'Tocca il cielo', init() { rockets = []; sparks = []; c.fillStyle = '#0d0820'; c.fillRect(0, 0, G.w, G.h); },
  action() { for (let i = 0; i < 16; i++) later('fuochi', i * 170, () => launch(rnd(40, G.w - 40), rnd(G.h * .1, G.h * .55))); },
  down(q) { q.lx = q.x; q.ly = q.y; launch(q.x, Math.min(q.y, G.h * .85)); }, touch(q) { if (Math.hypot(q.x - q.lx, q.y - q.ly) > 80) this.down(q); },
  draw(dt) {
    c.fillStyle = 'rgba(13,8,32,.2)'; c.fillRect(0, 0, G.w, G.h); c.globalCompositeOperation = 'lighter';
    for (const r of rockets) { r.t += dt / .55; const e = 1 - (1 - Math.min(1, r.t)) ** 2, X = r.x + (r.tx - r.x) * e, Y = G.h + (r.ty - G.h) * e; c.fillStyle = '#ffd9a0'; disc(X, Y, 2.4); if (r.t >= 1) { const k = FIRE[Math.random() * 7 | 0], k2 = FIRE[Math.random() * 7 | 0], n = 80, kind = Math.random() * 3 | 0, V = rnd(150, 235); for (let i = 0; i < n; i++) { const a = i / n * TAU * (kind === 1 ? 1 : 7.13), v = kind === 1 ? V * (i % 2 ? 1 : .55) : V * Math.sqrt(Math.random()); sparks.push({ x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.9, 1.7), c: i % 2 ? k : k2, g: kind === 2 ? 130 : 60 }); } Suoni.boom(pan(X), rnd(.8, 1.4)); buzz(20); c.fillStyle = '#ffffff30'; disc(X, Y, 90); } }
    rockets = rockets.filter(r => r.t < 1); if (sparks.length > 900) sparks = sparks.slice(-900);
    for (const s of sparks) { const f = Math.exp(-1.7 * dt); s.vx *= f; s.vy = s.vy * f + s.g * dt; const x = s.x, y = s.y; s.x += s.vx * dt; s.y += s.vy * dt; s.l -= dt; if (s.l < .4 && Math.random() < .4) continue; c.globalAlpha = Math.max(0, Math.min(1, s.l)); c.strokeStyle = s.c; c.lineWidth = 2.4; line(x, y, s.x, s.y); } sparks = sparks.filter(s => s.l > 0);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#060310'; for (let i = 0; i < 11; i++) { const hh = 30 + (i * 37 % 50), W = G.w / 11; c.fillRect(i * W, G.h - hh, W + 1, hh); } c.fillStyle = '#ffc23399'; for (let i = 0; i < 11; i++) for (let j = 0; j < 2; j++) if ((i * 3 + j) % 4) c.fillRect(i * G.w / 11 + 7 + j * 11, G.h - 20, 5, 7);
    idle = rockets.length || sparks.length || fingers.size ? 0 : idle + dt; return idle < 2;
  }
});

// ---------- Arpa ----------
let strings = [], motes = []; const HARP = ['#ff5473', '#ff8a2b', '#ffc233', '#8df07a', '#35d6a0', '#52d6ff', '#6f8bff', '#a98bff', '#ff74d4', '#ff9fb5'];
const pluck = (s, y, v) => { s.v = Math.min(1, .45 + v); s.t = 0; s.y = y; Suoni.note(s.i, pan(s.x)); buzz(5); for (let i = 0; i < 6; i++) motes.push({ x: s.x, y, vx: rnd(-50, 50), vy: rnd(-90, -10), l: 1, c: s.c }); };
G.add('arpa', 'Arpa', 'Suona', {
  label: () => 'Scorri sulle corde', init() { strings = HARP.map((k, i) => ({ i, x: (i + .7) * G.w / 10.4, c: k, v: 0, t: 0, y: 0 })); motes = []; },
  action() { [0, 2, 4, 5, 7, 9, 7, 5, 4, 2, 0].forEach((n, i) => later('arpa', i * 190, () => pluck(strings[n], G.h * (.3 + .4 * Math.random()), .3))); },
  down(q) { q.lx = q.x; const s = strings.find(s => Math.abs(s.x - q.x) < 15); if (s) pluck(s, q.y, .3); },
  touch(q) { const a = Math.min(q.lx, q.x), b = Math.max(q.lx, q.x), hit = strings.filter(s => s.x > a && s.x <= b); if (q.x < q.lx) hit.reverse(); hit.forEach((s, i) => i ? later('arpa', i * 28, () => pluck(s, q.y, .4)) : pluck(s, q.y, .4)); q.lx = q.x; },
  draw(dt) {
    c.fillStyle = '#321447'; c.fillRect(0, 0, G.w, G.h); let busy = motes.length > 0; const T = i => 26 + i * G.h * .022, B = i => G.h - 26 - i * G.h * .012;
    for (const s of strings) { if (s.v > .01) { s.v *= Math.exp(-dt * 2.1); s.t += dt; busy = true; } else s.v = 0; const o = Math.sin(s.t * 75) * s.v * 13; if (s.v) { c.strokeStyle = s.c; c.globalAlpha = s.v * .35; c.lineWidth = 16; c.beginPath(); c.moveTo(s.x, T(s.i)); c.quadraticCurveTo(s.x + o, s.y, s.x, B(s.i)); c.stroke(); c.globalAlpha = 1; } c.strokeStyle = mix(s.c, '#ffffff', s.v * .7); c.lineWidth = 5 - s.i * .3; c.beginPath(); c.moveTo(s.x, T(s.i)); c.quadraticCurveTo(s.x + o, s.y || G.h / 2, s.x, B(s.i)); c.stroke(); }
    c.lineWidth = 20; c.lineCap = 'round'; for (const F of [T, B]) { c.strokeStyle = '#b5702f'; c.beginPath(); c.moveTo(8, F(-.3)); c.lineTo(G.w - 8, F(9.4)); c.stroke(); c.fillStyle = '#ffc233'; for (const s of strings) disc(s.x, F(s.i), 4.5); } c.lineCap = 'butt';
    for (const m of motes) { m.x += m.vx * dt; m.y += m.vy * dt; m.l -= dt; c.globalAlpha = Math.max(0, m.l); c.fillStyle = m.c; disc(m.x, m.y, 3); } c.globalAlpha = 1; motes = motes.filter(m => m.l > 0).slice(-120); return busy;
  }
});

// ---------- Mini home ----------
const C = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`, RR = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`, L = (d, s, w = 5, f = 'none') => `<path d="${d}" stroke="${s}" stroke-width="${w}" fill="${f}" stroke-linecap="round" stroke-linejoin="round"/>`, ink = '#2b0a18';
const HOME = [
  ['blobbi', 'Barattolo', '#ff8fa3', C(38, 56, 27, '#e8303f') + C(72, 66, 18, '#ffc233') + C(69, 33, 13, '#35d6a0') + C(30, 52, 6, '#fff') + C(47, 52, 6, '#fff') + C(31, 53, 3, ink) + C(48, 53, 3, ink) + L('M33 66q6 6 12 0', ink, 3) + C(67, 63, 3, ink) + C(77, 63, 3, ink)],
  ['pluriball', 'Pluriball', '#63b9d8', [[26, 30], [54, 30], [82, 30], [40, 54], [68, 54], [26, 78], [54, 78], [82, 78]].map(([x, y], i) => C(x - 4, y, 12, i === 4 ? '#2d6f8c' : '#c9eefb') + (i === 4 ? '' : C(x - 8, y - 4, 3.5, '#fff'))).join('')],
  ['sabbia', 'Sabbia', '#e8bd84', [16, 25, 34].map(r => C(56, 48, r + 6, 'none', 'stroke="#a8743f" stroke-width="3.5"')).join('') + C(56, 48, 15, '#6d6470') + C(51, 43, 4, '#b5abb8')],
  ['sapone', 'Sapone', '#c3b3f7', RR(18, 22, 28, 28, 5, '#f590a8') + RR(50, 22, 28, 28, 5, '#fff') + RR(18, 54, 28, 28, 5, '#fff') + RR(50, 54, 28, 28, 5, '#7fd0b0') + RR(80, 12, 9, 9, 2, '#f590a8') + RR(84, 34, 6, 6, 2, '#f590a8')],
  ['slime', 'Slime', '#8ee6a4', L('M12 24q20-14 38 0t38 0v20q-3 12-8 0t-12 6v24q-5 12-11 0V52q-6-9-11 0v12q-5 11-11 0V48q-6-7-11 2t-12-6z', '#1f9a62', 4, '#35d68a') + C(32, 32, 5, '#d5ffe6') + C(44, 28, 2.5, '#d5ffe6')],
  ['vetro', 'Vetro', '#4b5fc4', RR(18, 14, 64, 72, 6, '#cfe9ff') + L('M48 46 34 14M48 46 18 38M48 46 24 86M48 46 60 86M48 46 82 60M48 46 72 14M36 30l22 2 12 20-14 18-22-6z', '#4b5fc4', 3), 1],
  ['stagno', 'Stagno', '#1f8c8c', [10, 22, 34].map((r, i) => `<ellipse cx="50" cy="62" rx="${r}" ry="${r * .5}" fill="none" stroke="#d8fff6" stroke-width="${5 - i}"/>`).join('') + L('M50 12q-13 18-13 26a13 13 0 0 0 26 0q0-8-13-26z', '#d8fff6', 0, '#d8fff6'), 1],
  ['tastiera', 'Tastiera', '#ffc95c', RR(18, 20, 64, 64, 14, '#b06a14') + RR(18, 14, 64, 60, 14, '#ff8f5a') + RR(27, 18, 46, 44, 9, '#ffe9c7') + L('M40 48l10-22 10 22M44 41h12', ink, 5)],
  ['luci', 'Luci', '#5b3a7d', RR(28, 14, 44, 72, 12, '#ece2d3') + RR(36, 24, 28, 52, 6, '#b9aa9c') + RR(36, 48, 28, 26, 6, '#fff') + RR(47, 32, 6, 10, 3, '#ffc233') + L('M14 30l6 3M12 50h7M86 30l-6 3M88 50h-7', '#ffc233', 5), 1],
  ['spinner', 'Spinner', '#f3695b', [0, 120, 240].map(a => `<g transform="rotate(${a} 50 54)">${L('M50 54V28', '#ffe9c7', 22)}${C(50, 27, 17, '#ffe9c7')}${C(50, 27, 8, '#5a1531')}</g>`).join('') + C(50, 54, 9, '#ffc233')],
  ['fuochi', 'Fuochi', '#221650', [...Array(12)].map((_, i) => `<g transform="rotate(${i * 30} 50 48)">${L('M50 34V' + (i % 2 ? 18 : 10), ['#ff5473', '#ffc233', '#52d6ff'][i % 3], 5)}</g>`).join('') + C(50, 48, 5, '#fff'), 1],
  ['arpa', 'Arpa', '#f7a8dc', L('M16 18 84 30M16 84 84 74', '#8a4a18', 9) + ['#e8303f', '#ff8a2b', '#fff', '#1f9a62', '#4b5fc4'].map((k, i) => L(`M${24 + i * 13} ${22 + i * 2}V${80 - i * 2}`, k, 4)).join('')]
];
document.getElementById('tiles').innerHTML = HOME.map(([id, n, bg, art, light]) => `<button data-gioco="${id}" class="${light ? 'chiaro' : ''}" style="background:${bg}"><svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg>${n}</button>`).join('');
document.querySelectorAll('[data-gioco]').forEach((b, i) => b.onclick = () => { Suoni.plop(i % 6, 1.2); G.show(b.dataset.gioco); });
G.show('home');
}
