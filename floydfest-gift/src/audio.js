import { clamp, lerp } from './road.js';
export const BANDS = 64, ROWS = 128;
export class Radio {
  constructor() { this.data = new Uint8Array(BANDS * ROWS); this.row = 0; this.acc = 0; this.level = new Float32Array(BANDS); this.bass = 0; this.amp = 0; this.max = 90; this.muted = false; this.dead = 0; this.players = new Map(); this.cur = null; this.onstate = () => {}; }
  start() {
    if (this.ctx) return; const A = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); A.resume();
    const G = v => { const g = A.createGain(); g.gain.value = v; return g; }, F = (t, f, q = .7) => { const b = A.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b; };
    this.out = G(this.muted ? 0 : 1); const comp = A.createDynamicsCompressor(); comp.threshold.value = -10; this.out.connect(comp).connect(A.destination);
    this.an = A.createAnalyser(); this.an.fftSize = 2048; this.an.smoothingTimeConstant = .72; this.freq = new Uint8Array(this.an.frequencyBinCount);
    this.hp = F('highpass', 20); this.lp = F('lowpass', 19000); this.bus = G(1); this.hp.connect(this.lp).connect(this.bus); this.bus.connect(this.an); this.music = G(.9); this.bus.connect(this.music).connect(this.out);
    // the valley: two long echoes, opened up at the festival
    this.wet = G(0); const d1 = A.createDelay(2), d2 = A.createDelay(2), fb = G(.36), lp = F('lowpass', 2400); d1.delayTime.value = .34; d2.delayTime.value = .61; this.bus.connect(this.wet).connect(d1); d1.connect(lp).connect(d2); d2.connect(fb).connect(d1); const w = G(.55); d1.connect(w); d2.connect(w); w.connect(this.out);
    const nb = A.createBuffer(1, A.sampleRate * 3, A.sampleRate), n = nb.getChannelData(0); let br = 0; for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1; const loop = b => { const s = A.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
    this.st = G(0); const sf = F('bandpass', 1900, .6); this.sf = sf; loop(nb).connect(sf).connect(this.st).connect(this.out);
    this.eng = G(0); this.o1 = A.createOscillator(); this.o2 = A.createOscillator(); this.o1.type = 'sawtooth'; this.o2.type = 'triangle'; this.o1.frequency.value = 44; this.o2.frequency.value = 66; const el = F('lowpass', 130); this.o1.connect(el); this.o2.connect(el); this.o1.start(); this.o2.start(); const rd = F('lowpass', 420), rg = G(.35); loop(nb).connect(rd).connect(rg).connect(el); el.connect(this.eng).connect(this.out);
    this.cr = G(0); const co = A.createOscillator(), cg = G(0), c2 = A.createOscillator(), cg2 = G(0); co.frequency.value = 4300; c2.frequency.value = 3850; const l1 = A.createOscillator(), l2 = A.createOscillator(), m1 = G(.5), m2 = G(.5); l1.type = 'square'; l1.frequency.value = 15; l2.frequency.value = .8; l1.connect(m1).connect(cg.gain); l2.connect(m2).connect(cg2.gain); co.connect(cg).connect(cg2).connect(this.cr); this.cr.connect(this.out); for (const o of [co, l1, l2]) o.start();
    this.carolGain = G(0); this.carolGain.connect(this.hp); this.applyMute();
  }
  // "Silent Night" (1818), finger-picked on plucked strings made from noise
  carol() {
    const sr = 22050, e = .27, N = { C3: 130.8, E3: 164.8, F3: 174.6, G3: 196, A3: 220, B3: 246.9, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G2: 98, F2: 87.3 };
    const mel = 'G4 3 A4 1 G4 2 E4 6 G4 3 A4 1 G4 2 E4 6 D5 4 D5 2 B4 6 C5 4 C5 2 G4 6 A4 4 A4 2 C5 3 B4 1 A4 2 G4 3 A4 1 G4 2 E4 6 A4 4 A4 2 C5 3 B4 1 A4 2 G4 3 A4 1 G4 2 E4 6 D5 4 D5 2 F5 3 D5 1 B4 2 C5 6 E5 6 C5 2 G4 2 E4 2 G4 3 F4 1 D4 2 C4 12'.split(' ');
    const ch = 'C C C C G G C C F C F C F C F C G G C C C G C C'.split(' '), sh = { C: ['C3', 'G3', 'C4', 'E4', 'C4', 'G3'], G: ['G2', 'D4', 'G3', 'B3', 'D4', 'G3'], F: ['F2', 'A3', 'C4', 'F4', 'C4', 'A3'] };
    const out = new Float32Array(sr * e * 152 | 0); const pluck = (f, t, v, len) => { const p = Math.round(sr / f), b = new Float32Array(p); let l = 0; for (let i = 0; i < p; i++) { l = lerp(Math.random() * 2 - 1, l, .45); b[i] = l; } const o = t * sr | 0, n = len * sr | 0; let y = 0; for (let i = 0; i < n && o + i < out.length; i++) { const k = i % p, x = b[k]; b[k] = .4985 * (x + b[(k + 1) % p]); y = x; out[o + i] += y * v * Math.min(1, (n - i) / 800); } };
    let t = 0; for (let i = 0; i < mel.length; i += 2) { pluck(N[mel[i]], t * e, .62, 2.6); t += +mel[i + 1]; } ch.forEach((c, i) => sh[c].forEach((n, k) => pluck(N[n], (i * 6 + k) * e, k ? .2 : .34, 2.2)));
    const b = this.ctx.createBuffer(1, out.length, sr); b.getChannelData(0).set(out); this.cs = this.ctx.createBufferSource(); this.cs.buffer = b; this.cs.loop = true; this.cs.connect(this.carolGain); this.cs.start(); this.tune(.16, 3); this.carolGain.gain.linearRampToValueAtTime(1.5, this.ctx.currentTime + 1.6); this.carolOn = true;
  }
  stopCarol(t = 1) { if (!this.carolOn) return; this.carolOn = false; const g = this.carolGain.gain, n = this.ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + t); this.cs.stop(n + t + .1); }
  tune(k = .13, hold = .55) {                                             // static, then the station comes in clear
    const n = this.ctx.currentTime, s = this.st.gain; s.cancelScheduledValues(n); s.setValueAtTime(s.value, n); s.linearRampToValueAtTime(k, n + .06); s.setValueAtTime(k, n + hold * .5); s.exponentialRampToValueAtTime(.0006, n + hold + 1.5); s.linearRampToValueAtTime(0, n + hold + 1.6);
    const f = this.sf.frequency; f.cancelScheduledValues(n); f.setValueAtTime(700, n); f.exponentialRampToValueAtTime(3400, n + .35); f.exponentialRampToValueAtTime(1500, n + 1.3);
    const h = this.hp.frequency, l = this.lp.frequency; for (const [p, a, b] of [[h, 480, 24], [l, 2100, 19000]]) { p.cancelScheduledValues(n); p.setValueAtTime(a, n); p.setValueAtTime(a, n + .9); p.exponentialRampToValueAtTime(b, n + 3.4); }
  }
  load(act) {
    let P = this.players.get(act.id); if (P) return P; P = { act, vol: 0, want: 0, ok: null, tries: 0 }; this.players.set(act.id, P); this.grab(P, act.src); return P;
  }
  grab(P, url) {
    P.tries++; fetch(url).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => { P.raw = b; this.decode(P); }).catch(() => {
      if (P.tries > 1) { P.ok = false; this.onstate(); return; }          // preview links can change, so ask for a fresh one once
      const cb = 'cb' + P.act.id, s = document.createElement('script'), fail = () => { P.ok = false; this.onstate(); }; window[cb] = r => { delete window[cb]; const u = r.results && r.results[0] && r.results[0].previewUrl; u ? this.grab(P, u) : fail(); }; s.src = `https://itunes.apple.com/lookup?id=${P.act.id}&callback=${cb}`; s.onerror = fail; document.head.append(s); });
  }
  decode(P) { if (!this.ctx || !P.raw || P.buf) return; const r = P.raw; P.raw = null; this.ctx.decodeAudioData(r, b => { P.buf = b; P.ok = true; if (P.want) this.begin(P); this.onstate(); }, () => { P.ok = false; this.onstate(); }); }
  begin(P) { this.end(P); const A = this.ctx; P.src = A.createBufferSource(); P.src.buffer = P.buf; P.src.loop = true; P.g = A.createGain(); P.g.gain.value = 0; P.src.connect(P.g).connect(this.hp); P.t0 = A.currentTime; P.vol = 0; P.src.start(); }
  end(P) { if (P.src) { try { P.src.stop(); } catch { } P.src.disconnect(); P.g.disconnect(); P.src = P.g = null; } }
  play(act, quiet) {
    if (!this.ctx) return; if (this.cur && this.cur.act === act && this.cur.want) return; this.stopCarol(.7); const P = this.load(act); if (this.cur && this.cur !== P) this.cur.want = 0; this.cur = P; P.want = 1; P.used = this.ctx.currentTime; if (P.ok === false) { P.ok = null; P.tries = 0; this.grab(P, act.src); }
    if (!quiet) this.tune(); if (P.buf) this.begin(P); else this.decode(P); this.onstate();
    const old = [...this.players.values()].filter(x => x.buf && !x.want && !x.src).sort((a, b) => (a.used || 1e9) - (b.used || 1e9)); while (old.length > 6) this.players.delete(old.shift().act.id);
  }
  stop() { if (this.cur) this.cur.want = 0; this.cur = null; this.onstate(); }
  hold(p) { this.held = p; if (!this.ctx) return; if (p) this.ctx.suspend(); else this.ctx.resume(); }
  applyMute() { if (this.ctx) this.out.gain.setTargetAtTime(this.muted ? 0 : 1, this.ctx.currentTime, .05); }
  honk() { if (!this.ctx) return; const A = this.ctx, n = A.currentTime; for (const [t, d] of [[0, .13], [.2, .34]]) for (const f of [392, 494]) { const o = A.createOscillator(), g = A.createGain(), l = A.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 1700; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, n + t); g.gain.linearRampToValueAtTime(.075, n + t + .015); g.gain.setValueAtTime(.075, n + t + d); g.gain.linearRampToValueAtTime(0, n + t + d + .05); o.connect(l).connect(g).connect(this.out); o.start(n + t); o.stop(n + t + d + .1); } }
  crank() { const A = this.ctx, n = A.currentTime; const o = A.createOscillator(), g = A.createGain(), l = A.createBiquadFilter(), v = A.createOscillator(), vg = A.createGain(); l.type = 'lowpass'; l.frequency.value = 700; o.type = 'sawtooth'; o.frequency.setValueAtTime(78, n); o.frequency.setValueAtTime(92, n + .75); o.frequency.exponentialRampToValueAtTime(150, n + 1.05); o.frequency.exponentialRampToValueAtTime(52, n + 1.9); v.type = 'square'; v.frequency.value = 9; vg.gain.value = 26; v.connect(vg).connect(o.frequency); vg.gain.setValueAtTime(26, n + .75); vg.gain.linearRampToValueAtTime(0, n + .85); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(.2, n + .04); g.gain.setValueAtTime(.2, n + .75); g.gain.linearRampToValueAtTime(.34, n + 1); g.gain.linearRampToValueAtTime(0, n + 2); o.connect(l).connect(g).connect(this.out); o.start(n); v.start(n); o.stop(n + 2.1); v.stop(n + 2.1); }
  update(dt, speed, crickets, wet, t) {
    if (this.ctx) {
      const n = this.ctx.currentTime; this.eng.gain.setTargetAtTime(speed > .02 ? .10 + speed * .05 : (this.idle ? .05 : 0), n, .3); this.o1.frequency.setTargetAtTime(38 + speed * 16, n, .4); this.o2.frequency.setTargetAtTime(57 + speed * 24, n, .4); this.cr.gain.setTargetAtTime(crickets * .012, n, .5); this.wet.gain.setTargetAtTime(wet, n, .8);
      for (const P of this.players.values()) { if (!P.g) continue; P.vol = clamp(P.vol + (P.want ? dt / .7 : -dt / .8)); const d = P.buf.duration, c = (n - P.t0) % d; P.g.gain.value = P.vol * clamp(c / .25) * clamp((d - c - .03) / 1.1); if (!P.want && P.vol <= 0) this.end(P); }
      this.an.getByteFrequencyData(this.freq);
    }
    let sum = 0, mx = 0; const L = this.level;
    for (let i = 0; i < BANDS; i++) { let v = 0; if (this.ctx) { const f0 = 45 * Math.pow(190, i / BANDS), f1 = 45 * Math.pow(190, (i + 1) / BANDS), b = this.ctx.sampleRate / 2048, a = Math.floor(f0 / b), z = Math.max(a + 1, Math.ceil(f1 / b)); for (let k = a; k < z; k++) v = Math.max(v, this.freq[k]); v = Math.max(0, v - 60 + i * .35); } mx = Math.max(mx, v); L[i] = v; }
    this.max = Math.max(60, this.max * (1 - dt * .12), mx); const playing = this.cur && this.cur.want && !this.held; this.dead = mx < 2 && playing ? this.dead + dt : 0;
    for (let i = 0; i < BANDS; i++) { let v = Math.pow(L[i] / this.max, 1.7); if (this.dead > 1.5) v = .55 * Math.pow(.5 + .5 * Math.sin(t * 5.2 - i * .35), 3) * (.5 + .5 * Math.sin(i * 1.7 + t * .9)); L[i] = v; sum += v; }
    const bs = (L[2] + L[4] + L[6] + L[8]) / 4; this.bass = lerp(this.bass, bs, 1 - Math.exp(-dt * 14)); this.amp = lerp(this.amp, clamp(sum / BANDS * 2.1), 1 - Math.exp(-dt * 5));
    this.acc += dt; while (this.acc > 1 / 60) { this.acc -= 1 / 60; this.row = (this.row + 1) % ROWS; const o = this.row * BANDS, prev = ((this.row + ROWS - 1) % ROWS) * BANDS; for (let i = 0; i < BANDS; i++) this.data[o + i] = Math.max(L[i] * 255, this.data[prev + i] * .86); }
  }
}
