// Synth voices. Each is (E, t, midi, dur, vel, out, cfg, cents): builds a few nodes, schedules them and forgets them.
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
function osc(E, type, f, det, t, end) {
  const o = E.ctx.createOscillator(); o.detune.automationRate = 'k-rate';
  if (typeof type === 'string') o.type = type; else o.setPeriodicWave(type);
  o.frequency.value = f; o.detune.value = det; o.start(t); o.stop(end); return o;
}
const gain = (E, v, to) => { const g = E.ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
/** Attack, decay toward s, release; returns the time at which it is inaudible. */
function env(p, t, pk, a, d, s, dur, r) {
  const off = t + Math.max(dur, a + 0.004);
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(pk, t + a); p.setTargetAtTime(pk * s, t + a, d); p.setTargetAtTime(0, off, r);
  return off + r * 7;
}
const release = (dur, a, r) => Math.max(dur, a + 0.004) + r * 7;
function lpf(E, t, base, peak, a, d, q, to) {
  const f = E.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q; f.frequency.automationRate = 'k-rate'; const c = (x) => Math.min(18000, Math.max(40, x));
  f.frequency.setValueAtTime(c(base), t); f.frequency.linearRampToValueAtTime(c(peak), t + a); f.frequency.setTargetAtTime(c(base), t + a, d); f.connect(to); return f;
}
function vibrato(E, t, end, targets, rate, cents, delay) {
  if (!cents) return;
  const l = osc(E, 'sine', rate, 0, t, end), g = gain(E, 0); g.gain.setValueAtTime(0, t + delay); g.gain.linearRampToValueAtTime(cents, t + delay + 0.35);
  l.connect(g); for (const o of targets) g.connect(o.detune);
}

export const VOICES = {
  /** Two-operator tine piano. */
  ep(E, t, m, d, v, out, c, w) {
    const f = hz(m), r = 0.09, dec = c.dec || 0.9, g = gain(E, 0, out), end = env(g.gain, t, 0.29 * v, 0.003, dec, 0.12, d, r);
    const a = osc(E, 'sine', f, w, t, end), mo = osc(E, 'sine', f, w + 3, t, end), mg = gain(E, 0, a.frequency); a.connect(g); mo.connect(mg);
    mg.gain.setValueAtTime(f * 2.1 * v * v, t); mg.gain.setTargetAtTime(f * 0.28, t, 0.22);
    const e2 = Math.min(end, t + 0.3), ti = osc(E, 'sine', Math.min(f * 14, 9000), 0, t, e2), tg = gain(E, 0, a.frequency); ti.connect(tg); tg.gain.setValueAtTime(f * 0.75 * v, t); tg.gain.setTargetAtTime(0, t, 0.035);
  },
  /** Detuned saw section with a filter swell and a small scoop up into the note. */
  brass(E, t, m, d, v, out, c, w) {
    const f = hz(m), a = c.a ?? 0.025, r = c.r ?? 0.07, g = gain(E, 0, out), end = env(g.gain, t, 0.29 * v, a, 0.25, 0.75, d, r);
    const br = (c.br ?? 1) * (0.45 + 0.75 * v), fl = lpf(E, t, f * 1.6 + 500 * br, f * 3 + 4200 * br, a * 1.6 + 0.01, c.fd ?? 0.28, 1.4, g), os = [];
    for (const x of c.det || [-11, 1, 12]) { const o = osc(E, 'sawtooth', f, w + x, t, end); o.detune.setValueAtTime(w + x - 55, t); o.detune.setTargetAtTime(w + x, t, 0.018); o.connect(fl); os.push(o); }
    if (d > 0.4) vibrato(E, t, end, os, 5.3, 9, 0.28);
  },
  /** Mono-ish lead: pulse-like pair with vibrato. */
  lead(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), end = env(g.gain, t, 0.23 * v, c.a ?? 0.008, 0.2, 0.7, d, c.r ?? 0.08), fl = lpf(E, t, 900 + f * 2, 2200 + f * 4 * (c.br ?? 1), 0.02, 0.35, 2, g);
    const os = [osc(E, c.w1 || 'square', f, w - 5, t, end), osc(E, c.w2 || 'sawtooth', f, w + 6, t, end)]; os.forEach((o) => o.connect(fl)); if (d > 0.25) vibrato(E, t, end, os, 5.8, c.vib ?? 14, 0.18);
  },
  /** Plucked round bass: resonant filter snap over a sine foundation. */
  bass(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), dd = Math.max(0.05, d * (c.gate ?? 0.92)), end = env(g.gain, t, 0.27 * v, 0.004, c.dec ?? 0.5, 0.35, dd, 0.035);
    const fl = lpf(E, t, 120 + f * 1.5, (c.br ?? 1) * (600 + 2300 * v * v), 0.004, c.fd ?? 0.09, c.q ?? 5, g);
    osc(E, 'sawtooth', f, w, t, end).connect(fl); const s = gain(E, 0.5, fl); osc(E, 'square', f, w + 4, t, end).connect(s); const u = gain(E, 0.75, g); osc(E, 'sine', f, w, t, end).connect(u);
  },
  /** Wide moving bass: detuned saws crawling through a filter, clean sub underneath. */
  reese(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), end = env(g.gain, t, 0.28 * v, 0.008, 0.6, 0.85, d * 0.97, 0.04), fl = lpf(E, t, 260 * (c.br ?? 1), 900 * (c.br ?? 1) * (0.5 + v), Math.min(0.3, d * 0.5), 0.3, 3.5, g);
    for (const x of [-17, 15]) osc(E, 'sawtooth', f * 2, w + x, t, end).connect(fl);
    const u = gain(E, 1.05, g); osc(E, 'sine', f, w, t, end).connect(u);
  },
  /** Snarling FM bass. */
  growl(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), end = env(g.gain, t, 0.33 * v, 0.004, 0.35, 0.6, d * 0.9, 0.03), a = osc(E, 'sine', f, w, t, end), mo = osc(E, 'sawtooth', f * (c.ratio ?? 1), w + 5, t, end), mg = gain(E, 0, a.frequency);
    mo.connect(mg); mg.gain.setValueAtTime(f * 5 * v, t); mg.gain.setTargetAtTime(f * 1.3, t, 0.11); a.connect(g);
  },
  /** Vocal source; the vowel comes from the channel's formant bank. */
  choir(E, t, m, d, v, out, c, w) {
    const f = hz(m), a = c.a ?? 0.5, r = c.r ?? 0.45, g = gain(E, 0, out), end = env(g.gain, t, 0.2 * v, a, 0.8, 0.85, d, r);
    const os = [-9, 8].map((x) => osc(E, E.wave('voice'), f, w + x, t, end)); os.forEach((o) => o.connect(g)); vibrato(E, t, end, os, 4.4 + (m % 5) * 0.23, 11, 0.3);
  },
  /** Soft saw ensemble; filtering is done on the channel. */
  pad(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), end = env(g.gain, t, 0.1 * v, c.a ?? 0.35, 0.8, 0.8, d, c.r ?? 0.35);
    for (const x of [-10, 9]) osc(E, 'sawtooth', f, w + x, t, end).connect(g);
  },
  /** Struck glass. */
  glass(E, t, m, d, v, out, c, w) {
    const f = hz(m);
    for (const [r, a, k] of [[1, 0.3, 1], [2.76, 0.13, 0.45], [5.4, 0.07, 0.2]]) { if (f * r > 14000) continue; const dec = (c.dec ?? 0.55) * k, end = t + dec * 6, g = gain(E, 0, out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, dec); osc(E, 'sine', f * r, w, t, end).connect(g); }
  },
  /** FM bell. */
  bell(E, t, m, d, v, out, c, w) {
    const f = hz(m), dec = c.dec ?? 0.7, end = t + dec * 6, g = gain(E, 0, out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32 * v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.002, dec);
    const a = osc(E, 'sine', f, w, t, end), mo = osc(E, 'sine', f * (c.ratio ?? 3.53), 0, t, end), mg = gain(E, 0, a.frequency); mo.connect(mg); mg.gain.setValueAtTime(f * 2.4 * v, t); mg.gain.setTargetAtTime(0, t, dec * 0.45); a.connect(g);
  },
  vibes(E, t, m, d, v, out, c, w) {
    const f = hz(m), end = t + d + 1, g = gain(E, 0, out), tr = gain(E, 1, g); env(g.gain, t, 0.38 * v, 0.002, 0.7, 0.05, d, 0.12);
    osc(E, 'sine', f, w, t, end).connect(tr); const h = gain(E, 0, tr); h.gain.setValueAtTime(0.3 * v, t); h.gain.setTargetAtTime(0, t, 0.1); osc(E, 'sine', f * 4, w, t, end).connect(h);
    const l = osc(E, 'sine', 5.6, 0, t, end), lg = gain(E, 0.22, tr.gain); l.connect(lg);
  },
  organ(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), end = env(g.gain, t, 0.34 * v, 0.006, 0.1, 0.9, d, 0.025); const o = osc(E, E.wave('organ'), f, w, t, end); o.connect(g); vibrato(E, t, end, [o], 6.4, 12, 0);
  },
  /** Breath and a near-sine: whistled or fluted lines. */
  flute(E, t, m, d, v, out, c, w) {
    const f = hz(m), g = gain(E, 0, out), end = env(g.gain, t, 0.42 * v, c.a ?? 0.035, 0.3, 0.8, d, 0.06), o = osc(E, 'sine', f, w, t, end), o2 = osc(E, 'triangle', f, w + 2, t, end); o.detune.setValueAtTime(w - 70, t); o.detune.setTargetAtTime(w, t, 0.03);
    const h = gain(E, c.reed ?? 0.35, g); o.connect(g); o2.connect(h); if (d > 0.2) vibrato(E, t, end, [o, o2], 5.4, c.vib ?? 22, 0.15);
    const n = E.src('white', t, 1, end), b = E.ctx.createBiquadFilter(), ng = gain(E, c.air ?? 0.09, g); b.type = 'bandpass'; b.frequency.value = Math.min(9000, f * 2); b.Q.value = 3; n.connect(b).connect(ng);
  },
  nylon(E, t, m, d, v, out, c, w) { string(E, 'nylon', t, m, d, v * 0.95, out, w); },
  steel(E, t, m, d, v, out, c, w) { string(E, 'steel', t, m, d, v * 1.1, out, w); },
  /** Noise swell that lands on the end of its note. */
  riser(E, t, m, d, v, out) {
    const n = E.src('white', t, 1, t + d + 0.1), f = E.ctx.createBiquadFilter(), g = gain(E, 0, out); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(7500, t + d); g.gain.setValueAtTime(0.0008, t); g.gain.exponentialRampToValueAtTime(1.2 * v, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.05); n.connect(f).connect(g);
  },
};
function string(E, kind, t, m, d, v, out, w) {
  const b = Math.min(84, Math.max(40, Math.round(m / 4) * 4)), s = E.src(kind + b, t, 2 ** ((m - b) / 12), t + d + 0.5), g = gain(E, 0, out); s.detune.value = w;
  g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + d, 0.06); s.connect(g);
}
export { hz, gain, osc, env, release };
