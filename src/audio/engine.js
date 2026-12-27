// The engine runs on any BaseAudioContext (live or offline): buses, master chain, reverb/delay, and the song player.
import { data, impulse, SR } from './bank.js';
import { VOICES } from './voices.js';
import { compile } from './theory.js';
import { TRACKS } from './tracks.js';

const KIT = { // letter: [sample, gain, pan, rate, reverb]
  k: ['kick', 0.95, 0, 1, 0], s: ['snare', 0.74, 0, 1, 0.16], h: ['hat', 0.48, 0.22, 1, 0.02], o: ['open', 0.42, 0.22, 1, 0.05], r: ['ride', 0.48, -0.3, 1, 0.08], c: ['crash', 0.5, -0.2, 1, 0.2],
  t: ['tom', 0.6, 0.35, 1.45, 0.18], m: ['tom', 0.62, 0, 1.12, 0.18], f: ['tom', 0.68, -0.35, 0.8, 0.18], p: ['rim', 0.55, -0.15, 1, 0.12], a: ['clap', 0.62, 0.05, 1, 0.2], n: ['shaker', 0.55, 0.4, 1, 0.03],
  g: ['conga', 0.75, -0.4, 1, 0.12], G: ['slap', 0.6, -0.25, 1, 0.12], w: ['cow', 0.28, 0.45, 1, 0.1], b: ['brush', 0.7, 0.1, 1, 0.12], T: ['taiko', 0.85, 0, 1, 0.3], U: ['taiko', 0.6, 0.3, 1.5, 0.3],
  P: ['pipe', 0.42, 0.5, 1, 0.3], L: ['plate', 0.5, -0.45, 1, 0.25], A: ['anvil', 0.26, 0.3, 1, 0.35], S: ['press', 0.55, -0.1, 1, 0.25], K: ['chain', 0.38, 0.55, 1, 0.2], q: ['kickd', 0.95, 0, 1, 0.05],
};
const VOWEL = { ah: [[730, 1], [1100, 0.55], [2600, 0.22]], oh: [[460, 1], [830, 0.5], [2500, 0.12]], oo: [[330, 1], [720, 0.3], [2300, 0.06]], eh: [[530, 1], [1800, 0.4], [2500, 0.2]] };
const LAYER = [[-1, 0], [0.12, 0.42], [0.55, 0.85]]; // intensity range over which each layer fades in

export class Engine {
  constructor(ctx, { intensity = 0.5 } = {}) {
    this.ctx = ctx; this.buffers = new Map(); this.waves = new Map(); this.players = []; this.cur = null; this.saved = null; this.level = intensity;
    const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    this.G = G;
    // master: volume -> limiter -> soft ceiling. The shaper's end points cap the output at 0.97 whatever happens before it.
    const N = 2049, curve = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = (i / (N - 1)) * 2 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < 0.8 ? a : 0.8 + 0.17 * Math.tanh((a - 0.8) / 0.17)); }
    this.ceiling = ctx.createWaveShaper(); this.ceiling.curve = curve; this.ceiling.connect(ctx.destination);
    const lim = (this.limiter = ctx.createDynamicsCompressor()); lim.threshold.value = -5; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.14;
    lim.connect(G(0.8, this.ceiling)); // trims the node's built-in make-up gain
    const dc = ctx.createBiquadFilter(); dc.type = 'highpass'; dc.frequency.value = 27; dc.connect(lim); // removes the DC that FM voices leave behind
    this.master = G(1, dc);
    this.musicVol = G(1, this.master); this.sfxVol = G(1, this.master);
    this.pressure = ctx.createBiquadFilter(); this.pressure.type = 'lowpass'; this.pressure.frequency.value = 20000; this.pressure.Q.value = 0.6;
    this.duck = G(1, this.pressure); this.pressure.connect(this.musicVol);
    this.sfx = G(1, this.sfxVol); this.sfxVerb = this.reverb('hall', this.sfxVol, 0.5);
  }
  buffer(name) {
    let b = this.buffers.get(name); if (b) return b;
    const d = data(name); b = this.ctx.createBuffer(1, d.length, SR); b.copyToChannel(d, 0); this.buffers.set(name, b); return b;
  }
  /** Buffer source, already started. Beds loop from a random offset. */
  src(name, t, rate = 1, end = 0, loop = name === 'white' || name === 'pink' || name === 'brown' || name === 'drops' || name === 'crackle') {
    const s = this.ctx.createBufferSource(); s.buffer = this.buffer(name); s.playbackRate.value = rate; s.loop = loop; s.start(t, loop ? Math.random() * 2 : 0); if (end) s.stop(end); return s;
  }
  wave(name) {
    let w = this.waves.get(name); if (w) return w;
    const im = new Float32Array(32), re = new Float32Array(32);
    if (name === 'voice') for (let i = 1; i < 32; i++) im[i] = 1 / i ** 0.85; else [1, 0.8, 0.55, 0.3, 0, 0.18, 0, 0.22].forEach((v, i) => { im[i + 1] = v; });
    w = this.ctx.createPeriodicWave(re, im); this.waves.set(name, w); return w;
  }
  reverb(kind, to, level) {
    const key = 'ir:' + kind; let b = this.buffers.get(key);
    if (!b) { const [l, r] = impulse(kind); b = this.ctx.createBuffer(2, l.length, SR); b.copyToChannel(l, 0); b.copyToChannel(r, 1); this.buffers.set(key, b); }
    const c = this.ctx.createConvolver(); c.normalize = false; c.buffer = b; c.connect(this.G(level, to)); return c;
  }
  /** Current tonic, so stingers and UI sounds sit in key with whatever is playing. */
  get tonic() { return this.cur ? this.cur.track.root + this.cur.shift : 2; }

  music(name) {
    name = name && TRACKS[name] ? name : null;
    const cur = this.cur; if ((cur && cur.name) === name || (!cur && !name)) return;
    const now = this.ctx.currentTime + 0.03, up = name === 'ascend', back = !!(cur && cur.name === 'ascend' && this.saved && this.saved.name === name);
    if (cur) {
      if (up) this.saved = { name: cur.name, bar: Math.floor(cur.pos(now) / 16), shift: cur.shift };
      cur.fade(now, up ? 0.45 : name ? 0.8 : 0.9);
    }
    this.cur = null;
    if (name) {
      let shift = 0; // the ascension theme is transposed to the tonic of the stage it interrupts
      if (up && cur) shift = ((((cur.track.root - TRACKS.ascend.root + 5) % 12) + 12) % 12) - 5;
      this.cur = new Player(this, name, { at: now + (up && cur ? 0.42 : cur ? 0.25 : 0.05), bar: back ? this.saved.bar : 0, fadeIn: back ? 0.9 : 0.04, shift });
      this.players.push(this.cur);
      const old = this.players.filter((p) => p !== this.cur); while (old.length > 2) old.shift().kill();
    }
    if (!up) this.saved = null;
  }
  intensity(v) { this.level = Math.min(1, Math.max(0, v)); if (this.cur) this.cur.mix(this.level); }
  /** Dip the music under a big sound; `close` also shuts the low-pass for a pressure-drop feel. */
  dip(t, depth, hold, rel, close = 0) {
    const g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.012); g.setTargetAtTime(1, t + hold, rel);
    if (close) { const f = this.pressure.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(close, t, 0.05); f.setTargetAtTime(20000, t + hold, rel * 1.4); }
  }
  tick(ahead) {
    const now = this.ctx.currentTime;
    for (const p of this.players) p.tick(now, now + ahead);
    if (this.players.some((p) => p.dead)) this.players = this.players.filter((p) => !p.dead);
  }
}

const compiled = new Map();
const score = (n) => { let c = compiled.get(n); if (!c) compiled.set(n, (c = compile(TRACKS[n]))); return c; };

class Player {
  constructor(E, name, { at, bar, fadeIn, shift }) {
    const tr = TRACKS[name], c = score(name), ctx = E.ctx, G = E.G;
    Object.assign(this, { E, name, track: tr, c, shift, ch: {}, layers: [], srcs: [], end: 0, dead: false });
    this.base = at - bar * 16 * c.sps; this.i = Math.max(0, c.ev.findIndex((e) => e.s >= bar * 16)); this.wrapped = false;
    this.out = G(0, E.duck); this.out.gain.setValueAtTime(0, at); this.out.gain.linearRampToValueAtTime(tr.gain, at + fadeIn);
    this.pump = G(1, this.out); this.dry = G(1, this.out); // pump is dipped by the kick
    this.verb = E.reverb(tr.verb || 'hall', this.out, 0.9);
    const dt = (tr.delay || 3) * c.sps, dl = ctx.createDelay(1.5), dr = ctx.createDelay(1.5), fb = G(tr.fb ?? 0.36), lp = ctx.createBiquadFilter(), pl = ctx.createStereoPanner(), pr = ctx.createStereoPanner();
    lp.frequency.value = 3200; dl.delayTime.value = dr.delayTime.value = dt; pl.pan.value = -0.55; pr.pan.value = 0.55; // ping-pong
    dl.connect(pl).connect(this.pump); dl.connect(dr).connect(pr).connect(this.pump); dr.connect(lp).connect(fb).connect(dl); this.dly = dl;
    this.layers = [0, 1, 2].map((l) => { const g = G(1), wet = G(1), d = G(1); g.connect(this.pump); d.connect(this.dry); wet.connect(this.verb); const e = G(1, this.dly); return { duck: g, dry: d, wet, echo: e }; });
    this.mix(E.level, true);
    for (const [k, cf] of Object.entries(tr.ch)) this.ch[k] = this.channel(cf);
    for (const w of tr.wx || []) this.weather(w, at);
  }
  channel(cf) {
    const { E } = this, ctx = E.ctx, L = this.layers[cf.lay || 0], input = E.G(1), lev = E.G(cf.g ?? 1);
    let node = input;
    if (cf.vowel) { const sum = E.G(1); for (const [f, g] of VOWEL[cf.vowel]) { const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 3.2; node.connect(b).connect(E.G(g * 2.6, sum)); } node.connect(E.G(0.1, sum)); node = sum; }
    if (cf.hp) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = cf.hp; node = node.connect(f); }
    if (cf.lp) { const f = ctx.createBiquadFilter(); f.frequency.value = cf.lp; f.Q.value = cf.lq ?? 0.8; if (cf.wob) this.lfo(cf.wob[0], cf.wob[1], f.frequency); node = node.connect(f); }
    if (cf.drive) { const s = ctx.createWaveShaper(), n = 513, k = new Float32Array(n); for (let i = 0; i < n; i++) k[i] = Math.tanh(((i / 256) - 1) * cf.drive) / Math.tanh(cf.drive); s.curve = k; node = node.connect(s); }
    if (cf.chorus) { const mixd = E.G(1); node.connect(E.G(0.75, mixd)); [-1, 1].forEach((sd, i) => { const d = ctx.createDelay(0.05), p = ctx.createStereoPanner(); d.delayTime.value = 0.014 + i * 0.005; p.pan.value = sd * 0.8; this.lfo(0.45 + i * 0.21, 0.0028 * cf.chorus, d.delayTime); node.connect(d).connect(p).connect(E.G(0.5, mixd)); }); node = mixd; }
    if (cf.pan) { const p = ctx.createStereoPanner(); p.pan.value = cf.pan; node = node.connect(p); }
    node.connect(lev); lev.connect(cf.k === 'drum' || cf.nd ? L.dry : L.duck);
    if (cf.rv) lev.connect(E.G(cf.rv, L.wet)); if (cf.dl) lev.connect(E.G(cf.dl, L.echo));
    const o = { cf, input, slots: {} };
    if (cf.k === 'drum') for (const l of Object.keys(KIT)) o.slots[l] = null;
    return o;
  }
  slot(ch, l) { // drum strip, built on first use
    let s = ch.slots[l]; if (s) return s;
    const [name, g, pan, rate, rv] = { ...KIT, ...this.track.kit }[l], p = this.E.ctx.createStereoPanner(); p.pan.value = pan;
    p.connect(ch.input); if (rv) p.connect(this.E.G(rv * (ch.cf.g ?? 1), this.layers[ch.cf.lay || 0].wet));
    return (ch.slots[l] = { name, g, rate, p });
  }
  lfo(rate, depth, param) { const o = this.E.ctx.createOscillator(); o.frequency.value = rate; o.connect(this.E.G(depth, param)); o.start(); this.srcs.push(o); }
  /** Continuous weather under the music. */
  weather({ t: type, g, lay = 0, f, q = 0.8 }, at) {
    const { E } = this, D = { wind: ['pink', 'bandpass', 420, 0.09, 260, 0.55], rain: ['white', 'highpass', 3800, 0.13, 500, 0.15], drops: ['drops', 'highpass', 900, 0.1, 100, 0.2], surf: ['pink', 'lowpass', 620, 0.085, 330, 0.75], dust: ['brown', 'lowpass', 260, 0.21, 90, 0.35], crackle: ['crackle', 'highpass', 700, 0.3, 200, 0.3], hiss: ['white', 'bandpass', 5200, 0.17, 1800, 0.5] }[type];
    const s = E.src(D[0], at), b = E.ctx.createBiquadFilter(), a = E.G(1 - D[5] / 2, E.G(g * 2.2, this.layers[lay].dry)); b.type = D[1]; b.frequency.value = f || D[2]; b.Q.value = q;
    s.connect(b).connect(a); this.lfo(D[3], D[4], b.frequency); this.lfo(D[3] * 1.37, D[5] / 2, a.gain); this.srcs.push(s);
  }
  mix(v, now) {
    const t = this.E.ctx.currentTime;
    this.lv = LAYER.map(([a, b]) => Math.min(1, Math.max(0, (v - a) / (b - a))));
    this.layers.forEach((L, i) => { for (const g of Object.values(L)) if (now) g.gain.value = this.lv[i]; else g.gain.setTargetAtTime(this.lv[i], t, 0.5); });
  }
  /** Position in steps. The scheduler wraps `base` slightly before the ear gets there, hence the correction. */
  pos(t) { const { steps, loop, sps } = this.c, p = (t - this.base) / sps; return Math.max(0, this.wrapped && p < loop ? p + steps - loop : p); }
  fade(t, sec) { const g = this.out.gain; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else g.cancelScheduledValues(t); g.setTargetAtTime(0, t, sec / 3.5); this.stopAt = t + sec; this.end = t + sec * 1.8; }
  kill() { this.dead = true; this.out.disconnect(); for (const s of this.srcs) try { s.stop(); } catch { /* already stopped */ } }
  tick(now, until) {
    if (this.end && now > this.end) return this.kill();
    if (this.dead) return;
    const { ev, steps, sps, loop, loopI } = this.c; if (this.stopAt) until = Math.min(until, this.stopAt);
    for (let guard = 0; guard < 4000; guard++) {
      const e = ev[this.i], t = this.base + e.s * sps; if (t >= until) break;
      if (t > now - 0.03) this.fire(e, Math.max(t, now)); // anything older was missed during a stall: skip it, stay in time
      if (++this.i >= ev.length) { this.i = loopI; this.base += (steps - loop) * sps; this.wrapped = true; }
    }
  }
  fire(e, t) {
    const ch = this.ch[e.ch], lay = ch.cf.lay || 0; if (!this.lv[lay]) return;
    if (e.l) {
      const s = this.slot(ch, e.l), b = this.E.src(s.name, t, s.rate * (0.985 + Math.random() * 0.03)); b.connect(this.E.G(s.g * e.v ** 1.4, s.p));
      if (e.l === 'k' || e.l === 'q') { const g = this.pump.gain, dp = 1 - (this.track.pump ?? 0.4) * e.v; g.cancelScheduledValues(t); g.setTargetAtTime(dp, t, 0.006); g.setTargetAtTime(1, t + 0.05, 0.075); }
      return;
    }
    const d = e.d * this.c.sps * (ch.cf.len ?? 1), n = e.n.length;
    e.n.forEach((m, i) => { const w = e.w ? e.w * Math.sin(e.s * 0.9 + i * 1.7) : 0; VOICES[ch.cf.v](this.E, t + (n > 1 ? i * (ch.cf.str ?? 0.004) : 0), m + this.shift + (ch.cf.oct || 0) * 12, d, e.v, ch.input, ch.cf, w); });
  }
}
/** Render a track to an AudioBuffer faster than real time through the very same scheduler. */
export async function renderTrack(name, { seconds, bar = 0, intensity = 0.5, rate = 44100, setup, stats = {} } = {}) {
  const c = score(name), len = seconds ?? c.steps * c.sps, ctx = new OfflineAudioContext(2, Math.ceil(len * rate), rate), E = new Engine(ctx, { intensity });
  E.players.push((E.cur = new Player(E, name, { at: 0, bar, fadeIn: 0.001, shift: 0 })));
  if (setup) setup(E);
  stats.tick = 0; stats.max = 0; stats.n = 0; const AH = 0.2;
  const pump = () => { const t = performance.now(); E.tick(AH + 0.05); const d = performance.now() - t; stats.tick += d; stats.max = Math.max(stats.max, d); stats.n++; };
  pump();
  for (let t = AH; t < len; t += AH) ctx.suspend(t).then(() => { pump(); ctx.resume(); });
  const t0 = performance.now(), buf = await ctx.startRendering(); stats.render = performance.now() - t0; stats.seconds = len; return buf;
}
export const songInfo = (n) => { const c = score(n); return { bars: c.bars, seconds: c.steps * c.sps, loopBar: c.loop / 16, bpm: TRACKS[n].bpm }; };
