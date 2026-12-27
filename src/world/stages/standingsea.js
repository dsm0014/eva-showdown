// THE STANDING SEA: a four-mile wall of ocean above a mirror of wet sand.
// One GLSL function paints the wall; the floor evaluates the same function along the reflected ray.
import * as THREE from 'three';
import { Batch, glc, rng } from '../kit.js';

const Z = -46;
const WALL = /* glsl */`
float whale(vec2 p, float sp, out float belly){ // p in body lengths, swimming +x; returns coverage
  float beat=sin(uTime*sp-p.x*2.4)*.05*(1.-p.x); p.y-=beat*smoothstep(.3,-1.,p.x);
  float u=(p.x+1.)*.5; float th=(u>0.&&u<1.)? .30*pow(u,.62)*pow(1.-u,.36)*1.32 : -1.; float top=th*.78, bot=-th*1.05; float mid=(top+bot)*.5;
  float bd=(u>0.&&u<1.)? min(top-p.y,p.y-bot) : -1.; belly=smoothstep(-.02,-.09,p.y);
  vec2 f=p-vec2(-1.02,0.); f.y-=sin(uTime*sp+2.2)*.05; float fl=.13-abs(f.y)*.0; float fk=(f.x>-.2&&f.x<.1)? min(.03+.55*(.1-f.x)*(f.x+.24)*3.-abs(f.y)*.55, .26-abs(f.y)) - .16*smoothstep(.05,0.,abs(f.y))*step(f.x,-.12) : -1.;
  vec2 g=p-vec2(.28,-.14); g=mat2(.75,.66,-.66,.75)*g; float fin=.055-length(g*vec2(.30,1.))+.0; vec2 h=p-vec2(-.35,.12); float dor=.03-length(h*vec2(.5,1.));
  float d=max(max(bd,fk),max(fin,dor)); return d; }
vec3 wallAt(vec2 q, float detail){
  float y=q.y; vec2 w=q; w.x+=sin(y*.35+uTime*.5)*.22+sin(y*1.1-uTime*.8)*.07; w.y+=sin(q.x*.28+uTime*.4)*.2;
  float big=fbm(w*vec2(.035,.055)+vec2(uTime*.012,-uTime*.02)); float v=y/27.+(big-.5)*.42-.04; // depth bands
  vec3 c=${glc(0x0c2a52)}; c=mix(c,${glc(0x0e3a66)},aastep(.03,v)); c=mix(c,${glc(0x114f7c)},aastep(.13,v)); c=mix(c,${glc(0x15678c)},aastep(.24,v)); c=mix(c,${glc(0x1a7f94)},aastep(.36,v)); c=mix(c,${glc(0x259a98)},aastep(.5,v)); c=mix(c,${glc(0x45b79c)},aastep(.68,v)); c=mix(c,${glc(0x86d6ae)},aastep(.9,v));
  float sh=fbm(vec2(q.x*.09-y*.045+uTime*.02,y*.008)); c*=1.+.26*aastep(.52,sh)*smoothstep(0.,30.,y)+.16*aastep(.64,sh)*smoothstep(0.,20.,y); // light shafts
  // far whale and shoal
  float b; vec2 p1=(w-vec2(mod(uTime*.9+20.,110.)-55.,15.))/8.; float d1=whale(p1,.9,b); c=mix(c,c*.62+${glc(0x0b2f58)}*.22,aastep(0.,d1)*.85);
  // drowned city
  float cx=w.x*.72, id=floor(cx), n=h21(vec2(id,4.)); float cl=smoothstep(.38,.72,vn(vec2(w.x*.055+3.,1.))); float ht=(1.6+n*7.5)*cl+.7; float ww=.5-.09*n; float inx=abs(fract(cx)-.5); float bl=step(inx,ww)*step(w.y,ht+(.5-inx)*2.*step(.6,n)); 
  float id2=floor(w.x*.7+40.), n2=h21(vec2(id2,8.)); float bk=step(w.y,1.2+n2*6.*cl); c=mix(c,c*.72+${glc(0x0a2448)}*.2,bk*.8); c=mix(c,${glc(0x0b2547)},bl*.92);
  vec2 wn=vec2(fract(cx)*5.,w.y*2.1); vec2 wi=floor(wn); float lit=h21(wi+id*13.); float wb=step(abs(fract(wn.x)-.5),.27)*step(abs(fract(wn.y)-.5),.24); float on=step(.66,lit)*(.75+.25*sin(uTime*(.6+lit*2.)+lit*40.)); c=mix(c,mix(${glc(0xffd27a)},${glc(0x7dffd8)},step(.86,lit)),bl*wb*on*step(w.y,ht-.5)*step(.6,w.y)*.92);
  c+=${glc(0x2fae9c)}*exp(-max(w.y,0.)*.16)*.16*smoothstep(46.,4.,abs(w.x));
  // near whales
  vec2 p2=(w-vec2(52.-mod(uTime*1.35+41.,112.),11.2+sin(uTime*.13)*1.4))/vec2(-10.5,10.5); float d2=whale(p2,1.1,b); float m2=aastep(0.,d2); vec3 wc=mix(${glc(0x0a2140)},${glc(0x2a6484)},b*aastep(.03,d2)); float gr=step(.55,fract(p2.y*34.))*b*step(-.1,p2.x); wc=mix(wc,${glc(0x17456a)},gr*.7); wc=mix(wc,${glc(0x6fd0c0)},(1.-aastep(.014,d2))*step(0.,p2.y)*.75); float ey=length(p2-vec2(.62,-.035)); wc=mix(wc,${glc(0xd8fff0)},1.-aastep(.011,ey)); c=mix(c,wc,m2*.94);
  vec2 p3=p2*2.3-vec2(-1.6,-.75); float d3=whale(p3,1.7,b); c=mix(c,mix(${glc(0x0d2c50)},${glc(0x2f6f8c)},b*aastep(.03,d3)),aastep(0.,d3)*.9);
  // caustic web, two sheared layers
  vec2 k=w*vec2(.24,.13); float a1=abs(fbm(k*1.7+vec2(uTime*.05,uTime*.11))-.5), a2=abs(fbm(k*2.6+vec2(-uTime*.07,uTime*.08)+9.)-.5); float ca=(1.-aastep(.018,a1))*.75+(1.-aastep(.012,a2))*.45; c+=ca*mix(${glc(0x1c6f8c)},${glc(0x8fe8c8)},smoothstep(0.,40.,y))*(.16+.3*smoothstep(2.,40.,y));
  // shoal of silver fish
  vec2 s=w-vec2(mod(uTime*2.1,90.)-45.+sin(w.y*.6+uTime)*1.2,7.6+sin(uTime*.4)); vec2 si=floor(s*vec2(1.1,2.2)); vec2 sf=fract(s*vec2(1.1,2.2))-.5; float in_=1.-smoothstep(.7,1.,length(s/vec2(7.,2.4))+.3*vn(s)); c=mix(c,${glc(0xb8f4e0)},step(h21(si+31.),in_*.8)*(1.-aastep(.3,length(sf*vec2(.8,2.2))+max(0.,-sf.x)*.6))*.75*detail);
  // vertical surface: falling glints and sheets that read as a wall, not a window
  float fall=vn(vec2(q.x*1.5,y*.07+uTime*.34)); float f2=vn(vec2(q.x*4.3+3.,y*.11+uTime*.6)); c=mix(c,${glc(0xd6fff0)},(aastep(.86,fall)*.22+aastep(.9,f2)*.26)*detail); c=mix(c,${glc(0xbff5e4)},contour(big+y*.012,9.,.35)*.12*detail);
  // boiling foot where the sea refuses to touch the ground
  float ft=fbm(vec2(q.x*.5,y*.8-uTime*.9)); float fo=y-ft*1.25-.05; c=mix(c,${glc(0x3f9aa0)},1.-aastep(.7,fo)); c=mix(c,${glc(0x9fdcd0)},1.-aastep(.18,fo)); return c; }
`;

export default function standingsea(S) {
  const R = rng(79);
  S.fog(0x2f8f96, 6, 120);
  S.lights({ sun: 0xfff8f0, sunI: 2.4, sunPos: [-4, 10, 6], sky: 0xd4e4ea, ground: 0x4a6478, hemiI: 1.6, rim: 0x7fffe0, rimI: 2.8, rimPos: [2, 6, -8] });
  S.sky(`vec3 sky(vec2 p, vec3 d){ return mix(${glc(0x86d6ae)},${glc(0xd8f4d0)},smoothstep(.6,2.,p.y)); }`);
  const wall = S.mesh(new THREE.PlaneGeometry(320, 150), S.shader({ vert: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    frag: `varying vec3 vP; ${WALL} void main(){ vec3 c=wallAt(vP.xy,1.); c=mix(c,${glc(0x2f8f96)},.06+.5*smoothstep(38.,130.,abs(vP.x))); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n gl_FragColor.rgb=mix(gl_FragColor.rgb,sRGBTransferOETF(vec4(uDimColor,1.)).rgb,uDim); }` })); wall.position.set(0, 74.6, Z);
  S.floor(0xffffff, { z1: Z, w: 260, pars: WALL, body: `vec2 w=vW.xz; vec3 V=vW-cameraPosition; float dist=length(V); V/=dist; float far=smoothstep(4.,34.,-w.y+4.);
      float rp=(vn(w*vec2(.55,2.6)+vec2(uTime*.12,0.))-.5); float rp2=(vn(w*vec2(1.7,8.)-vec2(0.,uTime*.25))-.5); vec3 Rf=vec3(V.x+rp*.035,-V.y+rp*.03+rp2*.018,V.z); float t=(${Z.toFixed(1)}-vW.z)/min(Rf.z,-.05); vec2 q=vec2(vW.x+Rf.x*t,Rf.y*t);
      vec3 rf=wallAt(q,.0); float n=fbm(w*vec2(.22,.8)); float rib=aastep(.62,vn(vec2(w.x*.7+n*3.,w.y*4.2+sin(w.x*.6)*.7))); vec3 sand=mix(${glc(0x4a7078)},${glc(0x587f82)},aastep(.52,n)); sand=mix(sand,${glc(0x3c606e)},rib*.5);
      float wet=.62+.30*far+.14*aastep(.44,fbm(w*vec2(.3,1.1)+5.)); wet*=1.-rib*.22; diffuseColor.rgb=mix(sand,${glc(0x0d2c46)},wet*.95); emi_=rf*wet*.8; float ed=1.-aastep(.03,abs(fbm(w*vec2(.3,1.1)+5.)-.44)); emi_+=${glc(0x9fe8d8)}*ed*.1; emi_=mix(emi_,${glc(0x9fe8d8)}*.45,(1.-smoothstep(0.,2.,w.y-(${Z.toFixed(1)})))*.8);` });
  // Relics on the sand: a jetty that ends at the wall, ledger posts, a grounded buoy, a small boat
  const fg = new Batch(), b = new Batch(), W = 0x5d7f86, WD = 0x476974, C = 0xd8705a;
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.rod([-11 + i * 0.9 + s * 1.1, -0.2, -9 - i * 3.4], [-11 + i * 0.9 + s * 1.1 + R.r(-0.1, 0.1), 2 + R.r(0, 0.5), -9 - i * 3.4], 0.13, WD, { seg: 6 });
  for (let i = 0; i < 24; i++) if (![5, 11, 12, 18].includes(i)) b.box(2.7, 0.1, 0.85, i % 3 ? W : 0x6a8e92, -11 + i * 0.3, 1.8, -8.4 - i * 1.14, { r: [0, -0.26, R.r(-0.05, 0.05)] });
  b.at(9.4, 0, -8.6, () => { b.cyl(1.0, 0.75, 0.7, C, 0, 0.35, 0, { seg: 16 }); b.cyl(0.22, 0.75, 1.7, C, 0, 1.5, 0, { seg: 6 }); b.box(1.62, 0.14, 1.6, 0xe6dcc4, 0, 0.75, 0, { ink: false, s: [0.7, 1, 0.7] }); b.cyl(0.3, 0.3, 0.1, WD, 0, 2.4, 0); b.cyl(0.12, 0.12, 0.35, 0xe6dcc4, 0, 2.6, 0, { seg: 8 }); b.cable([0.6, 0.2, 0.6], [2.6, 0.05, 1.4], 0.05, 0.05, WD, 6); }, { rz: -0.2 });
  b.at(4.6, -0.1, -13, () => { b.hull(4.2, 1.5, 1, [0x4d6a78, 0xe6dcc4, 0x3f8f90, 0x5d7f86], {}); b.box(0.24, 0.07, 1.2, WD, -0.4, 0.8, 0); b.rod([0.4, 0.8, 0], [0.5, 3.6, 0], 0.05, WD); b.poly([[0, 0], [1.3, 0.2], [0, 1.9]], 0xc8d8c8, 0.5, 1.3, 0, { depth: 0.02, sway: [0.04, 1.3] }); }, { rz: 0.16, ry: 0.35 });
  for (const [x, z] of [[-6.8, -7], [-3.4, -10], [0.6, -15], [13.5, -11], [-16, -7], [16, -7.4]]) { const h = R.r(1.2, 2.4); b.rod([x, -0.2, z], [x + R.r(-0.15, 0.25), h, z], 0.1, WD, { seg: 6 }); b.torus(0.13, 0.03, 0xc9b98a, x + 0.03, h * 0.7, z, { r: [Math.PI / 2, 0, 0], seg: 10 }); }
  // Anchor and stones
  b.at(-8.2, 0, -5.4, () => { b.rod([0, 0, 0], [0.7, 2.2, 0], 0.1, WD); b.torus(0.2, 0.05, WD, 0.78, 2.42, 0, { seg: 12 }); b.rod([0.1, 1.75, 0], [1.05, 1.45, 0], 0.06, WD); b.torus(0.85, 0.1, WD, 0.2, 0.7, 0, { seg: 16, arc: Math.PI, r: [0, 0, Math.PI - 0.3], ts: 6 }); });
  for (let i = 0; i < 22; i++) { const s = R() > 0.5 ? 1 : -1, f = i < 6; (f ? fg : b).add(new THREE.DodecahedronGeometry(R.r(0.12, 0.42) * (f ? 0.6 : 1), 0), R.pick([0x4d7480, 0x5f8a90, 0x3f6474]), { p: [f ? R.r(-9, 9) : s * R.r(3, 18), 0, f ? R.r(3.4, 4.4) : -R.r(4.6, 12)], s: [1.6, 0.55, 1], flat: true }); }
  for (const [x, c] of [[-10.8, 0xd8705a], [11, 0xe0b45a]]) { b.cyl(0.3, 0.3, 0.9, 0x4d7480, x, 0.3, 3.9, { r: [0, 0, 0.5 * Math.sign(x)], seg: 12 }); b.ball(0.28, c, x - Math.sign(x) * 0.9, 0.2, 3.7, { d: 2 }); }
  S.build(b, { ink: 0.022, inkColor: 0x123a52, sway: 1.1, receive: true });
  S.build(fg, { ink: 0.022, inkColor: 0x123a52, front: true });
  S.halos([[9.0, 2.75, -8.4, 1.4, 0xff7a5a, 0.5, 1.4], ...Array.from({ length: 12 }, (_, i) => [-44 + i * 8 + R.r(-2, 2), 0.7, Z + 2, R.r(2, 3.5), 0x9ff0dc, 0.07, 0.6 + R()])]);
  S.motes({ n: 90, box: [90, 7, 10], center: [0, 2.6, Z + 7], vel: [0.6, 0.5, 0], size: 1.5, color: 0xd6fff0, alpha: 0.09, wobble: 1 });
  S.motes({ n: 130, box: [28, 9, 16], center: [0, 4.4, -4], vel: [0.1, -0.5, 0], size: 0.018, color: 0xd8fff2, alpha: 0.6, wobble: 0.3 });
  // Slow caustic light over the fight
  S.onTick((dt, t) => { S.rim.intensity = 2.6 + Math.sin(t * 0.9) * 0.5; S.hemi.intensity = S.hemiBase + Math.sin(t * 1.3) * 0.06; });
}
