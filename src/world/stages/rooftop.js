// RADIO FREE FLOOR: rooftop at 3 a.m. Stolen antennas, a caravan booth, a city of upended ship hulls. Purple and mint.
import * as THREE from 'three';
import { Batch, glc, rng } from '../kit.js';

export default function rooftop(S) {
  const R = rng(53), MINT = 0x5fe8c0, PINK = 0xff6aa8, VIO = 0x8a6cf0;
  S.fog(0x4a3f86, 2, 74);
  S.lights({ sun: 0xfdf0fa, sunI: 2.3, sunPos: [-5, 9, 6], sky: 0xd0cae8, ground: 0x50527c, hemiI: 1.5, rim: 0x5fffd0, rimI: 2.6, rimPos: [6, 4, -7] });
  S.sky(`vec3 sky(vec2 p, vec3 d){ float w=fbm(p*vec2(1.5,7.)+vec2(uTime*.012,0.)); float h=p.y+(w-.5)*.13; vec3 c=${glc(0x7a5cae)}; c=mix(c,${glc(0x5f4c9c)},aastep(.05,h)); c=mix(c,${glc(0x4a3f86)},aastep(.14,h)); c=mix(c,${glc(0x38336f)},aastep(.26,h)); c=mix(c,${glc(0x292859)},aastep(.42,h)); c=mix(c,${glc(0x1d1e46)},aastep(.64,h));
    vec2 m=p-vec2(-.3,.33); float r=length(m), hb=length(m-vec2(.035,.018)); c=mix(c,${glc(0x8f7fd0)},.3*(1.-aastep(.12,r))); c=mix(c,${glc(0xd9f5e4)},(1.-aastep(.062,r))*aastep(.056,hb));
    c=mix(c,${glc(0x8fe8d0)},contour(w*.8+p.y*.5,8.,.3)*.12); float cl=aastep(.62,fbm(p*vec2(1.2,8.)+vec2(uTime*.02,5.))); c=mix(c,${glc(0x6a56a6)},cl*.5*smoothstep(.05,.2,p.y)*(1.-smoothstep(.5,.8,p.y))); return c; }`);
  S.floor(0xffffff, { z1: -4.6, w: 60, pars: 'float strk(float x,float c,float w){ return exp(-pow((x-c)/w,2.)); }', body: `vec2 w=vW.xz; vec2 t=w/vec2(2.2,1.7); float n=h21(floor(t)); vec3 c=mix(${glc(0x544d80)},${glc(0x5d5689)},n); vec2 f=abs(fract(t)-.5); c=mix(c,${glc(0x3f3a68)},max(aastep(.488,f.x),aastep(.484,f.y))*.8);
      c=mix(c,${glc(0x4a4474)},aastep(.6,fbm(w*.7+4.))*.7); float ring=abs(length(w-vec2(0.,.4))-3.6); c=mix(c,${glc(0x86b8b8)},(1.-aastep(.07,ring))*.55*aastep(.35,vn(w*5.))); 
      float pud=aastep(.6,fbm(w*vec2(.3,.75)+7.)); float rip=(vn(w*vec2(3.,9.)+uTime*.8)-.5)*.5; float x=w.x+rip; vec3 rf=${glc(0x3b3570)}; rf+=${glc(MINT)}*(strk(x,4.6,.9)*.45+strk(x,-9.,.8)*.35)+${glc(PINK)}*(strk(x,-3.4,1.)*.4+strk(x,8.6,.7)*.35)+${glc(0xffc46a)}*strk(x,6.4,.7)*.4+${glc(VIO)}*strk(x,.6,1.4)*.3;
      vec2 pc=w*1.7; vec2 id=floor(pc); float ph=fract(uTime*1.6+h21(id)*7.); float rp=h21(id+floor(uTime*1.6+h21(id)*7.)); float rr=length(fract(pc)-.5); float dr=step(.7,rp)*(1.-aastep(.03,abs(rr-ph*.36)))*(1.-ph); emi_=pud*(rf*.45+dr*.25); diffuseColor.rgb=mix(c,${glc(0x2f2b5a)},pud*.8);` });

  // City: hulls stood on end, lit portholes, gantries between
  const c = new Batch(), win = new Batch(), WC = [0xffc46a, 0xffd99a, MINT, PINK, 0xffc46a];
  const tower = (x, z, L, tone, dir, seed) => { const r = rng(seed), B = L * 0.3, y = -9; c.at(x, y + L / 2, z, () => c.hull(L, B, L * 0.22, tone, { ink: true }), { rz: Math.PI / 2, ry: dir }); const f = z + L * 0.045;
    for (let j = 0; j < Math.floor(L * 0.55); j++) for (let i = -2; i <= 2; i++) { if (r() > 0.42) continue; win.box(B * 0.075, L * 0.013, 0.08, r.pick(WC), x + i * B * 0.13 + (dir ? 0 : -L * 0.1), y + L * 0.14 + j * L * 0.021 * 1.6, f + 0.3, { g: 1 }); } };
  const T1 = [0x6a4a78, 0xb58aa0, 0x4a4488, 0x4a4488], T2 = [0x3f5a80, 0x8fb8b8, 0x54489a, 0x54489a], T3 = [0x7a5c9a, 0x9a80b8, 0x665aa6, 0x665aa6];
  const front = (x, z, L, tone, seed) => { const r = rng(seed), B = L * 0.32, y = -10; // deck side toward the camera
    c.poly([[-B / 2, 0], [B / 2, 0], [B / 2, L * 0.58], [B * 0.4, L * 0.78], [B * 0.18, L * 0.95], [0, L], [-B * 0.18, L * 0.95], [-B * 0.4, L * 0.78], [-B / 2, L * 0.58]], tone[2], x, y, z - 3, { depth: 3, g: 0.55 });
    c.poly([[-B * 0.4, 0], [B * 0.4, 0], [B * 0.4, L * 0.57], [B * 0.3, L * 0.76], [0, L * 0.93], [-B * 0.3, L * 0.76], [-B * 0.4, L * 0.57]], new THREE.Color(tone[2]).multiplyScalar(0.8), x, y, z + 0.02, { g: 0.6 }); c.box(B * 0.5, L * 0.12, 1.4, tone[1], x, y + L * 0.66, z + 0.6, { ink: true }); c.box(B * 0.86, 0.3, 0.8, tone[0], x, y + L * 0.59, z + 0.4); c.rod([x, y + L * 0.7, z + 0.5], [x, y + L * 1.14, z + 0.5], 0.09, tone[0]);
    const rows = Math.floor(L * 0.5 / 0.95); for (let j = 0; j < rows; j++) for (let i = 0; i < 5; i++) if (r() < 0.46) win.quad(B * 0.09, 0.42, r.pick(WC), x + (i - 2) * B * 0.155, y + 1.2 + j * 0.95, z + 0.06, { g: 1 }); for (let i = 0; i < 3; i++) win.quad(B * 0.12, 0.4, 0xffd99a, x + (i - 1) * B * 0.15, y + L * 0.67, z + 1.33, { g: 1 }); };
  front(-17, -24, 21, T2, 1); front(-8.2, -30, 25, T1, 2); front(3.2, -27, 18, T2, 3); front(12.6, -25, 23, T1, 4); front(22, -30, 27, T2, 5); front(-27, -32, 28, T1, 6);
  for (let i = 0; i < 13; i++) front(-52 + i * 8.4 + R.r(-2, 2), -48 - R.r(0, 10), R.r(20, 33), T3, 20 + i);
  // Hulls lying across towers as bridges
  c.at(-3, 1.2, -29, () => c.hull(13, 2.6, 2.2, T1), { ry: 0.1 }); c.at(17.4, 3.4, -28, () => c.hull(10, 2.4, 2, T2), { ry: Math.PI }); for (let i = 0; i < 9; i++) win.quad(0.4, 0.34, R.pick(WC), -8 + i * 1.1, 2.4, -27.4, { g: 1 });
  c.cable([-17, 7, -23], [3, 5, -26], 1.6, 0.04, 0x2c2858, 14); c.cable([3, 5, -26], [12, 9, -24], 1.2, 0.04, 0x2c2858, 12);
  S.build(c, { ink: 0.06, inkColor: 0x292859 }); S.build(win, { kind: 'flat', mat: {} });

  // Rooftop furniture
  const n = new Batch(), gl = new Batch(), halos = [], M = 0x7a74a8, DK = 0x3a3568;
  for (let i = 0; i < 15; i++) n.box(2.9, 0.72, 0.34, i % 2 ? 0x6a629c : 0x746ba6, -21 + i * 3, 0.36, -4.5); n.box(45, 0.1, 0.5, 0x8f86bd, 0, 0.77, -4.5);
  const beacon = (x, y, z, col = 0xff4a5a, f = -0.6) => { gl.ball(0.09, col, x, y, z, { d: 1, g: 1 }); halos.push([x, y, z + 0.05, 0.7, col, 0.5, f]); };
  const mast = (x, z, h, w) => { for (const [a, b] of [[-1, -1], [1, -1], [0, 1]]) n.rod([x + a * w, 0, z + b * w], [x + a * w * 0.25, h, z + b * w * 0.25], 0.035, M); const N = Math.round(h / 0.7); for (let i = 0; i < N; i++) { const k = 1 - 0.75 * i / N, k2 = 1 - 0.75 * (i + 1) / N, y = i * h / N, y2 = (i + 1) * h / N, s = i % 2 ? 1 : -1; n.rod([x - s * w * k, y, z], [x + s * w * k2, y2, z], 0.018, M, { ink: false }); n.rod([x - w * k, y, z], [x + w * k, y, z], 0.018, M, { ink: false }); } beacon(x, h + 0.12, z); };
  const yagi = (x, z, h, ry, s = 1) => n.at(x, 0, z, () => { n.rod([0, 0, 0], [0, h, 0], 0.035, M); n.rod([-0.9 * s, h, 0], [0.9 * s, h, 0], 0.025, 0xb4aee0); for (let i = 0; i < 7; i++) n.rod([(-0.85 + i * 0.28) * s, h, -(0.42 - i * 0.035) * s], [(-0.85 + i * 0.28) * s, h, (0.42 - i * 0.035) * s], 0.014, 0xb4aee0, { ink: false }); for (let i = 0; i < 7; i++) n.rod([(-0.85 + i * 0.28) * s, h - (0.3 - i * 0.025) * s, 0], [(-0.85 + i * 0.28) * s, h + (0.3 - i * 0.025) * s, 0], 0.014, 0xb4aee0, { ink: false }); }, { ry });
  const dish = (x, y, z, r, rx, ry, col = 0xb9b2dc) => n.at(x, y, z, () => { n.add(new THREE.SphereGeometry(r, 18, 6, 0, Math.PI * 2, 0, 0.95), col, { r: [-Math.PI / 2, 0, 0], p: [0, 0, r * 0.62] }); n.add(new THREE.CircleGeometry(r * 0.8, 20), 0x8f88bd, { p: [0, 0, r * 0.05], ink: false, g: 0.8 }); n.torus(r * 0.81, 0.03, 0xe0dcf6, 0, 0, r * 0.05, { seg: 22 }); n.rod([0, 0, 0], [0, 0, r * 0.75], 0.02, DK, { ink: false }); n.ball(0.07, PINK, 0, 0, r * 0.78, { d: 1 }); }, { rx, ry });
  mast(-6.4, -6, 6.4, 0.42); mast(1.2, -7.4, 8.4, 0.5); mast(10.8, -6.6, 7.2, 0.46); mast(-13, -6.6, 8.6, 0.5);
  yagi(-8.3, -5.2, 3.2, 0.4); yagi(-4.6, -5.2, 2.5, -0.5, 0.8); yagi(-2.4, -5.5, 3.6, 0.2, 1.1); yagi(2.7, -5.2, 2.7, -0.2, 0.8); yagi(8.9, -5.3, 3.5, 0.5); yagi(-10.9, -5.3, 4.1, -0.3, 1.2); yagi(12.4, -5.2, 3, 0.2);
  for (const [x, z, h, r, ry] of [[-5.4, -5.1, 1.35, 0.5, 0.5], [-9.6, -5, 1.5, 0.7, 0.4], [0.2, -5.2, 1.2, 0.42, -0.4]]) { n.rod([x, 0, z], [x, h, z], 0.05, M); dish(x, h + 0.1, z + 0.05, r, -0.45, ry); }
  for (let i = 0; i < 6; i++) { const x = -3.6 + i * 0.3; n.rod([x, 0, -5], [x + R.r(-0.15, 0.15), R.r(1.4, 3.4), -5], 0.014, 0xb4aee0, { ink: false }); }
  for (const [a, b, s] of [[[-6.4, 5.6, -6], [1.2, 7.2, -7.4], 1], [[1.2, 7, -7.4], [6, 3.4, -5.6], 0.6], [[-13, 7, -6.6], [-6.4, 5, -6], 0.7], [[6, 3.3, -5.6], [10.8, 5.8, -6.6], 0.5], [[-6.4, 3, -6], [-0.2, 0.9, -4.6], 0.3]]) n.cable(a, b, s, 0.018, 0x2a2756, 12);
  // Caravan booth
  n.at(6, 0, -6.1, () => { const o = []; const rr = (w, h, r) => { const p = []; for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r * 0.6, 2], [w / 2 - r, -h / 2 + r * 0.6, 3]]) for (let i = 0; i <= 5; i++) { const a = (a0 + i / 5) * Math.PI / 2, q = a0 > 1 ? r * 0.6 : r; p.push([cx + Math.cos(a) * (a0 > 1 ? q : r), cy + Math.sin(a) * q]); } return p; };
    n.poly(rr(4.4, 2.3, 0.75), 0xd9d2ea, 0, 1.75, -1, { depth: 2 }); n.poly(rr(4.42, 0.55, 0.12), 0x4fb8a4, 0, 1.12, 1.01, { g: 1 }); n.box(4.4, 0.06, 0.06, PINK, 0, 1.42, 1.02, { ink: false });
    n.poly(rr(1.75, 0.95, 0.2), 0x3a3568, -0.75, 2.12, 1.02, { depth: 0.04 }); n.box(0.72, 1.6, 0.05, 0xc4bbdd, 1.15, 1.65, 1.03); n.box(0.42, 0.42, 0.06, DK, 1.15, 2.1, 1.05, { ink: false }); n.cyl(0.36, 0.36, 0.28, 0x2a2756, -0.9, 0.42, 0.95, { r: [Math.PI / 2, 0, 0], seg: 14 }); n.cyl(0.16, 0.16, 0.32, 0xd9d2ea, -0.9, 0.42, 0.95, { r: [Math.PI / 2, 0, 0], seg: 10, ink: false }); n.box(0.8, 0.14, 0.4, M, 1.15, 0.5, 1.2); n.rod([2.1, 0.6, 0], [3, 0.35, 0], 0.05, M); n.box(0.2, 0.6, 0.2, M, -1.9, 0.3, 0.6);
    n.poly([[-1.05, 0], [1.05, 0], [1.05, -0.1], [-1.05, -0.1]], PINK, -0.75, 2.75, 1.05, { depth: 0.6, r: [0.35, 0, 0] }); n.rod([-1.6, 2.9, 0], [-1.6, 5.4, 0], 0.03, M); n.box(1.1, 0.4, 0.9, 0x8f88bd, 0.9, 3.05, 0); });
  dish(5.0, 3.55, -5.6, 0.75, -0.4, -0.5, 0x7fd8c4); beacon(4.4, 5.5, -6.1, MINT, -1);
  gl.quad(1.5, 0.72, 0xffcf8a, 5.25, 2.12, -5.02, { g: 0.85 }); gl.quad(0.34, 0.34, 0xffcf8a, 7.15, 2.1, -5.0, { g: 1 }); n.ball(0.16, 0x4a3a5a, 5.15, 2.08, -4.98, { d: 2, s: [1, 1.15, 0.3], ink: false }); n.poly([[-0.35, 0], [0.35, 0], [0.22, 0.28], [-0.22, 0.28]], 0x4a3a5a, 5.15, 1.77, -4.97, { g: 1 }); n.torus(0.19, 0.035, 0x4a3a5a, 5.15, 2.12, -4.97, { seg: 14, arc: Math.PI, ink: false }); halos.push([5.25, 2.1, -4.6, 1.7, 0xffb04a, 0.32, 0]);
  // Water tank, AC units, speaker stacks
  n.at(-11.5, 0, -6.2, () => { for (const [x, z] of [[-0.7, -0.6], [0.7, -0.6], [-0.7, 0.6], [0.7, 0.6]]) n.rod([x, 0, z], [x * 0.9, 2.4, z * 0.9], 0.07, DK); n.cyl(1.15, 1.15, 1.7, 0x8a6a94, 0, 3.3, 0, { seg: 16 }); n.cyl(0.05, 1.25, 0.6, 0x54489a, 0, 4.45, 0, { seg: 16 }); for (const y of [2.8, 3.3, 3.8]) n.torus(1.16, 0.03, DK, 0, y, 0, { r: [Math.PI / 2, 0, 0], seg: 20, ink: false }); });
  for (const [x, w] of [[9, 1.2], [-7.4, 1.1], [13.6, 1.3]]) { n.box(w, 0.9, 0.7, 0x857db4, x, 1.2 - 0.75, -3.9 - 0.2); n.cyl(0.3, 0.3, 0.05, DK, x, 0.47, -3.74, { r: [Math.PI / 2, 0, 0], seg: 14, ink: false }); for (let i = 0; i < 3; i++) n.box(0.5, 0.03, 0.03, 0xb4aee0, x, 0.47, -3.7, { r: [0, 0, i * Math.PI / 3], ink: false }); }
  for (const x of [2.9, 3.6]) { n.box(0.62, 1.1, 0.5, DK, x, 0.55, -4.05); for (const [y, r] of [[0.35, 0.22], [0.82, 0.14]]) { n.cyl(r, r, 0.04, 0x8f88bd, x, y, -3.79, { r: [Math.PI / 2, 0, 0], seg: 14, ink: false }); n.cyl(r * 0.45, r * 0.45, 0.05, MINT, x, y, -3.78, { r: [Math.PI / 2, 0, 0], seg: 10, ink: false }); } }
  // Cables on the deck, foreground corners
  n.cable([-9.5, 0.03, -3.6], [2.9, 0.03, -3.4], 0, 0.03, 0x2a2756, 10); for (const [x, c1] of [[-10.6, PINK], [10.9, MINT]]) { n.box(1, 0.55, 0.7, DK, x, 0.28, 3.8); n.box(0.8, 0.1, 0.02, c1, x, 0.4, 4.16, { ink: false, g: 1 }); n.rod([x + 0.3, 0.5, 3.8], [x + 0.6, 2, 3.7], 0.02, M); }
  const fg = new Batch(); fg.torus(0.28, 0.035, 0x2a2756, -4.2, 0.04, 3.6, { r: [Math.PI / 2, 0, 0], ink: false }); fg.torus(0.34, 0.035, PINK, 5, 0.04, 3.8, { r: [Math.PI / 2, 0, 0], ink: false });
  S.build(fg, { front: true }); S.build(n, { ink: 0.015, inkColor: 0x1d1b45, receive: true }); S.build(gl, { kind: 'glow' });
  const neon = (txt, fg, w, h, x, y, z, k, ry = 0) => { const m = S.card(S.sign(txt, { bg: '#241f52', fg, border: fg, w: Math.round(128 * w / h), h: 128, size: 78 }), w, h, x, y, z, { fog: false, r: [0, ry, 0] }); halos.push([x, y, z + 0.3, w * 0.75, new THREE.Color(fg).getHex(), 0.22, 0]); if (k) S.onTick((dt, t) => { m.material.color.setScalar(Math.sin(t * k) + Math.sin(t * k * 3.7) > -1.3 ? 1 : 0.35); }); };
  neon('ON AIR-ISH', '#5fe8c0', 2, 0.52, 6.6, 3.55, -5.5, 2.1); neon('NOODLE', '#ff6aa8', 3.6, 1.3, -8.3, 2.2, -26, 1.3); neon('HULL 9', '#5fe8c0', 3.4, 1.3, -16.5, 6, -20, 0); neon('SLEEP', '#ffc46a', 2.6, 1, 3.2, 0.6, -23, 1.9);
  S.halos(halos);
  // Search beams over the city
  for (const [x, a, s] of [[-14, 1.9, 0.21], [18, 1.2, -0.17]]) { const bm = S.beam(46, 0.3, 3.6, 0x9a8cff, 0.2); bm.position.set(x, -4, -38); S.onTick((dt, t) => { bm.rotation.z = a + Math.sin(t * s) * 0.4; }); }
  S.motes({ n: 260, box: [28, 12, 14], center: [0, 5.6, -2], vel: [-0.8, -7.5, 0], size: 0.007, len: 0.13, color: 0xc8d8ff, alpha: 0.5 });
}
