// Builders for Static, Osei, Voss, Lenka and Ansel.
import * as THREE from 'three';
import { D, shade, mix, lerp, clamp, smooth, MALE, FEMALE, torsoW, armW, legW, limb, surf, torso, neck, hp, head, hand, shoe, garment, collar, band, hairline, hairCap, clump, chainW, strands } from './body.js';
import { button } from './cast_harbor.js';
const PI = Math.PI, TAU = PI * 2, INKY = 0x15161f, STEEL = 0xaab4c0, BRASS = 0xd9a441;

// ================================================================= STATIC
export const staticB = {
  cfg: () => ({ torso: MALE.map(([y, a, b, z]) => [y, a * 0.87, b * 0.88, z]), sh: 0.168, ta: 0.82, tl: 0.84, hand: 1.24, headS: 1.05, neck: 0.041, jaw: 0.42 }),
  face: (p) => ({ iris: mix(p.accent, 0x203040, 0.35), brow: 0x2a2026, eyeW: 50, eyeH: 40, tilt: 0.1, lid: 0.24, lash: 2, browW: 12, browTilt: 0.02, browY: -5, mouth: 'grin', mouthW: 37 }),
  build(c) {
    const { B, pal, rig } = c, H = pal.hair, root = mix(H, 0x2a2026, 0.82);
    c.neckR = 0.092; c.scarfY = 1.45; c.backOff = 0.15; c.bandG = 0.028; c.hatY = 0.02;
    neck(c, pal.skin); head(c, { nose: 0.9 });
    // graphic tee: colour block plus a broadcast glyph on the chest
    torso(c, { y1: 0.93, color: pal.top, grow: (y) => 0.014 + 0.016 * smooth(1.2, 0.95, y), capE: 'open', n: 10 });
    collar(c, { y0: 1.405, y1: 1.42, g0: 0.012, g1: 0.008, gap: 0, color: pal.trim, th: 0.008 });
    { const z = c.T(1.2)[1] + 0.03; const flat = (y) => c.T(y)[1] + c.T(y)[2] + 0.018 + 0.016 * smooth(1.2, 0.95, y);
      B.ball([0, 1.2, flat(1.2)], [0.015, 0.015, 0.006], { color: pal.trim, w: torsoW, ink: 0 }); for (const r of [0.034, 0.056, 0.078]) for (const s of [1, -1]) { const k = []; for (let i = 0; i <= 6; i++) { const a = (i / 6 - 0.5) * 1.5, x = s * Math.cos(a) * r, y = 1.2 + Math.sin(a) * r; k.push([x, y, flat(y) - x * x * 3.2, 0.0065, 0.004]); } B.sweep(k, { color: r > 0.05 ? pal.accent : pal.trim, w: torsoW, seg: 6, sub: 2, ink: 0 }); } }
    torso(c, { y0: 1.02, y1: 0.83, color: pal.bottom, grow: 0.008, n: 5 });
    // baggy cargo shorts, cables, odd socks, big sneakers
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.62, y1: 0.1, color: pal.skin });
      limb(c, 'leg', { y0: 0.92, y1: 0.47, color: pal.bottom, add: (t) => 0.016 + t * 0.024, capE: 'open', n: 7 });
      { const f = (u, v) => { const a = 1.57 + (u - 0.5) * 1.5, y = lerp(0.7, 0.55, v), [ra, rb] = c.legT(y); const g = 0.045; return [c.cfg.lx + Math.sin(a) * (ra * 0.84 + g), y, Math.cos(a) * (rb * 0.84 + g)]; };
        B.sheet(f, { nu: 6, nv: 5, th: 0.018, flip: true, color: shade(pal.bottom, 1.1), w: legW }); B.sheet((u, v) => { const p = f(u, v * 0.32 - 0.04); return [c.cfg.lx + (p[0] - c.cfg.lx) * 1.22, p[1], p[2] * 1.22]; }, { nu: 6, nv: 2, th: 0.01, flip: true, color: shade(pal.bottom, 1.25), w: legW, ink: 0.7 }); }
      limb(c, 'arm', { y0: 1.12, y1: 0.85, color: pal.skin }); hand(c);
      limb(c, 'arm', { y0: 1.355, y1: 1.12, color: pal.top, add: (t) => 0.012 + t * 0.024, capE: 'open', n: 5 });
      for (let i = 0; i < 2; i++) limb(c, 'arm', { y0: 0.9 - i * 0.022, y1: 0.886 - i * 0.022, color: i ? pal.accent : pal.shoes, add: 0.008, capS: 'open', capE: 'open', n: 2, ink: 0.6 });
    });
    for (const s of [1, -1]) { const lg = (o) => { const L = c.cfg.lx; c.cfg.lx = s * L; limb(c, 'leg', o); c.cfg.lx = L; }; const a = s > 0 ? pal.accent : pal.shoes, b = s > 0 ? pal.trim : pal.hair, hi = s > 0 ? 0.4 : 0.27;
      lg({ y0: hi, y1: 0.07, color: a, add: 0.008, capS: 'open', n: 5 }); for (let i = 0; i < 2; i++) lg({ y0: hi - 0.03 - i * 0.035, y1: hi - 0.045 - i * 0.035, color: b, add: 0.0125, capS: 'open', capE: 'open', n: 2, ink: 0.3 }); }
    B.mirror(() => { shoe(c, { color: pal.trim, sole: pal.shoes, scale: 1.24, high: 1.12, len: 1.08, soleH: 0.034, toe: pal.shoes }); limb(c, 'leg', { y0: 0.125, y1: 0.07, color: pal.accent, add: 0.02, capS: 'open', n: 2 });
      B.sweep([[c.cfg.lx, 0.105, 0.05, 0.022, 0.01], [c.cfg.lx, 0.135, 0.032, 0.024, 0.01], [c.cfg.lx, 0.165, 0.036, 0.02, 0.008]], { color: pal.shoes, w: 'footL', seg: 10, ink: 0.7 }); });
    for (const [i, th, col, l] of [[0, 0.75, pal.accent, 0.34], [1, 1.1, pal.shoes, 0.27], [2, -0.95, pal.hair, 0.31]]) { const p = surf(c, th, 0.93, 0.05), nm = 'cable' + i, pts = []; for (let k = 0; k <= 4; k++) pts.push([p[0] * (1 + k * 0.04), 0.95 - k * l / 4, p[2] * (1 + k * 0.05)]); rig.chain(nm, 'hips', pts, { k: 0.01, damp: 0.93, g: 0.003, hit: 'legs', r: 0.02 }); const W = chainW(pts, nm);
      B.sweep([...pts.map((q) => [...q, 0.0075]), [pts[4][0], pts[4][1] - 0.012, pts[4][2], 0.012], [pts[4][0], pts[4][1] - 0.04, pts[4][2], 0.012]], { color: (x, y) => y < pts[4][1] ? INKY : col, w: W, seg: 7, ink: 0.6 }); }
    // see-through poncho
    { const n = 9, ys = [1.3, 1.13, 0.98, 0.84], R = (th, y) => { const t = (1.44 - y) / 0.6, k = Math.sin(clamp(t * 1.15) * PI / 2), a = lerp(0.075, 0.295, k ** 0.9) + 0.045 * t, b = lerp(0.07, 0.17, k) + 0.075 * t; return [Math.sin(th) * a, y + 0.03 * (1 - k) * 0, Math.cos(th) * b - 0.006 - (Math.cos(th) < 0 ? 0.13 * smooth(0.05, 0.4, t) * -Math.cos(th) : 0)]; };
      const W = strands(c, 'pon', { parent: 'chest', ys, n, R, sim: { k: 0.045, damp: 0.88, g: 0.002, hit: 'arms', r: 0.012, max: 0.055 } }), w = (x, y, z, m) => y > 1.3 ? 'chest' : W(m.th, y), P = (u, v, g = 0) => { const th = PI + u * TAU, y = lerp(1.452, 0.84, v) - 0.03 * smooth(0.7, 1, v) * Math.cos(th * 2); const p = R(th, y); const f = Math.cos(th * 8) * 0.016 * v; return [p[0] * (1 + f * 2), p[1], p[2] * (1 + f * 2), th]; };
      B.on('clear', () => B.sheet((u, v) => P(u, v), { nu: 64, nv: 22, th: 0.0, flip: true, wrap: true, color: mix(pal.accent, 0xffffff, 0.45), w }));
      const hem = (v, r, col) => { const N = 48; B.sheet((u, t) => { const q = P(u, v), a = t * TAU; const o = [Math.sin(q[3]), 0, Math.cos(q[3])]; return [q[0] + o[0] * Math.cos(a) * r, q[1] + Math.sin(a) * r, q[2] + o[2] * Math.cos(a) * r, q[3]]; }, { nu: N, nv: 6, th: 0.001, flip: true, wrap: true, color: col, w, ink: 0.7 }); };
      hem(1, 0.0075, mix(pal.accent, 0xffffff, 0.3)); hem(0.0, 0.012, mix(pal.accent, 0xffffff, 0.3)); }
    // transmitter pack with a whip antenna
    { const z = -0.185, w = 'chest', bx = (x, y, zz, a, h, b, col, o = {}) => B.sweep([[x, y + h, zz, a * 0.94, b * 0.94, 5], [x, y + h * 0.6, zz, a, b, 5], [x, y - h * 0.6, zz, a, b, 5], [x, y - h, zz, a * 0.94, b * 0.94, 5]], { color: col, w, seg: 20, sub: 2, cap: 'flat', ...o });
      bx(0, 1.2, z, 0.115, 0.15, 0.052, 0x39414f); bx(0, 1.275, z - 0.05, 0.085, 0.045, 0.012, pal.trim, { ink: 0.7 }); bx(0, 1.12, z - 0.052, 0.09, 0.048, 0.018, shade(pal.top, 0.9), { ink: 0.8 });
      B.on('glow', () => { for (let i = 0; i < 5; i++) B.ball([-0.056 + i * 0.028, 1.275 - 0.018 + 0.006 * i, z - 0.065], [0.007, 0.012 + i * 0.004, 0.004], { color: c.form.glow, w, nu: 8, nv: 6 }); B.ball([0.085, 1.372, z], 0.013, { color: c.form.accent, w, nu: 8, nv: 6 }); });
      for (const s of [1, -1]) B.torus([s * 0.042, 1.12, z - 0.072], 0.024, 0.007, { color: STEEL, w, ts: 16, tr: 6, ink: 0.5 });
      const pts = []; for (let i = 0; i <= 5; i++) pts.push([-0.092 - i * 0.012, 1.35 + i * 0.13, z - i * 0.012]); rig.chain('whip', 'chest', pts, { k: 0.1, damp: 0.9, g: 0, taper: 0.5 }); const W = chainW(pts, 'whip');
      B.sweep([[pts[0][0], 1.33, z, 0.016], [pts[0][0], 1.37, z, 0.014]], { color: STEEL, w, seg: 10, sub: 1, cap: 'flat' }); B.sweep(pts.map((p, i) => [...p, lerp(0.0075, 0.0035, i / 5)]), { color: 0xdfe5ee, w: W, seg: 6, ink: 0.7 }); B.ball(pts[5], 0.016, { color: pal.shoes, w: 'whip_4', nu: 10, nv: 8 });
      B.mirror(() => B.sweep([[0.09, 1.12, -0.11, 0.014, 0.007, 3], [0.12, 1.2, 0.02, 0.015, 0.007, 3], [0.098, 1.31, 0.105, 0.015, 0.007, 3], [0.085, 1.4, 0.03, 0.015, 0.007, 3], [0.08, 1.33, -0.13, 0.014, 0.007, 3]], { color: 0x39414f, w: 'chest', seg: 8, sub: 5, front: (t, r) => [r[0] * 0.5, r[1] > 1.36 ? 1 : 0, r[2]], ink: 0.7 })); }
    // hair: dark roots, bleached spikes, long at the back
    const line = hairline([[0, 46], [40, 40], [62, 22], [76, -4], [90, 4], [104, 6], [122, -20], [150, -44], [180, -50]]);
    hairCap(c, { line, grow: 0.014, color: root });
    const sp = (a, b, d, w, col = H, t = 0.024) => clump(c, [hp(c, ...a, 0.004), hp(c, ...b), hp(c, ...d)], w, t, col, { taper: (q) => [q < 0.35 ? 0.72 + q * 0.8 : Math.max(0.05, 1 - ((q - 0.35) / 0.65) ** 1.25 * 0.95)] });
    if (!c.hat) for (const [az, el, l, tw, w] of [[-0.35, 0.98, 0.11, -0.25, 0.034], [0.15, 1.0, 0.13, 0.2, 0.036], [0.62, 0.92, 0.105, 0.3, 0.032], [-0.85, 0.85, 0.1, -0.35, 0.032], [0, 1.4, 0.135, 0.2, 0.038], [1.2, 1.1, 0.12, 0.4, 0.036], [-1.4, 1.1, 0.115, -0.4, 0.036], [2.2, 1.15, 0.12, 0.2, 0.038], [-2.3, 1.15, 0.12, -0.2, 0.038], [PI, 1.0, 0.115, 0, 0.038]]) sp([az, el], [az + tw * 0.4, el, l * 0.55], [az + tw, el - 0.12, l], w);
    for (const [az, w, d] of [[-0.55, 0.026, 0.12], [-0.15, 0.03, 0.2], [0.28, 0.03, 0.22], [0.68, 0.025, 0.1]]) sp([az * 0.8, 0.98], [az, 0.78, 0.045], [az * 1.3 + 0.1, 0.5 - d * 0.6, 0.036], w, H, 0.016);
    for (const [az, el, e2, l, w] of [[1.75, 0.1, -0.62, 0.05, 0.03], [-1.75, 0.1, -0.62, 0.05, 0.03], [2.15, 0.35, -0.9, 0.085, 0.036], [-2.15, 0.35, -0.9, 0.085, 0.036], [2.6, 0.4, -1.02, 0.12, 0.04], [-2.6, 0.4, -1.02, 0.12, 0.04], [PI, 0.4, -1.05, 0.15, 0.044], [2.85, 0.1, -1.12, 0.1, 0.032], [-2.85, 0.1, -1.12, 0.1, 0.032]]) clump(c, [hp(c, az, el, 0.008), hp(c, az, lerp(el, e2, 0.45), 0.035), hp(c, az, e2, l * 0.7), [0, 1, 2].map((k) => hp(c, az, e2, l * 1.25)[k] - (k === 1 ? 0.045 : 0))], w, 0.02, Math.abs(az) > 2.5 || Math.abs(az) < 1.9 ? H : shade(H, 0.92), { taper: (q) => [q < 0.5 ? 0.8 + q * 0.4 : Math.max(0.06, 1 - ((q - 0.5) * 2) ** 1.6)] });
    // headphones
    const hg = 0.036, bandP = []; for (let i = 0; i <= 12; i++) { const a = lerp(-1, 1, i / 12) * 1.62, r = hp(c, Math.sign(a) * PI / 2, PI / 2 - Math.abs(a), hg + 0.004); bandP.push([r[0], r[1], c.hc[2] - 0.012, 0.018, 0.009, 3]); }
    if (!c.hat) B.sweep(bandP, { color: 0x2b303c, w: 'head', seg: 10, sub: 2, front: (t, r) => [r[0] - c.hc[0], r[1] - c.hc[1], 0] });
    B.mirror(() => { const p = hp(c, PI / 2, -0.03, 0.022); B.ball([p[0] + 0.004, p[1], p[2] - 0.012], [0.03, 0.05, 0.046], { color: 0x2b303c, w: 'head', nu: 16, nv: 12 }); B.ball([p[0] + 0.022, p[1], p[2] - 0.012], [0.02, 0.041, 0.037], { color: pal.shoes, w: 'head', nu: 16, nv: 12, ink: 0.8 }); B.torus([p[0] + 0.04, p[1], p[2] - 0.012], 0.018, 0.005, { rot: [0, PI / 2, 0], color: pal.trim, w: 'head', ts: 14, tr: 6, ink: 0.3 }); });
    { const p = hp(c, -PI / 2, -0.25, 0.04); B.sweep([[p[0], p[1], p[2], 0.006], [...hp(c, -1.0, -0.6, 0.05), 0.005], [...hp(c, -0.5, -0.72, 0.05), 0.005]], { color: STEEL, w: 'head', seg: 6, ink: 0.6 }); B.ball(hp(c, -0.44, -0.73, 0.05), 0.014, { color: INKY, w: 'head', nu: 8, nv: 6 }); }
  },
};

// ================================================================= OSEI
export const osei = {
  cfg: () => ({ torso: FEMALE.map(([y, a, b, z]) => [y, a * (y < 1.12 && y > 0.98 ? 1.2 : 1.03), b * (y < 1.15 && y > 0.98 ? 1.22 : 1.06), z]), sh: 0.175, lx: 0.08, ta: 0.92, tl: 0.96, hand: 1.24, headS: 1.13, neck: 0.043, jaw: 0.3, headW: 1.0 }),
  face: () => ({ iris: 0x4a2c18, brow: 0xe8e6e0, eyeW: 42, eyeH: 32, tilt: -0.08, lid: 0.28, lash: 1, browW: 13, browTilt: 0.12, mouth: 'smirk', mouthW: 28, age: 2, lip: 0x7a3038, gapX: 80, eyeY: 190 }),
  build(c) {
    const { B, pal, rig } = c, wax = pal.top, knit = pal.trim;
    c.neckR = 0.096; c.scarfY = 1.44; c.backOff = 0.03; c.bandG = 0.02; c.hatY = 0.0;
    neck(c, pal.skin); head(c, { nose: 1.45 });
    torso(c, { y0: 1.43, y1: 1.2, color: pal.skin, grow: 0.0, n: 6 }); torso(c, { y1: 0.83, y0: 1.0, color: wax, grow: 0.0, n: 6 });
    // wax-print wrap dress. Rings-and-rays motif painted into a fine mesh
    const B2 = shade(pal.bottom === pal.top ? pal.top : pal.bottom, pal.bottom === pal.top ? 0.68 : 1), lt = pal.accent;
    const print = (x, y, z, m) => { if (!m.side) return shade(wax, 0.55); const th = m.th ?? 0, su = th * 4 / PI * 2, row = (1.4 - y) / 0.135, o = (row | 0) % 2 ? 0.5 : 0; const a = ((su / 1 + o) % 1 + 1) % 1 - 0.5, b = row % 1 - 0.5, r = Math.hypot(a, b); return r < 0.13 ? lt : r < 0.24 ? B2 : r < 0.34 ? pal.trim : r < 0.4 ? B2 : (Math.abs(a) > 0.44 && Math.abs(b) < 0.1) ? lt : wax; };
    const G = garment(c, { y0: 1.36, y1: 0.26, waist: 1.06, hem: [0.185, 0.17, 0.01], grow: 0.012, gap: (y) => lerp(0.42, 0.0001, smooth(1.36, 1.2, y)), color: print, nu: 96, nv: 64, n: 8, key: 'wrap', pow: 0.62, sim: { follow: 0.95, r: 0.034 } });
    G.panel(null, 0.012, (x, y, z, m) => m.u > 0.86 ? lt : print(x, y, z, { ...m, th: (m.th ?? 0) + 0.3 }), { y0: 1.02, y1: 0.262, th0: () => -1.0, th1: (y) => lerp(0.3, 0.75, smooth(1.0, 0.3, y)) }, { nu: 48, nv: 60 });
    G.panel(null, 0.006, lt, { y0: 0.285, y1: 0.262 }, { nv: 2, nu: 48 });
    band(c, { y: 1.05, h: 0.055, g: 0.026, color: lt });
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.75, y1: 0.1, color: (x, y) => y > 0.41 ? shade(wax, 0.8) : pal.skin, mul: 0.92 });
      // house slippers: open heel, fluffy band
      B.sweep([[c.cfg.lx, 0.013, -0.058, 0.032, 0.012, 3], [c.cfg.lx, 0.013, 0.0, 0.038, 0.012, 3], [c.cfg.lx + 0.002, 0.013, 0.09, 0.05, 0.012, 3], [c.cfg.lx, 0.013, 0.135, 0.044, 0.012, 3]], { color: shade(pal.shoes, 0.7), w: (x, y, z) => z > 0.09 ? 'toeL' : 'footL', front: [0, 1, 0], seg: 14 });
      B.sweep([[c.cfg.lx, 0.045, -0.045, 0.027, 0.028], [c.cfg.lx, 0.05, 0.0, 0.032, 0.036], [c.cfg.lx, 0.045, 0.04, 0.035, 0.028]], { color: pal.skin, w: 'footL', front: [0, 1, 0] });
      B.sweep([[c.cfg.lx, 0.046, 0.035, 0.042, 0.036], [c.cfg.lx + 0.002, 0.042, 0.085, 0.049, 0.036], [c.cfg.lx, 0.036, 0.13, 0.044, 0.028]], { color: pal.shoes, w: (x, y, z) => z > 0.09 ? 'toeL' : 'footL', front: [0, 1, 0], disp: (p) => { if (p[1] < 0.02) p[1] = 0.02; } });
      B.sweep([[c.cfg.lx - 0.044, 0.024, 0.03, 0.015], [c.cfg.lx - 0.026, 0.066, 0.03, 0.017], [c.cfg.lx + 0.026, 0.068, 0.03, 0.017], [c.cfg.lx + 0.046, 0.024, 0.03, 0.015]], { color: pal.trim, w: 'footL', front: [0, 0, 1], seg: 10 });
      hand(c); limb(c, 'arm', { y0: 0.96, y1: 0.85, color: pal.skin, n: 3 });
      // chunky knit sleeves
      const rib = (t, y) => 0.022 + 0.01 * Math.sin(t * PI) + 0.005 * Math.abs(Math.sin(t * 34));
      limb(c, 'arm', { y0: 1.355, y1: 0.92, color: (x, y) => Math.abs(Math.sin((1.355 - y) / 0.435 * 34)) < 0.3 ? shade(knit, 0.86) : knit, n: 22, sub: 2, add: rib, capE: 'open' });
      limb(c, 'arm', { y0: 0.945, y1: 0.885, color: shade(knit, 0.84), n: 3, add: 0.025, capS: 'open', capE: 'open', seg: 28, disp: (p, m) => { const k = 1 + 0.05 * Math.cos(m.ph * 14), x = c.cfg.sh; p[0] = x + (p[0] - x) * k; p[2] *= k; } });
      // bead earrings
      const e = hp(c, 95 * D, -0.33, 0.006); const pts = [[e[0] + 0.004, e[1], e[2]], [e[0] + 0.008, e[1] - 0.045, e[2]], [e[0] + 0.01, e[1] - 0.085, e[2]]]; rig.bones['ear_L'] || 0; void pts;
      [[0.012, pal.accent], [0.017, pal.shoes], [0.023, pal.accent]].reduce((y, [r, col]) => { B.ball([e[0] + 0.012, y - r, e[2]], r, { color: col, w: 'head', nu: 12, nv: 8, ink: 0.8 }); return y - r * 1.85; }, e[1] + 0.004);
    });
    // heavy cardigan, hanging open to mid-thigh
    const cg = (y) => 0.036 + 0.012 * smooth(1.3, 1.0, y);
    const K = garment(c, { y0: 1.395, y1: 0.7, waist: 1.04, hem: [0.232, 0.212, -0.01], grow: (y) => cg(y) + 0.0055 * Math.abs(Math.sin(y * 78)), gap: (y) => lerp(0.5, 0.52, smooth(1.4, 0.8, y)) + 0.16 * smooth(1.25, 1.05, y), color: (x, y, z, m) => m.side ? (Math.abs(Math.sin(y * 78)) < 0.3 ? shade(knit, 0.86) : knit) : shade(knit, 0.62), nu: 40, nv: 64, n: 7, key: 'card', levels: 2, sim: { r: 0.045 } });
    K.panel(null, 0.004, shade(knit, 0.84), { y0: 0.765, y1: 0.695 }, { nu: 110, nv: 3 });
    for (const s of [1, -1]) { K.panel(null, 0.008, shade(knit, 0.84), { th0: (y) => s > 0 ? lerp(0.48, 0.5, smooth(1.4, 0.8, y)) + 0.16 * smooth(1.25, 1.05, y) : -(lerp(0.48, 0.5, smooth(1.4, 0.8, y)) + 0.16 * smooth(1.25, 1.05, y)) - 0.2, th1: (y) => s > 0 ? lerp(0.48, 0.5, smooth(1.4, 0.8, y)) + 0.16 * smooth(1.25, 1.05, y) + 0.2 : -(lerp(0.48, 0.5, smooth(1.4, 0.8, y)) + 0.16 * smooth(1.25, 1.05, y)) }, { nu: 4, nv: 40 });
      K.panel(null, 0.012, shade(knit, 1.1), { y0: 0.93, y1: 0.82, th0: () => s > 0 ? 0.95 : -1.55, th1: () => s > 0 ? 1.55 : -0.95 }, { nu: 8, nv: 6 });
      }
    for (let i = 0; i < 4; i++) { const y = 1.2 - i * 0.12, th = 0.6 + 0.16 * smooth(1.25, 1.05, y), p = K.R(th, y, 0.024); B.ball(p, [0.015, 0.015, 0.009], { color: pal.shoes, rot: [0, th, 0], w: (x, yy, z) => K.w(p[0], y, p[2], { th }), nu: 10, nv: 6, ink: 0.7 }); }
    collar(c, { y0: 1.395, y1: 1.45, g0: 0.03, g1: 0.018, gap: 0.55, color: shade(knit, 0.84), th: 0.018, tall: 0.015 });
    // close-cropped white hair: soft nubs over a cap
    const line = hairline([[0, 42], [40, 38], [64, 24], [76, 2], [90, 4], [104, 6], [122, -16], [150, -36], [180, -40]]);
    hairCap(c, { line, grow: 0.016 });
    if (!c.hat) { const N = 150; for (let i = 0; i < N; i++) { const el = Math.asin(1 - (i + 0.5) / N * 1.62), az = i * 2.39996; if (el < line(az) + 0.05) continue; const p = hp(c, az, el, 0.011); B.ball(p, [0.0205, 0.0205, 0.0205], { color: i % 4 ? pal.hair : shade(pal.hair, 0.93), w: 'head', nu: 8, nv: 6, ink: 0.3 }); } }
    // driftwood cane, crook at the top
    { const X = 0.62, Y = 0.9, wood = 0x9c7a55, w = 'cane'; const b = rig.bone('cane', 'hips', X, Y, 0); const L = 0.83;
      B.sweep([[X, Y - L, 0.0, 0.013], [X + 0.006, Y - L * 0.8, 0.003, 0.0145], [X - 0.007, Y - L * 0.55, -0.004, 0.0165], [X + 0.006, Y - L * 0.3, 0.004, 0.0185], [X - 0.002, Y - 0.05, 0, 0.0195], [X, Y + 0.06, 0, 0.02], [X, Y + 0.13, 0.016, 0.022], [X, Y + 0.175, 0.062, 0.023], [X, Y + 0.158, 0.112, 0.022], [X, Y + 0.108, 0.132, 0.0195], [X, Y + 0.08, 0.128, 0.012]], { color: (x, y, z) => Math.sin(y * 90 + x * 200) > 0.86 ? shade(wood, 0.78) : wood, w, seg: 10, front: [1, 0, 0] });
      for (const [y, x, z] of [[-0.25, 0.018, 0.006], [-0.5, -0.017, 0.004], [0.02, -0.02, 0]]) B.ball([X + x, Y + y, z], [0.012, 0.016, 0.012], { color: shade(wood, 0.8), w, nu: 8, nv: 6, ink: 0.7 }); B.sweep([[X, Y - L + 0.03, 0, 0.018], [X, Y - L - 0.004, 0, 0.019]], { color: INKY, w, seg: 10, sub: 1, cap: 'flat' }); B.torus([X, Y - 0.085, 0], 0.021, 0.0065, { color: pal.accent, w, rot: [PI / 2, 0, 0], ts: 14, tr: 6, ink: 0.5 });
      c.props.main = { bone: b, len: L }; }
  },
};

// ================================================================= VOSS
export const voss = {
  cfg: () => ({ torso: MALE.map(([y, a, b, z]) => [y, a * 1.04, b * 1.02, z]), sh: 0.2, ta: 0.98, tl: 0.96, hand: 1.16, headS: 1.0, neck: 0.05, jaw: 0.2, chin: 0.012, headW: 1.0 }),
  face: (p) => ({ iris: 0x4a7fa8, brow: shade(p.hair, 0.72), eyeW: 42, eyeH: 31, tilt: 0.05, lid: 0.12, browW: 15, browTilt: 0.16, browY: -3, mouth: 'dazzle', mouthW: 37, age: 1, eyeY: 184, openWin: 0 }),
  build(c) {
    const { B, pal, rig } = c, S = pal.top, lap = shade(S, 0.88), H = pal.hair;
    c.neckR = 0.1; c.scarfY = 1.44; c.backOff = 0.025; c.bandG = 0.02; c.hatY = 0.012;
    neck(c, pal.skin); head(c, { nose: 1.25 });
    torso(c, { y1: 1.0, color: pal.trim, grow: 0.008 }); torso(c, { y0: 1.05, y1: 0.83, color: pal.bottom, grow: 0.012, n: 5 });
    collar(c, { y0: 1.4, y1: 1.47, g0: 0.01, g1: 0.006, gap: 0.12, color: pal.trim, th: 0.009 });
    B.mirror(() => B.sheet((u, v) => { const a = lerp(0.1, 1.0, u), p = surf(c, a, 1.45, 0.012 + v * 0.03 * (1 - u * 0.3)); return [p[0], 1.462 - v * 0.066 * (1.25 - u * 0.7), p[2] + v * 0.012]; }, { nu: 8, nv: 4, th: 0.009, flip: true, color: pal.trim, w: 'chest', ink: 0.7 }));
    // tie
    { const z = (y) => c.T(y)[1] + c.T(y)[2] + 0.018; B.ball([0, 1.418, z(1.418) + 0.006], [0.021, 0.02, 0.014], { color: pal.accent, w: 'chest', nu: 10, nv: 8, ink: 0.8 }); B.sweep([[0, 1.405, z(1.4) + 0.004, 0.013, 0.008, 3], [0, 1.33, z(1.33) + 0.006, 0.024, 0.008, 3], [0, 1.24, z(1.24) + 0.006, 0.03, 0.008, 3], [0, 1.16, z(1.16), 0.028, 0.008, 3]], { color: pal.accent, w: torsoW, seg: 10, ink: 0.8 }); }
    // double-breasted jacket: deep V, crossed front, peaked lapels
    const g = (y) => 0.026 + 0.012 * smooth(1.22, 1.36, y) - 0.008 * Math.exp(-(((y - 1.07) / 0.05) ** 2)) + 0.006 * smooth(1.3, 1.2, y);
    const V = (y) => lerp(0.03, 0.62, smooth(1.13, 1.4, y));
    const J = garment(c, { y0: 1.405, y1: 0.77, waist: 1.05, hem: [0.198, 0.172, -0.004], grow: g, gap: (y) => y > 1.13 ? V(y) : lerp(0.03, 0.16, smooth(1.0, 0.77, y)), color: (x, y, z, m) => m.side ? S : pal.accent, nu: 56, nv: 30, n: 9, key: 'jak', levels: 1, sim: { k: 0.2, r: 0.02 } });
    J.panel(null, 0.012, S, { y0: 1.145, y1: 0.775, th0: (y) => -0.42, th1: (y) => lerp(0.42, 0.36, smooth(1.1, 0.8, y)) }, { nu: 12, nv: 14 });
    B.mirror(() => { B.sheet((u, v) => { const y = lerp(1.395, 1.135, v), a0 = V(y) - 0.03, w = 0.34 * Math.sin(clamp(v * 1.02 + 0.1) * PI * 0.62) ** 0.8 * (1 - smooth(0.55, 1, v) * 0.75) + 0.05 + (v < 0.42 && v > 0.12 ? 0.1 * smooth(0.12, 0.38, v) : 0); return surf(c, a0 + u * w, y + (u * 0.03) * (v < 0.42 ? smooth(0.05, 0.35, v) : 0), g(y) + 0.014 + 0.006 * Math.sin(u * PI)); }, { nu: 6, nv: 18, th: 0.01, flip: true, color: lap, w: torsoW });
      for (const y of [1.09, 0.99]) button(c, 0.33, y, g(y) + 0.028, 0.0125, pal.accent); button(c, 0.4, 1.185, g(1.185) + 0.022, 0.0125, pal.accent);
      J.panel(null, 0.014, lap, { y0: 0.925, y1: 0.89, th0: () => 0.85, th1: () => 1.5 }, { nu: 8, nv: 2, ink: 0.7 });
      B.sweep([[0.13, 1.405, 0.03, 0.03, 0.02], [0.175, 1.395, 0.0, 0.034, 0.03], [0.205, 1.365, -0.003, 0.03, 0.034]], { color: S, w: 'chest', seg: 12, front: [0, 1, 0], ink: 0.01 }); // padded shoulder
      limb(c, 'leg', { y0: 0.92, y1: 0.095, color: pal.bottom, add: (t) => 0.016 + 0.01 * t, capE: 'open', n: 9, disp: (p, m) => { const f = Math.max(0, Math.cos(m.ph - PI / 2)) ** 14; p[2] += f * 0.01; } });
      shoe(c, { color: pal.shoes, sole: INKY, scale: 1.0, len: 1.14, high: 0.94, soleH: 0.018 });
      hand(c); limb(c, 'arm', { y0: 0.93, y1: 0.862, color: pal.trim, add: 0.008, capE: 'open', n: 2 });
      limb(c, 'arm', { y0: 1.36, y1: 0.89, color: S, n: 10, add: (t) => 0.018 + 0.008 * t, capE: 'open' }); B.ball([c.cfg.sh + 0.005, 0.925, -0.052], [0.008, 0.008, 0.006], { color: pal.accent, w: 'foreL', nu: 8, nv: 6, ink: 0.4 }); });
    { const p = surf(c, 0.86, 1.285, g(1.285) + 0.012); B.sweep([[p[0], p[1] - 0.012, p[2], 0.028, 0.008, 4], [p[0], p[1] + 0.006, p[2] + 0.002, 0.028, 0.009, 4]], { color: lap, w: 'chest', front: [0.7, 0, 0.7], seg: 10, ink: 0.6 }); for (const [dx, h] of [[-0.013, 0.03], [0.004, 0.042], [0.018, 0.026]]) B.sweep([[p[0] + dx, p[1], p[2] + 0.001 - dx * 0.8, 0.013, 0.005], [p[0] + dx * 1.2, p[1] + h, p[2] + 0.002 - dx * 0.8, 0.002, 0.002]], { color: pal.accent, w: 'chest', front: [0.7, 0, 0.7], seg: 8, ink: 0.6 }); }
    // the pompadour
    const line = hairline([[0, 44], [40, 39], [62, 24], [76, -2], [90, 4], [104, 8], [122, -14], [150, -36], [180, -42]]);
    hairCap(c, { line, grow: (az, el, v) => 0.012 + 0.012 * smooth(0.2, 1.2, el) });
    if (!c.hat) {
      for (const [x, w, l, col, y] of [[0, 0.05, 1, H, 0], [0.042, 0.042, 0.94, shade(H, 1.08), -0.006], [-0.044, 0.042, 0.97, H, -0.004], [0.08, 0.034, 0.82, H, -0.024], [-0.08, 0.034, 0.84, shade(H, 1.08), -0.022]]) {
        const h = c.hc; clump(c, [[x * 0.92, h[1] + 0.096 + y, h[2] + 0.086 - Math.abs(x) * 0.35], [x * 0.98, h[1] + 0.142 + y, h[2] + 0.128 * l - Math.abs(x) * 0.3], [x * 1.05, h[1] + 0.198 * l + y * 0.6, h[2] + 0.108 * l - Math.abs(x) * 0.3], [x * 1.05, h[1] + 0.21 * l + y * 0.6, h[2] + 0.03], [x * 1.0, h[1] + 0.176 * l + y * 0.6, h[2] - 0.055], [x * 0.85, h[1] + 0.09, h[2] - 0.118]], w, 0.034, col, { taper: (t) => [t < 0.2 ? 0.6 + t * 2.2 : t < 0.6 ? 1.04 : 1.04 - (t - 0.6) * 1.9], front: (t, r) => [0, r[1] - h[1] - 0.09, r[2] - h[2] - 0.02] }); }
    }
    for (const s of [1, -1]) { clump(c, [hp(c, s * 1.15, 0.42, 0.012), hp(c, s * 1.6, 0.4, 0.024), hp(c, s * 2.2, 0.25, 0.024), hp(c, s * 2.8, 0.0, 0.016)], 0.034, 0.014, H); clump(c, [hp(c, s * 1.2, 0.18, 0.008), hp(c, s * 1.7, 0.12, 0.018), hp(c, s * 2.3, -0.08, 0.02), hp(c, s * 2.9, -0.3, 0.014)], 0.028, 0.012, shade(H, 0.9)); clump(c, [hp(c, s * 1.3, 0.12, 0.006), hp(c, s * 1.33, -0.14, 0.006)], 0.013, 0.007, H); }
    // telescoping pointer
    { const X = 0.62, Y = 0.95, w = 'pointer', b = rig.bone('pointer', 'hips', X, Y, 0); const seg = [[0.09, -0.07, 0.0135, INKY], [-0.06, -0.25, 0.0085, STEEL], [-0.24, -0.42, 0.0065, 0xdfe5ee], [-0.41, -0.6, 0.005, STEEL]];
      for (const [a, d, r, col] of seg) B.sweep([[X, Y + a, 0, r], [X, Y + d, 0, r]], { color: col, w, seg: 9, sub: 2, cap: 'flat', ink: 0.75 }); B.ball([X, Y + 0.095, 0], 0.017, { color: BRASS, w, nu: 10, nv: 8 }); B.sweep([[X, Y - 0.585, 0, 0.012], [X, Y - 0.62, 0, 0.0155], [X, Y - 0.665, 0, 0.003]], { color: 0xff5b45, w, seg: 10 });
      c.props.main = { bone: b, len: 0.66 }; }
  },
};

// ================================================================= LENKA
export const lenka = {
  cfg: () => ({ torso: FEMALE.map(([y, a, b, z]) => [y, a * 0.93, b * 0.9, z]), sh: 0.16, lx: 0.07, ta: 0.76, tl: 0.86, hand: 1.08, headS: 0.98, neck: 0.038, jaw: 0.46, headW: 0.94, ankle: 0.115 }),
  face: (p) => ({ iris: mix(p.accent, 0x44605a, 0.4), brow: 0x12121a, eyeW: 46, eyeH: 31, tilt: 0.14, lid: 0.32, lash: 3, browW: 7, browTilt: 0.08, browY: -2, mouth: 'flat', mouthW: 22, lip: mix(p.top, 0xa01c34, 0.72), calm: 1, bags: 1 }),
  build(c) {
    const { B, pal, rig } = c, C = pal.top, dk = pal.bottom, glove = mix(pal.trim, 0xb8bcc8, 0.65), H = pal.hair;
    c.neckR = 0.1; c.scarfY = 1.43; c.backOff = 0.02; c.bandG = 0.04; c.hatY = 0.014;
    neck(c, pal.skin); head(c, { nose: 0.95 }); torso(c, { color: C, grow: 0.004, y0: 1.42 }); torso(c, { y0: 1.05, y1: 0.83, color: dk, grow: 0.006, n: 5 });
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.92, y1: 0.12, color: (x, y) => y > 0.6 ? C : dk, add: 0.0 });
      // heels
      const x = c.cfg.lx, w = (q, y, z) => z > 0.085 ? 'toeL' : 'footL'; B.sweep([[x, 0.112, -0.045, 0.026, 0.03], [x, 0.105, -0.01, 0.03, 0.036], [x, 0.07, 0.045, 0.03, 0.026], [x, 0.032, 0.09, 0.034, 0.02], [x, 0.022, 0.14, 0.018, 0.012]], { color: pal.shoes, w, front: [0, 1, 0] }); B.sweep([[x, 0.09, -0.052, 0.018, 0.018], [x, 0.045, -0.056, 0.009, 0.009], [x, 0.004, -0.058, 0.0085, 0.0085]], { color: pal.shoes, w: 'footL', seg: 8, cap: 'flat' }); B.sweep([[x, 0.008, 0.06, 0.028, 0.006], [x, 0.006, 0.1, 0.034, 0.006], [x, 0.008, 0.15, 0.014, 0.005]], { color: 0xc0283a, w, front: [0, 1, 0], ink: 0.6 });
    });
    // floor-length pleated coat: narrow bodice, knife pleats opening toward the hem, slit front
    const pl = (th, y) => { const k = smooth(1.02, 0.6, y), f = (th * 24 / TAU) % 1; const q = f < 0 ? f + 1 : f; return (q < 0.67 ? q / 0.67 : (1 - q) / 0.33) * 0.022 * k; };
    const G = garment(c, { y0: 1.41, y1: 0.05, waist: 1.05, hem: [0.255, 0.25, -0.02], grow: 0.016, pow: 1.1, gap: (y) => lerp(0.02, 0.2, smooth(1.0, 0.05, y)), color: (x, y, z, m) => { if (!m.side) return dk; const f = ((m.th ?? 0) * 24 / TAU) % 1; return y < 1.03 && f > 0.72 ? shade(C, 0.72) : C; }, nu: 144, nv: 40, n: 11, key: 'plt', levels: 4, pleat: pl, sim: { k: 0.12, damp: 0.86, r: 0.02, follow: 0.85 } });
    G.panel(null, 0.03, dk, { y0: 0.1, y1: 0.052 }, { nu: 80, nv: 2 });
    for (let i = 0; i < 6; i++) button(c, 0.17, 1.36 - i * 0.062, 0.03, 0.0095, pal.accent); B.sheet((u, v) => surf(c, 0.02 + u * 0.28 + 0.12 * (1 - v) * u, lerp(1.4, 1.04, v), 0.025), { nu: 4, nv: 12, th: 0.007, flip: true, color: shade(C, 1.14), w: torsoW, ink: 0.7 });
    band(c, { y: 1.045, h: 0.05, g: 0.027, color: dk }); B.plate([[-0.018, -0.026], [0.018, -0.026], [0.018, 0.026], [-0.018, 0.026]], 0.012, { color: pal.accent, w: torsoW, at: surf(c, 0, 1.045, 0.04), ink: 0.7 });
    collar(c, { y0: 1.4, y1: 1.505, g0: 0.012, g1: 0.034, gap: 0.24, color: pal.trim, th: 0.012, tall: 0.02 }); B.ball([0, 1.415, c.T(1.4)[1] + 0.02], [0.013, 0.013, 0.01], { color: pal.accent, w: 'chest', nu: 10, nv: 8, ink: 0.7 });
    B.mirror(() => {
      limb(c, 'arm', { y0: 1.355, y1: 0.9, color: C, n: 10, capE: 'open', add: (t) => 0.013 + 0.016 * smooth(0.55, 1, t) + 0.01 * Math.exp(-(((t - 0.08) / 0.1) ** 2)) });
      limb(c, 'arm', { y0: 0.93, y1: 0.893, color: pal.trim, add: 0.034, capS: 'open', capE: 'open', n: 2 });
      limb(c, 'arm', { y0: 0.95, y1: 0.85, color: glove, add: 0.006, n: 3 }); hand(c, { color: glove, grow: 0.001 });
      B.sweep([[0.1, 1.405, 0.02, 0.02, 0.014], [0.15, 1.395, 0, 0.026, 0.016], [0.186, 1.36, 0, 0.018, 0.016]], { color: shade(C, 1.14), w: 'chest', front: [0, 1, 0], seg: 12, ink: 0.8 }); });
    // geometric bob: one smooth bell with a blunt cut and a ruler-straight fringe
    const bell = (az, el, g) => hp(c, az, el, g);
    const cut = c.hc[1] - 0.115, fr = 1.12, fringeY = c.hc[1] + 0.04;
    hairCap(c, { line: hairline([[0, 46], [40, 40], [62, 22], [90, 0], [122, -20], [150, -40], [180, -44]]), grow: 0.02 });
    const top = c.hc[1] + 0.146 * c.cfg.headS + 0.034;
    const S = (az, v, yb) => { const y = lerp(top, yb, v), k = clamp(1 - ((y - c.hc[1] - 0.02) / (top - c.hc[1] - 0.02)) ** 2.3) ** 0.5, q = y > c.hc[1] + 0.02 ? k : 1, fl = 1 + 0.12 * smooth(c.hc[1], cut, y); const a = Math.sin(az), b = Math.cos(az), e = 0.8; return [Math.sign(a) * Math.abs(a) ** e * 0.15 * q * fl, y, Math.sign(b) * Math.abs(b) ** e * 0.157 * q * fl + c.hc[2] - 0.008]; };
    const pw = (v) => 1 - (1 - v) ** 1.7;
    B.sheet((u, v) => S(lerp(fr, TAU - fr, u), v ** 1.5, cut + 0.028 * (1 - Math.abs(u - 0.5) * 2)), { nu: 48, nv: 22, th: 0.018, flip: true, color: (x, y, z, m) => { const yy = y - c.hc[1]; return yy > 0.052 && yy < 0.074 ? shade(H, 1.32) : H; }, w: 'head' });
    B.sheet((u, v) => S(lerp(-fr - 0.02, fr + 0.02, u), v ** 1.5, fringeY), { nu: 26, nv: 18, th: 0.018, flip: true, color: (x, y, z, m) => { const yy = y - c.hc[1]; return yy > 0.058 && yy < 0.078 ? shade(H, 1.32) : H; }, w: 'head' });
    // ledger on a wrist chain
    { const X = 0.62, Y = 0.95, w = 'ledger', b = rig.bone('ledger', 'hips', X, Y, 0), gx = X; const slab = (y0, y1, a, d, col, xx = 0, zz = 0, ink = 1) => B.sweep([[gx + xx, Y + y0, zz, a, d, 7], [gx + xx, Y + y1, zz, a, d, 7]], { color: col, w, seg: 20, sub: 2, cap: 'flat', ink });
      slab(0.13, -0.32, 0.027, 0.088, dk, 0, 0.055); slab(0.121, -0.311, 0.0195, 0.088, 0xf4ead2, 0, 0.061, 0.5); slab(0.132, -0.322, 0.0275, 0.012, pal.accent, 0, -0.03, 0.5);
      for (const y of [0.13, -0.315]) for (const s of [1]) slab(y, y - 0.022 * Math.sign(y), 0.0295, 0.02, pal.accent, 0, 0.128, 0.5); B.sheet((u, v) => [gx + 0.0285, Y - 0.04 - v * 0.11, 0.02 + u * 0.075], { nu: 2, nv: 2, th: 0.003, flip: true, color: pal.trim, w, ink: 0.4 });
      c.props.main = { bone: b, len: 0.32, off: 0.03 }; const pts = []; for (let i = 0; i <= 5; i++) pts.push([X, Y + 0.135 - i * 0.055, -0.045]); rig.chain('lchain', 'ledger', pts, { k: 0.0, damp: 0.93, g: 0.003, pin: 'cuff' });
      const g = new THREE.TorusGeometry(0.012, 0.004, 6, 10); g.scale(1, 1.5, 1); const W = chainW(pts, 'lchain'); for (let i = 0; i < 11; i++) { const y = pts[0][1] - i * 0.0265; B.geo(g, { matrix: new THREE.Matrix4().makeRotationY(i % 2 ? PI / 2 : 0).setPosition(X, y, -0.045), color: i % 2 ? shade(BRASS, 0.8) : BRASS, w: W(X, y, -0.045), ink: 0.4 }); } g.dispose(); B.torus([-c.cfg.sh, 0.875, -0.004], 0.045, 0.007, { rot: [PI / 2, 0, 0], color: BRASS, w: 'foreR', ink: 0.5, ts: 18, tr: 6 }); }
  },
};

// ================================================================= ANSEL
export const ansel = {
  cfg: () => ({ torso: MALE, sh: 0.192, ta: 1.0, tl: 0.98, hand: 1.18, headS: 1.0, neck: 0.05, jaw: 0.3, headW: 1.0 }),
  face: (p) => ({ iris: 0x6b4a2a, brow: shade(p.hair === 0xe8d28a ? 0xb89a50 : 0x2a1f1a, 1), eyeW: 48, eyeH: 34, tilt: -0.1, lid: 0.34, lash: 1, browW: 12, browTilt: -0.16, browY: -2, mouth: 'gentle', mouthW: 32, calm: 1 }),
  build(c) {
    const { B, pal, rig } = c, O = pal.top, P = pal.bottom, sk = pal.skin;
    c.neckR = 0.105; c.scarfY = 1.44; c.backOff = 0.085; c.bandG = 0.006; c.hatY = -0.008;
    neck(c, sk); head(c, { nose: 1.1 }); torso(c, { color: sk, y1: 0.95 });
    // painted ring on the crown, stubble shadow
    if (!c.hat) { B.blob((x, y, z) => { const p = hp(c, Math.atan2(x, z), PI / 2 - (1 - y) * 0.36, 0.0035); return y < 0 ? hp(c, Math.atan2(x, z), PI / 2 - 0.36 + y * 0.02, 0.0005) : p; }, { nu: 28, nv: 12, color: INKY, w: 'head', ink: 0 }); }
    hairCap(c, { line: hairline([[0, 50], [40, 46], [64, 28], [78, 4], [92, 6], [104, 8], [122, -14], [150, -36], [180, -40]]), grow: 0.0028, color: mix(sk, 0x3a3034, 0.2), o: { ink: 0, th: 0.0015 } });
    B.mirror(() => { limb(c, 'leg', { y0: 0.7, y1: 0.1, color: (x, y) => y > 0.42 ? P : sk }); shoe(c, { bare: 1, color: sk });
      limb(c, 'arm', { y0: 1.36, y1: 0.85, color: sk, n: 9 }); hand(c);
      limb(c, 'arm', { y0: 1.045, y1: 0.855, color: pal.trim, add: 0.006, n: 5, capS: 'open' }); for (let i = 0; i < 6; i++) limb(c, 'arm', { y0: 1.035 - i * 0.03, y1: 1.012 - i * 0.03, color: i % 2 ? shade(pal.trim, 0.86) : pal.trim, add: 0.0095, n: 2, sub: 2, capS: 'open', capE: 'open', ink: 0.35, disp: (p) => { p[1] += (p[0] - c.cfg.sh) * 0.18; } }); });
    // plum under-robe
    const U = garment(c, { y0: 1.04, y1: 0.2, waist: 1.0, hem: [0.225, 0.21, 0], grow: 0.018, gap: (y) => lerp(0.02, 0.24, smooth(0.8, 0.2, y)), color: (x, y, z, m) => m.side ? P : shade(P, 0.55), nu: 60, nv: 28, n: 12, key: 'und', pleat: (th, y) => Math.cos(th * 11) * 0.009 * smooth(1.0, 0.4, y), sim: { r: 0.01, follow: 0.93 } }); U.panel(null, 0.008, pal.trim, { y0: 0.235, y1: 0.203 }, { nv: 2 });
    // saffron wrap: climbs from the right hip to the left shoulder, leaving the right shoulder bare
    const edge = (th) => { const s = Math.sin(th); return 1.235 + 0.19 * Math.tanh(s * 1.9) ; }; // height of the upper edge round the body
    const hemY = (th) => 0.5 + 0.12 * Math.sin(th - 0.4);
    const ys = [0.98, 0.78, 0.6, 0.44], R = (th, y, e = 0) => { if (y >= 1.02) return surf(c, th, y, 0.036 + e + 0.02 * smooth(1.34, 1.42, y)); const t = (1.02 - y) / 0.6, k = t ** 0.8; const [a, b] = c.T(1.02); return [Math.sin(th) * lerp(a + 0.036 + e, 0.268 + e, k), y, Math.cos(th) * lerp(b + 0.036 + e, 0.252 + e, k)]; };
    const W = strands(c, 'wrp', { ys, n: 12, R, sim: { hit: 'legs', k: 0.16, r: 0.052, follow: 0.93 } });
    const folds = (th, v) => 0.012 * Math.cos(v * 26 + th * 2) * smooth(0.02, 0.2, v);
    B.sheet((u, v) => { const th = PI + u * TAU, y = lerp(edge(th), hemY(th), v), p = R(th, y, folds(th, v)); return [...p, th]; }, { nu: 60, nv: 44, th: 0.012, flip: true, wrap: true, color: (x, y, z, m) => m.side ? (m.v > 0.94 ? pal.accent : O) : shade(O, 0.55), w: (x, y, z, m) => y >= 0.98 ? torsoW(x, y) : W(m.th, y) });
    // rolled upper edge, sash, shoulder knot with two tails
    { const k = []; for (let i = 0; i <= 26; i++) { const th = PI + i / 26 * TAU; const p = R(th, edge(th), 0.006); k.push([...p, 0.017, 0.015]); } B.sweep(k, { color: shade(O, 1.12), w: torsoW, seg: 10, sub: 3, front: (t, r) => [r[0], 0.2, r[2]] }); }
    band(c, { y: (a) => 1.015 + 0.012 * Math.sin(a), h: 0.06, g: 0.044, color: P }); band(c, { y: (a) => 1.0 + 0.012 * Math.sin(a), h: 0.014, g: 0.05, color: pal.trim, o: { ink: 0.4 } });
    { const K = [0.142, 1.425, 0.012]; for (const [dx, dy, dz, r] of [[0, 0, 0, 0.034], [0.03, 0.004, 0.024, 0.026], [-0.028, 0.012, 0.012, 0.024], [0.01, 0.012, -0.03, 0.024]]) B.ball([K[0] + dx, K[1] + dy, K[2] + dz], [r, r * 0.86, r], { color: r > 0.03 ? shade(O, 1.12) : O, w: 'chest', nu: 12, nv: 8 });
      for (const [i, z, l, dx] of [[0, 0.062, 0.24, 0.012], [1, -0.07, 0.36, 0.03]]) { const pts = []; for (let q = 0; q <= 3; q++) pts.push([K[0] + dx, K[1] - 0.01 - q * l / 3, K[2] + z + Math.sign(z) * (0.055 + q * 0.01)]); rig.chain('knot' + i, 'chest', pts, { k: 0.02, damp: 0.92, g: 0.0016, hit: 'torso', r: 0.02, wind: 0.5 }); B.sheet((u, v) => [pts[0][0] + (u - 0.5) * lerp(0.03, 0.075, v), lerp(pts[0][1], pts[3][1], v) + (u - 0.5) * 0.04 * v, lerp(pts[0][2] - Math.sign(z) * 0.03, pts[3][2], smooth(0, 0.3, v)) + Math.sin(u * PI) * 0.008], { nu: 4, nv: 10, th: 0.011, flip: false, color: (x, y, zz, m) => m.v > 0.86 ? pal.accent : O, w: chainW(pts, 'knot' + i) }); } }
    // prayer beads
    { const N = 26; for (let i = 0; i < N; i++) { const th = i / N * TAU, p = surf(c, th, 1.405 - 0.075 * smooth(0.2, 1, Math.cos(th)), 0.012 + 0.008 * smooth(0, 1, Math.cos(th))); B.ball(p, i === 0 ? 0.0165 : 0.0115, { color: i === 0 ? pal.trim : 0x4a2f22, w: 'chest', nu: 9, nv: 6, ink: 0.5 }); } }
    // iron hoop
    { const X = 0.9, Y = 1.3, b = rig.bone('hoop', 'hips', X, Y, 0), w = 'hoop', Rr = 0.335, iron = mix(pal.accent, 0x4a4a55, 0.6); B.torus([X, Y - Rr, 0], Rr, 0.0195, { color: iron, w, ts: 60, tr: 10 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8, m = new THREE.Matrix4().makeRotationZ(a).setPosition(X + Math.cos(a) * Rr, Y - Rr + Math.sin(a) * Rr, 0); const g = new THREE.TorusGeometry(0.0215, 0.0085, 6, 12); g.rotateX(PI / 2); B.geo(g, { matrix: m, color: i % 2 ? pal.top : BRASS, w, ink: 0.6 }); g.dispose(); }
      c.props.stow = { bone: b, grip: [0, 0, 0], at: { bone: 'chest', p: [0.1, 0.33, -0.2 - (c.gear === 'cape' ? 0.03 : 0)], rot: [0.06, 0, 0.3] }, dir: [0, -1, 0], use: ['heavy', 'overhead', 'spin', 'cast', 'castup', 'slam', 'super', 'counter'], ring: 1 }; }
  },
};
