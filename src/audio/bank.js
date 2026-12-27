// Computed sample bank: drums, impacts, plucked strings, noise beds and reverb impulses, all from arithmetic.
// Everything is rendered once at 44.1 kHz into Float32Arrays, needs no AudioContext, and is cached module-wide.
export const SR = 44100;
const TAU = Math.PI * 2;
let seed = 1234567;
const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
const nz = () => rnd() * 2 - 1;
const ex = Math.exp, sin = Math.sin;
/** Topology-preserving state variable filter. mode: 0 low, 1 band, 2 high. */
function svf(f, q, mode) {
  let a = 0, b = 0, g, k = 1 / q, a1, a2, a3;
  const set = (fr) => { g = Math.tan(Math.PI * Math.min(fr, SR * 0.45) / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; };
  set(f);
  const run = (x) => { const v3 = x - b, v1 = a1 * a + a2 * v3, v2 = b + a2 * a + a3 * v3; a = 2 * v1 - a; b = 2 * v2 - b; return mode === 0 ? v2 : mode === 1 ? v1 * k : x - k * v1 - v2; };
  run.set = set; return run;
}
const sweep = (f0, f1, r) => { let p = 0; return (t) => { p += (f1 + (f0 - f1) * ex(-t * r)) / SR; return sin(TAU * p); }; };
function gen(sec, fn, { peak = 0.95, fade = 0.01 } = {}) {
  const n = Math.round(sec * SR), d = new Float32Array(n); let m = 0;
  for (let i = 0; i < n; i++) { const v = fn(i / SR, i); d[i] = v; const a = Math.abs(v); if (a > m) m = a; }
  const g = peak / (m || 1), nf = Math.round(fade * SR);
  for (let i = 0; i < n; i++) d[i] *= g * (i > n - nf ? (n - i) / nf : 1);
  return d;
}
const metalF = [1, 1.342, 1.2312, 1.6532, 1.9523, 2.1523];
const metal = (f) => { const p = metalF.map(() => rnd()); return () => { let s = 0; for (let i = 0; i < 6; i++) { p[i] += (f * metalF[i]) / SR; s += p[i] % 1 < 0.5 ? 1 : -1; } return s / 6; }; };
/** Struck solid: decaying inharmonic modes [ratio, gain, decay]. */
const modal = (sec, f, modes, click = 0.3, drive = 1) => { const hp = svf(2500, 0.8, 2); return gen(sec, (t) => { let s = 0; for (const [r, g, d] of modes) s += g * sin(TAU * f * r * t) * ex(-t * d); return Math.tanh((s + hp(nz()) * click * ex(-t * 160)) * drive); }); };
/** Long noise loop with its ends crossfaded, so looping never ticks. */
function bed(sec, make) {
  const n = Math.round(sec * SR), x = Math.round(0.25 * SR), f = make(), raw = new Float32Array(n + x), d = new Float32Array(n); let m = 0;
  for (let i = 0; i < n + x; i++) raw[i] = f(i);
  for (let i = 0; i < n; i++) { d[i] = i < x ? raw[i] * Math.sqrt(i / x) + raw[n + i] * Math.sqrt(1 - i / x) : raw[i]; m = Math.max(m, Math.abs(d[i])); }
  for (let i = 0; i < n; i++) d[i] *= 0.9 / m;
  return d;
}
function string(f, bright, damp, sec) { // Karplus-Strong with a pick-position comb
  const N = SR / f, n0 = Math.floor(N), fr = N - n0, L = new Float32Array(n0 + 1), lp = svf(bright, 0.7, 0); let i = 0, y = 0;
  const ex0 = Array.from({ length: n0 + 1 }, () => lp(nz())), pk = Math.floor(n0 * 0.21);
  for (let j = 0; j <= n0; j++) L[j] = ex0[j] - ex0[(j + n0 + 1 - pk) % (n0 + 1)];
  const len = n0 + 1;
  return gen(sec, () => { const a = L[i], b = L[(i + 1) % len], v = a * fr + b * (1 - fr); y = y * damp + v * (1 - damp); L[i] = y * 0.9965; i = (i + 1) % len; return v; }, { fade: 0.05 });
}

const make = {
  // drums
  kick: () => { const b = sweep(210, 47, 34), h = svf(3000, 0.7, 2); return gen(0.42, (t) => Math.tanh(b(t) * 1.9 * ex(-t * 8.5) + h(nz()) * 0.6 * ex(-t * 260))); },
  kickd: () => { const b = sweep(170, 38, 20); return gen(0.8, (t) => Math.tanh(b(t) * 1.6 * ex(-t * 4.4) + nz() * 0.18 * ex(-t * 320))); },
  kickb: () => { const b = sweep(260, 62, 45), l = svf(4200, 0.8, 0); return gen(0.24, (t) => l(Math.tanh((b(t) * ex(-t * 15) + nz() * 0.25 * ex(-t * 90)) * 3))); },
  snare: () => { const a = sweep(290, 188, 40), h = svf(1700, 0.7, 2), l = svf(9500, 0.7, 0); return gen(0.34, (t) => Math.tanh(1.5 * (a(t) * 0.8 * ex(-t * 24) + l(h(nz())) * (0.95 * ex(-t * 15) + 0.5 * ex(-t * 90))))); },
  snareb: () => { const a = sweep(350, 236, 50), h = svf(2400, 1.1, 1), g = svf(900, 0.7, 2); return gen(0.24, (t) => Math.tanh(2.6 * (a(t) * 0.55 * ex(-t * 30) + (h(nz()) * 1.5 + g(nz()) * 0.45) * ex(-t * 20)))); },
  snared: () => { const a = sweep(240, 150, 30), h = svf(900, 0.7, 2); return gen(0.7, (t) => Math.tanh(1.7 * (a(t) * 0.9 * ex(-t * 13) + h(nz()) * (0.6 * ex(-t * 7) + 0.6 * ex(-t * 70))))); },
  brush: () => { const h = svf(3600, 0.6, 1); return gen(0.22, (t) => h(nz()) * (1 - ex(-t * 180)) * ex(-t * 19)); },
  clap: () => { const h = svf(1400, 1.3, 1); return gen(0.32, (t) => { let e = 0; for (const o of [0, 0.011, 0.023]) if (t >= o) e = ex(-(t - o) * 130); return h(nz()) * (e + (t > 0.023 ? 0.5 * ex(-(t - 0.023) * 17) : 0)); }); },
  hat: () => { const m = metal(410), h = svf(7600, 0.9, 2); return gen(0.09, (t) => h(m() * 0.7 + nz() * 0.6) * ex(-t * 62)); },
  open: () => { const m = metal(410), h = svf(7000, 0.9, 2); return gen(0.42, (t) => h(m() * 0.7 + nz() * 0.6) * ex(-t * 9)); },
  ride: () => { const m = metal(530), h = svf(5200, 1, 2); return gen(1, (t) => (h(m()) * 0.6 + sin(TAU * 3150 * t) * 0.09 + sin(TAU * 4720 * t) * 0.06) * (ex(-t * 26) + 0.32 * ex(-t * 4))); },
  crash: () => { const m = metal(330), h = svf(3300, 0.6, 2); return gen(2.2, (t) => h(m() * 0.5 + nz()) * (0.5 * ex(-t * 14) + 0.55 * ex(-t * 2.1)), { fade: 0.1 }); },
  shaker: () => { const h = svf(6200, 1.2, 1); return gen(0.1, (t) => h(nz()) * Math.min(1, t * 70) * ex(-t * 40)); },
  rim: () => modal(0.09, 1650, [[1, 1, 70], [0.49, 0.7, 60], [2.7, 0.3, 120]], 0.5),
  tom: () => { const b = sweep(190, 108, 16); return gen(0.5, (t) => Math.tanh(1.3 * b(t) * ex(-t * 8) + nz() * 0.15 * ex(-t * 80))); },
  conga: () => { const b = sweep(330, 262, 40); return gen(0.3, (t) => b(t) * ex(-t * 15) + nz() * 0.22 * ex(-t * 190)); },
  slap: () => { const b = sweep(520, 400, 60), h = svf(1900, 1.2, 1); return gen(0.16, (t) => b(t) * 0.45 * ex(-t * 40) + h(nz()) * ex(-t * 48)); },
  cow: () => modal(0.22, 562, [[1, 1, 20], [1.504, 0.8, 24], [2.9, 0.2, 50]], 0.2, 1.8),
  taiko: () => { const b = sweep(150, 62, 22), l = svf(520, 0.8, 0); return gen(1.1, (t) => Math.tanh(1.7 * (b(t) * ex(-t * 5) + l(nz()) * 0.9 * ex(-t * 24)))); },
  // scrap metal
  pipe: () => modal(0.6, 418, [[1, 1, 9], [2.756, 0.8, 12], [5.404, 0.5, 19], [8.93, 0.3, 30]], 0.7, 1.4),
  plate: () => modal(0.5, 233, [[1, 0.8, 16], [1.71, 0.9, 14], [2.41, 0.7, 20], [3.77, 0.6, 18], [6.1, 0.5, 34], [9.3, 0.3, 40]], 1.1, 1.8),
  anvil: () => modal(1.1, 1130, [[1, 1, 5], [1.53, 0.6, 7], [2.61, 0.5, 9], [4.2, 0.3, 14]], 0.6),
  press: () => { const l = svf(800, 0.8, 0), h = svf(3800, 0.6, 1); return gen(0.7, (t) => Math.tanh(2 * l(nz()) * ex(-t * 22)) + h(nz()) * 0.4 * (t > 0.09 ? ex(-(t - 0.09) * 7) * Math.min(1, (t - 0.09) * 40) : 0)); },
  chain: () => { const hs = Array.from({ length: 13 }, (_, i) => [i * 0.032 + rnd() * 0.02, 1500 + rnd() * 2600, 0.4 + rnd() * 0.6]); return gen(0.62, (t) => { let s = 0; for (const [o, f, g] of hs) if (t > o) { const u = t - o; s += g * (sin(TAU * f * u) + 0.6 * sin(TAU * f * 2.63 * u)) * ex(-u * 75); } return s; }); },
  shards: () => { const hs = Array.from({ length: 24 }, () => [rnd() ** 2 * 0.5, 2200 + rnd() * 6500, 0.3 + rnd() * 0.7, 18 + rnd() * 40]), h = svf(4200, 0.7, 2); return gen(0.95, (t) => { let s = h(nz()) * 0.9 * ex(-t * 42); for (const [o, f, g, d] of hs) if (t > o) s += g * 0.5 * sin(TAU * f * (t - o)) * ex(-(t - o) * d); return s; }); },
  // impact layers
  smack: () => { const h = svf(1900, 0.8, 1), g = svf(5200, 0.7, 2); return gen(0.13, (t) => Math.tanh(2.2 * (h(nz()) * ex(-t * 48) + g(nz()) * 0.7 * ex(-t * 150)))); },
  crack: () => { const h = svf(3100, 0.7, 1); return gen(0.2, (t) => Math.tanh(3.5 * (h(nz()) * ex(-t * 75) + (t > 0.018 ? h(nz()) * 0.45 * ex(-(t - 0.018) * 40) : 0)))); },
  thud: () => { const b = sweep(200, 56, 26), l = svf(700, 0.8, 0); return gen(0.4, (t) => Math.tanh(2 * (b(t) * ex(-t * 11) + l(nz()) * 0.9 * ex(-t * 34)))); },
  crunch: () => { const l = svf(1500, 0.7, 0); let h = 0; return gen(0.4, (t, i) => { if (i % 9 === 0) h = nz() * (rnd() < 0.55 ? 1 : 0.15); return Math.tanh(3 * l(h)) * ex(-t * 13); }); },
  boom: () => { const b = sweep(108, 31, 7), l = svf(260, 0.7, 0); return gen(1.7, (t) => Math.tanh(1.8 * (b(t) * ex(-t * 2.5) + l(nz()) * 0.7 * ex(-t * 8))), { fade: 0.2 }); },
  thunder: () => {
    const l = svf(240, 0.6, 0), h = svf(1700, 0.6, 1), hs = Array.from({ length: 11 }, (_, i) => [i * 0.17 + rnd() * 0.16, 0.35 + rnd() * 0.65]); let e = 0, k = 0;
    return gen(3.2, (t) => { while (k < hs.length && t >= hs[k][0]) e += hs[k++][1]; e *= 0.99991; return Math.tanh(2.4 * l(nz()) * (0.35 + e) * ex(-t * 1.1)) + h(nz()) * 0.55 * ex(-t * 10) + h(nz()) * 0.2 * e * ex(-t * 4); }, { fade: 0.5 });
  },
  squelch: () => { const b = svf(500, 5, 1); return gen(0.4, (t, i) => { if (i % 32 === 0) b.set(330 + 520 * Math.abs(sin(t * 33)) + 700 * ex(-t * 18)); return Math.tanh(3 * b(nz())) * ex(-t * 9) * Math.min(1, t * 90); }); },
  // beds
  white: () => bed(2.5, () => nz),
  pink: () => bed(5, () => { let a = 0, b = 0, c = 0; return () => { const w = nz(); a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; c = 0.57 * c + w * 1.0527; return a + b + c + w * 0.1848; }; }),
  brown: () => bed(5, () => { let a = 0; return () => (a = a * 0.9965 + nz() * 0.06); }),
  drops: () => bed(4, () => { let e = 0, f = 0, p = 0; return () => { if (rnd() < 0.0011) { e = 0.2 + rnd() * 0.8; f = 1400 + rnd() * 4200; } e *= 0.9965; p += f / SR; return sin(TAU * p) * e * e; }; }),
  crackle: () => bed(4, () => { let e = 0; return () => { if (rnd() < 0.0009) e = rnd() * nz() * 1.6; const v = e; e *= -0.62; return v + nz() * 0.02; }; }),
};
// plucked strings: one sample every four semitones
for (const [n, br, dp, sec] of [['nylon', 2600, 0.35, 1.5], ['steel', 7500, 0.12, 1.7]]) for (let m = 40; m <= 84; m += 4) make[`${n}${m}`] = () => string(440 * 2 ** ((m - 69) / 12), br, dp, m < 60 ? sec : sec * 0.7);

const cache = new Map();
export function data(name) { let d = cache.get(name); if (!d) { if (!make[name]) throw new Error('no sample ' + name); cache.set(name, (d = make[name]())); } return d; }
export const names = () => Object.keys(make);

/** Stereo impulse: early reflections, then decorrelated noise whose top end dies first. */
export function impulse(kind) {
  const key = 'ir:' + kind; if (cache.has(key)) return cache.get(key);
  const [sec, dec, pre, lp0, lp1] = { room: [0.9, 6.5, 0.004, 8500, 2200], hall: [2.4, 2.7, 0.018, 7500, 1500], sea: [4.2, 1.45, 0.035, 5500, 700] }[kind];
  const n = Math.round(sec * SR), out = [];
  for (let c = 0; c < 2; c++) {
    const d = new Float32Array(n), l = svf(lp0, 0.6, 0), h = svf(170, 0.7, 2), p = Math.round(pre * SR); let en = 0;
    for (let i = p; i < n; i++) { const t = (i - p) / SR; if (i % 64 === 0) l.set(lp1 + (lp0 - lp1) * ex(-t * 2.2)); d[i] = h(l(nz())) * ex(-t * dec) * Math.min(1, t * 80 + 0.2) * Math.min(1, (n - i) / 3000); }
    for (let e = 0; e < 7; e++) d[Math.round((pre + 0.004 + rnd() * 0.05) * SR)] += nz() * 0.5;
    for (let i = 0; i < n; i++) en += d[i] * d[i];
    const g = 1 / Math.sqrt(en); for (let i = 0; i < n; i++) d[i] *= g;
    out.push(d);
  }
  cache.set(key, out); return out;
}
/** Render everything ahead of time in small slices so that nothing hitches on first use. */
export function prewarm() {
  const q = [...names().map((n) => () => data(n)), ...['room', 'hall', 'sea'].map((k) => () => impulse(k))];
  const step = () => { const t = performance.now(); while (q.length && performance.now() - t < 5) q.shift()(); if (q.length) setTimeout(step, 12); };
  setTimeout(step, 0);
}
