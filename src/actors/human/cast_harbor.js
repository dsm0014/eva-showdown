// Builders for the harbor side: Wick, Marisol, Imke, Bastian, Sunniva.
import * as THREE from 'three';
import { D, shade, mix, lerp, clamp, smooth, MALE, FEMALE, torsoW, armW, legW, limb, surf, torso, neck, headPoint, hp, head, hand, shoe, garment, collar, band, stitchStrap, hairline, hairCap, clump, chainW, strands } from './body.js';
const PI = Math.PI, TAU = PI * 2;
const INKY = 0x15161f, STEEL = 0xaab4c0, BRASS = 0xd9a441;
const v3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function button(c, th, y, g, r, color, w = torsoW) { const p = surf(c, th, y, g); c.B.ball(p, [r, r, r * 0.6], { color, w, rot: [0, th, 0], nu: 10, nv: 6, ink: 0.6 }); }
export function buckle(c, th, y, g, w, h, color) { const p = surf(c, th, y, g); c.B.plate([[-w, -h], [w, -h], [w, h], [-w, h]], 0.014, { color, w: torsoW, at: p, rot: [0, th, 0], ink: 0.8, holes: [[[-w * 0.55, -h * 0.5], [w * 0.55, -h * 0.5], [w * 0.55, h * 0.5], [-w * 0.55, h * 0.5]]] }); }

// ================================================================= WICK
export const wick = {
  cfg: () => ({ torso: MALE.map(([y, a, b, z]) => [y, a * 0.9, b * 0.9, z]), sh: 0.178, ta: 0.86, tl: 0.86, hand: 1.24, headS: 1.03, neck: 0.044, jaw: 0.36 }),
  face: (p) => ({ iris: 0x8a4a1c, brow: p.hair, eyeW: 47, eyeH: 45, browW: 14, browTilt: -0.12, tilt: 0.02, lid: 0.06, mouth: 'unsure', plaster: 0xf0d9a8 }),
  build(c) {
    const { B, pal, rig } = c, coat = pal.top, lin = shade(coat, 0.72);
    c.neckR = 0.105; c.scarfY = 1.45; c.backOff = 0.05; c.bandG = 0.018; c.hatY = 0.012;
    neck(c, pal.skin); head(c, { nose: 1.1 }); torso(c, { y1: 0.98, color: pal.trim, grow: 0.004 });
    torso(c, { y0: 1.05, y1: 0.83, color: pal.bottom, grow: 0.01, n: 5 }); // shorts
    band(c, { y: 1.0, h: 0.04, g: 0.016, color: shade(pal.shoes, 0.9) }); buckle(c, 0, 1.0, 0.03, 0.026, 0.022, BRASS);
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.6, y1: 0.1, color: pal.skin });
      limb(c, 'leg', { y0: 0.92, y1: 0.5, color: pal.bottom, add: (t) => 0.014 + t * 0.022, capE: 'open' });
      limb(c, 'leg', { y0: 0.545, y1: 0.495, color: shade(pal.bottom, 1.18), add: 0.043, capE: 'open', capS: 'open', n: 2, n2: 2.3, w: (x, y) => legW(x, 0.52) });
      shoe(c, { color: pal.shoes, sole: INKY, high: 1.15, toe: shade(pal.shoes, 1.25), scale: 1.14, soleH: 0.028 });
      limb(c, 'leg', { y0: 0.25, y1: 0.075, color: pal.shoes, add: 0.019, capS: 'open', n: 5 });
      limb(c, 'leg', { y0: 0.285, y1: 0.225, color: pal.trim, add: 0.016, capS: 'open', n: 3 });
      for (let i = 0; i < 3; i++) B.sweep([[c.cfg.lx - 0.034, 0.125 + i * 0.038, 0.042 - i * 0.004, 0.0055], [c.cfg.lx, 0.131 + i * 0.038, 0.06 - i * 0.004, 0.0055], [c.cfg.lx + 0.034, 0.125 + i * 0.038, 0.042 - i * 0.004, 0.0055]], { color: pal.accent, w: (x) => legW(x, 0.16), seg: 6, front: [0, 1, 0], ink: 0.4 });
      // bare forearm, coat sleeve bunched at the elbow
      limb(c, 'arm', { y0: 1.12, y1: 0.85, color: pal.skin }); hand(c);
      limb(c, 'arm', { y0: 1.36, y1: 1.05, color: coat, n: 8, sub: 4, capE: 'open', add: (t) => 0.024 + t * 0.012 + Math.max(0, Math.sin(t * 24)) * 0.007 * smooth(0.35, 0.8, t) });
      limb(c, 'arm', { y0: 1.082, y1: 1.032, color: lin, add: 0.04, capS: 'open', capE: 'open', n: 2, w: (x, y) => armW(x, y - 0.03) });
    });
    const G = garment(c, { y0: 1.4, y1: 0.5, waist: 1.06, hem: [0.27, 0.235, -0.015], grow: (y) => 0.034 + 0.01 * smooth(1.3, 1.1, y), color: (x, y, z, m) => m.side ? coat : lin, n: 9, key: 'coat',
      gap: (y) => lerp(0.34, 0.5, smooth(1.3, 0.5, y)), pleat: (th, y) => Math.cos(th * 7) * 0.012 * smooth(0.95, 0.5, y) });
    // hem band, storm yoke, plackets, pockets
    G.panel(null, 0.008, shade(coat, 0.84), { y0: 0.56, y1: 0.505 }, { nv: 2 });
    B.sheet((u, v) => { const a = lerp(0.42, TAU - 0.42, u), y = lerp(1.415, 1.2, v) - 0.03 * Math.abs(Math.cos(a)) * v; const p = surf(c, a, y, 0.052 + v * 0.012 + 0.018 * Math.abs(Math.sin(a)) * v); return p; }, { nu: 44, nv: 8, th: 0.012, flip: true, color: shade(coat, 1.12), w: (x, y) => torsoW(x, Math.max(y, 1.25)) });
    for (const s of [1, -1]) { for (let i = 0; i < 4; i++) { const y = 1.16 - i * 0.13; const th = s * (lerp(0.34, 0.5, smooth(1.3, 0.5, y)) + 0.13); if (s > 0) { const p = G.R(th, y, 0.012); B.sweep([[p[0] - 0.026, y, p[2] + 0.006, 0.0085], [p[0] + 0.022, y, p[2], 0.0085]], { color: pal.accent, w: (x, yy, z) => G.w(p[0], y, p[2], { th }), seg: 8, front: [0, 1, 0], ink: 0.6 }); } }
      const th0 = s * 0.98, m = (u, v) => { const th = th0 + (u - 0.5) * 0.62, y = lerp(0.88, 0.73, v); return [...G.R(th, y, 0.02), th]; };
      B.sheet(m, { nu: 6, nv: 5, th: 0.014, flip: true, color: coat, w: G.w }); B.sheet((u, v) => { const th = th0 + (u - 0.5) * 0.72, y = lerp(0.9, 0.845, v); return [...G.R(th, y, 0.036), th]; }, { nu: 6, nv: 2, th: 0.013, flip: true, color: shade(coat, 1.12), w: G.w }); }
    collar(c, { y0: 1.4, y1: 1.505, g0: 0.02, g1: 0.034, gap: 0.55, color: (x, y, z, m) => m.side ? coat : pal.accent, th: 0.014, tall: 0.02 });
    if (c.gear !== 'cape') collar(c, { y0: 1.42, y1: 1.375, g0: 0.045, g1: 0.085, gap: 0.62, color: pal.accent, th: 0.013 });
    // hair: tight sides, a sprung crown of coils tied up high
    const line = hairline([[0, 42], [40, 38], [64, 22], [78, -4], [90, 0], [104, 6], [122, -18], [150, -40], [180, -44]]);
    hairCap(c, { line, grow: (az, el) => 0.01 + 0.012 * smooth(0.3, 1.3, el) });
    if (!c.hat) {
      const top = [0, c.hc[1] + 0.148, -0.028];
      B.torus([top[0], top[1] + 0.012, top[2]], 0.05, 0.017, { rot: [PI / 2 - 0.25, 0, 0], color: pal.accent, w: 'head', tr: 8, ts: 20 });
      let k = 0; const rnd = () => { k = (k * 16807 + 7919) % 2147483647; return k / 2147483647; }; k = 77;
      for (let r = 0; r < 3; r++) { const m = [9, 7, 4][r], el = [0.24, 0.72, 1.18][r]; for (let i = 0; i < m; i++) {
        const az = (i + r * 0.5) / m * TAU + rnd() * 0.2, L = [0.105, 0.115, 0.115][r] * (0.9 + rnd() * 0.25), pts = [];
        const d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], sd = [Math.cos(az), 0, -Math.sin(az)], up = [-d[1] * Math.sin(az), Math.cos(el), -d[1] * Math.cos(az)], hand = rnd() > 0.5 ? 1 : -1;
        for (let j = 0; j <= 9; j++) { const t = j / 9, q = t * 8.2 * hand + rnd() * 0.1, rr = 0.0165 * (0.5 + t * 0.6), o = 0.028 + t * L; pts.push([0, 1, 2].map((a) => top[a] + (a === 1 ? 0.02 : 0) + d[a] * o + (sd[a] * Math.cos(q) + up[a] * Math.sin(q)) * rr + (a === 1 ? -0.028 * t * t * (r === 0) : 0)).concat([lerp(0.019, 0.0165, t)])); }
        B.sweep(pts, { color: i % 3 === 1 ? shade(pal.hair, 1.13) : pal.hair, w: 'head', seg: 8, sub: 2, front: d.map((q, a) => sd[a]), ink: 0.7 }); } }
    }
    for (const s of [1, -1]) B.sweep([[...hp(c, s * 76 * D, 0.3, 0.012), 0.012], [...hp(c, s * 77 * D, 0.1, 0.012), 0.012], [...hp(c, s * 77 * D, -0.12, 0.009), 0.006]], { color: pal.hair, w: 'head', seg: 8, ink: 0.5 });
    // brass hand-lamp: hangs from the belt, comes to hand for lamp moves
    lamp(c, pal);
  },
};
function lamp(c, pal) {
  const { B, rig } = c, x = 0.6, y = 1.0; const b = rig.bone('lamp', 'hips', x, y, 0), w = 'lamp';
  const lat = (pr, color, o = {}) => { const g = new THREE.LatheGeometry(pr.map(([r, h]) => new THREE.Vector2(r, h)), 18); B.geo(g, { at: [x, y, 0], color, w, ink: 0.8, ...o }); g.dispose(); };
  lat([[0.001, -0.2], [0.046, -0.2], [0.05, -0.192], [0.05, -0.168], [0.04, -0.16], [0.001, -0.158]], BRASS); lat([[0.001, -0.072], [0.044, -0.074], [0.05, -0.066], [0.034, -0.046], [0.016, -0.036], [0.013, -0.022], [0.001, -0.02]], BRASS);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; B.sweep([[x + Math.sin(a) * 0.041, y - 0.165, Math.cos(a) * 0.041, 0.005], [x + Math.sin(a) * 0.041, y - 0.07, Math.cos(a) * 0.041, 0.005]], { color: BRASS, w, seg: 6, sub: 1, front: [1, 0, 0], ink: 0.5 }); }
  B.torus([x, y - 0.006, 0], 0.028, 0.006, { color: STEEL, w, tr: 6, ts: 16, ink: 0.6 });
  B.on('glow', () => B.ball([x, y - 0.115, 0], [0.027, 0.04, 0.027], { color: mix(0xffe9a0, c.form.glow, 0.35), w, nu: 12, nv: 8 }));
  c.props.stow = { bone: b, grip: [0, 0, 0], at: { bone: 'hips', p: [-0.222, 0.075, 0.075], swing: 1 }, dir: [0, -1, 0], use: ['cast', 'castup', 'heavy', 'counter', 'overhead', 'super'] };
}

// ================================================================= MARISOL
export const marisol = {
  cfg: () => ({ torso: FEMALE.map(([y, a, b, z]) => [y, a * 0.97, b * 0.95, z]), sh: 0.166, lx: 0.082, ta: 0.84, tl: 0.94, hand: 1.18, headS: 1.07, neck: 0.041, jaw: 0.44, headW: 0.98 }),
  face: (p) => ({ iris: mix(p.accent, 0x3a2a10, 0.45), brow: shade(mix(p.hair, 0x2a1b3d, 0.55), 0.8), eyeW: 52, eyeH: 48, tilt: 0.17, lid: 0.05, lash: 2, browW: 13, browTilt: 0.26, mouth: 'grin', mouthW: 32, freckles: 1 }),
  build(c) {
    const { B, pal, rig } = c, J = pal.top, dark = pal.bottom;
    c.neckR = 0.1; c.scarfY = 1.44; c.backOff = 0.03; c.bandG = 0.024; c.hatY = 0.01;
    neck(c, pal.skin); head(c, { nose: 0.85 });
    torso(c, { y1: 1.0, color: (x, y) => y < 1.1 ? pal.skin : pal.trim, grow: 0.003, n: 16, sub: 3 });
    torso(c, { y0: 1.055, y1: 0.83, color: dark, grow: 0.006, n: 6 }); band(c, { y: 1.04, h: 0.035, g: 0.012, color: pal.accent });
    // cropped wind jacket, open at the throat
    const jac = (y) => 0.02 + 0.03 * smooth(1.34, 1.2, y) - 0.012 * smooth(1.19, 1.15, y);
    garment(c, { y0: 1.4, y1: 1.15, waist: 0.9, grow: jac, gap: (y) => lerp(0.62, 0.16, smooth(1.4, 1.2, y)), color: (x, y, z, m) => m.side ? J : shade(J, 0.6), nu: 44, nv: 12 });
    band(c, { y: 1.155, h: 0.045, g: 0.034, color: shade(J, 0.74), a0: 0.16, a1: TAU - 0.16 });
    collar(c, { y0: 1.4, y1: 1.5, g0: 0.018, g1: 0.05, gap: 0.68, color: (x, y, z, m) => m.side ? J : pal.accent, th: 0.014, tall: 0.03 });
    for (const s of [1, -1]) B.sheet((u, v) => { const y = lerp(1.385, 1.19, v), g = lerp(0.6, 0.18, smooth(1.4, 1.2, y)); return surf(c, s * (g + 0.01 + u * 0.13), y, jac(y) + 0.013); }, { nu: 2, nv: 8, th: 0.007, flip: s > 0, color: pal.trim, w: torsoW, ink: 0.5 });
    // harness
    for (const s of [1, -1]) {
      const f = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = lerp(0.75, -0.75, t) * s, y = lerp(1.38, 1.19, t); f.push([...surf(c, a, y, jac(y) + 0.02), 0.015, 0.006, 3]); }
      B.sweep(f, { color: s > 0 ? pal.accent : shade(pal.accent, 0.92), w: torsoW, seg: 8, sub: 3, front: (t, r) => [r[0], 0, r[2]], ink: 0.8 });
      const k = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = PI + lerp(0.75, -0.75, t) * s, y = lerp(1.38, 1.19, t); k.push([...surf(c, a, y, jac(y) + 0.018), 0.015, 0.006, 3]); }
      B.sweep(k, { color: pal.accent, w: torsoW, seg: 8, sub: 3, front: (t, r) => [r[0], 0, r[2]], ink: 0.8 });
    }
    { const p = surf(c, 0, 1.285, jac(1.285) + 0.024); B.plate([[0, 0.034], [0.032, 0], [0, -0.034], [-0.032, 0]], 0.016, { color: pal.trim, w: 'chest', at: p, rot: [-0.12, 0, 0] }); }
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.92, y1: 0.1, color: dark, add: 0.004, n: 10 });
      // thigh strap, knee pad, runner
      limb(c, 'leg', { y0: 0.715, y1: 0.68, color: pal.accent, add: 0.014, capS: 'open', capE: 'open', n: 2 });
      B.ball([c.cfg.lx, 0.495, 0.036], [0.054, 0.068, 0.04], { color: pal.accent, w: legW, nu: 16, nv: 12 }); B.ball([c.cfg.lx, 0.497, 0.058], [0.034, 0.044, 0.026], { color: pal.trim, w: legW, ink: 0.5 });
      limb(c, 'leg', { y0: 0.478, y1: 0.452, color: INKY, add: 0.009, capS: 'open', capE: 'open', n: 2 });
      shoe(c, { color: pal.shoes, sole: pal.trim, scale: 1.12, high: 1.08, soleH: 0.034, len: 1.04 }); limb(c, 'leg', { y0: 0.185, y1: 0.07, color: pal.shoes, add: 0.015, capS: 'open', n: 3 }); limb(c, 'leg', { y0: 0.23, y1: 0.17, color: pal.trim, add: 0.01, capS: 'open', n: 2 });
      B.sweep([[c.cfg.lx + 0.045, 0.06, 0.0, 0.007, 0.004], [c.cfg.lx + 0.052, 0.05, 0.05, 0.009, 0.004], [c.cfg.lx + 0.045, 0.075, 0.075, 0.006, 0.004]], { color: pal.accent, w: 'footL', front: [1, 0, 0], seg: 6, ink: 0 });
      // puffed sleeves pushed to the forearm, bandaged hands
      limb(c, 'arm', { y0: 1.36, y1: 0.99, color: J, n: 9, sub: 4, capE: 'open', add: (t) => 0.02 + 0.022 * Math.sin(t * PI) + 0.004 * Math.sin(t * 26) });
      limb(c, 'arm', { y0: 1.005, y1: 0.962, color: shade(J, 0.74), add: 0.012, capE: 'open', capS: 'open', n: 2 });
      limb(c, 'arm', { y0: 1.02, y1: 0.85, color: (x, y) => y > 0.945 ? pal.skin : pal.trim, n: 6 });
      hand(c, { color: pal.trim, fingers: pal.skin, grow: 0.001 });
      for (let i = 0; i < 5; i++) limb(c, 'arm', { y0: 0.94 - i * 0.021, y1: 0.921 - i * 0.021, color: i % 2 ? shade(pal.trim, 0.86) : pal.trim, add: 0.007, n: 2, capS: 'open', capE: 'open', sub: 2, ink: 0.35 });
      const h = c.cfg.hand; for (let i = 0; i < 3; i++) B.sweep([[c.cfg.sh, 0.85 - (0.028 + i * 0.022) * h, -0.004, 0.027 * h, 0.046 * h, 2.6], [c.cfg.sh, 0.85 - (0.044 + i * 0.022) * h, -0.004, 0.027 * h, 0.0465 * h, 2.6]], { color: i % 2 ? shade(pal.trim, 0.86) : pal.trim, w: 'handL', cap: 'flat', sub: 1, ink: 0.35 });
      const sp = [c.cfg.sh + 0.075, 1.3, 0]; B.plate([[0, 0.035], [0.03, 0], [0, -0.035], [-0.03, 0]], 0.012, { color: pal.accent, w: 'armL', at: sp, rot: [0, PI / 2, 0.1], ink: 0.6 });
    });
    // hair: shaved on one side, a long blade of bob on the other
    const line = hairline([[0, 40], [40, 36], [62, 22], [76, -6], [90, 0], [104, 4], [122, -20], [150, -38], [180, -42]]);
    hairCap(c, { line, grow: 0.007, color: mix(pal.hair, pal.skin, 0.35) });
    const H = pal.hair, H2 = shade(mix(H, pal.accent, 0.22), 1.06), top = c.hat ? 0.6 : 1;
    B.sheet((u, v) => { const az = lerp(1.12, 3.0, u), e1 = lerp(-0.72, -0.55, u); const el = lerp(1.62, e1, v ** 0.9); const p = hp(c, az, Math.min(el, PI / 2), (0.03 + 0.024 * smooth(0, 0.5, v)) * lerp(top, 1, v) + 0.012 * Math.sin(u * 22) * v); return p; }, { nu: 30, nv: 12, th: 0.018, flip: true, color: H, w: 'head' });
    const cl = [ // [start az,el | mid | end offset]
      [[0.3, 1.15], [1.0, 0.72], [1.32, 0.1], [1.24, -0.86], 0.05, H], [[-0.35, 1.15], [0.05, 0.86], [0.5, 0.56], [0.98, 0.2], 0.046, H2], [[-0.6, 1.05], [-0.25, 0.8], [0.15, 0.6], [0.55, 0.36], 0.034, H], [[0.3, 1.1], [1.05, 0.6], [1.32, -0.1], [1.22, -0.95], 0.056, H], [[0.6, 1.15], [1.5, 0.55], [1.72, -0.2], [1.62, -0.92], 0.056, H],
      [[1.2, 1.1], [2.0, 0.5], [2.15, -0.25], [2.05, -0.88], 0.056, H2], [[2, 1.1], [2.5, 0.4], [2.62, -0.3], [2.6, -0.82], 0.056, H], [[2.6, 1.0], [2.95, 0.3], [3.1, -0.25], [3.15, -0.7], 0.05, H], [[-0.75, 1.3], [-0.5, 1.0], [-0.2, 0.86], [0.25, 0.62], 0.032, H]];
    for (const [a, b, d, e, wd, col] of cl) clump(c, [hp(c, ...a, 0.03 * top), hp(c, ...b, 0.05 * lerp(top, 1, 0.5)), hp(c, ...d, 0.056), [0, 1, 2].map((i) => hp(c, ...e, 0.07)[i])], wd, 0.022, col, { taper: undefined });
    { const p = hp(c, -1.5, -0.32, 0.018); B.torus([p[0], p[1] - 0.01, p[2]], 0.015, 0.004, { color: BRASS, w: 'head', rot: [0, 0.3, 0], ts: 12, tr: 6, ink: 0.5 }); }
    kite(c, pal);
  },
};
function kite(c, pal) { // folded paper kite: a tall split diamond, furled, with a ribbon tail
  const { B, rig } = c, X = 0.7, Y = 1.3; const b = rig.bone('kite', 'hips', X, Y, 0), w = 'kite';
  const wing = (s, k, col, z) => B.plate([[0.004 * s, 0.34], [0.12 * s * k, 0.15], [0.14 * s * k, 0.09], [0.07 * s * k, -0.14], [0.004 * s, -0.34]], 0.012, { color: col, w, at: [X, Y, z], rot: [0, -s * 0.38, 0], ink: 0.8 });
  wing(1, 1, pal.trim, 0); wing(-1, 1, pal.trim, 0); wing(1, 0.72, pal.accent, -0.014); wing(-1, 0.72, pal.top, -0.014);
  B.sweep([[X, Y + 0.36, -0.012, 0.008], [X, Y - 0.36, -0.012, 0.008]], { color: 0x8a5a34, w, seg: 7, sub: 2, ink: 0.7 }); B.sweep([[X - 0.08, Y + 0.11, -0.03, 0.006], [X, Y + 0.12, -0.022, 0.006], [X + 0.08, Y + 0.11, -0.03, 0.006]], { color: 0x8a5a34, w, seg: 7, sub: 3, front: [0, 1, 0], ink: 0.7 });
  const pts = []; for (let i = 0; i <= 5; i++) pts.push([X, Y - 0.35 - i * 0.085, -0.012]); rig.chain('ktail', 'kite', pts, { k: 0.004, damp: 0.94, g: 0.0011, wind: 1, hit: null });
  B.sheet((u, v) => [X + (u - 0.5) * 0.02, Y - 0.35 - v * 0.42, -0.012], { nu: 2, nv: 14, th: 0.006, color: pal.accent, w: chainW(pts, 'ktail'), ink: 0.6 });
  for (let i = 1; i <= 5; i++) { const p = pts[i], W = chainW(pts, 'ktail')(...p); for (const s of [1, -1]) B.ball([p[0] + s * 0.022, p[1], p[2]], [0.022, 0.013, 0.007], { color: i % 2 ? pal.top : pal.trim, w: W, rot: [0, 0, s * 0.4], nu: 8, nv: 6, ink: 0.7 }); }
  c.props.stow = { bone: b, grip: [0, 0, 0], at: { bone: 'chest', p: [0.0, 0.075, -0.195 - (c.gear === 'cape' ? 0.03 : 0)], rot: [-0.1, 0, -0.62] }, dir: [0, -1, 0], use: ['cast', 'castup'], big: 1 };
}

// ================================================================= IMKE
export const imke = {
  cfg: () => ({ torso: FEMALE.map(([y, a, b, z]) => [y, a * 0.99, b * 0.98, z]), sh: 0.172, ta: 0.86, tl: 0.92, hand: 1.14, headS: 1.0, neck: 0.043, jaw: 0.42, headW: 0.97 }),
  face: (p) => ({ iris: 0x5b7f6a, brow: shade(p.hair, 0.8), eyeW: 48, eyeH: 38, tilt: -0.02, lid: 0.3, lash: 2, browW: 10, browTilt: -0.06, mouth: 'flat', mouthW: 27, bags: 1, lip: mix(p.skin, 0xa04a48, 0.5), beauty: 1 }),
  build(c) {
    const { B, pal, rig } = c, sil = mix(pal.trim, 0xc8ccd6, 0.6);
    c.neckR = 0.092; c.scarfY = 1.435; c.backOff = 0.02; c.bandG = 0.03; c.hatY = 0.012;
    neck(c, pal.skin); head(c, { nose: 1.05 });
    torso(c, { y1: 0.98, color: pal.trim, grow: 0.012 }); torso(c, { y0: 1.05, y1: 0.83, color: pal.bottom, grow: 0.008, n: 6 });
    collar(c, { y0: 1.405, y1: 1.46, g0: 0.006, g1: 0.012, gap: 0.35, color: pal.trim, th: 0.01 }); for (const s of [1, -1]) B.sheet((u, v) => { const a = s * lerp(0.1, 0.95, u); const p = surf(c, a, 1.425 - v * 0.062 * (1.15 - u), 0.02 + v * 0.022); return p; }, { nu: 8, nv: 4, th: 0.01, flip: s > 0, color: shade(pal.trim, 1.0), w: 'chest', ink: 0.8 });
    button(c, 0, 1.345, 0.018, 0.009, pal.accent);
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.92, y1: 0.12, color: (x, y) => y > 0.44 ? pal.top : pal.bottom, add: (t) => 0.004 + t * 0.014, capE: 'open', n: 9 });
      shoe(c, { color: pal.shoes, sole: INKY, scale: 1.02, high: 1.05, toe: null }); limb(c, 'leg', { y0: 0.2, y1: 0.07, color: pal.shoes, add: 0.008, n: 3 });
      limb(c, 'arm', { y0: 1.12, y1: 0.85, color: pal.skin }); hand(c);
      limb(c, 'arm', { y0: 1.355, y1: 1.06, color: pal.trim, n: 8, capE: 'open', add: (t) => 0.014 + 0.016 * t + 0.003 * Math.sin(t * 22) });
      limb(c, 'arm', { y0: 1.095, y1: 1.05, color: shade(pal.trim, 0.86), add: 0.03, capS: 'open', capE: 'open', n: 2, w: (x, y) => armW(x, y - 0.02) });
    });
    // long apron: bib, straps, wide skirt that wraps round and leaves the back open
    const back = 0.55; // half opening at the BACK: author with front/back swapped angles
    const Ro = garment(c, { y0: 1.06, y1: 0.3, waist: 1.04, hem: [0.215, 0.205, 0.015], grow: 0.022, gap: () => 0, color: (x, y, z, m) => m.side ? pal.top : shade(pal.top, 0.66), n: 10, key: 'apr', nu: 60, pleat: (th, y) => Math.cos(th * 9) * 0.01 * smooth(1.0, 0.35, y) * smooth(0.9, 1.6, Math.abs(th > PI ? th - TAU : th)), sim: { follow: 0.92, r: 0.034 } });
    B.sheet((u, v) => { const y = lerp(1.3, 1.03, v), hw = lerp(0.62, 1.25, smooth(0.2, 1, v)); const a = lerp(-hw, hw, u); return surf(c, a, y, 0.024); }, { nu: 16, nv: 10, th: 0.012, flip: true, color: pal.top, w: torsoW });
    Ro.panel(null, 0.014, shade(pal.top, 1.12), { y0: 0.9, y1: 0.72, th0: () => -0.5, th1: () => 0.5 }, { nu: 10, nv: 5 }); Ro.panel(null, 0.02, shade(pal.top, 0.8), { y0: 0.91, y1: 0.89, th0: () => -0.53, th1: () => 0.53 }, { nu: 10, nv: 2, ink: 0.4 });
    for (const s of [1, -1]) { const f = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = s * lerp(0.52, PI - 0.35, smooth(0, 1, t)); const y = t < 0.5 ? lerp(1.29, 1.402, smooth(0, 0.5, t)) : lerp(1.402, 1.06, smooth(0.5, 1, t) ** 1.2); f.push([...surf(c, a, y, y > 1.37 ? 0.034 : 0.03), 0.017, 0.0065, 3]); } B.sweep(f, { color: shade(pal.top, 0.84), w: torsoW, seg: 8, sub: 4, front: (t, r) => [r[0] * 0.5, r[1] > 1.35 ? 0.4 : 0, r[2]], ink: 0.8 }); button(c, s * 0.52, 1.28, 0.042, 0.012, pal.accent); }
    band(c, { y: 1.035, h: 0.038, g: 0.036, color: pal.accent });
    // tool roll
    { const th = -1.15, p = Ro.R(th, 0.97, 0.034); B.sweep([[p[0] - 0.0, 1.03, p[2], 0.05, 0.022, 3], [p[0] - 0.006, 0.95, p[2] + 0.002, 0.056, 0.026, 3], [p[0] - 0.01, 0.875, p[2] + 0.004, 0.05, 0.022, 3]], { color: pal.shoes, w: 'hips', front: [Math.sin(th), 0, Math.cos(th)] });
      const sd = [Math.cos(th), 0, -Math.sin(th)]; [[STEEL, 0.075, 0.007], [pal.accent, 0.095, 0.01], [0xc0483a, 0.07, 0.009], [STEEL, 0.088, 0.006]].forEach(([col, h, r], i) => { const o = (i - 1.5) * 0.023; B.sweep([[p[0] + sd[0] * o, 1.02, p[2] + sd[2] * o, r], [p[0] + sd[0] * o * 1.1, 1.02 + h, p[2] + sd[2] * o * 1.1, r]], { color: col, w: 'hips', seg: 8, sub: 2, ink: 0.6 }); }); }
    // hair pulled back into one long braid over the left shoulder
    const line = hairline([[0, 34], [40, 31], [62, 19], [76, 0], [90, 6], [104, 8], [122, -16], [150, -40], [180, -46]]);
    hairCap(c, { line, grow: (az, el, v) => 0.016 + 0.01 * Math.max(0, Math.cos(az)) * smooth(0, 0.35, v) + 0.0025 * Math.sin(az * 14 + el * 3) });
    for (const s of [1, -1]) { clump(c, [hp(c, s * 0.06, 0.78, 0.018), hp(c, s * 0.6, 0.75, 0.028), hp(c, s * 1.25, 0.42, 0.024), hp(c, s * 1.9, 0.1, 0.02), hp(c, s * 2.6, -0.25, 0.018)], 0.03, 0.013, s > 0 ? sil : pal.hair); clump(c, [hp(c, s * 0.95, 0.58, 0.012), hp(c, s * 1.12, 0.2, 0.018), hp(c, s * 1.08, -0.25, 0.016), hp(c, s * 1.0, -0.62, 0.014)], 0.013, 0.01, s > 0 ? sil : pal.hair); }
    clump(c, [hp(c, 0.12, 0.95, 0.02), hp(c, 0.0, 1.35, 0.026), hp(c, PI, 1.0, 0.024), hp(c, PI, 0.4, 0.02)], 0.022, 0.012, sil);
    const S = [[0.02, 1.52, -0.13], [0.072, 1.45, -0.1], [0.115, 1.41, 0.0], [0.105, 1.35, 0.115], [0.095, 1.25, 0.155], [0.09, 1.15, 0.155], [0.088, 1.05, 0.15], [0.088, 0.96, 0.15]];
    rig.chain('braidL', 'chest', S.slice(3), { k: 0.03, damp: 0.88, g: 0.003, hit: 'torso', r: 0.03 });
    const W = chainW(S.slice(3), 'braidL'), n = 17; const at = (t) => { const f = Math.min(t * 7, 6.999), i = f | 0; return v3(S[i], S[i + 1], f - i); };
    for (let i = 0; i < n; i++) { const t = i / n, p = at(t), r = lerp(0.036, 0.024, t), sd = i % 2 ? 1 : -1; const dir = v3([0, 0, 0], [0, 0, 0], 0);
      B.ball([p[0] + sd * r * 0.36, p[1], p[2] + sd * r * 0.12 * (t < 0.45 ? 2 : 0)], [r * 0.95, r * 1.22, r * 0.85], { color: i % 4 === 1 ? sil : pal.hair, w: (x, y, z) => t < 0.16 ? 'head' : t < 0.43 ? 'chest' : W(p[0], p[1], p[2]), rot: [0, 0, sd * 0.6], nu: 12, nv: 8, ink: 0.8 }); }
    { const e = at(0.995), wb = `braidL_3`; B.ball([e[0], e[1] + 0.012, e[2]], [0.022, 0.014, 0.02], { color: pal.accent, w: wb }); B.sweep([[e[0], e[1] + 0.005, e[2], 0.017, 0.015], [e[0], e[1] - 0.035, e[2], 0.023, 0.018], [e[0], e[1] - 0.075, e[2] + 0.006, 0.004, 0.004]], { color: pal.hair, w: wb, seg: 10 }); }
    if (!c.hat && c.gear !== 'visor') glasses(c, pal);
    else { const y = 1.2; for (const s of [1, -1]) B.torus([s * 0.036, y, c.T(y)[1] + 0.05], 0.03, 0.0055, { color: BRASS, w: torsoW, ts: 20, tr: 6, ink: 0.5 }); }
    // slide rule in a hip scabbard
    { const X = 0.62, Y = 1.0, b = rig.bone('rule', 'hips', X, Y, 0), w = 'rule'; const slab = (a, bb, y0, y1, col, z = 0, ink = 0.9) => B.sweep([[X, Y + y0, z, a, bb, 6], [X, Y + y1, z, a, bb, 6]], { color: col, w, seg: 16, sub: 2, cap: 'flat', ink });
      slab(0.026, 0.011, 0.07, -0.56, 0xf6efd8); slab(0.0085, 0.0135, 0.115, -0.53, BRASS, 0, 0.5); slab(0.034, 0.018, -0.3, -0.345, STEEL, 0, 0.7);
      for (let i = 0; i < 16; i++) for (const s of [1, -1]) B.sweep([[X + s * 0.0255, Y - 0.02 - i * 0.033, 0, 0.0018, 0.0125, 6], [X + s * (i % 4 ? 0.019 : 0.012), Y - 0.02 - i * 0.033, 0, 0.0018, 0.0125, 6]], { color: INKY, w, seg: 6, sub: 1, cap: 'flat', ink: 0 });
      c.props.stow = { bone: b, grip: [0, 0.02, 0], at: { bone: 'hips', p: [0.205, 0.1, 0.03], rot: [0.5, 0.2, 0.16] }, dir: [0, -1, 0], use: ['heavy', 'overhead', 'sweep', 'slam', 'super', 'upper', 'lowpoke', 'jab', 'cross', 'spin', 'counter', 'cast', 'castup'], blade: 1 }; }
  },
};
function glasses(c, pal) {
  const { B } = c, t = 0.86, p = (az, g = 0.03) => hp(c, az, t, g); // pushed up on the crown
  for (const s of [1, -1]) { const q = p(s * 0.52, 0.034); B.torus([q[0], q[1], q[2]], 0.034, 0.006, { color: BRASS, w: 'head', rot: [-0.75, s * 0.42, 0], ts: 24, tr: 7, ink: 0.6 });
    B.on('clear', () => B.ball([q[0], q[1], q[2]], [0.032, 0.032, 0.004], { color: 0xdff4ff, w: 'head', rot: [-0.75, s * 0.42, 0] }));
    B.sweep([[...p(s * 0.85, 0.034), 0.0045], [...hp(c, s * 1.3, 0.62, 0.03), 0.0045], [...hp(c, s * 1.62, 0.3, 0.03), 0.0045]], { color: BRASS, w: 'head', seg: 6, ink: 0.5 }); }
  B.sweep([[...p(0.13, 0.037), 0.005], [...p(0, 0.042), 0.005], [...p(-0.13, 0.037), 0.005]], { color: BRASS, w: 'head', seg: 6, ink: 0.5, front: [0, 1, 0] });
}

// ================================================================= BASTIAN
export const bastian = {
  cfg: () => ({ torso: [[0.8, 0.13, 0.12, 0], [0.88, 0.2, 0.17, 0.005], [0.97, 0.222, 0.2, 0.02], [1.06, 0.228, 0.205, 0.028], [1.16, 0.236, 0.195, 0.022], [1.26, 0.25, 0.175, 0.006], [1.34, 0.235, 0.145, -0.008], [1.4, 0.16, 0.115, -0.014], [1.45, 0.085, 0.08, -0.008]],
    sh: 0.275, lx: 0.112, ta: 1.62, tl: 1.42, hand: 1.62, headS: 0.94, neck: 0.082, jaw: 0.16, headW: 1.08, chin: 0.01 }),
  face: () => ({ iris: 0x3f6b7a, brow: 0xa8431f, eyeW: 38, eyeH: 29, tilt: -0.05, lid: 0.2, browW: 22, browL: 1.3, browTilt: 0.12, mouth: 'none', age: 1, gapX: 78, eyeY: 184 }),
  build(c) {
    const { B, pal, rig } = c, O = pal.top, sk = pal.skin, strip = pal.accent;
    c.neckR = 0.135; c.scarfY = 1.43; c.backOff = 0.03; c.bandG = 0.006; c.hatY = -0.012;
    neck(c, sk); head(c, { nose: 1.75 });
    torso(c, { y0: 1.45, color: (x, y, z) => pal.trim, y1: 0.95, grow: 0.002 }); // vest
    torso(c, { y0: 1.46, y1: 1.33, color: sk, grow: (y) => 0.002 + 0.012 * smooth(1.34, 1.42, y), n: 6 });
    torso(c, { y0: 1.09, y1: 0.95, color: O, grow: 0.016, n: 5 }); torso(c, { y0: 0.99, y1: 0.79, color: pal.bottom, grow: 0.02, n: 7 }); band(c, { y: 0.985, h: 0.042, g: 0.026, color: INKY }); buckle(c, 0, 0.985, 0.045, 0.03, 0.022, STEEL);
    B.sheet((u, v) => { const y = lerp(1.315, 1.06, v), hw = lerp(0.6, 1.5, smooth(0.35, 1, v)); return surf(c, lerp(-hw, hw, u), y, 0.018); }, { nu: 22, nv: 12, th: 0.016, flip: true, color: O, w: torsoW });
    B.sheet((u, v) => { const y = lerp(1.26, 1.06, v), hw = lerp(0.35, 1.7, smooth(0.0, 1, v)); return surf(c, PI + lerp(-hw, hw, u), y, 0.018); }, { nu: 22, nv: 10, th: 0.016, flip: true, color: O, w: torsoW });
    band(c, { y: 1.1, h: 0.05, g: 0.036, color: strip, th: 0.005 }); band(c, { y: 1.1, h: 0.018, g: 0.039, color: 0xe8eef0, th: 0.006, o: { ink: 0 } });
    B.sheet((u, v) => surf(c, lerp(-0.36, 0.36, u), lerp(1.27, 1.165, v), 0.038), { nu: 8, nv: 5, th: 0.012, flip: true, color: shade(O, 0.85), w: torsoW }); button(c, 0, 1.25, 0.05, 0.012, STEEL);
    for (const s of [1, -1]) { const f = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = s * lerp(0.52, PI - 0.3, smooth(0, 1, t)); const y = t < 0.5 ? lerp(1.3, 1.418, smooth(0, 0.5, t)) : lerp(1.418, 1.24, smooth(0.5, 1, t)); f.push([...surf(c, a, y, 0.03), 0.03, 0.009, 3]); } B.sweep(f, { color: strip, w: torsoW, seg: 10, sub: 4, front: (t, r) => [r[0] * 0.5, r[1] > 1.36 ? 0.35 : 0, r[2]] }); buckle(c, s * 0.52, 1.295, 0.042, 0.03, 0.022, STEEL); }
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.93, y1: 0.13, color: pal.bottom, add: (t) => 0.012 + 0.012 * t, capE: 'open', n: 9 });
      for (const y of [0.4, 0.34]) limb(c, 'leg', { y0: y, y1: y - 0.032, color: strip, add: 0.028, capS: 'open', capE: 'open', n: 2, ink: 0.6 });
      shoe(c, { color: pal.shoes, sole: INKY, scale: 1.42, len: 1.12, high: 1.3, toe: STEEL, soleH: 0.03 }); limb(c, 'leg', { y0: 0.2, y1: 0.08, color: pal.shoes, add: 0.012, n: 3 });
      // bare arms with tide-band tattoos
      limb(c, 'arm', { y0: 1.36, y1: 0.85, color: sk, n: 10, add: (t) => 0.007 * Math.sin(clamp(t * 2) * PI) });
      const ink2 = mix(sk, 0x1d3a52, 0.82);
      for (const [y, h, f, a] of [[1.255, 0.016, 5, 0.009], [1.215, 0.009, 5, 0.009], [1.185, 0.022, 5, 0.009]]) limb(c, 'arm', { y0: y, y1: y - h, color: ink2, add: 0.0085, n: 3, sub: 2, seg: 30, cap: 'flat', ink: 0, disp: (p, m) => { p[1] += a * Math.sin(m.ph * f); } });
      B.torus([c.cfg.sh + 0.085, 1.31, 0.005], 0.03, 0.007, { color: ink2, w: 'armL', rot: [0, PI / 2, 0], ts: 18, tr: 6, ink: 0 }); B.sweep([[c.cfg.sh + 0.093, 1.335, 0.005, 0.008], [c.cfg.sh + 0.092, 1.285, 0.005, 0.008]], { color: ink2, w: 'armL', seg: 6, ink: 0 });
      // hook gloves
      const gl = pal.shoes, h = c.cfg.hand; hand(c, { color: gl, fingers: shade(gl, 1.18), grow: 0.004 });
      limb(c, 'arm', { y0: 0.965, y1: 0.845, color: gl, add: (t) => 0.026 - 0.012 * t, capS: 'open', n: 4 }); limb(c, 'arm', { y0: 0.945, y1: 0.915, color: strip, add: 0.03, capS: 'open', capE: 'open', n: 2, ink: 0.6 });
      for (let i = 0; i < 3; i++) { const z = (0.028 - i * 0.028) * h, x = c.cfg.sh + 0.028 * h, y = 0.85 - 0.05 * h; // steel hooks sit on the back of the hand and curve past the knuckles
        B.sweep([[x, y + 0.04, z, 0.014], [x + 0.022, y, z, 0.0145], [x + 0.03, y - 0.05, z, 0.013], [x + 0.016, y - 0.1, z, 0.0105], [x - 0.016, y - 0.13, z, 0.004]], { color: STEEL, w: 'handL', seg: 9, sub: 4 }); }
      B.sweep([[c.cfg.sh + 0.03 * h, 0.85 - 0.03 * h, 0.047 * h, 0.014, 0.008, 3], [c.cfg.sh + 0.036 * h, 0.85 - 0.03 * h, 0, 0.014, 0.008, 3], [c.cfg.sh + 0.03 * h, 0.85 - 0.03 * h, -0.05 * h, 0.014, 0.008, 3]], { color: shade(STEEL, 0.75), w: 'handL', front: [1, 0, 0], seg: 8 });
      // sideburns and one half of a monumental moustache
      const H = pal.hair;
      clump(c, [hp(c, 88 * D, 0.32, 0.004), hp(c, 82 * D, -0.05, 0.016), hp(c, 74 * D, -0.45, 0.024), hp(c, 60 * D, -0.72, 0.024)], 0.034, 0.018, H);
      clump(c, [hp(c, 80 * D, -0.05, 0.01), hp(c, 68 * D, -0.35, 0.02), hp(c, 58 * D, -0.6, 0.03)], 0.022, 0.014, shade(H, 1.15));
      clump(c, [hp(c, -3 * D, -0.33, 0.016), hp(c, 16 * D, -0.46, 0.034), hp(c, 34 * D, -0.7, 0.045), hp(c, 50 * D, -0.86, 0.06), hp(c, 66 * D, -0.72, 0.082)], 0.034, 0.025, H, { taper: (t) => [t < 0.3 ? 0.75 + t * 0.9 : 1.05 - ((t - 0.3) / 0.7) ** 1.6 * 0.9] });
      clump(c, [hp(c, 4 * D, -0.5, 0.02), hp(c, 18 * D, -0.7, 0.035), hp(c, 30 * D, -0.95, 0.044)], 0.024, 0.016, shade(H, 0.85));
    });
    // thermos on a strap
    { const f = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = lerp(-0.95, TAU - 2.1, t) - 0.35, y = 1.17 + 0.235 * Math.cos((t - 0.06) * PI * 1.02) ; const q = surf(c, -a, clamp(y, 0.95, 1.405), 0.044); f.push([...q, 0.012, 0.005, 3]); }
      const x = -0.255, z = -0.075, y = 0.93; const cyl = (r, a, b, col, ink) => B.sweep([[x, y + a, z, r, r], [x, y + b, z, r, r]], { color: col, w: 'hips', seg: 16, sub: 1, cap: 'flat', ink });
      cyl(0.044, 0.07, -0.1, 0x3f8f6f); cyl(0.046, 0.012, -0.02, 0xe8eef0, 0.5); cyl(0.036, 0.125, 0.068, STEEL); cyl(0.04, -0.098, -0.115, STEEL, 0.6);
      const g = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = lerp(-2.0, 0.95, t); g.push([...surf(c, a, lerp(1.0, 1.4, Math.sin(t * PI / 2)), 0.05), 0.013, 0.005, 3]); } B.sweep(g, { color: shade(pal.shoes, 1.1), w: torsoW, seg: 8, sub: 4, front: (t, r) => [r[0], r[1] > 1.36 ? 0.2 : 0, r[2]], ink: 0.7 });
      const g2 = []; for (let i = 0; i <= 8; i++) { const t = i / 8, a = lerp(0.95, 3.95, t); g2.push([...surf(c, a, lerp(1.4, 1.02, smooth(0.15, 1, t)), 0.05), 0.013, 0.005, 3]); } B.sweep(g2, { color: shade(pal.shoes, 1.1), w: torsoW, seg: 8, sub: 4, front: (t, r) => [r[0], r[1] > 1.36 ? 0.2 : 0, r[2]], ink: 0.7 }); }
  },
};

// ================================================================= SUNNIVA
export const sunniva = {
  cfg: () => ({ torso: FEMALE.map(([y, a, b, z]) => [y, a * 1.24, b * 1.16, z]), sh: 0.215, lx: 0.1, ta: 1.2, tl: 1.16, hand: 1.3, headS: 0.99, neck: 0.055, jaw: 0.32, headW: 1.02 }),
  face: (p) => ({ iris: 0x4fa3c8, brow: shade(mix(p.hair, 0x8a6a3a, 0.35), 0.85), eyeW: 47, eyeH: 40, tilt: 0.05, lid: 0.16, lash: 2, browW: 16, browTilt: 0.14, mouth: 'smirk', mouthW: 32, blush: 0xf0705e }),
  build(c) {
    const { B, pal, rig } = c, L = pal.top, W = shade(pal.trim, 0.93), H = mix(pal.hair, 0xe6b84a, 0.16);
    c.neckR = 0.11; c.scarfY = c.gear === 'cape' ? 1.47 : 1.45; c.backOff = c.gear === 'cape' ? 0.075 : 0.13; c.bandG = 0.026; c.hatY = 0.01;
    neck(c, pal.skin); head(c, { nose: 1.05 });
    torso(c, { y1: 0.98, color: pal.accent, grow: 0.006 }); torso(c, { y0: 1.06, y1: 0.82, color: pal.bottom, grow: 0.024, n: 6 });
    const J = (y) => 0.034 + 0.036 * smooth(1.32, 1.1, y) - 0.02 * smooth(1.07, 1.02, y);
    garment(c, { y0: 1.4, y1: 1.0, waist: 0.9, grow: (y) => J(y) + 0.004 * Math.sin(y * 70), gap: (y) => lerp(0.55, 0.14, smooth(1.4, 1.22, y)), color: (x, y, z, m) => m.side ? L : W, nu: 46, nv: 16 });
    for (const s of [1, -1]) B.sheet((u, v) => { const y = lerp(1.36, 1.02, v); return surf(c, s * (lerp(0.55, 0.14, smooth(1.4, 1.22, y)) + (u - 0.2) * 0.13), y, J(y) + 0.012); }, { nu: 3, nv: 10, th: 0.012, flip: s > 0, color: shade(L, 0.78), w: torsoW });
    const wool = (pts, r, w, o = {}) => { pts.forEach((p, i) => { const k = 0.85 + 0.3 * Math.abs(Math.sin(i * 12.99)); B.ball(p, [r * k, r * k * 0.95, r * k], { color: i % 3 === 1 ? shade(W, 0.93) : W, w, nu: 10, nv: 7, ink: 0.8, ...o }); }); };
    // enormous shearling collar in two woolly rolls, plus hem
    { const a = [], b = []; for (let i = 0; i < 19; i++) { const t = i / 18, th = lerp(0.48, TAU - 0.48, t), p = surf(c, th, 1.4, 0.07); a.push([p[0] * 1.02, 1.425 + 0.045 * (1 - Math.cos(th)) / 2 + 0.01 * Math.sin(i * 5), p[2] * 1.02]); }
      for (let i = 0; i < 16; i++) { const t = i / 15, th = lerp(0.55, TAU - 0.55, t), p = surf(c, th, 1.4, 0.035); b.push([p[0], 1.478 + 0.05 * (1 - Math.cos(th)) / 2, p[2]]); }
      wool(a, 0.047, 'chest'); wool(b, 0.036, 'chest'); for (const s of [1, -1]) wool([[s * 0.075, 1.375, 0.15], [s * 0.056, 1.33, 0.168]], 0.036, 'chest');
      const h = []; for (let i = 0; i < 26; i++) { const th = 0.14 + i / 25 * (TAU - 0.28); h.push(surf(c, th, 1.0, 0.042)); } wool(h, 0.031, torsoW); }
    B.mirror(() => {
      limb(c, 'leg', { y0: 0.93, y1: 0.2, color: pal.bottom, n: 10, sub: 4, add: (t) => 0.026 + 0.012 * Math.sin(t * PI) + 0.006 * Math.sin(t * 28), capE: 'open' });
      B.sheet((u, v) => { const y = lerp(0.6, 0.4, v), a = lerp(-0.9, 0.9, u), [ra, rb, z] = c.legT(y); return [c.cfg.lx + Math.sin(a) * (ra * 1.16 + 0.042), y, Math.cos(a) * (rb * 1.16 + 0.042) + z]; }, { nu: 8, nv: 6, th: 0.01, flip: true, color: shade(pal.bottom, 1.2), w: legW, ink: 0.7 });
      shoe(c, { color: pal.shoes, sole: shade(pal.shoes, 0.6), scale: 1.32, high: 1.25, len: 1.08, soleH: 0.03, floor: 0.026 }); limb(c, 'leg', { y0: 0.24, y1: 0.08, color: pal.shoes, add: 0.024, capS: 'open', n: 4 });
      for (const [x, z] of [[-0.03, 0.12], [0.03, 0.12], [0, 0.145], [-0.032, 0.06], [0.034, 0.06], [-0.022, -0.05], [0.022, -0.05]]) B.sweep([[c.cfg.lx + x, 0.012, z, 0.009], [c.cfg.lx + x * 1.15, 0.0, z * 1.02, 0.006]], { color: STEEL, w: z > 0.09 ? 'toeL' : 'footL', seg: 6, sub: 1, ink: 0.5 });
      for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6; B.sweep([[c.cfg.lx + Math.sin(a) * 0.052, 0.05, 0.1 + Math.cos(a) * 0.055, 0.011], [c.cfg.lx + Math.sin(a) * 0.082, 0.056, 0.1 + Math.cos(a) * 0.088, 0.002]], { color: STEEL, w: 'toeL', seg: 7, sub: 1, ink: 0.6, front: [0, 1, 0] }); }
      const f = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; f.push([c.cfg.lx + Math.sin(a) * 0.068, 0.25, -0.01 + Math.cos(a) * 0.074]); } wool(f, 0.03, legW);
      limb(c, 'arm', { y0: 1.36, y1: 0.885, color: L, n: 11, sub: 4, capE: 'open', add: (t) => 0.03 + 0.012 * Math.sin(t * PI) + 0.005 * Math.sin(t * 32) });
      const g = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.push([c.cfg.sh + Math.sin(a) * 0.048, 0.885, -0.004 + Math.cos(a) * 0.05]); } wool(g, 0.025, armW);
      hand(c); limb(c, 'arm', { y0: 0.9, y1: 0.845, color: pal.skin, n: 2 });
      // fur-lined epaulette seam
      B.sweep([[c.cfg.sh - 0.05, 1.41, 0.05, 0.012], [c.cfg.sh - 0.035, 1.425, 0, 0.012], [c.cfg.sh - 0.05, 1.41, -0.06, 0.012]], { color: shade(L, 0.78), w: 'chest', seg: 8, front: [0, 1, 0], ink: 0.6 });
    });
    // tow chain wound round one forearm (right)
    { let i = 0; const g = new THREE.TorusGeometry(0.017, 0.0068, 6, 12); g.scale(1, 1.4, 1); for (let t = 0; t < 1; t += 1 / 31) { const a = -t * TAU * 3.2, y = lerp(1.03, 0.925, t), r = 0.093; const p = [-c.cfg.sh + Math.sin(a) * r, y, -0.002 + Math.cos(a) * r * 1.03];
      const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(i % 2 ? PI / 2 : 0, 0, PI / 2 + 0.05)); const q = new THREE.Matrix4().makeRotationY(a); m.premultiply(q).setPosition(...p); B.geo(g, { matrix: m, color: i % 2 ? shade(STEEL, 0.86) : STEEL, w: armW, ink: 0.55 }); i++; }
      const pts = []; for (let k = 0; k <= 3; k++) pts.push([-c.cfg.sh - 0.02, 0.93 - k * 0.07, 0.092]); rig.chain('tow', 'foreR', pts, { k: 0.003, damp: 0.95, g: 0.004 }); const w = chainW(pts, 'tow'); for (let k = 0; k < 6; k++) { const y = 0.925 - k * 0.034, m = new THREE.Matrix4().makeRotationY(k % 2 ? PI / 2 : 0).setPosition(-c.cfg.sh - 0.02, y, 0.092); B.geo(g, { matrix: m, color: k % 2 ? shade(STEEL, 0.86) : STEEL, w: w(-c.cfg.sh, y, 0.092), ink: 0.55 }); }
      B.torus([-c.cfg.sh - 0.02, 0.712, 0.092], 0.022, 0.008, { color: pal.accent, w: 'tow_2', arc: 4.9, ink: 0.6, rot: [0, 0, 2.4] }); g.dispose(); }
    // hair: centre part, thick crown, two rope braids
    const line = hairline([[0, 36], [40, 31], [62, 18], [76, -4], [90, 0], [104, 4], [122, -20], [150, -42], [180, -46]]);
    hairCap(c, { line, grow: (az, el, v) => 0.024 - 0.012 * Math.exp(-((Math.sin(az)) ** 2) / 0.004) * (Math.cos(az) > 0 ? 1 : 0.6) });
    B.mirror(() => { clump(c, [hp(c, 0.03, 0.72, 0.012), hp(c, 0.5, 0.62, 0.028), hp(c, 1.0, 0.3, 0.026), hp(c, 1.38, -0.1, 0.022), hp(c, 1.62, -0.5, 0.022)], 0.034, 0.016, H); clump(c, [hp(c, 0.05, 1.0, 0.016), hp(c, 0.8, 0.8, 0.03), hp(c, 1.4, 0.4, 0.03), hp(c, 1.8, -0.1, 0.026), hp(c, 1.9, -0.5, 0.026)], 0.034, 0.016, shade(H, 0.93));
      clump(c, [hp(c, 0.45, 0.62, 0.014), hp(c, 0.62, 0.35, 0.03), hp(c, 0.95, 0.05, 0.028)], 0.012, 0.01, H); });
    for (const s of [1, -1]) { const nm = s > 0 ? 'plaitL' : 'plaitR', S = [[s * 0.115, 1.5, -0.015], [s * 0.165, 1.46, 0.09], [s * 0.15, 1.36, 0.195], [s * 0.135, 1.25, 0.215], [s * 0.128, 1.14, 0.222], [s * 0.125, 1.03, 0.222]]; rig.chain(nm, 'chest', S.slice(2), { k: 0.03, damp: 0.88, g: 0.004, hit: 'torso', r: 0.045 });
      const cw = chainW(S.slice(2), nm), at = (t) => { const f = Math.min(t * 5, 4.999), i = f | 0; return v3(S[i], S[i + 1], f - i); };
      for (let i = 0; i < 17; i++) { const t = i / 17, p = at(t), r = lerp(0.036, 0.027, t), q = i % 2 ? 1 : -1; B.ball([p[0] + q * r * 0.36, p[1], p[2] - (t < 0.4 ? q * r * 0.25 : 0)], [r, r * 1.2, r * 0.88], { color: i % 3 ? H : shade(H, 0.92), w: t < 0.12 ? 'head' : t < 0.4 ? 'chest' : cw(...p), rot: [0, 0, q * 0.6], nu: 12, nv: 8, ink: 0.8 }); }
      const e = S[5], wb = nm + '_2'; B.ball(e, [0.026, 0.016, 0.024], { color: pal.accent, w: wb }); B.sweep([[...e, 0.02], [e[0], e[1] - 0.045, e[2], 0.028, 0.023], [e[0], e[1] - 0.1, e[2] + 0.005, 0.006]], { color: H, w: wb, seg: 10 }); }
  },
};
