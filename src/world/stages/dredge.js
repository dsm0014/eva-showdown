// THE CUT: terraced mud quarry at noon, ochre on ochre, with a bucket-wheel excavator that never quite stops.
import * as THREE from 'three';
import { Batch, glc, rng } from '../kit.js';

export default function dredge(S) {
  const R = rng(37), HAZE = 0xe6bf7a;
  S.fog(HAZE, 0, 58);
  S.lights({ sun: 0xfff6e4, sunI: 2.7, sunPos: [-3.5, 10, 5], sky: 0xf6ead0, ground: 0x8a5a34, hemiI: 1.5, rim: 0xfff0c0, rimI: 1.7, rimPos: [4, 6, -8] });
  S.sky(`vec3 sky(vec2 p, vec3 d){ float w=fbm(p*vec2(1.3,7.)+vec2(uTime*.012,0.)); float h=p.y+(w-.5)*.12;
    vec3 c=${glc(0xecc47e)}; c=mix(c,${glc(0xf2d294)},aastep(.12,h)); c=mix(c,${glc(0xf4deac)},aastep(.22,h)); c=mix(c,${glc(0xe9dcb4)},aastep(.36,h)); c=mix(c,${glc(0xcfd3b4)},aastep(.52,h)); c=mix(c,${glc(0xa9c4b4)},aastep(.72,h));
    float r=length(p-vec2(-.22,.27)); c=mix(c,${glc(0xfff3cf)},.45*(1.-aastep(.115,r))); c=mix(c,${glc(0xfffbe8)},1.-aastep(.07,r)); c=mix(c,${glc(0xc98a4a)},contour(w+p.y*.6,8.,.3)*.1); return c; }`);
  S.floor(0xffffff, { body: `vec2 w=vW.xz; float n=fbm(w*vec2(.28,.5)); vec3 c=mix(${glc(0x8a6a4a)},${glc(0x9c7a56)},aastep(.46,n)); c=mix(c,${glc(0x775a40)},aastep(.62,n));
      float tr=0.; for(int i=0;i<3;i++){ float y=w.y+(float(i)*2.3-2.1)+sin(w.x*.12+float(i))*.35; float b=1.-aastep(.19,abs(abs(y)-.62)); float lug=aastep(.32,abs(fract(w.x*3.1+sign(y)*abs(y)*1.4)-.5)); tr=max(tr,b*(.45+.55*lug)); }
      c=mix(c,${glc(0x7b5434)},tr*.55); float pud=aastep(.66,fbm(w*vec2(.22,.6)+11.))*step(-9.,w.y); c=mix(c,${glc(0xa98f6c)},pud); c=mix(c,${glc(0xc9b48c)},pud*aastep(.6,vn(w*vec2(.8,7.)+vec2(uTime*.12,0.)))*.8);
      c=mix(c,${glc(0x6f4a2e)},contour(fbm(w*.4+2.),4.,.6)*.3); diffuseColor.rgb=c;` });

  // Terraces: wavy steps climbing out of the pit
  const t = new Batch(), cols = [0xa06f3e, 0xb07d48, 0xbd8a52, 0xc8975c, 0xd2a468, 0xdab074];
  for (let i = 0; i < 6; i++) { const z = -17 - i * 8, y = 0.4 + i * 2.1, W = 60 + i * 14, top = [], n = 34;
    for (let j = 0; j <= n; j++) { const x = -W + (j / n) * 2 * W, u = Math.abs(x) / W; top.push([x, y + Math.sin(j * 1.7 + i * 2) * 0.3 + u * u * (7 + i * 2.5) + (Math.abs(x) > 14 + i * 3 ? 1.4 : 0)]); }
    t.poly([...top, [W, -3], [-W, -3]], cols[i], 0, 0, z, { g: 0.55, depth: 6 }); t.poly([...top.map(([x, q]) => [x, q + 0.02]), ...top.slice().reverse().map(([x, q]) => [x, q - 0.34])], 0xe3bd80, 0, 0, z + 6.03, { g: 1 });
    for (let j = 0; j < 34; j++) { const x = R.r(-W * 0.55, W * 0.55); t.poly([[-R.r(0.1, 0.4), 0], [R.r(0.1, 0.4), 0], [R.r(-0.2, 0.2), -R.r(0.6, 1.5)]], 0x8d6036, x, y + (Math.abs(x) / W) ** 2 * (7 + i * 2.5) - 0.3, z + 6.05, { g: 1 }); } }
  S.build(t, {});

  // Bucket-wheel excavator
  const e = new Batch(), Y = 0xd99a2e, D = 0x6a5a4e, C = 0xf0dfb8; const EX = -9, EZ = -19;
  e.at(EX, 0.6, EZ, () => {
    for (const z of [-1.6, 1.6]) { e.box(7, 0.9, 1.3, D, 0, 0.55, z); for (let i = 0; i < 6; i++) e.cyl(0.42, 0.42, 1.4, 0x857466, -2.9 + i * 1.16, 0.5, z, { r: [Math.PI / 2, 0, 0], seg: 10, ink: false }); }
    e.cyl(1.7, 2, 0.8, D, 0, 1.4, 0, { seg: 16 }); e.box(5.4, 2, 3, Y, -0.6, 2.8, 0); e.box(2.2, 1.6, 2.6, C, -2.6, 4.5, 0); e.box(1.7, 1.4, 1.5, C, 2.3, 3.6, 1.2); e.box(1.5, 0.75, 0.1, 0x3f6a6a, 2.35, 3.75, 1.98, { ink: false });
    for (let i = 0; i < 5; i++) e.box(0.5, 0.12, 3.05, 0xb87c22, -2.7 + i, 2.6, 0, { ink: false }); e.box(4.6, 0.5, 0.08, 0x3a322e, -0.7, 2.1, 1.53, { ink: false });
    const boom = (a, b, w0, w1, n) => { for (const s of [-1, 1]) { e.rod([a[0], a[1] + w0, s * 0.7], [b[0], b[1] + w1, s * 0.5], 0.13, Y); e.rod([a[0], a[1] - w0, s * 0.7], [b[0], b[1] - w1, s * 0.5], 0.13, Y); let p = 1; for (let i = 0; i < n; i++) { const L = (k, m) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + m * (w0 + (w1 - w0) * k), s * (0.7 - 0.2 * k)]; e.rod(L(i / n, p), L((i + 1) / n, -p), 0.075, Y, { ink: false }); p = -p; } } };
    boom([1.8, 4], [13, 6.4], 0.8, 0.45, 9); boom([-3, 5], [-11, 6.8], 0.6, 0.4, 6); e.box(2.6, 1.8, 2, D, -11.4, 6.1, 0);
    e.rod([-0.5, 3.8, 0.8], [0.6, 11.5, 0], 0.16, Y); e.rod([-0.5, 3.8, -0.8], [0.6, 11.5, 0], 0.16, Y); e.rod([2, 3.8, 0], [0.6, 11.5, 0], 0.12, Y); e.cable([0.6, 11.5, 0], [12.4, 6.9, 0], 0.15, 0.045, D, 8); e.cable([0.6, 11.5, 0], [-10.8, 7.2, 0], 0.15, 0.045, D, 8); e.cable([0.6, 10.6, 0], [7.4, 6.1, 0], 0.1, 0.04, D, 6);
    e.rod([-4, 3, 1.4], [-10, 1, 3], 0.18, C); for (let i = 0; i < 4; i++) e.cyl(0.03, 0.03, 0.7, D, -3.4 + i * 0.6, 5.6, 1.2, { seg: 4, ink: false });
  });
  const EO = { ink: 0.05, inkColor: 0x5c4030 }; S.build(e, EO);
  const wheel = new THREE.Group(); wheel.position.set(EX + 13.4, 7, EZ + 0.4); S.root.add(wheel);
  const w = new Batch(); w.torus(3.1, 0.24, Y, 0, 0, 0, { seg: 40, ts: 6 }); w.torus(1.6, 0.14, Y, 0, 0, 0, { seg: 28 }); w.cyl(0.65, 0.65, 1.3, D, 0, 0, 0, { r: [Math.PI / 2, 0, 0], seg: 14 }); w.cyl(0.28, 0.28, 1.5, C, 0, 0, 0, { r: [Math.PI / 2, 0, 0], seg: 10 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); w.rod([c * 0.6, s * 0.6, 0], [c * 3.1, s * 3.1, 0], 0.09, Y); w.at(c * 3.45, s * 3.45, 0, () => { w.poly([[-0.62, -0.32], [0.45, -0.42], [0.62, 0.34], [0.2, 0.5], [-0.5, 0.32]], 0x8a5a36, 0, 0, -0.55, { depth: 1.1 }); for (let j = 0; j < 3; j++) w.poly([[0, 0], [0.28, 0.06], [0, 0.2]], C, 0.56, -0.28 + j * 0.24, 0.1, { depth: 0.12, ink: false }); }, { rz: a + Math.PI / 2 }); }
  S.build(w, { ...EO, parent: wheel });
  S.motes({ n: 90, box: [3.4, 7, 2.4], center: [EX + 14.6, 3.4, EZ + 0.6], vel: [0.2, -3.6, 0], size: 0.13, color: 0x9a6b40, alpha: 0.85 });

  // Water truck on the haul road
  const tr = new THREE.Group(); S.root.add(tr); const k = new Batch();
  k.box(6.2, 0.35, 1.9, D, 0, 1, 0); k.cyl(1.05, 1.05, 3.9, 0x4f8f8a, -1.05, 2.15, 0, { r: [0, 0, Math.PI / 2], seg: 16 }); for (const x of [-2.6, -1, 0.5]) k.torus(1.07, 0.05, 0xe9d9b0, x, 2.15, 0, { r: [0, Math.PI / 2, 0], seg: 18, ink: false });
  k.box(1.6, 1.9, 1.9, 0xd2603f, 2.2, 2.05, 0); k.box(1.62, 0.75, 1.7, 0x35565a, 2.28, 2.45, 0, { ink: false }); k.box(0.5, 0.8, 1.8, 0xd2603f, 3.2, 1.5, 0); for (const x of [-2.3, -1.1, 2.4]) for (const z of [-0.85, 0.85]) { k.cyl(0.62, 0.62, 0.42, 0x3d342f, x, 0.62, z, { r: [Math.PI / 2, 0, 0], seg: 14 }); k.cyl(0.26, 0.26, 0.46, 0xd8c39a, x, 0.62, z, { r: [Math.PI / 2, 0, 0], seg: 8, ink: false }); }
  S.build(k, { ink: 0.03, inkColor: 0x4f382c, parent: tr }); const spray = S.motes({ n: 60, box: [2.2, 1.6, 2.4], center: [0, 0.9, 0], vel: [-1.6, -1.8, 0], size: 0.05, color: 0xf6efd8, alpha: 0.8 });
  const sprayC = spray.material.uniforms.uCen.value; S.onTick((dt, time) => { const x = ((time * 1.5 + 12) % 64) - 30; tr.position.set(x, 0.02 + Math.sin(time * 9) * 0.02, -11.2); sprayC.set(x - 4.1, 0.9, -11); wheel.rotation.z = -time * 0.24; });

  // Near dressing: floodlights, foreman's hut, six clean mugs, pipes, berms
  const n = new Batch(), gl = new Batch(), halos = [];
  for (const [x, z, s] of [[-11.6, -5.8, 1], [11.8, -6, -1], [2.6, -9.2, 1]]) { n.box(1.5, 0.5, 0.9, 0xc98a34, x, 0.45, z); n.rod([x, 0.6, z], [x, 6.1, z], 0.075, 0x7a6a5a); n.box(1.7, 0.09, 0.1, 0x7a6a5a, x, 6.1, z); for (const dx of [-0.6, 0, 0.6]) { n.box(0.46, 0.4, 0.26, 0x5b4d44, x + dx, 6.38, z, { r: [0.35, 0, 0] }); gl.quad(0.36, 0.3, 0xfff6d2, x + dx, 6.35, z + 0.16, { g: 1, r: [0.35, 0, 0] }); } halos.push([x, 6.35, z + 0.3, 1.5, 0xffedb0, 0.32, 0]); for (const dx of [-0.6, 0.6]) n.cyl(0.24, 0.24, 0.16, 0x3d342f, x + dx, 0.24, z + 0.5, { r: [Math.PI / 2, 0, 0], seg: 10 }); }
  n.at(7.4, 0, -6.6, () => { n.box(3.6, 2.2, 1.9, 0x5f918a, 0, 1.4, 0); n.box(3.8, 0.14, 2.1, 0xe9d9b0, 0, 2.56, 0); n.box(0.8, 1.7, 0.08, 0x3f6a6a, 1.1, 1.15, 0.97); n.box(1.5, 0.8, 0.08, 0x3f5a58, -0.7, 1.6, 0.97, { ink: false }); n.box(1.7, 0.07, 0.2, 0xe9d9b0, -0.7, 1.16, 1.02); for (const x of [-1.5, 1.5]) n.box(0.3, 0.32, 1.7, 0x6a5a4e, x, 0.15, 0); for (let i = 0; i < 7; i++) n.box(0.04, 2, 0.03, 0x4f7f79, -1.7 + i * 0.12 + (i > 3 ? 2.7 : 0), 1.4, 0.97, { ink: false }); });
  n.at(3.9, 0, -5.2, () => { n.box(2.1, 0.08, 0.7, 0xc9a06a, 0, 0.86, 0); for (const x of [-0.85, 0.85]) { n.rod([x, 0, 0.28], [x, 0.86, -0.2], 0.04, 0x8a6a48); n.rod([x, 0, -0.28], [x, 0.86, 0.2], 0.04, 0x8a6a48); } for (let i = 0; i < 6; i++) { n.cyl(0.085, 0.075, 0.17, [0xf4ead2, 0xd9603f, 0x4f8f8a, 0xf4ead2, 0xe0a63c, 0xf4ead2][i], -0.72 + i * 0.25, 0.99, 0.1, { seg: 10, g: 1 }); n.torus(0.05, 0.014, 0xe9dcc0, -0.62 + i * 0.25, 0.99, 0.1, { seg: 8, ink: false }); } n.cyl(0.15, 0.19, 0.3, 0x7b8a88, 0.85, 1.05, -0.1, { seg: 12 }); });
  n.at(-6, 0, -5.6, () => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { n.cyl(0.34, 0.34, 3.6, [0xa8623c, 0xb57046, 0x8f5534][(i + r) % 3], -0.2, 0.36 + r * 0.6, -1 + i * 0.7 + r * 0.35, { r: [0, 0, Math.PI / 2], seg: 14 }); n.cyl(0.25, 0.25, 0.04, 0x4a3226, 1.61, 0.36 + r * 0.6, -1 + i * 0.7 + r * 0.35, { r: [0, 0, Math.PI / 2], seg: 12, ink: false }); } });
  for (const [x, z] of [[-3.3, -4.6], [1.4, -4.8], [-9, -4.2], [10, -4.4]]) { n.cyl(0.03, 0.16, 0.52, 0xe5673c, x, 0.3, z, { seg: 10 }); n.cyl(0.085, 0.12, 0.12, 0xf4ead2, x, 0.32, z, { seg: 10, g: 1, ink: false }); n.box(0.42, 0.05, 0.42, 0xc9502f, x, 0.03, z); }
  for (let i = 0; i < 24; i++) { const x = R.r(-22, 22); n.add(new THREE.DodecahedronGeometry(R.r(0.25, 0.8), 0), R.pick([0x9a6b40, 0xa8794a, 0x87593a]), { p: [x, 0, -7.4 - R.r(0, 3)], s: [1.7, 0.75, 1], r: [0, R() * 3, 0], flat: true }); }
  // Hazard barrier boards, low and to the front corners
  for (const x of [-11.4, 11.4]) { n.box(2.6, 0.32, 0.1, 0xf0dfb8, x, 0.62, 3.9); for (let i = 0; i < 5; i++) n.poly([[0, 0], [0.24, 0], [0.42, 0.32], [0.18, 0.32]], 0xd9502f, x - 1.25 + i * 0.5, 0.46, 3.96, { g: 1 }); for (const s of [-1, 1]) n.rod([x + s, 0, 3.9], [x + s, 0.8, 3.9], 0.05, 0x6a5a4e); }
  const fg = new Batch(); for (let i = 0; i < 9; i++) fg.add(new THREE.DodecahedronGeometry(R.r(0.1, 0.2), 0), 0x87593a, { p: [R.r(-9, 9), 0.03, R.r(3.3, 4.2)], s: [1.5, 0.7, 1], flat: true });
  S.build(fg, { ink: 0.018, inkColor: 0x4a3226, front: true }); S.build(n, { ink: 0.018, inkColor: 0x4a3226, receive: true }); S.build(gl, { kind: 'glow' }); S.halos(halos);
  const tea = S.sign('TEA', { bg: '#f4ead2', fg: '#c9502f', border: '#c9502f', w: 200 }); S.card(tea, 0.95, 0.45, 6.7, 2.95, -5.6, { color: 0xe8dcc8 });
  const days = S.canvas(512, 256, (g, W, H) => { g.fillStyle = '#e9d9b0'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9502f'; g.fillRect(0, 0, W, 62); g.fillStyle = '#f4ead2'; g.font = '900 38px sans-serif'; g.textAlign = 'center'; g.fillText('MIND THE SLOPE', W / 2, 45); g.fillStyle = '#4a3226'; g.font = '900 110px sans-serif'; g.fillText('6', 90, 200); g.font = '700 38px sans-serif'; g.textAlign = 'left'; g.fillText('still down there.', 160, 160); g.fillText('dig gently.', 160, 208); });
  const bd = new Batch(); bd.rod([-10.0, 0, -7], [-10.0, 2.2, -7], 0.06, 0x8a6a48); bd.rod([-8.4, 0, -7], [-8.4, 2.2, -7], 0.06, 0x8a6a48); S.build(bd, {}); S.card(days, 2.2, 1.1, -9.2, 2.35, -6.92, { color: 0xe0d0b8 });
  S.motes({ n: 130, box: [34, 8, 18], center: [0, 3.6, -5], vel: [0.7, 0.05, 0], size: 0.045, color: 0xfff0c8, alpha: 0.4, wobble: 0.4 });
  S.motes({ n: 26, box: [44, 4, 12], center: [0, 1.4, -13], vel: [0.9, 0.05, 0], size: 1.3, color: 0xf0d090, alpha: 0.1, wobble: 0.5 });
}
