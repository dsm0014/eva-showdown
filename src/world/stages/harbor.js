// LOW HARBOR: night market between stranded trawlers on the dry seabed. Warm orange on teal.
import { Batch, glc, rng } from '../kit.js';
import * as THREE from 'three';

export function kitePts(s) { return [[0, s], [s * 0.72, s * 0.12], [0, -s * 1.15], [-s * 0.72, s * 0.12]]; }

export default function harbor(S) {
  const R = rng(11);
  S.fog(0x3f7f7c, -1, 38);
  S.lights({ sun: 0xffe2c4, sunI: 2.4, sunPos: [-5, 8, 7], sky: 0xb8d0c8, ground: 0x2a5a60, hemiI: 1.4, rim: 0xff8a4a, rimI: 2.2, rimPos: [5, 3.5, -8] });
  S.sky(`vec3 sky(vec2 p, vec3 d){
    float h=p.y+ (fbm(vec2(p.x*2.2,p.y*9.)+vec2(uTime*.01,0.))-.5)*.09;
    vec3 c=${glc(0xffc26b)};
    c=mix(c,${glc(0xf79a5a)},aastep(.055,h)); c=mix(c,${glc(0xd97e62)},aastep(.12,h)); c=mix(c,${glc(0x8f8478)},aastep(.19,h));
    c=mix(c,${glc(0x4d8a86)},aastep(.27,h)); c=mix(c,${glc(0x2c6f75)},aastep(.40,h)); c=mix(c,${glc(0x1c5560)},aastep(.58,h)); c=mix(c,${glc(0x123e4c)},aastep(.8,h));
    float r=length(p-vec2(.13,.055)); c=mix(c,${glc(0xffdc93)},.35*(1.-aastep(.19,r))); c=mix(c,${glc(0xffe9b8)},1.-aastep(.115,r));
    float cl=fbm(vec2(p.x*1.6-uTime*.006,p.y*11.)); float m=aastep(.6,cl)*smoothstep(.02,.1,p.y); c=mix(c,mix(${glc(0xffb27a)},${glc(0x3f7f7c)},smoothstep(.1,.42,p.y)),m*.75);
    c=mix(c,${glc(0xfff0cf)},contour(fbm(p*1.3+3.)+p.y*.4,9.,.4)*.1*smoothstep(.12,.4,p.y));
    return c; }`);
  S.floor(0xffffff, { pars: `vec3 plank(vec2 w){ float row=floor(w.y/.42); float off=h21(vec2(row,2.))*3.; float col=floor((w.x+off)/2.6); float n=h21(vec2(row,col));
      vec3 c=mix(${glc(0x6b5650)},${glc(0x7c6457)},n); float gy=abs(fract(w.y/.42)-.5)*2., gx=abs(fract((w.x+off)/2.6)-.5)*2.; float e=max(aastep(.93,gy),aastep(.985,gx)); return mix(c,${glc(0x3b3436)},e*.8); }`,
    body: `vec2 w=vW.xz; float edge=smoothstep(-3.1,-3.0,w.y)*(1.-smoothstep(3.0,3.1,w.y));
      float n=fbm(w*.35); vec3 sand=mix(${glc(0x6f7a68)},${glc(0x8a8a6c)},aastep(.5,n)); sand=mix(sand,${glc(0x4c6660)},contour(fbm(w*.5+4.),3.,.7)*.55);
      vec3 pl=plank(w); float grain=vn(vec2(w.x*1.1,w.y*26.)); pl*=.94+.1*aastep(.62,grain);
      float pool=0.; for(int i=0;i<5;i++){ vec2 q=(w-vec2(-10.+float(i)*5.,-1.6))/vec2(2.7,1.5); pool+=1.-aastep(1.,length(q)+.05*sin(uTime*1.3+float(i)*2.)); }
      pl*=1.+.16*min(pool,1.); vec3 c=mix(sand,pl,edge); float rim=aastep(2.96,abs(w.y))*(1.-aastep(3.14,abs(w.y))); diffuseColor.rgb=mix(c,${glc(0x2c2a2e)},rim);` });

  // Trawlers
  const b = new Batch();
  const boat = (x, z, ry, rz, L, cols, trim) => b.at(x, -0.4, z, () => {
    const H = L * 0.24; b.hull(L, L * 0.27, H, cols);
    b.at(-L * 0.18, H * 0.95, 0, () => {
      b.box(L * 0.26, L * 0.15, L * 0.17, trim, 0, L * 0.075, 0); b.box(L * 0.3, L * 0.02, L * 0.2, cols[1], 0, L * 0.16, 0); b.box(L * 0.16, L * 0.1, L * 0.13, trim, 0, L * 0.21, 0); b.box(L * 0.19, L * 0.016, L * 0.16, cols[1], 0, L * 0.265, 0);
      b.cyl(L * 0.026, L * 0.03, L * 0.16, cols[0], -L * 0.09, L * 0.3, 0); b.box(L * 0.06, L * 0.025, L * 0.06, cols[2], -L * 0.09, L * 0.35, 0);
    });
    b.rod([L * 0.12, H, 0], [L * 0.12, H + L * 0.48, 0], L * 0.009, 0x5a4a44); b.rod([L * 0.12, H + L * 0.12, 0], [L * 0.36, H + L * 0.4, 0], L * 0.006, 0x5a4a44);
    b.rod([L * 0.12, H + L * 0.14, 0], [-L * 0.1, H + L * 0.42, 0], L * 0.006, 0x5a4a44); b.cable([L * 0.12, H + L * 0.48, 0], [L * 0.52, H * 1.35, 0], 0.2, 0.025, 0x2c3a40); b.cable([L * 0.12, H + L * 0.48, 0], [-L * 0.46, H, 0], 0.3, 0.025, 0x2c3a40);
    for (let i = 0; i < 6; i++) b.torus(L * 0.018, L * 0.008, 0x2a2f38, -L * 0.34 + i * L * 0.11, H * 0.72, L * 0.135, { seg: 10 });
    for (let i = 0; i < 9; i++) b.box(R.r(0.5, 1.6), R.r(0.3, 0.9), 0.05, R.pick([0xb06040, 0x8a4a34, 0x5c8a86]), R.r(-L * 0.4, L * 0.2), R.r(H * 0.3, H * 0.75), L * 0.118, { g: 1, ink: false });
    for (let i = -2; i < 4; i++) b.rod([i * L * 0.1, 0, L * 0.22], [i * L * 0.1, H * 0.6, L * 0.1], 0.09, 0x6b4a38);
  }, { ry, rz });
  boat(-8.5, -13.5, 0.22, 0.05, 15, [0x9c3f30, 0xe8d3ac, 0x2f7c7a, 0x7a5a44], 0xe6cfa4);
  boat(10.5, -16, Math.PI - 0.3, -0.07, 17, [0x55464a, 0xf0c060, 0xb8503a, 0x7a5a44], 0xd9c39c);
  S.build(b, { ink: 0.035, inkColor: 0x15303a, kind: 'toon' });
  // Hazy fleet and seabed ridges
  const f = new Batch();
  f.poly([[-70, 0], [-60, 3], [-44, 5], [-30, 3.2], [-16, 4.4], [0, 2.6], [14, 4], [30, 6], [46, 4.2], [70, 5], [70, -2], [-70, -2]], 0x5e8f86, 0, 0, -58, { g: 1 });
  f.poly([[-60, 0], [-48, 2], [-38, 1.4], [-24, 2.6], [-10, 1.2], [8, 2], [26, 1], [40, 2.8], [60, 1.5], [60, -2], [-60, -2]], 0x3f7672, 0, 0, -44, { g: 1 });
  const sil = (x, z, s, c, rz, m = 1) => f.at(x, 0, z, () => { f.poly([[-5, 2], [-4.6, 0.2], [3.6, 0], [6, 2.7], [3, 2.1], [-1, 2], [-1.2, 4], [-3.8, 4], [-3.9, 2]], c, 0, 0, 0, { g: 1 }); f.quad(0.18, 6, c, 1.4, 4.6, 0, { g: 1 }); f.quad(0.12, 4.4, c, 2.4, 4.6, 0, { g: 1, r: [0, 0, -0.55] }); f.quad(0.5, 1.6, c, -2.8, 4.7, 0, { g: 1 }); }, { rz, s: [s * m, s, s] });
  sil(-24, -40, 1.7, 0x32686a, 0.1); sil(1.5, -48, 1.5, 0x4b8079, -0.06, -1); sil(27, -42, 2, 0x336b6b, -0.09, -1); sil(-42, -50, 1.5, 0x4b8079, -0.04);
  S.build(f, { kind: 'glow' });

  // Stalls
  const fg = new Batch(), st = new Batch(), gl = new Batch(), halos = [], tarp = new Batch(), ppl = new Batch();
  const COL = [[0xd9603f, 0xf0d7a2], [0x2f8a86, 0xf0d7a2], [0xe0a03c, 0xb8503a], [0x3b6f86, 0xe9c98f]];
  const stall = (x, z, w, k) => {
    const [A, B] = COL[k % 4];
    for (const sx of [-1, 1]) { st.rod([x + sx * w / 2, 0, z + 0.7], [x + sx * w / 2, 2.35, z + 0.7], 0.05, 0x6b4a38); st.rod([x + sx * w / 2, 0, z - 0.7], [x + sx * w / 2, 2.8, z - 0.7], 0.05, 0x6b4a38); }
    st.box(w, 0.12, 1.1, 0x9a6b4a, x, 0.92, z + 0.35); st.box(w - 0.1, 0.8, 0.9, 0x6d4d42, x, 0.45, z + 0.3); const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) { const sx = x - w / 2 + (i + 0.5) * (w / n); tarp.quad(w / n, 1.75, i % 2 ? A : B, sx, 2.56, z + 0.12, { r: [-1.25, 0, 0], g: 0.8 });
      tarp.poly([[-w / n / 2, 0.02], [w / n / 2, 0.02], [w / n / 2, -0.22], [0, -0.36], [-w / n / 2, -0.22]], i % 2 ? A : B, sx, 2.29, z + 0.95, { g: 0.85, sway: [0.1, 2.3] }); }
    for (let i = 0; i < 4; i++) { const cx = x - w / 2 + 0.4 + i * (w - 0.6) / 3.4; st.box(0.62, 0.2, 0.55, R.pick([0xb5805a, 0x4f8a88, 0xc9a060]), cx, 1.08, z + 0.45, { r: [0.25, 0, 0] });
      for (let j = 0; j < 4; j++) st.ball(0.1, R.pick([0xd8c8a8, 0xe08a5a, 0x7fa8a4]), cx + R.r(-0.2, 0.2), 1.2, z + 0.4 + R.r(-0.15, 0.2), { s: [1.5, 0.7, 0.8], d: 1, ink: false }); }
    for (let i = 0; i < 5; i++) { const cx = x - w / 2 + 0.35 + i * (w - 0.7) / 4; st.poly([[0, 0.24], [0.08, 0.05], [0.03, -0.2], [0.1, -0.34], [-0.1, -0.34], [-0.03, -0.2], [-0.08, 0.05]], R.pick([0xc78a5a, 0xa8b8a8, 0xb06a4a]), cx, 1.95, z + 0.62, { depth: 0.05, ink: false, sway: [0.12, 2.3] }); }
    gl.ball(0.13, 0xffdf9a, x, 2.05, z + 0.3, { d: 1, g: 1 }); halos.push([x, 2.05, z + 0.5, 1.2, 0xff9a48, 0.24, 2.1]);
  };
  stall(-9.6, -5.6, 3.6, 0); stall(-4.6, -6.6, 3.2, 1); stall(4.9, -6.4, 3.6, 2); stall(9.7, -5.5, 3.4, 3); stall(14.4, -6.6, 3.4, 0); stall(-14.4, -6.8, 3.4, 2);
  // Clutter: barrels, crates, rope, nets, ladder
  for (const [x, z] of [[-6.9, -4.6], [-7.4, -5.0], [7.2, -4.7], [2.2, -6.3], [-12, -4.6], [12.2, -4.8]]) { st.cyl(0.3, 0.3, 0.85, R.pick([0x3f7f80, 0xa8503a, 0xc08a4a]), x, 0.43, z, { seg: 12 }); st.torus(0.305, 0.025, 0x4a4442, x, 0.6, z, { r: [Math.PI / 2, 0, 0], seg: 12, ink: false }); st.torus(0.305, 0.025, 0x4a4442, x, 0.25, z, { r: [Math.PI / 2, 0, 0], seg: 12, ink: false }); }
  for (let i = 0; i < 14; i++) { const x = R.pick([-2, 1.4, 7.6, -7.8, 13, -12.8]) + R.r(-0.8, 0.8); st.box(0.62, 0.42, 0.5, R.pick([0x9a6b4a, 0xb08258, 0x5b7f7a]), x, 0.21 + (i % 3 === 2 ? 0.42 : 0), -5.1 - R.r(0, 1.3), { r: [0, R.r(-0.3, 0.3), 0] }); }
  // Foreground: low coils and floats that never cover the feet, tall posts well outside the fight
  for (const x of [-10.6, 10.4]) { st.cyl(0.24, 0.3, 0.7, 0x4b5358, x, 0.35, 3.6); st.cyl(0.36, 0.3, 0.14, 0x5b666a, x, 0.74, 3.6); st.torus(0.34, 0.07, 0xc9a266, x, 0.12, 3.6, { r: [Math.PI / 2, 0, 0] }); st.torus(0.33, 0.07, 0xb58c54, x, 0.26, 3.6, { r: [Math.PI / 2, 0, 0] }); }
  for (const [x, c] of [[-8.4, 0xd9603f], [-7.9, 0xe8c070], [7.6, 0x3f8a88], [3.4, 0xd9603f]]) fg.ball(0.17, c, x, 0.14, 3.35, { d: 2 });
  fg.torus(0.3, 0.06, 0xc9a266, -2.6, 0.07, 3.3, { r: [Math.PI / 2, 0, 0] }); fg.torus(0.24, 0.06, 0xb58c54, -2.6, 0.17, 3.3, { r: [Math.PI / 2, 0, 0] });
  // Lantern strings between poles
  const poles = [[-16, -4.2], [-8.1, -4], [-0.6, -7.8], [7.4, -4.1], [16, -4.3]];
  for (const [x, z] of poles) { st.cyl(0.07, 0.1, 5.2, 0x5b4238, x, 2.6, z, { seg: 7 }); st.box(1, 0.09, 0.09, 0x5b4238, x, 4.95, z); st.ball(0.13, 0xe0a03c, x, 5.28, z, { d: 1 }); }
  const lant = (pts) => pts.forEach((p, i) => { if (i % 2 === 0 || i === pts.length - 1) return; const c = R.pick([0xffb452, 0xff8a4a, 0xffd27a, 0xf2694a]);
    gl.ball(0.2, c, p[0], p[1] - 0.26, p[2], { s: [1, 1.15, 1], d: 1, g: 0.72, sway: [0.35, p[1]] }); st.cyl(0.09, 0.09, 0.06, 0x3a2f30, p[0], p[1] - 0.02, p[2], { seg: 8, sway: [0.35, p[1]], ink: false }); halos.push([p[0], p[1] - 0.26, p[2] + 0.1, 0.62, 0xff8a3c, 0.24, 1 + R()]); });
  for (let i = 0; i < 4; i++) { const [a, az] = poles[i], [c, cz] = poles[i + 1]; lant(st.cable([a, 4.9, az], [c, 4.9, cz], 0.85, 0.014, 0x2c2a30, 14)); }
  lant(st.cable([-8.1, 4.9, -4], [-9, 8.5, -13], 1.2, 0.014, 0x2c2a30, 14)); lant(st.cable([7.4, 4.9, -4.1], [9, 9, -15], 1.2, 0.014, 0x2c2a30, 14));
  // Shoppers: simple shapes in teal shadow, bobbing
  for (const [x, z, h] of [[-10.4, -7.1, 1.7], [-9, -7.2, 1.5], [-4.9, -8, 1.65], [-3, -8.3, 1.4], [-1.6, -8.6, 1.75], [1.2, -8.4, 1.6], [2.3, -9, 1.75], [4.4, -7.9, 1.7], [5.8, -8, 1.45], [9.3, -7.1, 1.7], [10.6, -7.2, 1.55], [13.6, -8, 1.7]]) {
    const c = R.pick([0x2c5a60, 0x3a6466, 0x5a5a58, 0x74584c]); ppl.cyl(0.13, 0.3, h * 0.72, c, x, h * 0.36, z, { seg: 8, sway: [0.05, 0] }); ppl.ball(0.15, R.pick([0x6a4a3c, 0x8a6250, 0x54403a]), x, h * 0.86, z, { d: 1, sway: [0.05, 0] }); if (R() > 0.5) ppl.cyl(0.03, 0.27, 0.14, R.pick([0xc98f4a, 0x8a4a3a]), x, h * 0.98, z, { seg: 10, sway: [0.05, 0] }); }
  S.build(fg, { ink: 0.016, inkColor: 0x172a33, front: true }); S.build(st, { ink: 0.016, inkColor: 0x172a33, sway: 1.3, receive: true }); S.build(tarp, { side: THREE.DoubleSide, sway: 1.7 }); S.build(ppl, { sway: 2.2, ink: 0.014, inkColor: 0x172a33 });
  // Lit cabin windows
  for (const [x, y, z] of [[-13.2, 5.1, -11], [-11.8, 5.0, -11.3], [-10.6, 5, -11.6], [12.5, 5.6, -13.2], [14.3, 5.6, -13.7]]) gl.quad(0.75, 0.6, 0xffc46a, x, y, z, { g: 1 });
  S.build(gl, { kind: 'flat', sway: 1.3 });
  // Kites high over the market
  const k = new Batch();
  for (let i = 0; i < 9; i++) { const x = -15 + i * 3.9 + R.r(-1, 1), y = 6.8 + R.r(0, 5.5), z = -11 - R() * 12, s = R.r(0.55, 1), c = R.pick([0xe8603f, 0xf0c060, 0xf4ead2, 0x2f8a86]), o = { sway: [0.16, y - 9], g: 0.9 };
    k.poly(kitePts(s), c, x, y, z, o); k.poly([[0, s], [s * 0.72, s * 0.12], [0, s * 0.12]], 0xfff0d0, x, y, z + 0.02, o); for (let j = 1; j < 6; j++) k.poly([[-0.17, 0.09], [0.17, -0.09], [0.17, 0.09], [-0.17, -0.09]], c, x + Math.sin(j) * 0.2, y - s * 1.15 - j * 0.34, z, o); k.cable([x, y, z], [x * 0.7, 2, z + 3], 0.5, 0.008, 0x2c4a50, 6, o); }
  S.build(k, { kind: 'flat', side: THREE.DoubleSide, sway: 0.9 });
  const eel = S.sign('EEL', { bg: '#b8452f', fg: '#ffe2a8', border: '#ffe2a8' }), post = S.sign('PARCELS', { bg: '#1f6a68', fg: '#f4ead2', size: 46 });
  S.card(eel, 1.7, 0.64, -4.6, 3.15, -6.4, { fog: true, color: 0xd8c8b8 }); S.card(post, 1.8, 0.66, 4.9, 3.15, -6.2, { color: 0xc8c0b0 });
  S.halos(halos);
  S.motes({ n: 90, box: [30, 7, 12], center: [0, 3.5, -5], vel: [0.35, 0.12, 0], size: 0.028, color: 0xffd08a, alpha: 0.55, wobble: 0.3, additive: true });
  // Gulls
  const g = new Batch(); for (let i = 0; i < 6; i++) { const x = R.r(-9, 9), y = 9 + R.r(0, 4), o = { sway: [0.5, y - 0.02] }; g.poly([[-0.7, 0.24], [-0.3, 0.32], [0, 0], [0.3, 0.32], [0.7, 0.24], [0.3, 0.16], [0, -0.12], [-0.3, 0.16]], 0xf4ead2, x, y, -26 - i, o); }
  const gm = S.build(g, { kind: 'flat', sway: 3 }); S.onTick((dt, t) => { gm.position.x = ((t * 0.9) % 60) - 30; gm.position.y = Math.sin(t * 0.4) * 0.6; });
}
