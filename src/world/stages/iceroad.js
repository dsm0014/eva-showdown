// TRENCH ROAD: frozen trench under aurora. A haulage truck idles; ships hang inside the ice.
import * as THREE from 'three';
import { Batch, glc, rng } from '../kit.js';

const AUR = `float cur(vec2 p,float k,float s){ float y=.115+k*.09+.09*sin(p.x*2.1+uTime*.11*s+k*2.)+.05*sin(p.x*5.3-uTime*.17*s+k); float d=p.y-y; float ray=.55+.45*vn(vec2(p.x*22.+uTime*.35*s,k*9.)); ray=mix(ray,floor(ray*4.)/4.,.6); return smoothstep(-.015,.0,d)*exp(-max(d,0.)*(5.5+3.*ray))*ray; }
vec3 aurora(vec2 p){ return ${glc(0x3dffb8)}*cur(p,0.,1.)*.75+${glc(0x48c8ff)}*cur(p+vec2(.7,0.),1.,-.8)*.55+${glc(0xe86ad0)}*cur(p+vec2(1.9,0.),2.1,.7)*.4; }`;

export default function iceroad(S) {
  const R = rng(41);
  S.fog(0x2f6488, 1, 58);
  S.lights({ sun: 0xfff6f0, sunI: 2.3, sunPos: [-5, 9, 6], sky: 0xd4dfea, ground: 0x4a5a80, hemiI: 1.6, rim: 0x6affc8, rimI: 1.8, rimPos: [4, 5, -8] });
  S.sky(`${AUR} vec3 sky(vec2 p, vec3 d){ vec3 c=${glc(0x2f6488)}; float h=p.y; c=mix(c,${glc(0x24507a)},aastep(.05,h)); c=mix(c,${glc(0x1a3c66)},aastep(.13,h)); c=mix(c,${glc(0x142c54)},aastep(.26,h)); c=mix(c,${glc(0x0f2144)},aastep(.45,h)); c=mix(c,${glc(0x0b1836)},aastep(.7,h));
    vec2 g=p*46.; vec2 id=floor(g); float s=h21(id); float r=length(fract(g)-.5-.3*(vec2(h21(id+3.),h21(id+9.))-.5)); c+=step(.93,s)*(1.-aastep(.05+.06*fract(s*77.),r))*(.6+.4*sin(uTime*2.+s*99.))*smoothstep(.08,.2,p.y)*.8;
    c+=aurora(p); return c; }`);
  S.floor(0xffffff, { pars: `${AUR} float crack(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 o=vec2(h21(i+g),h21(i+g+17.)); float d=length(g+o-f); if(d<a){ b=a; a=d; } else if(d<b) b=d; } return b-a; }`,
    body: `vec2 w=vW.xz; float n=fbm(w*vec2(.25,.5)); vec3 c=mix(${glc(0x3a6c8e)},${glc(0x457a9a)},aastep(.5,n)); c=mix(c,${glc(0x2f5c80)},aastep(.65,n));
      float k=crack(w*vec2(.42,.6)+fbm(w)*.35); c=mix(c,${glc(0x8fc4d8)},(1.-smoothstep(.012,.03,k))*.65); c=mix(c,${glc(0x2c5f86)},(1.-smoothstep(.03,.11,k))*.3);
      float sn=aastep(.55,fbm(w*vec2(.35,.95)+20.)+smoothstep(2.4,4.2,abs(w.y+.2))*.28-smoothstep(1.2,0.,abs(w.y-.4))*.1); c=mix(c,${glc(0x86a9c0)},sn); 
      for(int i=0;i<2;i++){ float y=abs(abs(w.y+4.6)-1.0-float(i)*.0); c=mix(c,${glc(0x5f93b2)},(1.-aastep(.22,y))*(.5+.5*aastep(.3,abs(fract(w.x*2.6)-.5)))*.7); }
      vec3 V=normalize(vW-cameraPosition); vec2 q=vec2(V.x,-V.y)/max(.15,-V.z); emi_=aurora(q*vec2(1.,1.5)+vec2(0.,.12)+(vn(w*2.)-.5)*.06)*(1.-sn)*.3; diffuseColor.rgb=c*vec3(.72,.76,.82);` });

  // Trench walls: clustered faceted spires, darker and bluer toward the front, melting into haze
  const w = new Batch(), spire = (x, z, h, r, c, lean = 0) => { const g = new THREE.CylinderGeometry(r * R.r(0.05, 0.28), r, h, 5 + Math.floor(R() * 2), 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) / h; if (Math.abs(y) < 0.1) { P.setX(i, P.getX(i) * 1.12); } } w.add(g, c, { p: [x, h / 2 - 0.5, z], r: [0, R() * 3, lean], flat: true, g: 0.62 }); };
  const tones = [0x4d8fb4, 0x62a5c4, 0x7ab9d2, 0x3f7ea6];
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const k = i / 26, z = -9 - k * 46, x = s * (13 - k * 3 + R.r(0, 12)); spire(x, z, R.r(5, 9) + k * 9 + Math.abs(x) * 0.2, R.r(1.3, 2.8), R.pick(tones), -s * R.r(0, 0.13)); }
  for (let i = 0; i < 16; i++) { const x = -26 + i * 3.5; spire(x, -58 - R.r(0, 6), R.r(3, 6) + Math.abs(x) * 0.4, 3, 0x7ab9d2); }
  for (const [x, z, h, r] of [[9.8, -7.4, 3.2, 0.8], [11.2, -6.6, 4.6, 1], [12.8, -7.6, 6.4, 1.4], [-11.6, -6.4, 3.4, 0.9], [-13, -7.4, 6, 1.4], [8.6, -7.8, 1.8, 0.6], [15, -8, 8, 1.8], [-15.5, -8, 8, 1.8], [2.4, -10.5, 1.5, 0.7], [3.4, -11, 2.4, 0.8], [1.3, -11.4, 1, 0.6]]) spire(x, z, h, r, R.pick(tones));
  S.build(w, { ink: 0.035, inkColor: 0x1b4468 });

  // Ships in ice: dark hulls with a translucent faceted block in front and behind
  const b = new Batch(), fr = new Batch();
  b.at(6.4, 1.6, -19, () => b.hull(15, 4, 4, [0x5a3a4c, 0x9a8a88, 0x24476a, 0x39506a]), { ry: 0.25, rz: 0.36 }); b.at(6.4, 1.6, -19, () => { b.box(3.4, 1.8, 2.4, 0x6f8ea0, -3.2, 4.8, 0); b.box(2, 1.2, 1.8, 0x6f8ea0, -3.4, 6.2, 0); b.rod([1.5, 4, 0], [1.5, 9.5, 0], 0.09, 0x39506a); }, { ry: 0.25, rz: 0.36 });
  b.at(-13, 4.4, -26, () => { b.hull(17, 4.4, 4.6, [0x4a3a54, 0x8a93a0, 0x2f5a6e, 0x39506a]); b.box(3.4, 2, 2.4, 0x6f8ea0, -4, 5.4, 0); b.rod([2, 4, 0], [2, 10, 0], 0.1, 0x39506a); }, { ry: Math.PI + 0.3, rz: -0.62 });
  S.build(b, { ink: 0.05, inkColor: 0x16365a });
  const ice = (x, y, z, sx, sy, sz, sd) => { const r = rng(sd), g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position; const m = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map((v) => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, r.r(0.82, 1.18)); const f = m.get(k); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); } fr.add(g, 0x9fe0f0, { p: [x, y, z], s: [sx, sy, sz], flat: true, g: 0.55 }); };
  ice(6.4, 3.2, -18.4, 10, 6.6, 3.6, 3); ice(-13.4, 5, -25, 10, 8.4, 4, 8);
  const im = S.build(fr, { mat: { transparent: true, opacity: 0.5, depthWrite: false } }); im.renderOrder = 1;

  // The truck
  const t = new Batch(), gl = new Batch(), RED = 0xb5483c, CR = 0xe6dcc4, DK = 0x26344a; const TX = -6.6, TZ = -7.6;
  t.at(TX, 0, TZ, () => {
    t.box(9.4, 0.3, 2.1, DK, -1, 1, 0); t.box(6.6, 2.7, 2.4, 0x5b8ea6, -2.6, 2.75, 0); for (let i = 0; i < 12; i++) t.box(0.08, 2.5, 0.05, 0x4c7c95, -5.6 + i * 0.55, 2.75, 1.22, { ink: false }); t.box(6.7, 0.12, 2.5, CR, -2.6, 4.12, 0); t.box(6.65, 0.42, 0.04, CR, -2.6, 2.1, 1.23, { ink: false });
    t.poly([[0, 0], [2.9, 0], [2.9, 1.25], [1.9, 1.45], [1.55, 2.75], [0, 2.75]], RED, 1.2, 1.0, -1.05, { depth: 2.1 }); t.poly([[0.25, 1.5], [1.6, 1.5], [1.35, 2.5], [0.25, 2.5]], 0x2b4a66, 1.2, 1, 1.07, { g: 1 }); t.poly([[0.35, 1.6], [0.7, 1.6], [0.5, 2.4], [0.35, 2.4]], 0x7fb4c8, 1.2, 1, 1.08, { g: 1 }); t.box(2.92, 0.16, 0.05, CR, 2.65, 1.75, 1.06, { ink: false }); t.box(0.2, 1.05, 1.9, 0xc9d3d6, 4.15, 1.6, 0); for (let i = 0; i < 5; i++) t.box(0.05, 0.1, 1.7, DK, 4.27, 1.25 + i * 0.18, 0, { ink: false }); t.box(0.35, 0.4, 2.3, 0xc9d3d6, 4.3, 0.75, 0);
    t.cyl(0.09, 0.09, 3.1, 0xc9d3d6, 1, 2.9, 1.0, { seg: 8 }); t.box(1.7, 0.2, 1.8, RED, 2, 3.9, 0); for (let i = 0; i < 5; i++) gl.box(0.14, 0.1, 0.08, 0xffb04a, TX + 1.4 + i * 0.3, 4.06, TZ + 0.9, { g: 1 }); t.cyl(0.42, 0.42, 1.3, 0xc9d3d6, 0.2, 0.85, 0.85, { r: [0, 0, Math.PI / 2], seg: 12 });
    for (const x of [-5.2, -4, -0.3, 3.2]) for (const z of [-0.95, 0.95]) { t.cyl(0.56, 0.56, 0.4, 0x1f2838, x, 0.56, z, { r: [Math.PI / 2, 0, 0], seg: 16 }); t.cyl(0.28, 0.28, 0.44, 0x9fb4bf, x, 0.56, z, { r: [Math.PI / 2, 0, 0], seg: 10, ink: false }); for (let j = 0; j < 8; j++) t.box(0.07, 0.14, 0.44, 0x9fb4bf, x + Math.cos(j * 0.785) * 0.56, 0.56 + Math.sin(j * 0.785) * 0.56, z, { r: [0, 0, j * 0.785 - 1.57], ink: false }); }
    for (let i = 0; i < 16; i++) t.poly([[-0.07, 0], [0.07, 0], [0, -R.r(0.2, 0.6)]], 0xbfe6f0, -5.7 + i * 0.42, 1.42, 1.26, { g: 1 }); t.poly([[-3.4, 0], [3.4, 0], [3.2, 0.24], [1, 0.34], [-1.4, 0.26], [-3.2, 0.3]], 0xdceaf0, -2.6, 4.16, -1.1, { depth: 2.2, ink: false }); 
    gl.ball(0.21, 0xfff3c4, TX + 4.32, 1.35, TZ + 0.75, { d: 2, g: 1 }); gl.ball(0.21, 0xfff3c4, TX + 4.32, 1.35, TZ - 0.6, { d: 2, g: 1 });
  });
  // Route markers, chains, crate sledge, low foreground snow
  for (let i = 0; i < 10; i++) { const x = -17 + i * 3.8, z = -4.5 - (i % 3) * 0.2; t.cyl(0.035, 0.035, 1.3, i % 2 ? 0xd9603f : 0xe8b84a, x, 0.65, z, { seg: 6 }); gl.box(0.1, 0.1, 0.05, 0xffb04a, x, 1.22, z + 0.05, { g: 1 }); }
  t.at(5.8, 0, -5.8, () => { t.box(2.4, 0.12, 1, 0x8a6a4c, 0, 0.32, 0); for (const z of [-0.4, 0.4]) t.box(2.8, 0.1, 0.08, 0xc9d3d6, 0.1, 0.08, z); t.box(1, 0.8, 0.8, 0xb5834f, -0.5, 0.78, 0); t.box(0.8, 0.55, 0.7, 0x5b8ea6, 0.55, 0.65, 0); t.cyl(0.18, 0.18, 0.6, RED, 0.6, 1.2, 0, { seg: 10 }); t.poly([[-0.55, 0], [0.55, 0], [0.4, 0.16], [-0.4, 0.2]], 0xdceaf0, -0.5, 1.17, -0.42, { depth: 0.84, ink: false }); });
  const sb = new Batch(), drift = (x, z, r, y) => sb.ball(r, 0xc4dbe6, x, 0, z, { s: [2.4, y, 1], d: 3, g: 0.75 });
  for (let i = 0; i < 16; i++) drift(-22 + i * 3 + R.r(-1, 1), -9.6 - R.r(0, 3), R.r(0.7, 1.5), 0.42); S.build(sb); for (const [x, z, r] of [[-10.5, 3.9, 0.7], [-12.6, 3.4, 1.1], [10.8, 3.8, 0.8], [13, 3.6, 1.1], [-3.8, 4, 0.3], [4.4, 4.1, 0.34], [0.8, 4.4, 0.24]]) drift(x, z, r, 0.42); S.build(sb, { front: true });
  S.build(t, { ink: 0.022, inkColor: 0x122a48 }); S.build(gl, { kind: 'glow' });
  const HX = TX + 4.35; for (const z of [0.75, -0.6]) { const bm = S.beam(17, 0.2, 2.3, 0xffe6a0, 0.13); bm.position.set(HX, 1.35, TZ + z); bm.rotation.set(0, 0.06, -0.03); }
  S.halos([[HX + 0.1, 1.35, TZ + 0.95, 1.5, 0xffdf90, 0.6, 0], [HX + 0.1, 1.35, TZ - 0.4, 1.2, 0xffdf90, 0.4, 0], ...Array.from({ length: 10 }, (_, i) => [-17 + i * 3.8, 1.22, -4.4, 0.4, 0xff9a3a, 0.4, -0.5])]);
  const sg = S.sign('KEEP LEFT', { bg: '#1f3f66', fg: '#f4ead2', border: '#f4ead2', size: 40 }); S.card(sg, 1.6, 0.6, 9.3, 2.1, -5.6, { color: 0xb8ccd8 }); const pp = new Batch(); pp.rod([9.3, 0, -5.68], [9.3, 2.4, -5.68], 0.05, 0xc9d3d6); S.build(pp, { ink: 0.015, inkColor: 0x122a48 });
  S.motes({ n: 60, box: [3, 2.4, 1.5], center: [TX - 0.0, 5.3, TZ + 1], vel: [-0.35, 0.8, 0], size: 0.16, color: 0xcfe4ee, alpha: 0.22, wobble: 0.15 });
  S.motes({ n: 230, box: [30, 11, 16], center: [0, 5.2, -4], vel: [0.12, -0.34, 0], size: 0.026, color: 0xeaf8ff, alpha: 0.85, wobble: 0.25 });
}
