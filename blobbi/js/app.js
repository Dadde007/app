{
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- Famiglia dei blobbi: raggio, colore, nome ----------
const KINDS = [
  [16, '#ffe9c7', 'Briciola'], [22, '#ffc233', 'Pulce'], [29, '#ff8a2b', 'Cicciolo'],
  [37, '#ff5473', 'Budino'], [46, '#c8f04b', 'Panzotto'], [56, '#35d6a0', 'Polpetta'],
  [67, '#3cb9ff', 'Pacioccone'], [79, '#8f7bff', 'Bombolone'], [92, '#ff74d4', 'Mammut'],
  [108, '#e8303f', 'Maresciallo']
].map(([r, c, n]) => ({ r, c, n, light: mix(c, '#ffffff', .45), dark: mix(c, '#2b0a18', .38) }));
const TOP = KINDS.length - 1;
function mix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t))})`;
}

// ---------- Mondo: largo 360, pavimento a y=0, l'alto è negativo ----------
const W = 360, N = 28, GRAV = 1500, STEP = 1 / 120;
const COS = [...Array(N)].map((_, i) => Math.cos(i / N * 6.28319)), SIN = [...Array(N)].map((_, i) => Math.sin(i / N * 6.28319));
let H = 580, scale = 1, limit = -485;
let blobs = [], drops = [], rings = [], texts = [];
let S = { mode: 'relax', score: 0, best: { relax: 0, sfida: 0 }, seen: 0, pinch: 2, shake: 2, sound: false, drops: 0, cur: 0, next: 1 };
let aim = W / 2, holding = false, cool = 0, clock = 0, lastPlay = 0, combo = 0, comboT = 0, shakeT = 0, quake = 0, pinching = false, over = false, paused = false;

const KEY = 'blobbi-v1';
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ S, over, b: blobs.filter(b => !b.dead).map(b => [Math.round(b.x), Math.round(b.y), b.k]) })); } catch {}
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d) return;
    S = { ...S, ...d.S }; blobs = d.b.map(([x, y, k]) => make(x, y, k)); over = !!d.over;
  } catch {}
}
function make(x, y, k, from) {
  const r = KINDS[k].r;
  return { x, y, px: x, py: y, vx: 0, vy: 0, ox: 0, oy: 0, k, r: from || r, off: new Float32Array(N), vel: new Float32Array(N), happy: 0, blink: Math.random() * 5, high: 0, dead: false, hit: false };
}
const pick = () => { const q = Math.random(); return q < .32 ? 0 : q < .6 ? 1 : q < .82 ? 2 : q < .95 ? 3 : 4; };

// ---------- Suoni (spenti all'inizio: così non disturbano la serie) ----------
let ac;
function plop(k, up = 1) {
  if (!S.sound) return;
  try {
    ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, f = 620 * Math.pow(.84, k) * up;
    o.frequency.setValueAtTime(f * .6, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + .09);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .24);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .26);
  } catch {}
}
const buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };

// ---------- Fisica ----------
function step() {
  const h = STEP;
  for (const b of blobs) {
    const full = KINDS[b.k].r;
    if (b.r < full) b.r = Math.min(full, b.r + full * h * 3);
    b.vy += GRAV * h; b.px = b.x; b.py = b.y; b.x += b.vx * h; b.y += b.vy * h;
  }
  for (let it = 0; it < 5; it++) {
    for (let i = 0; i < blobs.length; i++) {
      const a = blobs[i];
      for (let j = i + 1; j < blobs.length; j++) {
        const b = blobs[j]; if (a.dead || b.dead) continue;
        let dx = b.x - a.x, dy = b.y - a.y; const R = a.r + b.r;
        if (Math.abs(dx) > R + 1 || Math.abs(dy) > R + 1) continue;
        let d = Math.hypot(dx, dy); if (d > R + 1) continue;
        if (d < .01) { dx = .01; d = .01; }
        a.hit = b.hit = true;
        if (a.k === b.k) { fuse(a, b); continue; }
        if (d >= R) continue;
        const ma = 1 / (a.r * a.r), mb = 1 / (b.r * b.r), s = (R - d) * .7 / (ma + mb), nx = dx / d, ny = dy / d;
        a.x -= nx * s * ma; a.y -= ny * s * ma; b.x += nx * s * mb; b.y += ny * s * mb;
        // attrito morbido fra gelatine
        const t = ((b.x - b.px) - (a.x - a.px)) * -ny + ((b.y - b.py) - (a.y - a.py)) * nx, f = t * .06 / (ma + mb);
        a.x += -ny * f * ma; a.y += nx * f * ma; b.x -= -ny * f * mb; b.y -= nx * f * mb;
      }
    }
    for (const b of blobs) {
      if (b.x < b.r) b.x = b.r; if (b.x > W - b.r) b.x = W - b.r;
      if (b.y > -b.r) { b.y = -b.r; b.x -= (b.x - b.px) * .06; b.hit = true; }
    }
  }
  for (const b of blobs) {
    b.vx = (b.x - b.px) / h * .997; b.vy = (b.y - b.py) / h * .997;
    const v = Math.hypot(b.vx, b.vy), m = 1300; if (v > m) { b.vx *= m / v; b.vy *= m / v; }
  }
  if (born.length || blobs.some(b => b.dead)) { blobs = blobs.filter(b => !b.dead).concat(born); born = []; }
}
let born = [];
function fuse(a, b) {
  a.dead = b.dead = true;
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, k = a.k;
  combo = comboT > 0 ? combo + 1 : 1; comboT = 1.1;
  const gain = (k + 1) * (k + 2) / 2 * combo; add(gain);
  splash(x, y, k, 8 + k * 3); plop(k, 1 + combo * .08); buzz(8 + k * 3);
  if (k === TOP) {
    add(500); say(x, y, 'BOOM! +500', 40); quake = 1; S.pinch++; S.shake++;
    for (let i = 0; i < TOP; i++) splash(20 + Math.random() * 320, -Math.random() * H * .8, i, 9);
  } else {
    const n = make(x, y, k + 1, Math.max(a.r * 1.08, 1)); n.vx = (a.vx + b.vx) / 2; n.vy = (a.vy + b.vy) / 2 - 60; n.happy = 1.1; n.hit = true;
    for (let i = 0; i < N; i++) n.vel[i] = COS[(i * 2) % N] * n.r * 3.2;
    born.push(n);
    if (k + 1 > S.seen) { S.seen = k + 1; if (k + 1 > 3) say(x, y, KINDS[k + 1].n + '!', 30); }
    else say(x, y, combo > 1 ? `+${gain}  x${combo}` : '+' + gain, 17 + Math.min(12, combo * 3));
    if (k >= 5) quake = Math.max(quake, .25 + (k - 5) * .15);
    if (k === 4) { S.pinch++; hud(); } if (k === 5) { S.shake++; hud(); }
  }
  lastWake = clock;
}
let lastWake = 0;
function add(n) { S.score += n; if (S.score > S.best[S.mode]) S.best[S.mode] = S.score; hud(); }
function say(x, y, t, size) { texts.push({ x: Math.max(70, Math.min(W - 70, x)), y, t, size, a: 1.1 }); }
function splash(x, y, k, n) {
  if (calm) n = 3;
  const r = KINDS[k].r; rings.push({ x, y, r, a: 1, c: KINDS[k].light });
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 90 + Math.random() * 230; drops.push({ x: x + Math.cos(a) * r * .7, y: y + Math.sin(a) * r * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: 2 + Math.random() * (3 + k * .5), a: 1, c: KINDS[k].c }); }
}
function burst(b) { if (b.dead) return; b.dead = true; splash(b.x, b.y, b.k, 14 + b.k * 2); plop(b.k, 1.3); }

// ---------- Comandi ----------
const cv = $('game'), cx = cv.getContext('2d');
const held = () => KINDS[S.cur].r;
const clampAim = x => Math.max(held() + 2, Math.min(W - held() - 2, x));
const pos = e => { const q = cv.getBoundingClientRect(); return [(e.clientX - q.left) / scale - 8, (e.clientY - q.top) / scale - H - 4]; };
const stage = $('stage');
stage.addEventListener('pointerdown', e => {
  if (paused || over) return; lastPlay = clock; const [x, y] = pos(e);
  if (pinching) {
    const b = blobs.find(b => Math.hypot(b.x - x, b.y - y) < b.r + 8);
    if (b) { burst(b); S.pinch--; add(b.k + 1); buzz(15); save(); }
    setPinch(false); hud(); return;
  }
  holding = true; try { stage.setPointerCapture(e.pointerId); } catch {} aim = clampAim(x);
});
stage.addEventListener('pointermove', e => { if (holding || e.pointerType === 'mouse') aim = clampAim(pos(e)[0]); });
stage.addEventListener('pointerup', () => { if (holding) { holding = false; drop(); } });
stage.addEventListener('pointercancel', () => holding = false);
for (const t of ['touchmove', 'gesturestart']) document.addEventListener(t, e => { if (!e.target.closest?.('.sheet')) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  if (paused || over || e.target.closest('button')) return;
  if (e.key === 'ArrowLeft') aim = clampAim(aim - 14); else if (e.key === 'ArrowRight') aim = clampAim(aim + 14);
  else if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); drop(); } else return;
  lastPlay = clock;
});
function drop() {
  if (cool > 0 || over || paused) return;
  const b = make(clampAim(aim), spawnY(), S.cur); b.vy = 120; blobs.push(b);
  S.cur = S.next; S.next = pick(); S.drops++; cool = .42; aim = clampAim(aim); lastPlay = clock;
  plop(1, .7); hud(); save();
}
const spawnY = () => -H + 40;
function setPinch(v) { pinching = v; $('pinch').classList.toggle('on', v); $('pinch').firstElementChild.textContent = v ? 'Tocca un blobbo' : 'Pizzico'; }
$('pinch').onclick = () => { if (S.pinch > 0 && blobs.length) setPinch(!pinching); };
$('shake').onclick = () => {
  if (S.shake < 1 || !blobs.length || shakeT > 0) return;
  S.shake--; shakeT = .9; quake = calm ? 0 : .5; lastPlay = clock; buzz([20, 40, 20]); hud(); save();
};

// ---------- Punteggi e pannelli ----------
function hud() {
  $('score').textContent = S.score.toLocaleString('it'); $('best').textContent = S.best[S.mode].toLocaleString('it');
  $('pinchN').textContent = S.pinch; $('shakeN').textContent = S.shake;
  $('pinch').disabled = S.pinch < 1; $('shake').disabled = S.shake < 1;
  $('hint').classList.toggle('off', S.drops > 1);
  const n = $('next'), c = n.getContext('2d'); c.clearRect(0, 0, 132, 132); c.save(); c.translate(66, 66); const z = 132 / 48 * (.9 - S.next * .1); c.scale(z, z); draw(c, make(0, 0, S.next), 1); c.restore();
}
function menu(open) {
  paused = open; $('menu').hidden = !open; setPinch(false); if (!open) return;
  document.querySelectorAll('[data-mode]').forEach(b => { b.classList.toggle('on', b.dataset.mode === S.mode); b.setAttribute('aria-pressed', b.dataset.mode === S.mode); });
  $('sound').lastElementChild.textContent = S.sound ? 'Accesi' : 'Spenti'; $('sound').setAttribute('aria-pressed', S.sound);
  const f = $('family'), w = f.clientWidth, d = Math.min(3, devicePixelRatio || 1); f.width = w * d; f.height = 150 * d;
  const c = f.getContext('2d'); c.scale(d, d); c.textAlign = 'center'; c.font = '13px "Lilita One",sans-serif';
  KINDS.forEach((k, i) => {
    const x = w / 5 * (i % 5 + .5), y = i < 5 ? 28 : 104, known = i <= Math.max(S.seen, 3), z = (13 + i * .9) / k.r;
    c.save(); c.translate(x, y); c.scale(z, z);
    if (known) draw(c, make(0, 0, i), 1); else { c.fillStyle = '#2b0a18'; c.beginPath(); c.arc(0, 0, k.r, 0, 7); c.fill(); }
    c.restore(); c.fillStyle = '#ffe9c7'; c.fillText(known ? k.n : '?', x, y + 37);
  });
}
function reset() { blobs = []; born = []; drops = []; texts = []; S.score = 0; S.pinch = S.shake = 2; S.cur = 0; S.next = pick(); over = false; combo = 0; $('over').hidden = true; hud(); save(); }
$('menuBtn').onclick = () => menu(true); $('close').onclick = () => menu(false);
$('menu').onclick = e => { if (e.target === $('menu')) menu(false); };
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { if (S.mode !== b.dataset.mode) { S.mode = b.dataset.mode; reset(); } menu(true); });
$('sound').onclick = () => { S.sound = !S.sound; plop(2); menu(true); save(); };
$('restart').onclick = () => { reset(); menu(false); };
$('again').onclick = reset;
$('toRelax').onclick = () => { S.mode = 'relax'; S.best.relax = Math.max(S.best.relax, S.score); over = false; $('over').hidden = true; room(); hud(); save(); };
function gameOver() {
  over = true; holding = false; setPinch(false); $('finScore').textContent = S.score.toLocaleString('it');
  $('finNote').textContent = S.score > 0 && S.score >= S.best.sfida ? 'punti: nuovo record!' : 'punti'; $('over').hidden = false; save();
}
function room() { // Relax: invece di perdere, scoppiano i più piccoli e quelli in cima
  [...blobs].sort((a, b) => a.k - b.k).slice(0, 6).forEach(burst); blobs.filter(b => b.y - b.r < limit + 30).forEach(burst);
  blobs = blobs.filter(b => !b.dead); say(W / 2, -H * .6, 'Facciamo spazio', 28); quake = .3;
}

// ---------- Disegno ----------
function shape(b, dt) { // gelatina: 28 punti a molla che si schiacciano sui vicini
  const R = b.r * 1.06, ax = b.vx - b.ox, ay = b.vy - b.oy; b.ox = b.vx; b.oy = b.vy;
  const planes = [];
  const near = (d, nx, ny) => { if (d < R) planes.push([Math.max(d, b.r * .6), nx, ny]); };
  near(-b.y, 0, 1); near(b.x, -1, 0); near(W - b.x, 1, 0);
  for (const o of blobs) if (o !== b) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy); if (d < (b.r + o.r) * 1.07 && d > 1) near(d * b.r / (b.r + o.r), dx / d, dy / d); }
  const kick = Math.min(1, 700 / (Math.hypot(ax, ay) + 1)) * .35;
  for (let i = 0; i < N; i++) {
    let t = R; for (const [d, x, y] of planes) { const c = COS[i] * x + SIN[i] * y; if (c > .15) t = Math.min(t, d / c); }
    b.vel[i] -= (COS[i] * ax + SIN[i] * ay) * kick * (planes.length ? .5 : .2);
    const l = b.off[(i + N - 1) % N], r = b.off[(i + 1) % N], goal = t - b.r;
    b.vel[i] += ((goal - b.off[i]) * 520 + ((l + r) / 2 - b.off[i]) * 700) * dt; b.vel[i] *= Math.exp(-11 * dt);
  }
  for (let i = 0; i < N; i++) b.off[i] = Math.max(-b.r * .4, Math.min(b.r * .3, b.off[i] + b.vel[i] * dt));
}
function draw(c, b, awake, lx = 0, ly = 0) {
  const K = KINDS[b.k], r = b.r, P = i => { i = (i + N) % N; const q = r + b.off[i]; return [COS[i] * q, SIN[i] * q]; };
  c.beginPath();
  for (let i = 0; i < N; i++) { const [x, y] = P(i), [u, v] = P(i + 1); if (!i) c.moveTo((x + P(-1)[0]) / 2, (y + P(-1)[1]) / 2); c.quadraticCurveTo(x, y, (x + u) / 2, (y + v) / 2); }
  c.closePath();
  const g = c.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r * 1.1); g.addColorStop(0, K.light); g.addColorStop(.45, K.c); g.addColorStop(1, K.dark);
  c.fillStyle = g; c.fill(); c.strokeStyle = K.light; c.globalAlpha = .35; c.lineWidth = Math.max(1, r * .035); c.stroke();
  // riflessi
  c.fillStyle = '#fff'; c.globalAlpha = .55; c.beginPath(); c.ellipse(-r * .42, -r * .56, r * .22, r * .11, -.6, 0, 7); c.fill();
  c.globalAlpha = .2; c.beginPath(); c.ellipse(r * .1, r * .7, r * .42, r * .1, 0, 0, 7); c.fill(); c.globalAlpha = 1;
  // faccia
  const k = b.k, ink = '#2b0a18', e = r * (k === 0 ? .15 : .2 - k * .006), gap = r * (.3 + (k % 3) * .04), ey = -r * .06, joy = b.happy > 0;
  c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = Math.max(1.4, r * .06);
  const shut = !awake || (b.blink % 4.5) < .13;
  for (const s of [-1, 1]) {
    const x = s * gap;
    if (joy) { c.beginPath(); c.arc(x, ey + e * .4, e, 3.4, 6.02); c.stroke(); }
    else if (shut) { c.beginPath(); c.arc(x, ey - e * .2, e, .4, 2.74); c.stroke(); }
    else if (k === 0) { c.fillStyle = ink; c.beginPath(); c.arc(x, ey, e, 0, 7); c.fill(); }
    else {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, ey, e * 1.15, 0, 7); c.fill();
      c.fillStyle = ink; c.beginPath(); c.arc(x + lx * e * .45, ey + ly * e * .45, e * .66, 0, 7); c.fill();
    }
    if (k === 3 || k === 5 || k === 8) { c.fillStyle = '#fff'; c.globalAlpha = .35; c.beginPath(); c.ellipse(s * r * .6, r * .2, r * .13, r * .08, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
    if (k === 4 || k === 7) { c.beginPath(); c.moveTo(x - s * e, ey - e * 1.5); c.lineTo(x + s * e, ey - e * (k === 7 ? 2.1 : 1.8)); c.stroke(); }
  }
  const my = r * .3; c.fillStyle = ink; c.beginPath();
  if (joy) { c.arc(0, my - r * .04, r * .2, 0, 3.1416); c.closePath(); c.fill(); }
  else if (!awake) { c.arc(0, my + r * .06, r * .06, 0, 7); c.fill(); }
  else if (b.high > .3) { c.ellipse(0, my + r * .05, r * .1, r * .14, 0, 0, 7); c.fill(); }
  else { c.arc(0, my - r * .1, r * .17, .35, 2.79); c.stroke(); }
  if (k === 6 && !joy) { c.fillStyle = '#fff'; c.fillRect(-r * .05, my + r * .06, r * .1, r * .1); }
  if (k === 9) { // baffi e berretto del Maresciallo
    c.fillStyle = ink; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, r * .15); c.quadraticCurveTo(s * r * .3, r * .08, s * r * .44, r * .3); c.quadraticCurveTo(s * r * .2, r * .36, 0, r * .22); c.fill(); }
    c.fillStyle = '#241a4d'; c.beginPath(); c.moveTo(-r * .52, -r * .5); c.quadraticCurveTo(-r * .85, -r * .95, 0, -r * 1.02); c.quadraticCurveTo(r * .85, -r * .95, r * .52, -r * .5); c.closePath(); c.fill();
    c.fillStyle = '#ffc233'; c.fillRect(-r * .52, -r * .56, r * 1.04, r * .09); c.beginPath();
    for (let i = 0; i < 10; i++) { const a = i * .6283 - 1.5708, q = r * (i % 2 ? .055 : .13); c.lineTo(Math.cos(a) * q, -r * .77 + Math.sin(a) * q); } c.fill();
    c.fillStyle = '#120a26'; c.beginPath(); c.ellipse(0, -r * .44, r * .5, r * .09, 0, 0, 7); c.fill();
  }
}
function render(dt) {
  const d = cv.width / cv.clientWidth; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height);
  const q = calm ? 0 : quake * 7; cx.setTransform(scale * d, 0, 0, scale * d, (8 + (Math.random() - .5) * q) * scale * d, (H + 4 + (Math.random() - .5) * q) * scale * d);
  // barattolo
  const top = limit;
  cx.fillStyle = '#1a0510b3'; cx.beginPath(); cx.roundRect(-3, top - 14, W + 6, -top + 17, [10, 10, 20, 20]); cx.fill();
  cx.strokeStyle = '#ffe9c766'; cx.lineWidth = 3; cx.stroke();
  const danger = blobs.reduce((m, b) => Math.max(m, b.high), 0);
  cx.setLineDash([5, 9]); cx.lineWidth = 2; cx.strokeStyle = danger > .3 ? '#ffc233' : '#ffe9c744'; cx.beginPath(); cx.moveTo(6, top); cx.lineTo(W - 6, top); cx.stroke();
  const awake = clock - lastPlay < 14, hy = spawnY();
  if (!over && !pinching) { cx.strokeStyle = '#ffe9c733'; cx.beginPath(); cx.moveTo(aim, hy + held()); cx.lineTo(aim, -4); cx.stroke(); }
  cx.setLineDash([]);
  for (const r of rings) { cx.globalAlpha = r.a * .6; cx.strokeStyle = r.c; cx.lineWidth = 5 * r.a; cx.beginPath(); cx.arc(r.x, r.y, r.r, 0, 7); cx.stroke(); } cx.globalAlpha = 1;
  for (const b of blobs) {
    let lx = aim - b.x, ly = hy - b.y; const l = Math.hypot(lx, ly) || 1;
    cx.save(); cx.translate(b.x, b.y); cx.rotate(Math.max(-.35, Math.min(.35, b.vx / 500))); draw(cx, b, awake, lx / l, ly / l);
    if (pinching) { cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.setLineDash([4, 5]); cx.beginPath(); cx.arc(0, 0, b.r - 2, 0, 7); cx.stroke(); cx.setLineDash([]); }
    cx.restore();
  }
  if (!awake) { cx.fillStyle = '#ffe9c7'; cx.textAlign = 'center'; blobs.filter(b => b.k > 2).slice(0, 4).forEach((b, i) => { const t = (clock * .35 + i * .3) % 1; cx.globalAlpha = 1 - t; cx.font = `${12 + t * 12}px "Lilita One",sans-serif`; cx.fillText('z', b.x + b.r * .5 + t * 12, b.y - b.r * .5 - t * 34); }); cx.globalAlpha = 1; }
  if (!over) { const z = cool > 0 ? Math.max(.05, 1 - cool / .42) : 1, bob = Math.sin(clock * 3) * 2; cx.save(); cx.translate(aim, hy + bob); cx.scale(z * (holding ? 1.08 : 1), z * (holding ? .94 : 1)); draw(cx, make2(S.cur), awake, 0, 1); cx.restore(); }
  for (const p of drops) { cx.globalAlpha = Math.min(1, p.a * 1.5); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); }
  cx.textAlign = 'center'; cx.lineJoin = 'round';
  for (const t of texts) { cx.globalAlpha = Math.min(1, t.a * 2); cx.font = `${t.size}px "Lilita One",sans-serif`; cx.strokeStyle = '#2b0a18'; cx.lineWidth = 6; cx.strokeText(t.t, t.x, t.y); cx.fillStyle = '#ffe9c7'; cx.fillText(t.t, t.x, t.y); } cx.globalAlpha = 1;
}
const cache = []; const make2 = k => { const b = cache[k] ||= make(0, 0, k); b.blink = clock; return b; };

// ---------- Ciclo ----------
let last = 0, acc = 0, skip = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (paused) { last = now; return; }
  if (clock - lastPlay > 16 && clock - lastWake > 6 && (skip = (skip + 1) % 4)) return; // blobbi addormentati: meno batteria
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); render(dt);
}
function tick(dt) {
  clock += dt; cool -= dt; comboT -= dt; quake = Math.max(0, quake - dt * 1.6);
  if (shakeT > 0) { shakeT -= dt; for (const b of blobs) { b.vx += (Math.sin(clock * 34) * 2600 + (Math.random() - .5) * 3500) * dt; b.vy -= Math.random() * 3300 * dt; } }
  acc += dt; while (acc >= STEP) { if (!over) step(); acc -= STEP; }
  for (const b of blobs) { shape(b, dt / 2); shape(b, dt / 2); b.happy -= dt; b.blink += dt; b.high = b.hit && b.y - b.r < limit && shakeT <= 0 ? b.high + dt : 0; }
  if (!over && blobs.some(b => b.high > 1.6)) { if (S.mode === 'relax') { room(); save(); } else gameOver(); }
  for (const p of drops) { p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a -= dt * 1.5; if (p.y > -2) { p.y = -2; p.vx *= .8; p.vy = 0; } }
  for (const r of rings) { r.r += 130 * dt; r.a -= dt * 2.6; } for (const t of texts) { t.y -= 36 * dt; t.a -= dt; }
  drops = drops.filter(p => p.a > 0).slice(-220); rings = rings.filter(r => r.a > 0); texts = texts.filter(t => t.a > 0);
}
function size() {
  const w = stage.clientWidth, h = stage.clientHeight, cw = Math.min(w, h / 1.35), d = Math.min(3, devicePixelRatio || 1);
  if (!w || !h) return;
  scale = cw / (W + 16); H = h / scale - 10; limit = -(H - 92);
  cv.style.width = cw + 'px'; cv.style.height = h + 'px'; cv.width = cw * d; cv.height = h * d;
}
const watcher = new ResizeObserver(size); watcher.observe(stage);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); }); addEventListener('pagehide', save);
S.next = pick(); load(); size(); hud(); if (over) gameOver();
document.fonts?.load('20px "Lilita One"').then(hud, () => {});
requestAnimationFrame(frame);
try { if (location.protocol === 'https:' && location.hostname.endsWith('github.io')) navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch {}
}
