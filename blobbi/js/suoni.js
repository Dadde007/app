// Suoni ASMR creati al volo dal telefono: nessun file audio da scaricare.
window.Suoni = (() => {
  let ac, out, white, sandGain, sandBand, on = true;
  try { on = localStorage.getItem('blobbi-suoni') !== 'no'; } catch {}
  const R = (a, b) => a + Math.random() * (b - a);
  function build(ctx) {
    ac = ctx;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 5; comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = 3; out.connect(comp);
    // stanza piccola e morbida
    const n = ac.sampleRate, ir = ac.createBuffer(2, n * .4 | 0, n);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { l += (Math.random() * 2 - 1 - l) * .35; d[i] = l * Math.pow(1 - i / d.length, 3); } }
    const rev = ac.createConvolver(), wet = ac.createGain(); rev.buffer = ir; wet.gain.value = .28; out.connect(rev).connect(wet).connect(comp);
    white = ac.createBuffer(1, n * 2, n); const w = white.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    // fruscio continuo della sabbia, muto finché non si trascina
    const s = ac.createBufferSource(); s.buffer = white; s.loop = true; sandBand = ac.createBiquadFilter(); sandBand.type = 'bandpass'; sandBand.frequency.value = 1500; sandBand.Q.value = .6;
    sandGain = ac.createGain(); sandGain.gain.value = 0; s.connect(sandBand).connect(sandGain).connect(out); s.start();
  }
  function ready() {
    if (!on) return false;
    try {
      if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} build(new (window.AudioContext || window.webkitAudioContext)()); }
      if (ac.state !== 'running' && ac.resume) ac.resume()?.catch?.(() => {});
      return true;
    } catch { return false; }
  }
  const place = pan => { if (!ac.createStereoPanner) return out; const p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); p.connect(out); return p; };
  function hiss(t, dur, type, f, q, vol, to) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = white; b.type = type; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.004, dur * .2)); g.gain.exponentialRampToValueAtTime(vol * .012, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .015);
    s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 1.7, dur + .02);
  }
  function tone(t, dur, f1, f2, vol, to) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur * .7);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(vol * .012, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .015);
    o.connect(g).connect(to); o.start(t); o.stop(t + dur + .02);
  }
  const play = f => (...a) => { if (ready()) try { f(ac.currentTime + .002, ...a); } catch {} };
  const api = {
    pop: play((t, pan = 0) => { const p = place(pan), k = R(.85, 1.2); hiss(t, .03, 'bandpass', 2300 * k, .9, 1, p); tone(t, .08, 430 * k, 130 * k, .6, p); hiss(t + .012, .1, 'highpass', 5200, .5, .06, p); }),
    crunch: play((t, pan = 0) => { const p = place(pan); tone(t, .07, R(150, 210), 85, .4, p); for (let i = 0, n = 6 + Math.random() * 4; i < n; i++) hiss(t + Math.random() ** 1.6 * .13, R(.006, .024), 'bandpass', R(900, 4600), 2.2, R(.25, .8), p); }),
    plop: play((t, k = 1, up = 1) => { const f = 330 * Math.pow(.88, k) * up; tone(t, .16, f * .55, f * 1.7, .5, out); tone(t + .05, .12, f * .9, f * 2.3, .16, out); hiss(t, .09, 'lowpass', 900, .8, .22, out); }),
    tap: play((t, k = 1) => { tone(t, .09, 190 * Math.pow(.92, k), 90 * Math.pow(.95, k), .22, out); hiss(t, .05, 'lowpass', 600, .7, .1, out); }),
    grain: play((t, pan = 0) => hiss(t, R(.004, .014), 'bandpass', R(2500, 7000), 3, R(.04, .16), place(pan))),
    squish: play((t, pan = 0) => { const p = place(pan), f = R(180, 420); tone(t, .09, f, f * R(1.4, 2.4), .16, p); hiss(t, .1, 'lowpass', R(500, 1100), 3, .22, p); if (Math.random() < .3) tone(t + .05, .04, f * 2, f * 3.4, .1, p); }),
    glass: play((t, pan = 0, big) => { const p = place(pan); hiss(t, .03, 'highpass', 3500, .7, .5, p); for (let i = 0; i < (big ? 9 : 4); i++) { const f = R(2100, 6400); tone(t + (big ? Math.random() ** 1.5 * .35 : i * .006), R(.08, .28), f, f * .995, big ? .07 : .06, p); } if (big) hiss(t, .22, 'highpass', 4200, .6, .25, p); }),
    drop: play((t, n = 0, pan = 0) => { const p = place(pan), f = 392 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][n % 10] / 12); tone(t, .09, f * .8, f * 1.5, .22, p); tone(t + .05, .5, f * 1.5, f * 1.5, .12, p); hiss(t, .04, 'bandpass', 1800, 1, .12, p); }),
    key: play((t, down, pan = 0) => { const p = place(pan), k = R(.93, 1.07); if (down) { tone(t, .06, 240 * k, 120 * k, .5, p); hiss(t, .022, 'bandpass', 1500 * k, 1.4, .7, p); hiss(t + .012, .03, 'lowpass', 700, 1, .5, p); } else { hiss(t, .014, 'bandpass', 2900 * k, 1.6, .3, p); tone(t, .03, 420 * k, 300 * k, .1, p); } }),
    clack: play((t, up, pan = 0) => { const p = place(pan), k = up ? 1.15 : .9; hiss(t, .012, 'bandpass', 3400 * k, 2, .9, p); hiss(t + .022, .03, 'bandpass', 1300 * k, 1.6, .9, p); tone(t + .022, .06, 210 * k, 130 * k, .4, p); }),
    tick: play((t, v = 1) => hiss(t, .008, 'bandpass', 2600 + v * 1500, 3, .12 + v * .1, out)),
    boom: play((t, pan = 0, size = 1) => { const p = place(pan); tone(t, .5, 110 / size, 38, .55, p); hiss(t, .35, 'lowpass', 700, .7, .5, p); for (let i = 0; i < 16; i++) hiss(t + .25 + Math.random() * .8, .008, 'bandpass', R(2500, 6500), 2, R(.05, .22), p); }),
    whistle: play((t, pan = 0) => { const p = place(pan); tone(t, .5, 500, 1250, .035, p); hiss(t, .5, 'bandpass', 1600, 2, .07, p); }),
    note: play((t, n = 0, pan = 0) => { const p = place(pan), f = 196 * Math.pow(2, (Math.floor(n / 5) * 12 + [0, 2, 4, 7, 9][n % 5]) / 12); tone(t, 2, f, f, .3, p); tone(t, 1.1, f * 2, f * 2, .11, p); tone(t, .45, f * 3, f * 3, .06, p); tone(t, .2, f * 5.01, f * 5, .03, p); hiss(t, .02, 'bandpass', 1800, 1, .12, p); }),
    sand(speed, deep) { // 0 = silenzio, 1 = veloce
      if (!ac || !sandGain) { if (!speed || !ready()) return; }
      const t = ac.currentTime, v = on ? Math.min(1, speed) : 0;
      sandGain.gain.setTargetAtTime(v * .06, t, v ? .04 : .09); sandBand.frequency.setTargetAtTime((deep ? 500 : 1100) + v * (deep ? 500 : 1900), t, .06);
    },
    get on() { return on; },
    set on(v) { on = v; try { localStorage.setItem('blobbi-suoni', v ? 'si' : 'no'); } catch {} if (!v) api.sand(0); else ready(); dispatchEvent(new Event('suoni')); },
    _test: c => { on = true; build(c); }
  };
  // iPhone sblocca l'audio solo dopo un tocco completo
  for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, () => { if (on && (!ac || ac.state !== 'running')) ready(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) api.sand(0); });
  return api;
})();
