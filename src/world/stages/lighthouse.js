// CAPE SORROW LIGHT: clifftop above an empty basin at 4 a.m. Storm bodies sleep like hills below.
import * as THREE from 'three';
import { Batch, glc, rng } from '../kit.js';

export default function lighthouse(S) {
  const R = rng(23);
  S.fog(0x4b6a82, 3, 95);
  S.lights({ sun: 0xfbf4f0, sunI: 2.3, sunPos: [-6, 8, 6], sky: 0xc8d0e0, ground: 0x2c3f4a, hemiI: 1.55, rim: 0xffe08a, rimI: 2.4, rimPos: [6, 4, -7] });
  const flash = { value: 0 };
  S.sky(`uniform float uFlash; vec3 sky(vec2 p, vec3 d){
    vec2 q=p-vec2(-.25,.62); float a=atan(q.y,q.x), r=length(q*vec2(.8,1.25)); float sw=fbm(vec2(a*1.6+r*3.4-uTime*.02, r*4.-uTime*.012)); float w=fbm(p*vec2(1.6,6.)+vec2(uTime*.018,0.));
    float v=sw*.62+w*.38; vec3 c=mix(${glc(0x22304f)},${glc(0x31466a)},aastep(.40,v)); c=mix(c,${glc(0x435d80)},aastep(.53,v)); c=mix(c,${glc(0x5a7894)},aastep(.64,v)*.8);
    float gap=p.y+(w-.5)*.09; vec3 g=mix(${glc(0xb9b78e)},${glc(0x93a393)},aastep(.035,gap)); g=mix(g,${glc(0x6f8c94)},aastep(.075,gap)); g=mix(g,${glc(0x506f88)},aastep(.12,gap)); c=mix(g,c,aastep(.165,gap));
    c=mix(c,${glc(0xf4ead2)},contour(sw,7.,.35)*.07*smoothstep(.15,.3,p.y));
    c+=uFlash*${glc(0xb9c8ff)}*(.25+.9*aastep(.5,v))*smoothstep(1.1,.0,abs(p.x-.35)); return c; }`, { uFlash: flash });
  S.floor(0xffffff, { z1: -9, w: 90, pars: 'float edge_(float x){ return -5.2+(vn(vec2(x*.45,3.))-.5)*1.7+(vn(vec2(x*2.3,9.))-.5)*.4; }',
    body: `vec2 w=vW.xz; if(w.y<edge_(w.x)) discard; float n=fbm(w*vec2(.45,.8)); vec3 c=mix(${glc(0x456a60)},${glc(0x537a68)},aastep(.48,n)); c=mix(c,${glc(0x3a5a58)},aastep(.63,n));
      float path=abs(w.y-.5+sin(w.x*.35)*.35+(vn(w*1.5)-.5)*.5); c=mix(${glc(0x7d8578)},c,aastep(1.25,path)); c=mix(${glc(0x8e9585)},c,aastep(.95,path+.25*fbm(w*2.)));
      vec2 b=w*vec2(9.,4.); float bl=h21(floor(b)); float t=fract(b.y); float tuft=step(.8,bl)*step(abs(fract(b.x)-.5),.32*(1.-t))*aastep(1.05,path); c=mix(c,${glc(0x6f957c)},tuft*.8);
      c=mix(c,${glc(0x2d4650)},1.-smoothstep(0.,.28,w.y-edge_(w.x)));
      vec2 pc=w*1.3; vec2 id=floor(pc); float rp=h21(id+floor(uTime*2.2+h21(id)*7.)); float rr=length(fract(pc)-.5); float ph=fract(uTime*2.2+h21(id)*7.); c+=step(.72,rp)*(1.-aastep(.035,abs(rr-ph*.32)))*(1.-ph)*.1; diffuseColor.rgb=c;` });

  // Sleeping storms: overlapping puffs that breathe, with weak lightning turning over inside
  const st = new Batch(), storm = (x, y, z, s, c, list) => list.forEach(([px, py, pr, k = 1]) => st.ball(pr * s, new THREE.Color(c).multiplyScalar(k), x + px * s, y + py * s, z + R.r(-1, 1) * s, { d: 3, g: 0.55, sway: [0.018, y - 6], s: [1.15, 0.86, 1] }));
  const body = [[-4.6, 0, 1.2], [-3.4, 0.5, 1.7], [-1.9, 0.9, 2.1, 1.05], [-0.1, 1.1, 2.3, 1.08], [1.7, 0.7, 1.9, 1.04], [3, 0.2, 1.5], [4.4, 0.1, 1.25, 1.1], [5.2, -0.3, 0.9, 1.1], [2.2, -0.5, 1.3], [-2.6, -0.6, 1.5], [0.2, -0.6, 1.8]];
  storm(-13, -4.6, -44, 2.2, 0x7f95b4, body); storm(18, -5.4, -58, 2.9, 0x8ea6bd, body.map(([a, b, c, d]) => [-a, b, c, d])); storm(2, -8, -78, 3, 0x9db4c0, body); storm(-44, -7, -70, 3.4, 0x8ea6bd, body);
  S.build(st, { sway: 0.55 });
  const fc = new Batch(); for (const [x, y, z, s] of [[-13.6, 0.1, -38.4, 1], [19, 1, -50.2, 1.4]]) { for (const k of [-1, 1]) fc.torus(0.62 * s, 0.07 * s, 0x3f5575, x + k * 1.5 * s, y, z, { r: [0, 0, Math.PI], arc: Math.PI, seg: 12, g: 1, sway: [0.018, y - 6] }); fc.torus(0.3 * s, 0.06 * s, 0x3f5575, x, y - 0.9 * s, z, { seg: 10, g: 1, sway: [0.018, y - 6] }); }
  S.build(fc, { kind: 'flat', sway: 0.55 });
  const glowU = S.U; const inner = S.mesh(new THREE.PlaneGeometry(1, 1), S.shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vert: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    frag: `varying vec2 vU; void main(){ float k=pow(max(0.,sin(uTime*.7)*sin(uTime*2.9+1.)*sin(uTime*9.)),2.); float r=length(vU); float a=(1.-aastep(.9,r))*.35+(1.-aastep(.5,r))*.5; gl_FragColor=vec4(vec3(.8,.72,1.)*a*k*(1.-uDim),1.); }` })); inner.position.set(-14, -2.4, -39); inner.scale.set(8, 4.4, 1);

  // Headland and lighthouse
  const h = new Batch();
  h.poly([[-7, -12], [-6.3, -4], [-5, -1.6], [-4.4, -0.3], [-1.5, 0.35], [4, 0.6], [12, 1], [34, 1.8], [34, -12]], 0x3a5163, 5.5, -0.4, -33, { depth: 9, g: 0.6 });
  for (let i = 0; i < 9; i++) h.poly([[0, 0], [R.r(0.6, 1.3), -R.r(1, 2.5)], [R.r(0.1, 0.5), -R.r(4, 9)], [-0.5, -R.r(1, 4)]], 0x2f4456, 0.6 + i * 1.7, -0.7 + i * 0.05, -23.95, { ink: false });
  const LX = 8, LZ = -28; h.at(LX, 0.2, LZ, () => {
    h.cyl(1.35, 1.55, 0.5, 0x8fa3b0, 0, 0.2, 0, { seg: 18 }); for (let i = 0; i < 6; i++) { const r0 = 1.25 - i * 0.075, r1 = 1.25 - (i + 1) * 0.075; h.cyl(r1, r0, 1.22, i % 2 ? 0xc4574e : 0xe3e6da, 0, 1.05 + i * 1.22, 0, { seg: 18, g: 0.93, ink: i === 0 || i === 5 }); }
    h.cyl(1.25, 0.9, 0.24, 0x3b4c5d, 0, 7.8, 0, { seg: 18 }); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; h.cyl(0.025, 0.025, 0.5, 0x3b4c5d, Math.cos(a) * 1.18, 8.15, Math.sin(a) * 1.18, { seg: 4, ink: false }); } h.torus(1.18, 0.035, 0x3b4c5d, 0, 8.4, 0, { r: [Math.PI / 2, 0, 0], ink: false });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; h.cyl(0.04, 0.04, 1.2, 0x3b4c5d, Math.cos(a) * 0.62, 8.5, Math.sin(a) * 0.62, { seg: 4, ink: false }); } h.cyl(0.05, 0.92, 0.7, 0xc4574e, 0, 9.42, 0, { seg: 14 }); h.ball(0.15, 0xe3e6da, 0, 9.85, 0, { d: 1 });
    for (const [y, x] of [[2.2, 0.2], [4.6, -0.15], [6.4, 0.2]]) h.box(0.3, 0.5, 0.2, 0x3b4c5d, x, y, 1.15 - y * 0.055, { ink: false }); h.box(0.62, 1.15, 0.2, 0x2f7c7a, 0, 0.9, 1.3);
    h.box(3.4, 1.5, 2, 0xcfd3c8, 3.3, 1.1, 0.2); h.poly([[-2, 0], [2, 0], [1.5, 1.1], [-1.5, 1.1]], 0x6b4f58, 3.3, 1.82, -0.95, { depth: 2.3 }); h.box(0.4, 0.9, 0.4, 0xa86a5c, 4.3, 3, 0.2); for (const x of [2.5, 4]) h.box(0.55, 0.55, 0.1, 0x3b4c5d, x, 1.15, 1.23, { ink: false });
    for (let i = 0; i < 9; i++) h.box(0.09, 0.7, 0.09, 0xb8bfb4, 5.6 + i * 0.9, 0.75 + i * 0.04, 1.4, { ink: false });
  });
  S.build(h, { ink: 0.045, inkColor: 0x24384a });
  const gl = new Batch(); gl.cyl(0.5, 0.5, 0.95, 0xfff2b8, LX, 8.75, LZ, { seg: 12, g: 1 }); gl.quad(0.44, 0.44, 0xffc861, LX + 2.5, 1.35, LZ + 1.5, { g: 1 }); S.build(gl, { kind: 'glow' });
  S.halos([[LX, 8.75, LZ + 1, 4.2, 0xffe9a0, 0.6, 0.8], [LX + 2.5, 1.35, LZ + 1.8, 1.2, 0xffb84a, 0.45, 0]]);
  const piv = new THREE.Group(); piv.position.set(LX, 8.75, LZ); S.root.add(piv); const b1 = S.beam(75, 0.45, 6.5, 0xffeeb0, 0.2, piv), b2 = S.beam(75, 0.45, 6.5, 0xffeeb0, 0.2, piv); b1.rotation.z = -0.035; b2.rotation.set(0, Math.PI, -0.035);

  // Cliff edge: rocks, fence, keeper's shrine lamp, bent grass
  const c = new Batch(), G = new Batch(), lamp = new Batch();
  for (let i = 0; i < 26; i++) { const x = -19 + i * 1.5 + R.r(-0.5, 0.5); c.add(new THREE.DodecahedronGeometry(R.r(0.22, 0.62), 0), R.pick([0x5c7282, 0x4d6374, 0x6b8290]), { p: [x, 0.05, -4.9 + R.r(-0.4, 0.4)], r: [R() * 3, R() * 3, 0], s: [1.35, 0.8, 1], flat: true, g: 0.7 }); }
  for (let i = 0; i < 15; i++) { const x = -17 + i * 2.4; if (i === 6 || i === 9) { c.rod([x, 0, -4.2], [x + 0.75, 0.55, -4.2], 0.06, 0x7d7468); continue; } c.rod([x, 0, -4.2], [x + R.r(-0.18, 0.3), 1.05, -4.2], 0.065, 0x7d7468, { seg: 6 }); if (i < 14 && ![5, 8].includes(i)) { c.cable([x + 0.05, 0.92, -4.2], [x + 2.45, 0.92, -4.2], 0.05, 0.014, 0x3a4a55, 5); c.cable([x + 0.03, 0.55, -4.2], [x + 2.43, 0.55, -4.2], 0.08, 0.014, 0x3a4a55, 5); } }
  // Cairn and storm bell on a gibbet
  c.at(-7.2, 0, -4.5, () => { c.rod([0, 0, 0], [0.1, 3.5, 0], 0.1, 0x6d6157); c.rod([-0.3, 3.3, 0], [1.6, 3.5, 0], 0.075, 0x6d6157); c.rod([0.08, 2.5, 0], [0.9, 3.4, 0], 0.05, 0x6d6157); c.cyl(0.14, 0.38, 0.55, 0xb98a48, 1.2, 2.95, 0, { seg: 12, sway: [0.08, 3.4] }); c.torus(0.37, 0.045, 0x9a703a, 1.2, 2.69, 0, { r: [Math.PI / 2, 0, 0], sway: [0.08, 3.4] }); c.ball(0.1, 0x6d5030, 1.2, 2.6, 0, { d: 1, sway: [0.12, 3.4] }); });
  c.at(7.6, 0, -4.5, () => { [[0, 0.22, 0.62], [0.05, 0.58, 0.48], [-0.04, 0.86, 0.36], [0.02, 1.07, 0.25]].forEach(([x, y, r]) => c.add(new THREE.DodecahedronGeometry(r, 0), 0x73899a, { p: [x, y, 0], s: [1.2, 0.5, 1], flat: true, r: [0, r * 9, 0] })); c.box(0.26, 0.34, 0.26, 0x4a4a4a, 0, 1.4, 0); c.cyl(0.02, 0.24, 0.16, 0x4a4a4a, 0, 1.64, 0, { seg: 4 }); lamp.box(0.2, 0.24, 0.3, 0xffd36b, 0, 0, 0, { g: 1 }); });
  // A coat on a post, the keeper's
  c.at(5.1, 0, -4.35, () => { c.rod([0, 0, 0], [0, 1.75, 0], 0.05, 0x6d6157); c.rod([-0.4, 1.5, 0], [0.4, 1.5, 0], 0.035, 0x6d6157); c.poly([[-0.14, 1.66], [0.14, 1.66], [0.36, 1.52], [0.62, 0.9], [0.46, 0.84], [0.34, 1.12], [0.44, 0.42], [0.04, 0.5], [-0.42, 0.4], [-0.34, 1.12], [-0.46, 0.84], [-0.62, 0.9], [-0.36, 1.52]], 0xc79c34, 0, 0, 0.05, { depth: 0.05, sway: [0.07, 1.55] }); });
  S.build(c, { ink: 0.018, inkColor: 0x1d2c3a, sway: 1.9, receive: true });
  const blade = (x, z, hh, col) => { const lean = hh * R.r(0.25, 0.75), w = R.r(0.03, 0.06); G.poly([[-w, 0], [w, 0], [lean, hh]], col, x, 0, z, { g: 0.62, sway: [0.28, 0] }); };
  for (let i = 0; i < 1500; i++) blade(R.r(-20, 20), -4.75 + R() ** 1.6 * 1.9, R.r(0.25, 0.8), R.pick([0x6f957c, 0x5d8672, 0x86a585, 0x4c7468]));
  S.build(G, { side: THREE.DoubleSide, sway: 3.1 });
  for (let i = 0; i < 420; i++) blade(R.r(-14, 14), R.r(3.2, 4.4), R.r(0.12, 0.3), R.pick([0x446a60, 0x537a68, 0x3a5a58]));
  for (let i = 0; i < 260; i++) { const s = R() > 0.5 ? 1 : -1; blade(s * R.r(9.6, 14), R.r(1.5, 4.8), R.r(0.4, 1.05), R.pick([0x446a60, 0x3a5a58])); }
  S.build(G, { side: THREE.DoubleSide, sway: 3.1, front: true });
  const lm = S.build(lamp, { kind: 'glow' }); if (lm) lm.position.set(7.6, 1.4, -4.4); S.halos([[7.6, 1.4, -4.2, 1.1, 0xffb84a, 0.45, 1.7]]);
  S.motes({ n: 420, box: [30, 13, 16], center: [0, 6, -2], vel: [6.5, -15, 0], size: 0.009, len: 0.32, color: 0xc9dcf2, alpha: 0.5 });
  let next = 3, f = 0; S.onTick((dt, t) => {
    piv.rotation.y = t * 0.62; const facing = Math.max(0, Math.cos(piv.rotation.y + Math.PI / 2)) ** 14 + Math.max(0, -Math.cos(piv.rotation.y + Math.PI / 2)) ** 14;
    if (t > next) { f = 1; next = t + 4 + (Math.sin(t * 91.7) * 0.5 + 0.5) * 7; } f = Math.max(0, f - dt * 2.4); flash.value = f * f * (Math.sin(f * 34) > -0.2 ? 1 : 0.25) * 0.8;
    S.rim.intensity = 1.8 + facing * 3; S.hemi.intensity = S.hemiBase + flash.value * 1.2 + facing * 0.25;
  });
}
