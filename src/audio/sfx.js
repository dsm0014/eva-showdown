// Sound effects. Each sound is a short-lived "shot": a strip (gain, pan, reverb send) that holds a few layered sources.
const R = (a, b) => a + Math.random() * (b - a);
const HZ = (m) => 440 * 2 ** ((m - 69) / 12);
const MAX = 22;

class Shot {
  constructor(E, t, { g = 1, pan = 0, verb = 0.1, rate = 1 }) {
    const c = E.ctx; this.E = E; this.t = t; this.rate = rate; this.end = t;
    this.out = c.createGain(); this.out.gain.value = g; const p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); this.out.connect(p); p.connect(E.sfx);
    if (verb) { this.send = c.createGain(); this.send.gain.value = verb; p.connect(this.send); this.send.connect(E.sfxVerb); } this.pan = p;
  }
  _g(v) { const g = this.E.ctx.createGain(); g.gain.value = v; g.connect(this.out); return g; }
  _end(t) { if (t > this.end) this.end = t; }
  /** Sample from the bank. */
  smp(name, { g = 1, r = 1, at = 0, lp = 0, hp = 0 } = {}) {
    const t = this.t + at, rt = r * this.rate * R(0.95, 1.05), s = this.E.src(name, t, rt); let n = s;
    if (lp || hp) { const f = this.E.ctx.createBiquadFilter(); f.type = lp ? 'lowpass' : 'highpass'; f.frequency.value = lp || hp; n = n.connect(f); }
    n.connect(this._g(g)); this._end(t + s.buffer.duration / rt); return this;
  }
  /** Filtered noise sweep: attack a, then exponential decay d. */
  ns({ f0 = 1000, f1 = f0, q = 1, type = 'bandpass', a = 0.004, d = 0.2, g = 0.5, at = 0, src = 'white' } = {}) {
    const t = this.t + at, end = t + a + d * 1.35, s = this.E.src(src, t, 1, end), f = this.E.ctx.createBiquadFilter(), v = this._g(0); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0 * this.rate, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1 * this.rate), t + a + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g * 2.4, t + a); v.gain.setTargetAtTime(0, t + a, d / 3.5); s.connect(f).connect(v); this._end(end); return this;
  }
  /** Oscillator sweep, optionally frequency-modulated (fm: [ratio, index]). */
  tn({ type = 'sine', f0 = 440, f1 = f0, a = 0.003, d = 0.2, g = 0.3, at = 0, fm, vib, abs = false } = {}) {
    const t = this.t + at, end = t + a + d * 1.2, o = this.E.ctx.createOscillator(), v = this._g(0), k = abs ? 1 : this.rate; o.type = type;
    o.frequency.setValueAtTime(f0 * k, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(18, f1 * k), t + a + d);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setTargetAtTime(0, t + a, d / 4.5); o.connect(v); o.start(t); o.stop(end);
    const mod = (rate, depth, sweep) => { const m = this.E.ctx.createOscillator(), mg = this.E.ctx.createGain(); m.frequency.value = rate; mg.gain.setValueAtTime(depth, t); if (sweep) mg.gain.setTargetAtTime(depth * 0.08, t + a, d / 4); m.connect(mg).connect(o.frequency); m.start(t); m.stop(end); };
    if (fm) mod(f0 * k * fm[0], f0 * k * fm[1], true); if (vib) mod(vib[0], f0 * vib[1], false);
    this._end(end); return this;
  }
  chord(notes, o) { notes.forEach((m, i) => this.tn({ ...o, f0: HZ(m), at: (o.at || 0) + i * (o.str || 0), abs: true })); return this; }
  /** Synth-brass hit, for stingers. */
  brass(notes, { at = 0, d = 0.4, g = 0.12, br = 3800 } = {}) {
    const c = this.E.ctx, t = this.t + at, f = c.createBiquadFilter(), v = this._g(0), end = t + d + 0.5; f.Q.value = 1.2; f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(br, t + 0.03); f.frequency.setTargetAtTime(900, t + 0.05, d * 0.6); f.connect(v);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.012); v.gain.setTargetAtTime(g * 0.7, t + 0.02, 0.1); v.gain.setTargetAtTime(0, t + d, 0.08);
    for (const m of notes) for (const x of [-12, 11]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = HZ(m); o.detune.setValueAtTime(x - 60, t); o.detune.setTargetAtTime(x, t, 0.02); o.connect(f); o.start(t); o.stop(end); }
    this._end(end); return this;
  }
}

// Per-kind flavour. h = true for an impact, false for a launch; hits already have a generic impact underneath.
const KINDS = {
  lamp: (s, h) => (h ? s.tn({ f0: 1240, d: 0.5, g: 0.16, fm: [2.4, 1.6] }).ns({ f0: 5200, f1: 1200, d: 0.25, g: 0.35 }) : s.tn({ type: 'triangle', f0: 420, f1: 980, d: 0.26, g: 0.3 }).ns({ f0: 900, f1: 3800, d: 0.28, a: 0.02, g: 0.4 }).tn({ f0: 1960, d: 0.3, g: 0.1, fm: [1.41, 1] })),
  kite: (s, h) => { for (let i = 0; i < (h ? 4 : 6); i++) s.ns({ f0: 2600 + i * 240, f1: 3800, d: 0.035, g: 0.5, at: i * 0.032, q: 1.4 }); if (!h) s.ns({ f0: 700, f1: 2600, a: 0.05, d: 0.2, g: 0.35 }); },
  gear: (s, h) => (h ? s.smp('pipe', { g: 0.5, r: 1.3 }).smp('rim', { g: 0.5, r: 0.8, at: 0.03 }) : [0, 0.045, 0.085, 0.12].forEach((at, i) => s.smp('rim', { g: 0.5, r: 0.8 + i * 0.12, at })) || s.tn({ type: 'square', f0: 190, f1: 420, d: 0.2, g: 0.1, vib: [38, 0.2] })),
  boulder: (s, h) => (h ? s.smp('crunch', { g: 0.8, r: 0.7 }).smp('boom', { g: 0.5, r: 1.3 }) : s.smp('thud', { g: 0.7, r: 0.75 }).ns({ src: 'brown', type: 'lowpass', f0: 500, f1: 180, d: 0.4, g: 1.1 })),
  icicle: (s, h) => (h ? s.smp('shards', { g: 0.6, r: 1.15 }) : s.tn({ f0: 3100, f1: 2300, d: 0.22, g: 0.14, fm: [1.7, 0.7] }).ns({ f0: 7000, f1: 3500, d: 0.2, g: 0.4, a: 0.01 })),
  spark: (s, h) => { for (let i = 0; i < (h ? 6 : 4); i++) s.tn({ type: 'sawtooth', f0: R(700, 2600), f1: R(90, 400), d: 0.045, g: 0.22, at: i * R(0.018, 0.034) }); s.ns({ type: 'highpass', f0: 4200, d: h ? 0.16 : 0.1, g: 0.35 }); },
  fog: (s, h) => s.ns({ src: 'pink', f0: h ? 900 : 260, f1: h ? 220 : 700, a: h ? 0.01 : 0.09, d: 0.5, g: 1.2, q: 0.7 }).tn({ f0: 116, f1: 104, a: 0.05, d: 0.5, g: 0.28, vib: [5, 0.02] }),
  sunray: (s, h) => s.chord(h ? [74, 78, 81] : [69, 74, 78, 81], { type: 'triangle', d: h ? 0.35 : 0.5, g: 0.11, str: 0.022 }).ns({ type: 'highpass', f0: 5000, f1: 9000, a: 0.03, d: 0.3, g: 0.2 }),
  glass: (s, h) => (h ? s.smp('shards', { g: 0.75 }).tn({ f0: 2093, d: 0.4, g: 0.1 }) : s.tn({ f0: 1568, d: 0.55, g: 0.16, fm: [2.76, 0.5] }).tn({ f0: 2349, d: 0.4, g: 0.1, at: 0.05 })),
  moon: (s, h) => s.tn({ f0: h ? 220 : 98, f1: h ? 60 : 196, a: h ? 0.004 : 0.09, d: 0.55, g: 0.42 }).tn({ f0: 294, f1: 290, a: 0.08, d: 0.6, g: 0.13, vib: [3, 0.02] }).ns({ src: 'pink', f0: 1400, f1: 180, a: 0.06, d: 0.35, g: 0.5 }),
  gust: (s) => s.ns({ src: 'pink', f0: 380, f1: 2400, a: 0.09, d: 0.45, g: 1.3, q: 1.6 }).ns({ f0: 1200, f1: 4000, a: 0.12, d: 0.3, g: 0.25, q: 5 }),
  satellite: (s, h) => (h ? s.smp('plate', { g: 0.5, r: 1.6 }).ns({ f0: 3500, d: 0.2, g: 0.3 }) : [0, 0.09, 0.18].forEach((at, i) => s.tn({ f0: [880, 1175, 988][i], d: 0.07, g: 0.2, at })) || s.tn({ type: 'square', f0: 72, d: 0.35, g: 0.08 })),
  mudwave: (s) => s.smp('squelch', { g: 0.85, r: 0.8 }).ns({ src: 'brown', type: 'lowpass', f0: 380, f1: 750, a: 0.08, d: 0.55, g: 1.4 }),
  chain: (s, h) => s.smp('chain', { g: 0.75, r: h ? 0.85 : 1.1 }).ns({ f0: 1200, f1: 3000, a: 0.03, d: 0.16, g: 0.35 }),
  ballLightning: (s, h) => { s.tn({ type: 'sawtooth', f0: 118, f1: h ? 50 : 140, d: h ? 0.4 : 0.6, g: 0.2, vib: [53, 0.45] }).tn({ f0: 640, f1: 900, a: 0.05, d: 0.45, g: 0.13, vib: [17, 0.12] }); for (let i = 0; i < 6; i++) s.ns({ type: 'highpass', f0: 3800, d: 0.03, g: 0.4, at: R(0, 0.4) }); },
  heronmist: (s) => s.ns({ src: 'pink', f0: 500, f1: 1500, a: 0.12, d: 0.6, g: 1.1, q: 0.8 }).tn({ f0: 587, f1: 494, a: 0.05, d: 0.5, g: 0.16, vib: [6, 0.03] }).tn({ f0: 294, f1: 247, a: 0.05, d: 0.5, g: 0.13 }),
  hourstone: (s, h) => (h ? s.smp('anvil', { g: 0.5, r: 0.55 }).smp('thud', { g: 0.6 }) : s.smp('rim', { g: 0.6, r: 0.7 }).smp('rim', { g: 0.45, r: 0.9, at: 0.16 }).tn({ f0: 262, d: 0.8, g: 0.24, fm: [3.51, 1.2] })),
  stillwater: (s) => s.tn({ f0: 520, f1: 1250, d: 0.09, g: 0.28 }).tn({ f0: 392, a: 0.12, d: 0.8, g: 0.15 }).tn({ f0: 587, a: 0.16, d: 0.8, g: 0.11 }).ns({ type: 'lowpass', f0: 900, f1: 200, a: 0.03, d: 0.4, g: 0.3 }),
  void: (s) => s.tn({ f0: 150, f1: 27, a: 0.02, d: 0.9, g: 0.6 }).ns({ src: 'pink', f0: 2600, f1: 90, a: 0.25, d: 0.5, g: 0.9, q: 2 }).tn({ type: 'triangle', f0: 311, f1: 147, a: 0.15, d: 0.7, g: 0.12 }),
  beam: (s, h) => (h ? s.ns({ f0: 4200, f1: 700, d: 0.3, g: 0.6 }).tn({ type: 'sawtooth', f0: 320, f1: 70, d: 0.3, g: 0.2 }) : s.tn({ type: 'sawtooth', f0: 110, f1: 165, a: 0.02, d: 0.9, g: 0.2, vib: [31, 0.08] }).tn({ type: 'square', f0: 440, f1: 660, a: 0.02, d: 0.8, g: 0.07, vib: [13, 0.04] }).ns({ f0: 1200, f1: 5200, a: 0.05, d: 0.8, g: 0.5, q: 2 })),
};
// measured level trims, so that thin sounds carry as well as heavy ones
const TRIM = { lamp: 1.7, kite: 1.6, gear: 1.2, boulder: 0.75, icicle: 2, spark: 1.8, sunray: 1.6, glass: 2, moon: 1.1, gust: 1.2, satellite: 2, mudwave: 0.7, chain: 1.2, ballLightning: 1.2, hourstone: 1.2, stillwater: 1.6, beam: 1.5 };
export const PROJECTILES = Object.keys(KINDS);

export class Sfx {
  constructor(E) { this.E = E; this.live = []; this.last = {}; this.form = [false, false]; this.dropped = 0; }
  /** Open a strip under the voice limit; steals the least important (then oldest) shot, or refuses if all matter more. */
  shot(o = {}, pri = 1) {
    const now = this.E.ctx.currentTime, t = now + 0.003 + (o.at || 0);
    this.live = this.live.filter((s) => { if (s.end + 0.05 > now) return true; s.pan.disconnect(); s.send?.disconnect(); return false; });
    if (this.live.length >= MAX) {
      let k = 0; this.live.forEach((s, i) => { if (s.pri < this.live[k].pri) k = i; });
      if (this.live[k].pri > pri) { this.dropped++; return null; }
      const v = this.live.splice(k, 1)[0]; v.out.gain.setTargetAtTime(0, now, 0.008); setTimeout(() => { v.pan.disconnect(); v.send?.disconnect(); }, 120);
    }
    const s = new Shot(this.E, t, o); s.pri = pri; this.live.push(s); return s;
  }
  /** False if the same key sounded within `gap` seconds: stops multi-hits from stacking into a buzz. */
  ready(key, gap) { const t = this.E.ctx.currentTime; if (t - (this.last[key] ?? -9) < gap) return false; this.last[key] = t; return true; }

  impact(power, form, { pan, kind, counter }) {
    if (!this.ready('hit' + power, 0.035)) return;
    const p = Math.max(1, Math.min(3, power || 1)), s = this.shot({ pan, g: [0, 0.7, 0.8, 0.88][p] * (form ? 1.05 : 1), verb: 0.05 + p * 0.06 + (form ? 0.14 : 0), rate: (form ? 0.74 : 1) * R(0.92, 1.08) }, 2 + p); if (!s) return;
    s.smp(Math.random() < 0.5 ? 'smack' : 'crack', { g: 0.55 + p * 0.1, r: 1.35 - p * 0.13 }).smp('thud', { g: 0.4 + p * 0.17, r: 1.35 - p * 0.17 }).tn({ f0: 230 - p * 25, f1: 62 - p * 6, d: 0.09 + p * 0.05, g: 0.35 + p * 0.08 });
    if (p > 1) s.smp('crunch', { g: 0.25 + p * 0.1, r: R(0.85, 1.1) }).ns({ f0: 2600, f1: 380, d: 0.16 + p * 0.06, g: 0.4, at: 0.012 });
    if (p > 2) { s.smp('boom', { g: 0.62, r: 1.2 }).smp('snared', { g: 0.3, r: 0.8, lp: 3500 }); this.E.dip(s.t, form ? 0.4 : 0.55, 0.1, 0.16); }
    if (form) s.smp(p > 1 ? 'boom' : 'taiko', { g: 0.25 + p * 0.1, r: 1.25 }).ns({ src: 'pink', type: 'lowpass', f0: 1500, f1: 160, d: 0.3 + p * 0.12, g: 0.75, at: 0.02 });
    if (kind === 'super') s.smp('thunder', { g: 0.3, r: 1.5 }); else if (kind === 'grab') s.smp('taiko', { g: 0.5, r: 1.1, at: 0.03 }); else if (KINDS[kind] && this.ready('k' + kind, 0.08)) KINDS[kind](s, true);
    if (counter) s.tn({ f0: 1760, d: 0.5, g: 0.16, fm: [1.5, 1.4] }).tn({ f0: 2637, d: 0.5, g: 0.11, at: 0.045 }).smp('anvil', { g: 0.3 });
  }

  event(e) {
    const E = this.E, F = this.form, x = Number.isFinite(e.x) ? e.x : 0, pan = x / 10, who = e.by ?? e.on, form = e.form ?? (e.mode ? e.mode === 'form' : !!F[who]), k = 48 + (E.tonic % 12);
    let s;
    switch (e.type) {
      case 'hit': return this.impact(e.power, form, { pan, kind: e.kind, counter: e.counter });
      case 'block': {
        if (!this.ready('block', 0.035)) return; const p = e.power || 1; s = this.shot({ pan, g: 0.45 + p * 0.12, rate: (form ? 0.78 : 1) * R(0.94, 1.06), verb: 0.12 }, 2);
        s?.smp('rim', { g: 0.5, r: 0.62 }).smp('thud', { g: 0.35 + p * 0.1, r: 1.5 }).tn({ type: 'triangle', f0: 640 - p * 70, f1: 380, d: 0.12, g: 0.22, fm: [1.83, 1.3] }).ns({ f0: 1900, f1: 900, d: 0.09, g: 0.35 }); return;
      }
      case 'swing': {
        if (!this.ready('sw' + who, 0.04)) return; const p = e.power || 1; s = this.shot({ pan, g: 0.55 + p * 0.14, rate: (form ? 0.6 : 1) * R(0.88, 1.12), verb: 0.04 }, 1);
        s?.ns({ f0: 1900 - p * 330, f1: 620 - p * 90, a: 0.035 + p * 0.014, d: 0.09 + p * 0.045, g: 0.85, q: 1.7 }); if (p > 2 || form) s?.ns({ src: 'pink', f0: 420, f1: 180, a: 0.05, d: 0.2, g: 0.8 }); return;
      }
      case 'shoot': s = this.ready('sh' + e.kind, 0.05) && this.shot({ pan, g: (form ? 0.9 : 0.75) * (TRIM[e.kind] || 1), rate: (form ? 0.76 : 1) * R(0.96, 1.04), verb: 0.18 }, 2); if (s) { (KINDS[e.kind] || KINDS.gust)(s, false); if (form) s.smp('taiko', { g: 0.35 }); } return;
      case 'projHit': s = this.ready('ph' + e.kind, 0.06) && this.shot({ pan, g: 0.72 * Math.sqrt(TRIM[e.kind] || 1), rate: (form ? 0.8 : 1) * R(0.95, 1.05), verb: 0.2 }, 2); if (s) { (KINDS[e.kind] || KINDS.spark)(s, true); s.smp('smack', { g: 0.3 }).smp('thud', { g: 0.35, r: 1.3 }); } return;
      case 'jump': this.shot({ pan, g: 0.8, rate: form ? 0.6 : R(0.95, 1.08), verb: 0.03 }, 0)?.ns({ f0: 500, f1: 1500, a: 0.02, d: 0.13, g: 0.6 }).tn({ f0: 170, f1: 330, d: 0.09, g: 0.16 }); return;
      case 'land': this.shot({ pan, g: form ? 0.75 : 0.5, rate: form ? 0.62 : R(0.95, 1.1), verb: 0.06 }, form ? 1 : 0)?.smp('thud', { g: 0.55, r: 1.25 }).ns({ f0: 900, f1: 300, d: 0.1, g: 0.35 }); return;
      case 'dash': this.shot({ pan, g: 0.9, rate: form ? 0.62 : R(0.94, 1.08), verb: 0.05 }, 1)?.ns({ f0: 2400, f1: 500, a: 0.012, d: 0.2, g: 0.75, q: 1.2 }).smp('brush', { g: 0.3 }); return;
      case 'grab': this.shot({ pan, g: 0.6, rate: form ? 0.7 : 1, verb: 0.08 }, 2)?.smp('slap', { g: 0.6, r: 0.75 }).smp('thud', { g: 0.5, r: 1.2, at: 0.02 }).ns({ f0: 1500, f1: 600, a: 0.02, d: 0.14, g: 0.4 }); return;
      case 'tech': this.shot({ pan, g: 1.2, verb: 0.25 }, 3)?.smp('smack', { g: 0.5, r: 1.3 }).tn({ f0: 988, d: 0.3, g: 0.2, fm: [2, 1] }).tn({ f0: 1480, d: 0.35, g: 0.18, fm: [2, 1], at: 0.055 }); return;
      case 'ascend': return this.ascend(e, pan, k);
      case 'revert': F[e.by] = false; this.shot({ pan, g: 0.7, verb: 0.4 }, 4)?.ns({ src: 'pink', f0: 3000, f1: 180, a: 0.02, d: 0.9, g: 1.1 }).chord([k + 31, k + 24, k + 19, k + 12], { type: 'triangle', d: 0.45, g: 0.13, str: 0.1 }).tn({ f0: 260, f1: 48, d: 0.7, g: 0.35 }); return;
      case 'super': {
        s = this.shot({ pan: pan * 0.4, g: 0.95, verb: 0.35, rate: 1 }, 5); if (!s) return; E.dip(s.t, 0.22, 0.55, 0.3, 420);
        s.ns({ f0: 300, f1: 7000, a: 0.42, d: 0.14, g: 0.6, q: 1.3 }).smp('crash', { g: 0.35, r: 0.8 }).tn({ type: 'sawtooth', f0: 55, f1: 220, a: 0.4, d: 0.12, g: 0.22, abs: true }).brass(form ? [k, k + 7, k + 12, k + 13] : [k, k + 7, k + 12, k + 15], { d: 0.35, g: 0.12 }).smp('boom', { g: 0.8, at: 0.46 }).smp('crack', { g: 0.45, r: 0.7, at: 0.46 }); if (form) s.smp('thunder', { g: 0.7, at: 0.46 }); return;
      }
      case 'guardbreak': this.shot({ pan, g: 0.95, verb: 0.3 }, 5)?.smp('shards', { g: 0.6, r: 0.7 }).smp('plate', { g: 0.45, r: 0.8 }).smp('boom', { g: 0.5, r: 1.3 }).tn({ type: 'sawtooth', f0: 700, f1: 90, d: 0.4, g: 0.16 }); E.dip(E.ctx.currentTime, 0.5, 0.15, 0.2); return;
      case 'wallbounce': this.shot({ pan, g: 0.85, verb: 0.3, rate: form ? 0.75 : 1 }, 4)?.smp('taiko', { g: 0.75 }).smp('plate', { g: 0.35, r: 0.7 }).smp('crunch', { g: 0.4, r: 0.8 }); return;
      case 'ko': {
        s = this.shot({ g: 1.05, verb: 0.55 }, 9); if (!s) return; E.dip(s.t, 0.1, 1.3, 0.7, 260);
        s.smp('crack', { g: 0.7, r: 0.7 }).smp('boom', { g: 1, r: 0.85 }).smp('thunder', { g: 0.7, r: 0.8 }).smp('crash', { g: 0.35, r: 0.7 }).tn({ f0: 190, f1: 26, d: 1.4, g: 0.45, abs: true }).brass([k - 12, k, k + 7, k + 12, k + 15], { at: 0.5, d: 0.9, g: 0.12 }).brass([k - 12, k - 5, k + 2, k + 7, k + 14], { at: 0.32, d: 0.1, g: 0.1 }); return;
      }
      case 'round': { // n ascending calls over a drum
        F[0] = F[1] = false; const n = Math.min(3, e.n || 1); s = this.shot({ g: 0.85, verb: 0.35 }, 6); if (!s) return;
        for (let i = 0; i < n; i++) s.brass([k + [0, 5, 7][i], k + 12 + [0, 5, 7][i]], { at: i * 0.17, d: 0.12, g: 0.15 }).smp('taiko', { g: 0.5, at: i * 0.17, r: 1 + i * 0.12 });
        s.brass([k, k + 7, k + 10, k + 14], { at: n * 0.17 + 0.03, d: 0.55, g: 0.11 }).smp('taiko', { g: 0.8, at: n * 0.17 + 0.03 }); return;
      }
      case 'fight': this.shot({ g: 1, verb: 0.35 }, 7)?.ns({ f0: 500, f1: 6000, a: 0.1, d: 0.05, g: 0.4 }).smp('crash', { g: 0.5, at: 0.12 }).smp('boom', { g: 0.75, r: 1.3, at: 0.12 }).smp('snared', { g: 0.55, at: 0.12 }).brass([k, k + 7, k + 12, k + 16, k + 19], { at: 0.12, d: 0.5, g: 0.13, br: 5500 }); return;
      case 'timeup': s = this.shot({ g: 0.8, verb: 0.35 }, 7); if (s) for (let i = 0; i < 3; i++) s.smp('anvil', { g: 0.7, r: 0.8, at: i * 0.24 }).tn({ f0: 784, d: 0.35, g: 0.2, fm: [2.76, 1], at: i * 0.24 }); return;
      case 'roundEnd': this.shot({ g: 1.2, verb: 0.4 }, 5)?.brass([k, k + 7, k + 14], { d: 0.16, g: 0.13 }).brass([k + 5, k + 12, k + 17], { at: 0.22, d: 0.16, g: 0.13 }).brass([k, k + 7, k + 12, k + 16], { at: 0.44, d: 0.7, g: 0.13 }); return;
      case 'matchEnd': this.shot({ g: 0.85, verb: 0.45 }, 8)?.brass([k, k + 7, k + 12], { d: 0.12, g: 0.13 }).brass([k, k + 7, k + 12], { at: 0.2, d: 0.08, g: 0.11 }).brass([k - 4, k + 3, k + 8, k + 12], { at: 0.32, d: 0.3, g: 0.13 }).brass([k - 2, k + 5, k + 10, k + 14], { at: 0.68, d: 0.3, g: 0.13 }).brass([k, k + 7, k + 12, k + 16, k + 19], { at: 1.04, d: 1.2, g: 0.13 }).smp('crash', { g: 0.4, at: 1.04 }).smp('taiko', { g: 0.8, at: 1.04 }); return;
      default:
    }
  }
  /** Pressure drop, thunder, bloom. SURGE blooms in bright climbing fourths and fifths, EYE in a calm open spread. */
  ascend(e, pan, k) {
    this.form[e.by] = true; const eye = e.front === 'eye', E = this.E, s = this.shot({ pan: pan * 0.5, g: 1, verb: 0.45 }, 8); if (!s) return;
    E.dip(s.t, 0.12, 0.5, 0.35, 180);
    s.tn({ f0: 420, f1: 30, a: 0.01, d: 0.55, g: 0.5, abs: true }).ns({ src: 'pink', f0: 4500, f1: 110, a: 0.03, d: 0.5, g: 0.9, q: 1.2 }); // the drop
    s.smp('crack', { g: 0.8, r: 0.65, at: 0.44 }).smp('thunder', { g: eye ? 0.7 : 1, r: eye ? 0.8 : 1, at: 0.44 }).smp('boom', { g: 0.9, at: 0.44 });
    const b = this.shot({ pan: pan * 0.3, g: 0.9, verb: 0.6, at: 0.5 }, 8); if (!b) return;
    if (eye) b.chord([k, k + 7, k + 14, k + 19, k + 26], { type: 'triangle', a: 0.3, d: 1.9, g: 0.1, str: 0.09 }).ns({ f0: 900, f1: 3500, a: 0.5, d: 1, g: 0.2, q: 3 });
    else b.brass([k, k + 7, k + 12, k + 17, k + 19], { d: 0.7, g: 0.13, br: 6500 }).chord([k + 24, k + 29, k + 31, k + 36, k + 41], { type: 'triangle', d: 0.6, g: 0.1, str: 0.06 }).ns({ f0: 800, f1: 8000, a: 0.3, d: 0.7, g: 0.35 }).smp('crash', { g: 0.4 });
  }

  ui(name, pitch = 1) {
    const k = 72 + (this.E.tonic % 12), n = ALIAS[name] || name, S = (g, verb = 0.12, pri = 2) => this.shot({ g: g * (n === 'start' ? 0.9 : 2), verb }, pri), T = (s, m, o) => s?.tn({ f0: HZ(m), abs: true, ...o });
    if (!this.ready('ui' + n, n === 'type' ? 0.028 : 0.02)) return;
    switch (n) {
      case 'type': { // dialogue blip: a tiny vowel-less syllable; pitch is a multiplier (about 0.5 low .. 2 high)
        const f = 330 * Math.max(0.3, Math.min(4, pitch || 1)) * R(0.94, 1.07); this.shot({ g: 0.75, verb: 0.03 }, 0)?.tn({ type: 'triangle', f0: f, f1: f * R(0.86, 1.12), d: 0.055, g: 0.5, fm: [2, 0.7], abs: true }).ns({ f0: 2400, d: 0.012, g: 0.12 }); return;
      }
      case 'ok': T(T(S(0.55), k, { type: 'triangle', d: 0.14, g: 0.3 }), k + 7, { type: 'triangle', d: 0.3, g: 0.3, at: 0.055 })?.smp('rim', { g: 0.35, r: 1.2 }); return;
      case 'back': T(T(S(0.5), k, { type: 'triangle', d: 0.12, g: 0.28 }), k - 5, { type: 'triangle', d: 0.22, g: 0.28, at: 0.055 }); return;
      case 'start': { const s = S(0.9, 0.4, 6); s?.brass([k - 24, k - 17, k - 12, k - 9], { d: 0.1, g: 0.12 }).brass([k - 24, k - 17, k - 10, k - 5, k], { at: 0.16, d: 0.7, g: 0.13 }).smp('taiko', { g: 0.7 }).smp('crash', { g: 0.4, at: 0.16 }).smp('boom', { g: 0.5, r: 1.3, at: 0.16 }); return; }
      case 'error': T(T(S(0.5), k - 12, { type: 'square', d: 0.1, g: 0.14 }), k - 13, { type: 'square', d: 0.18, g: 0.14, at: 0.09 }); return;
      case 'pause': T(T(S(0.5, 0.25), k + 7, { d: 0.25, g: 0.25 }), k + 2, { d: 0.4, g: 0.25, at: 0.09 }); return;
      case 'tick': S(0.4)?.smp('rim', { g: 0.6, r: 1.4 }); return;
      default: S(0.4, 0.06, 1)?.smp('rim', { g: 0.3, r: 1.7 }).tn({ type: 'triangle', f0: HZ(k + 12), d: 0.06, g: 0.25, abs: true });
    }
  }
}
const ALIAS = { confirm: 'ok', select: 'ok', cancel: 'back', close: 'back', ready: 'ok', open: 'ok', page: 'tick', hover: 'move', navigate: 'move', nav: 'move', resume: 'ok', deny: 'error', slider: 'tick', toggle: 'tick', countdown: 'tick' };
export const EVENTS = ['hit', 'block', 'swing', 'shoot', 'projHit', 'jump', 'land', 'dash', 'grab', 'tech', 'ascend', 'revert', 'super', 'guardbreak', 'wallbounce', 'ko', 'round', 'fight', 'timeup', 'roundEnd', 'matchEnd'];
