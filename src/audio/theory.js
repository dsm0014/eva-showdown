// Score notation -> flat event list. Pure functions: no WebAudio, so it also runs under Node.
//
// Every part is bars split by '|'; '%' repeats the previous bar; short parts loop to fill their section. 16 steps per bar.
//  mel   'd4:3 e4:3 a4:10'  note:steps (default 2; a lone token fills the bar), '-' rest, '~' extends the previous note, '!' suffix accents
//  bass  as mel, plus chord-relative tokens: 1 3 5 7 8 (suffix + / - shifts an octave), n / N = semitone below / above the next root
//  comp  'X==.x...'         chord stabs: X loud, x normal, o ghost, = hold, . rest
//  arp   '0.1.2.3.'         index into the voicing (a..f = 10..15, wrapping up the octaves)
//  pad   any truthy value   holds every chord for its full length
//  drum  'a a b f'          names of patterns in track.pat, one per bar
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const Q = {
  '': [0, 4, 7], 5: [0, 7], m: [0, 3, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 69: [0, 4, 7, 9, 14], 7: [0, 4, 7, 10], 9: [0, 4, 7, 10, 14], 13: [0, 4, 7, 10, 14, 21],
  maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], 'maj7#11': [0, 4, 7, 11, 18], m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], m11: [0, 3, 7, 10, 14, 17], mM7: [0, 3, 7, 11],
  sus2: [0, 2, 7], sus4: [0, 5, 7], '7sus': [0, 5, 7, 10], '9sus': [0, 5, 7, 10, 14], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14],
  dim: [0, 3, 6], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10], aug: [0, 4, 8], '7b9': [0, 4, 7, 10, 13], '7#9': [0, 4, 7, 10, 15], '7b13': [0, 4, 7, 10, 20],
};
const acc = (s) => (s === '#' ? 1 : s === 'b' ? -1 : 0);
export function note(s) {
  const m = /^([a-g])([#b]?)(-?\d)$/.exec(s);
  if (!m) throw new Error('bad note ' + s);
  return PC[m[1]] + acc(m[2]) + 12 * (+m[3] + 1);
}
export function chord(s) {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(s);
  if (!m || !Q[m[3]]) throw new Error('bad chord ' + s);
  const root = (PC[m[1].toLowerCase()] + acc(m[2]) + 12) % 12;
  return { name: s, root, iv: Q[m[3]], bass: m[4] ? (PC[m[4].toLowerCase()] + acc(m[5]) + 12) % 12 : root };
}
/** Close voicing around `c`. Drops the root, then the fifth, when there are more tones than `n`. */
export function voicing(ch, c = 60, n = 4) {
  let iv = ch.iv.slice();
  if (iv.length > n) iv = iv.filter((x) => x !== 0);
  if (iv.length > n) iv = iv.filter((x) => x !== 7);
  return iv.slice(0, n).map((i) => { const p = (ch.root + i) % 12; return c - 6 + ((((p - (c - 6)) % 12) + 12) % 12); }).sort((a, b) => a - b);
}
const bars = (s) => { let prev = ''; return s.split('|').map((b) => (b.trim() === '%' ? prev : (prev = b.trim()))); };
const VEL = { X: 1, x: 0.78, o: 0.42, z: 0.7 };

export function compile(tr) {
  const ev = [], nBars = tr.form.reduce((n, f) => n + tr.sec[f].bars, 0), total = nBars * 16;
  const chords = []; // per step across the whole form, so approach notes can see over section seams
  for (const f of tr.form) {
    const S = tr.sec[f], cb = bars(S.chords);
    if (S.bars % cb.length) throw new Error(`${f}: ${cb.length} chord bars into ${S.bars}`);
    for (let b = 0; b < S.bars; b++) {
      const cs = cb[b % cb.length].split(/\s+/).map(chord), w = 16 / cs.length;
      for (let i = 0; i < 16; i++) chords.push(cs[Math.floor(i / w)]);
    }
  }
  const nextCh = (s) => { const c = chords[s]; for (let i = s + 1; i < s + 33; i++) if (chords[i % total] !== c) return chords[i % total]; return c; };
  const swing = (s) => { const f = s % 4; return s + (f % 2 ? (tr.sw || 0) : 0) + (f >= 2 && f < 3 ? (tr.sw8 || 0) : f >= 3 ? (tr.sw8 || 0) / 2 : 0); };
  let base = 0, seed = 7;
  const hum = () => { seed = (seed * 16807) % 2147483647; return 0.94 + 0.12 * (seed / 2147483647); };
  const push = (s, chn, d, v, x) => ev.push({ s: swing(s), ch: chn, d, v: v * hum(), ...x });
  for (const f of tr.form) {
    const S = tr.sec[f], len = S.bars * 16;
    for (const [name, c] of Object.entries(tr.ch)) {
      const src = S[name]; if (!src) continue;
      const vel = S.vel || 1, w = S.warp || 0, k = c.k;
      const where = `${f}.${name}`;
      if (k === 'pad') {
        for (let s = 0; s < len;) { const ch = chords[base + s]; let e = s + 1; while (e < len && chords[base + e].name === ch.name) e++; push(base + s, name, e - s, 0.8 * vel, { n: voicing(ch, c.c, c.n), w }); s = e; }
      } else if (k === 'drum') {
        const ps = src.trim().split(/\s+/);
        if (S.bars % ps.length) throw new Error(`${where}: ${ps.length} drum bars into ${S.bars}`);
        for (let b = 0; b < S.bars; b++) {
          const pn = ps[b % ps.length]; if (pn === '-') continue;
          const P = tr.pat[pn]; if (!P) throw new Error(`${where}: no pattern ${pn}`);
          for (const [l, str] of Object.entries(P)) {
            if (str.length !== 16) throw new Error(`${where}: pattern ${pn}.${l} is ${str.length} long`);
            [...str].forEach((x, i) => { if (!VEL[x]) return; const s = base + b * 16 + i; push(s, name, 1, VEL[x] * vel, { l }); if (x === 'z') push(s + 0.5, name, 1, 0.55 * vel, { l }); });
          }
        }
      } else if (k === 'comp' || k === 'arp') {
        const bs = bars(src);
        if (S.bars % bs.length) throw new Error(`${where}: ${bs.length} bars into ${S.bars}`);
        for (let b = 0; b < S.bars; b++) {
          const str = bs[b % bs.length].replace(/\s/g, ''); if (!str || str === '-') continue;
          if (str.length !== 16) throw new Error(`${where} bar ${b % bs.length}: ${str.length} steps`);
          for (let i = 0; i < 16; i++) {
            const x = str[i]; if (x === '.' || x === '=') continue;
            let d = 1; while (str[i + d] === '=') d++;
            const s = base + b * 16 + i, vo = voicing(chords[s], c.c, c.n);
            if (k === 'comp') push(s, name, d, VEL[x] * vel, { n: vo, w });
            else { const ix = parseInt(x, 16), o = Math.floor(ix / vo.length); push(s, name, d, (i % 4 ? 0.68 : 0.88) * vel, { n: [vo[ix % vo.length] + 12 * o], w }); }
          }
        }
      } else { // mel, bass
        const bs = bars(src), out = []; let s = 0;
        if (S.bars % bs.length) throw new Error(`${where}: ${bs.length} bars into ${S.bars}`);
        bs.forEach((b, bi) => {
          const toks = b.split(/\s+/), s0 = s;
          for (const tk of toks) {
            let [n, d] = tk.split(':'); d = d ? +d : toks.length === 1 ? 16 : 2;
            const hot = n.endsWith('!'); if (hot) n = n.slice(0, -1);
            if (n === '~') { if (out.length) out[out.length - 1].d += d; } else if (n !== '-') out.push({ s, n, d, v: hot ? 1 : 0.82 });
            s += d;
          }
          if (Math.abs(s - s0 - 16) > 1e-6) throw new Error(`${where} bar ${bi}: ${s - s0} steps`);
        });
        for (let r = 0; r < len; r += s) for (const o of out) {
          const at = base + r + o.s, ch = chords[Math.floor(at)]; let m;
          if (/^[a-g][#b]?\d$/.test(o.n)) m = note(o.n);
          else {
            const lo = c.lo ?? 28, low = (pc) => lo + ((((pc - lo) % 12) + 12) % 12), t = /^([135789nN])([+-]?)$/.exec(o.n);
            if (!t) throw new Error(`${where}: token ${o.n}`);
            const r0 = low(ch.bass), iv = ch.iv, up = (i) => { const pc = (ch.root + i) % 12; return r0 + ((((pc - r0) % 12) + 12) % 12); };
            m = t[1] === '1' ? r0 : t[1] === '8' ? r0 + 12 : t[1] === '3' ? up(iv[1] === 7 ? 0 : iv[1]) : t[1] === '5' ? up(iv.find((i) => i >= 6 && i <= 8) ?? 7)
              : t[1] === '7' ? up(iv.find((i) => i >= 9 && i <= 11) ?? 10) : t[1] === '9' ? r0 + 14 : low(nextCh(Math.floor(at)).bass) + (t[1] === 'n' ? -1 : 1);
            if (t[2]) m += t[2] === '+' ? 12 : -12;
          }
          push(at, name, o.d, o.v * vel, { n: [m], w });
        }
      }
    }
    base += len;
  }
  ev.sort((a, b) => a.s - b.s);
  // an opening section named I plays once; the loop returns to the bar after it
  const loop = tr.form[0] === 'I' ? tr.sec.I.bars * 16 : 0;
  return { ev, loop, loopI: ev.findIndex((e) => e.s >= loop), steps: total, bars: nBars, sps: 60 / tr.bpm / 4, chords };
}

/** Composition lint: sustained melody notes a semitone above a chord tone (harsh "avoid" notes) and coverage numbers. */
export function lint(tr) {
  const c = compile(tr), bad = [];
  for (const e of c.ev) {
    if (tr.ch[e.ch].k !== 'mel' || !e.n || e.d < 4 || tr.ch[e.ch].v === 'riser') continue;
    const ch = c.chords[Math.floor(e.s)], pcs = ch.iv.map((i) => (ch.root + i) % 12), p = e.n[0] % 12;
    if (!pcs.includes(p) && pcs.includes((p + 11) % 12)) bad.push(`bar ${Math.floor(e.s / 16) + 1}.${Math.floor(e.s % 16)} ${e.ch} ${e.n[0]} on ${ch.name}`);
  }
  return { bars: c.bars, seconds: c.steps * c.sps, events: c.ev.length, bad };
}
