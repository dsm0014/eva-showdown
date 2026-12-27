// Skeleton + the shared anatomy and tailoring every fighter is built from.
import * as THREE from 'three';
import { Builder, table, lerp, clamp, smooth, D, shade, mix } from './geo.js';
export { D, shade, mix, lerp, clamp, smooth, table };
const TAU = Math.PI * 2, PI = Math.PI;
export const FACE_W = 0.212;

export class Rig {
  constructor() { this.bones = {}; this.list = []; this.chains = []; }
  bone(name, parent, x, y, z) {
    const b = new THREE.Bone(); b.name = name; b.index = this.list.length; b.bp = new THREE.Vector3(x, y, z); b.par = parent ? this.bones[parent] : null;
    b.wp = b.bp.clone(); b.wq = new THREE.Quaternion(); b.lp = b.bp.clone(); if (b.par) { b.lp.sub(b.par.bp); b.par.add(b); }
    b.position.copy(b.lp); this.bones[name] = b; this.list.push(b); return b;
  }
  // Springy strand. pts: bind positions incl. the free end; one bone per segment.
  chain(name, parent, pts, o = {}) {
    const bones = []; for (let i = 0; i < pts.length - 1; i++) bones.push(this.bone(`${name}_${i}`, parent, ...pts[i]));
    const par = this.bones[parent], P = pts.map((p) => new THREE.Vector3(...p));
    const ch = { par, bones, bind: P, rest: P.map((p) => p.clone().sub(par.bp)), dir: bones.map((_, i) => P[i + 1].clone().sub(P[i]).normalize()), len: bones.map((_, i) => P[i + 1].distanceTo(P[i])),
      p: P.map((p) => p.clone()), q: P.map((p) => p.clone()), k: 0.08, damp: 0.86, g: 0.0022, r: 0.02, hit: null, ...o };
    this.chains.push(ch); return ch;
  }
  finish() { const m = new THREE.Matrix4(); this.skeleton = new THREE.Skeleton(this.list, this.list.map((b) => m.clone().makeTranslation(-b.bp.x, -b.bp.y, -b.bp.z))); }
}

const MALE = [[0.83, 0.095, 0.085, 0], [0.9, 0.135, 0.108, 0], [0.97, 0.132, 0.102, 0], [1.06, 0.122, 0.092, 0.004], [1.16, 0.142, 0.103, 0.006], [1.26, 0.168, 0.114, 0.002], [1.335, 0.162, 0.1, -0.006], [1.385, 0.11, 0.078, -0.01], [1.43, 0.058, 0.056, -0.008]];
const FEMALE = [[0.83, 0.095, 0.085, 0], [0.9, 0.14, 0.114, -0.004], [0.97, 0.13, 0.1, -0.002], [1.06, 0.1, 0.082, 0.004], [1.16, 0.122, 0.098, 0.01], [1.25, 0.142, 0.116, 0.012], [1.335, 0.138, 0.092, -0.002], [1.385, 0.095, 0.07, -0.01], [1.43, 0.048, 0.048, -0.008]];
const ARM = [[0.845, 0.025, 0.029, 0], [0.93, 0.033, 0.037, 0], [1.0, 0.04, 0.043, 0.002], [1.06, 0.038, 0.04, 0], [1.1, 0.038, 0.039, 0], [1.18, 0.043, 0.047, 0.002], [1.27, 0.047, 0.053, 0.003], [1.345, 0.054, 0.06, 0]];
const LEG = [[0.1, 0.034, 0.042, -0.008], [0.2, 0.04, 0.047, -0.008], [0.34, 0.056, 0.065, -0.014], [0.44, 0.052, 0.058, -0.004], [0.49, 0.054, 0.06, 0.004], [0.56, 0.058, 0.064, 0.004], [0.7, 0.07, 0.08, 0.004], [0.84, 0.082, 0.094, 0], [0.92, 0.08, 0.092, 0]];
export { MALE, FEMALE };

export function makeCtx(cfg, pal, gear) {
  cfg = { torso: MALE, sh: 0.188, lx: 0.084, ta: 1, tl: 1, hand: 1.18, headS: 1, headW: 1, jaw: 0.34, ankle: 0.085, neck: 0.05, ...cfg }; cfg.headS *= 1.12; // slightly big heads: about six to the body
  const rig = new Rig(), { sh, lx } = cfg;
  rig.bone('hips', null, 0, 0.93, 0); rig.bone('spine', 'hips', 0, 1.03, 0); rig.bone('chest', 'spine', 0, 1.17, -0.004);
  rig.bone('neck', 'chest', 0, 1.4, -0.01); rig.bone('head', 'neck', 0, 1.475, 0);
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    rig.bone('arm' + k, 'chest', s * sh, 1.355, -0.004); rig.bone('fore' + k, 'arm' + k, s * sh, 1.095, -0.004); rig.bone('hand' + k, 'fore' + k, s * sh, 0.85, -0.004);
    const h = cfg.hand; rig.bone('fg' + k, 'hand' + k, s * sh, 0.85 - 0.077 * h, -0.004); rig.bone('fh' + k, 'fg' + k, s * sh, 0.85 - 0.112 * h, -0.004); rig.bone('th' + k, 'hand' + k, s * (sh - 0.004 * h), 0.85 - 0.022 * h, 0.026 * h);
    rig.bone('leg' + k, 'hips', s * lx, 0.9, 0); rig.bone('shin' + k, 'leg' + k, s * lx, 0.49, 0.002); rig.bone('foot' + k, 'shin' + k, s * lx, cfg.ankle, -0.008); rig.bone('toe' + k, 'foot' + k, s * lx, 0.03, 0.09);
  }
  const c = { cfg, pal, gear, rig, hat: gear === 'widehat', T: table(cfg.torso), armT: table(ARM), legT: table(LEG), hc: [0, 1.475 + 0.127 * cfg.headS, 0.012], props: {}, neckR: 0.088, backOff: 0.03, bandG: 0.012, hatY: 0, scarfY: 1.425 };
  c.B = new Builder(rig.bones); return c;
}

// ---- weights
export const torsoW = (x, y) => y < 0.96 ? 'hips' : y < 1.07 ? [['hips', 1 - smooth(0.96, 1.07, y)], ['spine', smooth(0.96, 1.07, y)]]
  : y < 1.23 ? [['spine', 1 - smooth(1.09, 1.23, y)], ['chest', smooth(1.09, 1.23, y)]] : y < 1.385 ? 'chest' : [['chest', 1 - smooth(1.385, 1.45, y)], ['neck', smooth(1.385, 1.45, y)]];
export const armW = (x, y) => { const k = x > 0 ? 'L' : 'R'; const t = smooth(1.045, 1.145, y), h = smooth(0.835, 0.862, y);
  return y > 0.99 ? [['arm' + k, t], ['fore' + k, 1 - t]] : [['fore' + k, h], ['hand' + k, 1 - h]]; };
export const legW = (x, y) => { const k = x > 0 ? 'L' : 'R'; const t = smooth(0.43, 0.555, y), h = smooth(0.085, 0.13, y), q = smooth(0.86, 0.95, y);
  return y > 0.86 ? [['leg' + k, 1 - q * 0.6], ['hips', q * 0.6]] : y > 0.3 ? [['leg' + k, t], ['shin' + k, 1 - t]] : [['shin' + k, h], ['foot' + k, 1 - h]]; };

// ---- anatomy
export function limb(c, kind, o) {
  const T = kind === 'arm' ? c.armT : c.legT, m0 = kind === 'arm' ? c.cfg.ta : c.cfg.tl, x = kind === 'arm' ? c.cfg.sh : c.cfg.lx;
  const { y0, y1, mul = 1, add = 0, n = 7, w = kind === 'arm' ? armW : legW } = o, keys = [];
  for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(y0, y1, t), [a, b, z] = T(y); const ad = typeof add === 'function' ? add(t, y) : add;
    keys.push([x, y, z - (kind === 'arm' ? 0.004 : 0), a * m0 * mul + ad, b * m0 * mul + ad, o.n2 || 2.15]); }
  c.B.sweep(keys, { sub: 3, seg: 14, ...o, w: typeof w === 'function' ? (_, y, z, m) => w(x, y, z, m) : w }); // side is fixed: baggy inner thighs may cross x = 0
}
export function surf(c, th, y, g = 0, n = 2.3) { // point on the torso at angle th from the front (+ toward left)
  const [a, b, z] = c.T(y), s = Math.sin(th), k = Math.cos(th), e = 2 / n;
  return [Math.sign(s) * Math.abs(s) ** e * (a + g), y, Math.sign(k) * Math.abs(k) ** e * (b + g) + z];
}
export function torso(c, o) { // closed body section y0 (top) .. y1 (bottom)
  const { y0 = 1.43, y1 = 0.83, grow = 0, n = 12 } = o, keys = [];
  for (let i = 0; i <= n; i++) { const y = lerp(y0, y1, i / n), [a, b, z] = c.T(y), g = typeof grow === 'function' ? grow(y) : grow; keys.push([0, y, z, a + g, b + g, 2.3]); }
  c.B.sweep(keys, { seg: 26, sub: 2, w: torsoW, capLen: 0.5, ...o });
}
export function neck(c, color, mul = 1) { const r = c.cfg.neck * mul; c.B.sweep([[0, 1.375, -0.012, r * 1.1, r * 1.05], [0, 1.42, -0.008, r, r], [0, 1.5, 0.004, r * 0.95, r]], { color, w: (x, y) => [['chest', 1 - smooth(1.38, 1.42, y)], ['neck', smooth(1.38, 1.42, y) * (1 - smooth(1.44, 1.49, y))], ['head', smooth(1.44, 1.49, y)]] }); }

export function headPoint(c, x, y, z, g = 0) {
  const { headS: S, headW: W, jaw, chin = 0 } = c.cfg, k = Math.max(0, -y);
  let px = x * (0.111 * W), py = y * 0.146, pz = z > 0 ? 0.114 * z ** 0.8 : z * 0.126;
  px *= 1 - jaw * k ** 1.7; if (z > 0) pz *= 1 - 0.1 * k * k; else pz *= 1 - 0.42 * k ** 1.3;
  if (z > 0) { py -= chin * k ** 3; }
  return [c.hc[0] + px * S + x * g, c.hc[1] + py * S + y * g, c.hc[2] + pz * S + z * g];
}
export const hp = (c, az, el, g = 0) => { const k = Math.cos(el); return headPoint(c, Math.sin(az) * k, Math.sin(el), Math.cos(az) * k, g); };
export function head(c, o = {}) {
  const { B, pal } = c, S = c.cfg.headS, skin = o.skin || pal.skin, h = c.hc;
  // front normals are pulled toward a simple sphere so the face lights as one clean plane
  const fn = (x, y, z, nx, ny, nz) => { const dx = (x - h[0]) * 0.75, dy = (y - h[1]) * 0.55 + 0.02, dz = z - h[2] + 0.03, f = smooth(0.02, 0.09, z - h[2]) * 0.85, l = Math.hypot(dx, dy, dz); nx = lerp(nx, dx / l, f); ny = lerp(ny, dy / l, f); nz = lerp(nz, dz / l, f); const m = Math.hypot(nx, ny, nz); return [nx / m, ny / m, nz / m]; };
  B.blob((x, y, z) => headPoint(c, x, y, z), { nu: 32, nv: 22, color: o.color || skin, w: 'head', normal: fn });
  B.on('face', () => B.sheet((u, v) => { const az = (u - 0.5) * 2.5, el = lerp(0.72, -1.25, v); return hp(c, az, el, 0.0016); }, { nu: 26, nv: 22, th: 0, flip: true, color: 0xffffff, w: 'head', normal: fn }));
  if (o.ears !== 0) B.mirror(() => { const p = hp(c, 93 * D, -0.1);
    B.ball([p[0] + 0.006, p[1], p[2] - 0.004], [0.013, 0.031 * S, 0.02], { color: skin, w: 'head', rot: [0.15, -0.35, -0.12], nu: 10, nv: 8, ink: 0.7, disp: null });
    B.ball([p[0] + 0.0155, p[1] + 0.002, p[2] - 0.001], [0.006, 0.018 * S, 0.011], { color: shade(skin, 0.78), w: 'head', rot: [0.15, -0.35, -0.12], nu: 8, nv: 6, ink: 0 }); });
  const nz = o.nose || 1, a = hp(c, 0, -0.12), b = hp(c, 0, -0.36);
  B.sweep([[0, a[1] + 0.004, a[2] - 0.006, 0.006 * nz, 0.006], [0, lerp(a[1], b[1], 0.55), lerp(a[2], b[2], 0.55) + 0.002 * nz, 0.0085 * nz, 0.01 * nz], [0, b[1], b[2] + 0.004 * nz, 0.0125 * nz, 0.013 * nz]], { seg: 10, sub: 3, color: skin, w: 'head', ink: 0.3, normal: (x, y, z, nx, ny, nz2) => fn(x, y, z, nx * 0.4, ny * 0.4, nz2) });
}

export function hand(c, o = {}) {
  const { B, cfg } = c, h = cfg.hand * (o.scale || 1), x0 = cfg.sh, col = o.color || c.pal.skin, fc = o.fingers || col, g = o.grow || 0;
  const P = (x, y, z) => [x0 + x * h, 0.85 + y * h, -0.004 + z * h], k = 'L';
  B.sweep([[...P(0, 0.006, 0), 0.021 * h + g, 0.025 * h + g], [...P(0, -0.02, 0.002), 0.023 * h + g, 0.034 * h + g, 2.4], [...P(-0.001, -0.052, 0.001), 0.024 * h + g, 0.043 * h + g, 2.7], [...P(0, -0.078, 0), 0.021 * h + g, 0.044 * h + g, 2.7]], { color: col, w: 'hand' + k, sub: 3, seg: 14, capLen: 0.6 });
  for (let i = 0; i < 4; i++) { const z = 0.034 - i * 0.0225, l = [0.066, 0.075, 0.071, 0.056][i], r = (i === 3 ? 0.0118 : 0.0134) * h + g * 0.6;
    B.sweep([[...P(0, -0.066, z), r, r], [...P(0.001, -0.066 - l * 0.35, z), r * 1.02, r * 1.02], [...P(0, -0.066 - l * 0.7, z), r * 0.98, r], [...P(-0.001, -0.066 - l, z), r * 0.86, r * 0.9]], { color: fc, seg: 9, sub: 3, ink: 0.75,
      w: (x, y) => { const q = (0.85 - y) / h, a = smooth(0.07, 0.086, q), b = smooth(0.104, 0.12, q); return [['hand' + k, 1 - a], ['fg' + k, a * (1 - b)], ['fh' + k, b]]; } }); }
  const r = 0.0148 * h + g * 0.6;
  B.sweep([[...P(-0.004, -0.018, 0.02), r, r * 1.2], [...P(-0.008, -0.042, 0.043), r * 1.1, r * 1.1], [...P(-0.009, -0.066, 0.053), r, r], [...P(-0.008, -0.088, 0.055), r * 0.8, r * 0.85]], { color: fc, seg: 9, sub: 3, ink: 0.75, front: [1, 0, 0], w: (x, y, z) => { const a = smooth(0.02, 0.035, (z + 0.004) / h); return [['hand' + k, 1 - a], ['th' + k, a]]; } });
}
const footW = (x, y, z) => { const k = x > 0 ? 'L' : 'R', t = smooth(0.075, 0.105, z); return [['foot' + k, 1 - t], ['toe' + k, t]]; };
export function shoe(c, o) {
  const { B, cfg } = c, x = cfg.lx, s = o.scale || 1, W = 0.045 * s * (o.wide || 1), col = o.color, L = o.len || 1, floor = o.floor ?? 0.014, H = o.high || 1;
  const clampY = (p) => { if (p[1] < floor) p[1] = floor; return p; };
  if (o.bare) {
    B.sweep([[x, 0.045, -0.052, 0.026, 0.034], [x, 0.05, -0.02, 0.033, 0.045], [x, 0.045, 0.03, 0.035, 0.036], [x + 0.002, 0.026, 0.085, 0.043, 0.022], [x + 0.002, 0.018, 0.112, 0.041, 0.016]], { color: col, front: [0, 1, 0], w: footW, disp: (p) => { if (p[1] < 0.004) p[1] = 0.004; } });
    for (let i = 0; i < 5; i++) { const r = [0.0145, 0.0112, 0.0105, 0.01, 0.0092][i]; B.ball([x - 0.027 + i * 0.0158, r + 0.003, 0.13 - i * i * 0.0022 + (i ? 0.004 : 0)], [r, r * 0.95, r * 1.5], { color: col, w: footW, nu: 8, nv: 6, ink: 0.7 }); }
    return;
  }
  B.sweep([[x, 0.05 * H, -0.058, 0.034 * s, 0.036 * H], [x, 0.058 * H, -0.02, 0.041 * s, 0.05 * H], [x, 0.053 * H, 0.03, 0.042 * s, 0.043 * H], [x + 0.002, 0.04 * H, 0.085 * L, W, 0.032 * H], [x + 0.001, 0.038 * H, 0.128 * L, W * 0.95, 0.03 * H]], { color: col, front: [0, 1, 0], w: footW, disp: clampY, capLen: 0.95 });
  if (o.sole) { const h = o.soleH || 0.024;
    B.sweep([[x, h * 0.5, -0.068, 0.034 * s, h * 0.5, 3], [x, h * 0.5, -0.03, 0.043 * s, h * 0.5, 3], [x, h * 0.5, 0.04, 0.043 * s, h * 0.5, 3], [x + 0.002, h * 0.5, 0.09 * L, W * 1.07, h * 0.5, 3], [x + 0.001, h * 0.5, 0.135 * L, W * 0.98, h * 0.5, 3]], { color: o.sole, front: [0, 1, 0], w: footW, seg: 16, capLen: 1.5, ink: 0.8, disp: (p) => { p[1] = clamp(p[1], 0.001, h); } }); }
  if (o.toe) B.ball([x + 0.001, 0.036 * H, 0.128 * L], [W * 1.12, 0.037 * H, 0.042], { color: o.toe, w: footW, disp: null, ink: 0.6 });
}

// ---- tailoring
// ring of cloth strands; returns weight(theta, y) for y below the first level
export function strands(c, key, o) {
  const { parent = 'hips', ys, n, gap = 0, R, sim } = o, closed = gap === 0, span = TAU - 2 * gap, step = closed ? TAU / n : span / (n - 1), S = ys.length - 1;
  for (let i = 0; i < n; i++) { const th = gap + i * step; c.rig.chain(`${key}${i}`, parent, ys.map((y) => R(th, y)), { th, ...sim }); }
  return (th, y) => {
    th = ((th % TAU) + TAU) % TAU; const f = clamp((th - gap) / step, 0, closed ? n : n - 1), i0 = Math.min(Math.floor(f), closed ? n - 1 : n - 2), i1 = (i0 + 1) % n, a = f - i0;
    let s = 0; while (s < S - 1 && y < ys[s + 1]) s++;
    const t = (ys[s] - y) / (ys[s] - ys[s + 1]); let j = s, b = 0; // blend across the joints
    if (s < S - 1 && t > 0.75) { j = s + 1; b = 0.5 * (t - 0.75) / 0.25; } else if (s > 0 && t < 0.25) { j = s - 1; b = 0.5 * (0.25 - t) / 0.25; }
    const out = []; for (const [i, wi] of [[i0, 1 - a], [i1, a]]) { out.push([`${key}${i}_${s}`, wi * (1 - b)]); if (b) out.push([`${key}${i}_${j}`, wi * b]); }
    return out;
  };
}
// Coat / dress / apron: follows the torso to `waist`, then flares to `hem`. gap(y) = half opening angle at the front.
export function garment(c, o) {
  const { y0, y1, waist = 1.02, hem = [0.2, 0.18, 0], grow = 0.02, gap = () => 0, nu = 48, nv = 26, n = 9, key = 'sk', color, pow = 0.8, pleat, sim = {}, levels = 3, rows } = o;
  const G = typeof grow === 'function' ? grow : () => grow;
  const R = (th, y, extra = 0) => { if (y >= waist) return surf(c, th, y, G(y) + extra);
    const t = ((waist - y) / (waist - y1)), k = t ** pow, [a, b, z] = c.T(waist), g = G(waist) + extra, s = Math.sin(th), q = Math.cos(th), e = 2 / 2.2;
    return [Math.sign(s) * Math.abs(s) ** e * lerp(a + g, hem[0] + extra, k), y, Math.sign(q) * Math.abs(q) ** e * lerp(b + g, hem[1] + extra, k) + lerp(z, hem[2] || 0, k)]; };
  let W = null; const top = Math.min(waist, 0.98);
  if (y1 < top - 0.08) { const ys = []; for (let i = 0; i <= levels; i++) ys.push(lerp(top, y1, i / levels)); const gp = gap(y1);
    W = strands(c, key, { ys, n, gap: gp, R, sim: { hit: 'legs', k: 0.16, r: 0.022, follow: 0.5, ...sim } }); }
  const w = (x, y, z, m) => { if (!W || y >= top) return torsoW(x, y); const g = m && m.th !== undefined ? m.th : Math.atan2(x, z); return W(g, y); };
  const map = new Map();
  const body = (c2, extra = 0, colr = color, lim = null, q = {}) => { const L = lim || {}; const ya = L.y0 ?? y0, yb = L.y1 ?? y1;
    c.B.sheet((u, v) => { const y = rows ? lerp(ya, yb, v) : lerp(ya, yb, v), g = gap(y), t0 = L.th0 !== undefined ? L.th0(y) : g, t1 = L.th1 !== undefined ? L.th1(y) : TAU - g; const th = lerp(t0, t1, u); const p = R(th, y, extra + (pleat ? pleat(th, y, u) : 0)); p[3] = th; return p; },
      { nu, nv, th: 0.011, flip: true, wrap: gap(y1) === 0 && gap(y0) === 0 && !lim, color: colr, w, ...o.sheet, ...q }); };
  body(c); return { R, w, panel: body };
}
export function collar(c, o) { // standing / folded band around the neck following the torso top
  const { y0, y1, g0, g1, gap = 0.5, color, th = 0.012, tall = 0, wild } = o;
  c.B.sheet((u, v) => { const a = lerp(gap, TAU - gap, u), y = lerp(y0, y1, v) + tall * Math.cos(a) * -v; const p = surf(c, a, y0, lerp(g0, g1, v), 2); return [p[0], y + (wild ? wild(a, v) : 0), p[2]]; }, { nu: 30, nv: 6, th, flip: true, color, w: o.w || 'chest', ...o });
}
export function band(c, o) { // belt / strap hugging the torso at height fn(th)
  const { y, h = 0.03, g = 0.02, color, tilt = 0, th = 0.01, a0 = 0, a1 = TAU } = o, full = a1 - a0 > TAU - 0.01;
  c.B.sheet((u, v) => { const a = lerp(a0, a1, u), yy = (typeof y === 'function' ? y(a) : y) + tilt * Math.sin(a) + (0.5 - v) * h; return surf(c, a, yy, g); }, { nu: o.nu || 36, nv: 2, th, flip: true, wrap: full, color, w: o.w || torsoW, ink: 0.8, ...(o.o || {}) });
}
export function stitchStrap(c, pts, wd, color, w = torsoW, th = 0.008, front) { c.B.sweep(pts.map((p) => [...p, wd, th, 3]), { color, w, seg: 8, sub: 5, cap: 'flat', ink: 0.8, front: front || ((t, r) => [r[0] * 0.6, 0, r[2] + (r[2] > 0 ? 0.02 : -0.02)]) }); }

// ---- hair
const HL = [[0, 40], [40, 36], [62, 20], [76, -8], [88, -4], [104, 4], [122, -22], [150, -44], [180, -48]];
export function hairline(rows = HL) { const t = table(rows.map(([a, b]) => [a * D, b * D])); return (az) => { az = Math.abs(((az + PI) % TAU + TAU) % TAU - PI); return t(az)[0]; }; }
export function hairCap(c, o = {}) {
  const line = o.line || hairline(), { grow = 0.018, color = c.pal.hair } = o, G = typeof grow === 'function' ? grow : () => grow;
  c.B.sheet((u, v) => { const az = PI + u * TAU, e0 = line(az), el = lerp(e0, PI / 2, v), k = smooth(0, 0.22, v); return hp(c, az, el, lerp(-0.004, G(az, el, v), 0.35 + 0.65 * k)); }, { nu: 56, nv: 14, th: 0.004, flip: true, wrap: true, color, w: 'head', ...(o.o || {}) });
}
const TAPER = [[0, 0.62], [0.25, 1], [0.6, 0.86], [0.85, 0.5], [1, 0.12]].map((r) => r); const taper = table(TAPER);
export function clump(c, pts, wd, thk, color = c.pal.hair, o = {}) {
  const n = pts.length - 1, tp = o.taper || taper;
  c.B.sweep(pts.map((p, i) => [...p, wd * tp(i / n)[0], thk * tp(i / n)[0], o.n || 2.2]), { seg: 10, sub: 4, color, w: 'head', capLen: 0.8, front: o.front || ((t, r) => [r[0] - c.hc[0], (r[1] - c.hc[1]) * 0.7, r[2] - c.hc[2]]), ...o });
}

// ---- skin accessories; every character passes its own clearances through c.neckR / backOff / bandG / hatY
export function gearUp(c) {
  const { B, pal, gear, rig } = c;
  if (gear === 'scarf') {
    const y = c.scarfY, R = c.neckR, col = pal.accent, col2 = pal.trim;
    for (const [dy, r, t, tl] of [[0, R + 0.012, 0.03, 0.12], [0.028, R + 0.002, 0.026, -0.16]]) B.torus([0, y + dy, 0.004], r, t, { rot: [PI / 2 + tl * 0.8, tl, 0], color: col, w: 'chest', ts: 28, tr: 10, disp: (p) => { p[2] *= 0.95; } });
    for (const [s, l] of [[1, 0.46], [-1, 0.36]]) {
      const pts = []; for (let i = 0; i <= 4; i++) pts.push([s * (0.035 + i * 0.012), y - 0.01 - i * l / 4, -R - 0.03 - i * 0.02 - c.backOff]);
      rig.chain('scarf' + (s > 0 ? 'L' : 'R'), 'chest', pts, { k: 0.012, damp: 0.93, g: 0.0011, hit: 'torso', wind: 1, r: 0.02 });
      const nm = 'scarf' + (s > 0 ? 'L' : 'R'), W = chainW(pts, nm);
      B.sheet((u, v) => { const q = Math.min(3.999, v * 4), i = q | 0, f = q - i, a = pts[i], b = pts[i + 1]; return [lerp(a[0], b[0], f) + (u - 0.5) * lerp(0.05, 0.095, v), lerp(a[1], b[1], f), lerp(a[2], b[2], f) + Math.sin(u * PI) * 0.01]; }, { nu: 6, nv: 16, th: 0.012, flip: false, color: (x, yy, z, m) => m.v > 0.78 && m.v < 0.92 ? col2 : col, w: W });
    }
  } else if (gear === 'cape') {
    const n = 7, ys = [1.36, 1.1, 0.84, 0.58, 0.34], off = c.backOff, half = 1.75;
    const R = (th, y) => { const t = (1.36 - y) / 1.02, p = surf(c, th, 1.34, 0.032 + off * 0.8); return [p[0] * (1 + t * 0.42) , y, p[2] * (1 + t * 0.35) - t * 0.07]; };
    const A = (i) => PI - half + i / (n - 1) * half * 2;
    for (let i = 0; i < n; i++) rig.chain('cape' + i, 'chest', ys.map((y) => R(A(i), y)), { k: 0.016, damp: 0.92, g: 0.0015, hit: 'torso', r: 0.03 });
    B.sheet((u, v) => { const th = PI - half + u * half * 2, y = lerp(1.45, 0.34, v); if (y > 1.36) { const k = (y - 1.36) / 0.09, a = R(th, 1.36), q = surf(c, th, 1.43, c.neckR - 0.05); return [lerp(a[0], q[0], k), lerp(1.36, c.scarfY + 0.012, Math.sin(k * PI / 2)), lerp(a[2], q[2], k)]; }
      const p = R(th, y), f = Math.cos(u * PI * 10) * 0.014 * (1.36 - y); p[2] += f; p[0] += f * Math.sin(th); return p; },
    { nu: 40, nv: 28, th: 0.01, flip: true, color: (x, y, z, m) => m.side ? (m.v > 0.93 ? pal.trim : pal.accent) : shade(pal.accent, 0.55), w: (x, y, z, m) => { if (y >= 1.36) return 'chest'; const f = m.u * (n - 1), i = Math.min(n - 2, f | 0), a = f - i; let s = 0; while (s < 3 && y < ys[s + 1]) s++; const t = (ys[s] - y) / (ys[s] - ys[s + 1]); const j = t > 0.5 && s < 3 ? s + 1 : t < 0.5 && s > 0 ? s - 1 : s, b = j === s ? 0 : Math.abs(t - 0.5) * 0.9; return [[`cape${i}_${s}`, (1 - a) * (1 - b)], [`cape${i + 1}_${s}`, a * (1 - b)], [`cape${i}_${j}`, (1 - a) * b], [`cape${i + 1}_${j}`, a * b]]; } });
    const k = surf(c, 0, 1.4, 0.03 + off * 0.3); for (const s of [1, -1]) B.ball([s * 0.062, c.scarfY - 0.02, Math.max(k[2], c.neckR * 0.8)], [0.02, 0.02, 0.012], { color: pal.trim, w: 'chest' });
    B.sweep([[0.062, c.scarfY - 0.022, Math.max(k[2], c.neckR * 0.8), 0.006], [0, c.scarfY - 0.036, Math.max(k[2], c.neckR * 0.8) + 0.008, 0.006], [-0.062, c.scarfY - 0.022, Math.max(k[2], c.neckR * 0.8), 0.006]], { color: pal.trim, w: 'chest', seg: 8, front: [0, 1, 0], ink: 0.7 });
  } else if (gear === 'visor') { // newsroom eyeshade: solid band, translucent bill
    const g = c.bandG, e0 = 0.62, e = (az) => e0 - 0.42 * (1 - Math.cos(az)) / 2 * 1.1;
    B.sheet((u, v) => { const az = PI + u * TAU; return hp(c, az, e(az) + (0.5 - v) * 0.2, g); }, { nu: 48, nv: 3, th: 0.012, flip: true, wrap: true, color: pal.accent, w: 'head' });
    const bill = (u, v, q = 0) => { const az = (u - 0.5) * 2.3, p = hp(c, az, e(az) - 0.03, g + 0.004), k = Math.cos((u - 0.5) * PI) ** 0.6; return [p[0] * (1 + v * 0.16), p[1] - v * v * 0.022 - (1 - Math.cos(az)) * v * 0.03 + q, p[2] + v * k * 0.11]; };
    B.on('clear', () => B.sheet((u, v) => bill(u, v), { nu: 24, nv: 6, th: 0.004, flip: false, color: pal.accent, w: 'head' }));
    const rim = []; for (let i = 0; i <= 14; i++) rim.push([...bill(i / 14, 1), 0.0055, 0.0055]);
    B.sweep(rim, { color: shade(pal.accent, 0.7), w: 'head', seg: 7, sub: 2, front: [0, 1, 0], ink: 0.8 });
  } else if (gear === 'widehat') {
    const y = c.hc[1] + 0.082 * c.cfg.headS + c.hatY, s = c.cfg.headS * (1 + c.bandG * 5), tilt = -0.1;
    const pr = [[0.001, 0.112], [0.05, 0.116], [0.088, 0.104], [0.106, 0.075], [0.115, 0.03], [0.121, 0.004], [0.17, -0.006], [0.225, -0.008], [0.262, 0.004], [0.27, 0.014], [0.262, 0.01], [0.225, -0.016], [0.17, -0.016], [0.12, -0.014], [0.1, -0.004], [0.085, 0.05], [0.001, 0.07]].reverse().map(([r, h]) => new THREE.Vector2(r, h));
    const g = new THREE.LatheGeometry(pr, 40), ct = Math.cos(tilt), st = Math.sin(tilt);
    B.geo(g, { color: (x, yy, z) => { const r = Math.hypot(x, z - c.hc[2]); return pal.top; }, w: 'head', disp: (p) => { let [x, h, z] = p; const r = Math.hypot(x, z); if (r > 0.12) h += 0.03 * (x / r) ** 2 * smooth(0.13, 0.27, r) - 0.018 * (z / r) ** 2 * smooth(0.13, 0.27, r); if (h > 0.09) h -= 0.02 * Math.exp(-(x * x) / 0.0008); x *= s; z *= s * 1.06; h *= s; return [x, y + h * ct + z * st, c.hc[2] - 0.004 + z * ct - h * st]; } }); g.dispose();
    const b = new THREE.CylinderGeometry(0.1115, 0.12, 0.034, 36, 1, true); b.translate(0, 0.02, 0); const b2 = new THREE.LatheGeometry([[0.119, 0.004], [0.1245, 0.006], [0.119, 0.038], [0.112, 0.037]].map((q) => new THREE.Vector2(...q)), 36);
    B.geo(b2, { color: pal.accent, w: 'head', ink: 0.6, disp: (p) => { let [x, h, z] = p; x *= s; z *= s * 1.06; h *= s; return [x, y + h * ct + z * st, c.hc[2] - 0.004 + z * ct - h * st]; } }); b.dispose(); b2.dispose();
  }
}
export function chainW(pts, nm) { // nearest-segment weights with soft joints
  const S = pts.length - 1; return (x, y, z) => {
    let bi = 0, bt = 0, bd = 1e9;
    for (let i = 0; i < S; i++) { const a = pts[i], b = pts[i + 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; let t = ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l; t = clamp(t); const e = Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t); if (e < bd - 1e-6) { bd = e; bi = i; bt = t; } }
    if (bt > 0.5 && bi < S - 1) { const b = (bt - 0.5) * 0.98; return [[`${nm}_${bi}`, 1 - b], [`${nm}_${bi + 1}`, b]]; }
    if (bt < 0.5 && bi > 0) { const b = (0.5 - bt) * 0.98; return [[`${nm}_${bi}`, 1 - b], [`${nm}_${bi - 1}`, b]]; }
    return `${nm}_${bi}`; };
}
