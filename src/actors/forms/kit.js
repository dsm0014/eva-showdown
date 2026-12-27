// Sculpting kit for storm forms: batches primitives into one geometry per bone, plus the shared "uber" cel
// material (vertex colour, baked glow, roiling blobs, swaying cloth, rim light, flash) and translucent shaders.
import * as THREE from 'three';
import { INK, toon } from '../toon.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const col = (c) => (c instanceof THREE.Color ? c : new THREE.Color(c));
export const mix = (a, b, t) => col(a).clone().lerp(col(b), t);
export function shade(c, l, s = 0) { const h = {}; const o = col(c).clone(); o.getHSL(h); return o.setHSL(h.h, THREE.MathUtils.clamp(h.s + s, 0, 1), THREE.MathUtils.clamp(h.l + l, 0, 1)); }

// ---------- primitives ----------
export const ball = (r = 1, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
export const cyl = (a, b, h, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
export const ring = (R, r, n = 32, m = 8, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, m, n, arc);
// profile may be listed either way round; orientation is fixed up so faces point outward
export const lathe = (pts, n = 24) => { let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; } if (a < 0) pts = [...pts].reverse(); return latheG(pts, n); };
const latheG = (pts, n) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), n);
export function plate(pts, depth = 0.05, bevel = 0.015) {
  const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth, steps: 1, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -depth / 2); return g;
}
export const slab = (w, h, d, bevel = 0.04) => plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d - bevel * 2, bevel);
export function rock(r, seed, amt = 0.28, detail = 1) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const h = Math.sin(Math.round(x * 97 / r) * 12.9 + Math.round(y * 97 / r) * 78.2 + Math.round(z * 97 / r) * 37.7 + seed * 11.3) * 43758.5;
    const k = 1 - amt * (h - Math.floor(h)); p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals(); return g;
}
// Tapered tube through points. radii: array sampled along length. squash: z-thickness multiplier (or fn(u)).
export function loft(points, radii, { seg = 14, rad = 10, squash = 1, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : V(...p))), closed, 'centripetal');
  const fr = curve.computeFrenetFrames(seg, closed), pos = [], idx = [];
  const R = (u) => { const f = u * (radii.length - 1), i = Math.min(radii.length - 2, Math.floor(f)); return radii.length < 2 ? radii[0] : radii[i] + (radii[i + 1] - radii[i]) * (f - i); };
  const p = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const u = i / seg; curve.getPointAt(u, p); const r = R(u), q = typeof squash === 'function' ? squash(u) : squash;
    for (let j = 0; j < rad; j++) {
      const a = (j / rad) * Math.PI * 2, c = Math.cos(a) * r, s = Math.sin(a) * r * q, N = fr.normals[i], Bn = fr.binormals[i];
      pos.push(p.x + N.x * c + Bn.x * s, p.y + N.y * c + Bn.y * s, p.z + N.z * c + Bn.z * s);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; idx.push(a, b, a + rad, b, b + rad, a + rad); }
  for (const e of [0, seg]) {
    curve.getPointAt(e / seg, p); const c = pos.length / 3; pos.push(p.x, p.y, p.z);
    for (let j = 0; j < rad; j++) { const a = e * rad + j, b = e * rad + (j + 1) % rad; if (e) idx.push(a, b, c); else idx.push(b, a, c); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// zig-zag bolt silhouette pointing up +y
export const boltGeo = (len = 1, w = 0.2, d = 0.05) => plate([[-w * .5, -.06], [w * .42, -.06], [w * .12, len * .3], [w * .72, len * .34], [w * .2, len * .6], [w * .6, len * .63], [w * .1, len], [-w * .12, len * .68], [-w * .42, len * .66], [-w * .2, len * .4], [-w * .85, len * .36]].map(([x, y]) => [x, y]), d, 0.006);

// ---------- batch ----------
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = V(0, 0, 0), S = V(1, 1, 1);
export class Batch {
  constructor() { this.pos = []; this.nor = []; this.ink = []; this.color = []; this.fx = []; this.ctr = []; this.sway = []; this.idx = []; this.seed = 1; }
  // o: p r s m c2(top colour) glow(num|fn) roil ink flat sway([dx,dy,dz]|fn(x,y,z)->[dx,dy,dz,ph]) ph
  add(g, color, o = {}) {
    if (o.flat && g.index) g = g.toNonIndexed(), g.computeVertexNormals();
    const s = o.s ?? 1;
    if (o.m) M.copy(o.m); else { E.set(...(o.r || [0, 0, 0]), o.order || 'XYZ'); Q.setFromEuler(E); P.set(...(o.p || [0, 0, 0])); Array.isArray(s) ? S.set(...s) : S.set(s, s, s); M.compose(P, Q, S); }
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(1e-5, g.boundingBox.max.y - y0);
    const p = g.attributes.position, n = g.attributes.normal, N3 = new THREE.Matrix3().getNormalMatrix(M);
    const base = this.pos.length / 3, c1 = col(color), c2 = o.c2 != null ? col(o.c2) : null, tmp = new THREE.Color(), v = V(0, 0, 0), nv = V(0, 0, 0);
    const seed = o.seed ?? (this.seed = (this.seed * 1.618) % 1 + 0.01), acc = new Map(), ctr = V(0, 0, 0).applyMatrix4(M);
    const keys = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const lx = v.x, ly = v.y, lz = v.z;
      nv.fromBufferAttribute(n, i).applyMatrix3(N3).normalize(); v.applyMatrix4(M);
      this.pos.push(v.x, v.y, v.z); this.nor.push(nv.x, nv.y, nv.z);
      const k = Math.round(v.x * 2000) + '_' + Math.round(v.y * 2000) + '_' + Math.round(v.z * 2000); keys.push(k);
      let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]); a[0] += nv.x; a[1] += nv.y; a[2] += nv.z;
      if (c2) tmp.copy(c1).lerp(c2, Math.pow((ly - y0) / yh, o.gp || 1)); else tmp.copy(c1);
      this.color.push(tmp.r, tmp.g, tmp.b);
      this.fx.push(typeof o.glow === 'function' ? o.glow(lx, ly, lz) : o.glow || 0, o.roil || 0, seed, o.ink ?? 1);
      this.ctr.push(ctr.x, ctr.y, ctr.z);
      const w = typeof o.sway === 'function' ? o.sway(lx, ly, lz) : o.sway; w ? this.sway.push(w[0], w[1], w[2], w[3] ?? o.ph ?? 0) : this.sway.push(0, 0, 0, 0);
    }
    for (const k of keys) { const a = acc.get(k), l = Math.hypot(a[0], a[1], a[2]) || 1; this.ink.push(a[0] / l, a[1] / l, a[2] / l); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    g.dispose(); return this;
  }
  // cylinder from a to b
  rod(a, b, r, color, o = {}) {
    const d = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(); d.normalize();
    const m = new THREE.Matrix4().compose(V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d), V(1, 1, 1));
    return this.add(cyl(o.r2 ?? r, r, l, o.n || 6), color, { ...o, m });
  }
  // thing pointing its +y along dir at p
  aim(g, color, p, dir, o = {}) {
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(...dir).normalize()); if (o.roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), o.roll));
    const s = o.s ?? 1; const m = new THREE.Matrix4().compose(V(...p), q, Array.isArray(s) ? V(...s) : V(s, s, s));
    return this.add(g, color, { ...o, m });
  }
  // bake a local light: tint faces near p that look at it (two hard cel steps)
  light(p, color, R, k = 1) {
    const c = col(color), P = this.pos, N = this.nor, C = this.color;
    for (let i = 0; i < P.length; i += 3) { const dx = p[0] - P[i], dy = p[1] - P[i + 1], dz = p[2] - P[i + 2], l = Math.hypot(dx, dy, dz) || 1, a = (dx * N[i] + dy * N[i + 1] + dz * N[i + 2]) / l, q = Math.max(0, 1 - l / R) * Math.min(1, Math.max(0, a * 1.6 + .25)) * k; const w = Math.min(.92, q * 1.5), f = i / 3 * 4; if (this.fx[f] > .3) continue; C[i] += (c.r - C[i]) * w; C[i + 1] += (c.g - C[i + 1]) * w; C[i + 2] += (c.b - C[i + 2]) * w; this.fx[f] = Math.max(this.fx[f], w * .85); }
    return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('color', this.color, 3); f('aInk', this.ink, 3); f('aFx', this.fx, 4); f('aCtr', this.ctr, 3); f('aSway', this.sway, 4);
    g.setIndex(this.idx); return g;
  }
}
// cluster of cumulus puffs over an ellipsoid
export function puffs(b, c, R, n, rr, rnd, lo, hi, o = {}) {
  b.add(ball(1, 20, 14), lo, { p: c, s: [R[0] * .92, R[1] * .92, R[2] * .92], c2: hi, roil: .02, ...o });
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * ((i + .5) / n), a = i * 2.39996 + rnd() * .6, k = Math.sqrt(1 - y * y), r = rr[0] + (rr[1] - rr[0]) * rnd();
    const top = y * .5 + .5;
    b.add(ball(1, 14, 10), mix(lo, hi, top * .55), { p: [c[0] + Math.cos(a) * k * R[0] * .8, c[1] + y * R[1] * .8, c[2] + Math.sin(a) * k * R[2] * .8], s: [r, r * .94, r], c2: mix(lo, hi, .3 + top * .7), roil: .05, gp: 1.4, ...o });
  }
  return b;
}

// ---------- shaders ----------
const NOISE = `
float h31(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn(p)*.55+vn(p*2.1+3.1)*.3+vn(p*4.3+7.7)*.15;}
`;
const DEFORM = `
attribute vec4 aFx; attribute vec3 aCtr; attribute vec4 aSway; attribute vec3 aInk;
uniform float uTime; uniform float uRoil; uniform vec3 uDrag;
vec3 deform(vec3 p){
  float a=aFx.y*uRoil, s=aFx.z*6.283;
  if(a>0.){ p=aCtr+(p-aCtr)*(1.+a*1.1*sin(uTime*1.25+s*3.));
    p+=aInk*a*(sin(p.x*8.+uTime*1.9+s)*sin(p.y*7.-uTime*1.4)*sin(p.z*8.+uTime*1.1))*1.3; }
  float w=length(aSway.xyz);
  if(w>0.) p+=aSway.xyz*(sin(uTime*3.+aSway.w)+.35*sin(uTime*5.3+aSway.w*1.7))+uDrag*w;
  return p; }
`;
const TVERT = `${DEFORM} varying vec3 vP,vN,vE,vC; varying vec4 vF; varying vec2 vUv2;
void main(){ vec3 p=deform(position); vP=p; vF=aFx; vC=color; vec3 n=normal; vec4 q=vec4(p,1.);
#ifdef USE_INSTANCING
 q=instanceMatrix*q; n=mat3(instanceMatrix)*n; vP+=instanceMatrix[3].xyz*3.;
#endif
 vec4 mv=modelViewMatrix*q; vN=normalize(normalMatrix*n); vE=-mv.xyz; gl_Position=projectionMatrix*mv; }`;
const THEAD = `uniform float uTime,uFlash,uOp; uniform vec3 uGlow; varying vec3 vP,vN,vE,vC; varying vec4 vF; ${NOISE}`;
const FRAG = {
  glass: `${THEAD} void main(){ vec3 N=normalize(vN),E=normalize(vE); float f=1.-abs(dot(N,E));
    float e=smoothstep(.45,.5,f), st=step(.8,fract((vP.x*.9+vP.y*.8+vP.z*.6)*1.5+dot(N,E)*.8+.1*uTime*.3)), sp=step(.965,abs(dot(N,normalize(E+vec3(.45,.75,.25)))));
    vec3 c=vC*(.62+.38*step(.1,N.y))+vC*e*.45+st*.16+sp*.5*step(.45,fract((vP.x*.9+vP.y*.8+vP.z*.6)*1.5+.3)); c+=uGlow*vF.x*.5;
    float a=.42+e*.36+st*.12+sp*.15; gl_FragColor=vec4(mix(c,vec3(1.),uFlash),clamp(a*uOp,0.,1.)); 
    #include <colorspace_fragment>
    }`,
  mist: `${THEAD} void main(){ vec3 N=normalize(vN),E=normalize(vE); float f=abs(dot(N,E));
    float n=fbm(vec3(vP.x*2.2,vP.y*1.7+uTime*.12,vP.z*2.2-uTime*.18)+vF.z*9.); float a=vF.x*smoothstep(.2,1.,f)*(n*1.9)*smoothstep(0.,.2,vP.y);
    a=smoothstep(.1,.2,a)*.16+smoothstep(.3,.36,a)*.2+smoothstep(.52,.57,a)*.24; 
    vec3 c=vC*(.82+.3*step(.5,n)); gl_FragColor=vec4(mix(c,vec3(1.),uFlash),a*uOp);
    #include <colorspace_fragment>
    }`,
  sheet: `${THEAD} void main(){ float n=vn(vec3(vP.x*7.+vF.z*3.,vP.y*.9-uTime*.35,vP.z*7.)); float m=fbm(vP*2.4+vec3(0.,uTime*.25,0.)); float k=n*.6+m*.6; float a=vF.x*(.2+.24*smoothstep(.5,.54,k)+.24*smoothstep(.68,.71,k));
    vec3 c=vC*(.78+.3*step(.52,k)); gl_FragColor=vec4(mix(c,vec3(1.),uFlash),a*uOp);
    #include <colorspace_fragment>
    }`,
  plasma: `${THEAD} void main(){ vec3 N=normalize(vN),E=normalize(vE); float f=abs(dot(N,E));
    float n=fbm(vP*5.+vec3(0,uTime*1.6,uTime)); float r=1.-abs(n*2.-1.); r=pow(r,3.);
    float k=smoothstep(.6,.66,r); vec3 c=mix(vC*.3,vC*1.05,smoothstep(.12,.17,r)); c=mix(c,vec3(1.),clamp(k,0.,1.));
    gl_FragColor=vec4(mix(c,vec3(1.),uFlash),uOp*(.55+.45*clamp(k+step(f,.4),0.,1.)));
    #include <colorspace_fragment>
    }`,
  beam: `${THEAD} void main(){ float n=vn(vec3(vP*3.+uTime)); gl_FragColor=vec4(vC*(.8+.3*n),vF.x*uOp);
    #include <colorspace_fragment>
    }`,
};
export class Kit {
  constructor(pal, front) {
    this.pal = { body: col(pal.body), armor: col(pal.armor), glow: col(pal.glow), accent: col(pal.accent) }; this.front = front; this.surge = front !== 'eye';
    this.junk = [];
    this.u = { uTime: { value: 0 }, uRoil: { value: 1 }, uDrag: { value: V(0, 0, 0) }, uFlash: { value: 0 }, uPulse: { value: 1 }, uFlick: { value: 0 }, uGlow: { value: this.pal.glow }, uRim: { value: mix(this.pal.glow, this.pal.armor, .4).multiplyScalar(.55) } };
    this.mat = this.uber(); this.inkCache = new Map();
  }
  track(x) { this.junk.push(x); return x; }
  uber(opts = {}) {
    const m = toon(0xffffff, { vertexColors: true, ...opts });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DEFORM} varying vec3 vFx; varying vec3 vOp;`).replace('#include <begin_vertex>', 'vec3 transformed = deform(position); vFx = aFx.xyz*vec3(1.,1.,1.); vOp=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime,uFlash,uPulse,uFlick; uniform vec3 uGlow,uRim; varying vec3 vFx,vOp; ${NOISE}`)
        .replace('#include <opaque_fragment>', `
        float fr=1.-abs(dot(normal,normalize(vViewPosition)));
        outgoingLight+=uRim*step(.66,fr)*(.35+.65*step(0.,normal.y))*(1.-vFx.x);
        if(vFx.y>0.) outgoingLight+=uGlow*uFlick*smoothstep(.62,.66,vn(vOp*3.6+floor(uTime*9.)*1.7))*min(1.,vFx.y*20.)*.7;
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*(1.08+.3*uPulse),clamp(vFx.x,0.,1.));
        outgoingLight=mix(outgoingLight,vec3(1.),uFlash);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'stormform'; return this.track(m);
  }
  inkMat(w) {
    if (this.inkCache.has(w)) return this.inkCache.get(w);
    const m = this.track(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }));
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${DEFORM}`).replace('#include <begin_vertex>', `vec3 transformed = deform(position)+aInk*${w.toFixed(4)}*aFx.w;`);
    };
    m.customProgramCacheKey = () => 'storminks' + w; this.inkCache.set(w, m); return m;
  }
  mesh(b, { ink = 0.022, mat = this.mat, shadow = true } = {}) {
    const g = this.track(b instanceof Batch ? b.build() : b), m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.frustumCulled = false;
    if (ink) { const o = new THREE.Mesh(g, this.inkMat(ink)); o.userData.isInk = true; o.frustumCulled = false; m.add(o); }
    return m;
  }
  inst(b, n, { ink = 0.018, mat = this.mat, colors = false } = {}) {
    const g = this.track(b instanceof Batch ? b.build() : b), m = new THREE.InstancedMesh(g, mat, n); m.frustumCulled = false; m.castShadow = !mat.transparent; this.track(m);
    if (colors) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (ink) { const o = new THREE.InstancedMesh(g, this.inkMat(ink), n); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; o.userData.isInk = true; m.add(o); this.track(o); }
    return m;
  }
  fxMat(kind, { op = 1, additive = false, side = THREE.DoubleSide } = {}) {
    const m = this.track(new THREE.ShaderMaterial({ vertexShader: TVERT, fragmentShader: FRAG[kind] || kind, vertexColors: true, transparent: true, depthWrite: false, side, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...this.u, uOp: { value: op } } }));
    return m;
  }
  dispose() { for (const j of this.junk) j.dispose?.(); }
}
export const THEAD_GLSL = THEAD;

// Tube whose centreline is rewritten each frame (necks, cables, sleeves). pts: flat array of n*3 filled by caller.
export class DynTube {
  constructor(kit, n, rad, radii, color, { c2, ink = 0.02, squash = 1, glow = 0 } = {}) {
    this.n = n; this.rad = rad; this.radii = radii; this.sq = squash; this.pts = new Float32Array(n * 3);
    const N = n * rad + 2, g = new THREE.BufferGeometry(), A = (k) => new THREE.Float32BufferAttribute(new Float32Array(N * k), k);
    const c1 = col(color), cc = c2 ? col(c2) : c1, ca = A(3), fx = A(4), t = new THREE.Color();
    for (let i = 0; i < N; i++) { const u = i >= n * rad ? (i === N - 1 ? 1 : 0) : Math.floor(i / rad) / (n - 1); t.copy(c1).lerp(cc, u); ca.setXYZ(i, t.r, t.g, t.b); fx.setXYZW(i, glow, 0, 0, 1); }
    this.pos = A(3); this.nor = A(3); this.pos.setUsage(THREE.DynamicDrawUsage); this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('aInk', this.nor); g.setAttribute('color', ca); g.setAttribute('aFx', fx); g.setAttribute('aCtr', A(3)); g.setAttribute('aSway', A(4));
    const idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < rad; j++) { const a = i * rad + j, b = i * rad + (j + 1) % rad; idx.push(a, a + rad, b, b, a + rad, b + rad); }
    for (let j = 0; j < rad; j++) { idx.push(j, (j + 1) % rad, N - 2); const e = (n - 1) * rad; idx.push(e + (j + 1) % rad, e + j, N - 1); }
    g.setIndex(idx); this.mesh = kit.mesh(g, { ink });
  }
  set(i, x, y, z) { const p = this.pts, k = i * 3; p[k] = x; p[k + 1] = y; p[k + 2] = z; }
  // cubic bezier fill
  bezier(a, b, c, d) { for (let i = 0; i < this.n; i++) { const t = i / (this.n - 1), s = 1 - t, A = s * s * s, B = 3 * s * s * t, C = 3 * s * t * t, D = t * t * t; this.set(i, a.x * A + b.x * B + c.x * C + d.x * D, a.y * A + b.y * B + c.y * C + d.y * D, a.z * A + b.z * B + c.z * C + d.z * D); } }
  commit() {
    const { n, rad, pts: p, pos, nor } = this; const pa = pos.array, na = nor.array; let ux = 0, uy = 0, uz = 1;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, k = i * 3; let dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      let d = ux * dx + uy * dy + uz * dz; ux -= dx * d; uy -= dy * d; uz -= dz * d; l = Math.hypot(ux, uy, uz); if (l < 1e-3) { ux = 0; uy = 1; uz = 0; l = 1; } ux /= l; uy /= l; uz /= l;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, r = typeof this.radii === 'function' ? this.radii(i / (n - 1), i) : this.radii;
      for (let j = 0; j < rad; j++) { const t = j / rad * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), o = (i * rad + j) * 3, nx = vx * c + ux * s, ny = vy * c + uy * s, nz = vz * c + uz * s;
        const q = this.sq; pa[o] = p[k] + (vx * c + ux * s * q) * r; pa[o + 1] = p[k + 1] + (vy * c + uy * s * q) * r; pa[o + 2] = p[k + 2] + (vz * c + uz * s * q) * r; na[o] = nx; na[o + 1] = ny; na[o + 2] = nz; }
      if (i === 0 || i === n - 1) { const o = (n * rad + (i ? 1 : 0)) * 3, s = i ? 1 : -1; pa[o] = p[k]; pa[o + 1] = p[k + 1]; pa[o + 2] = p[k + 2]; na[o] = dx * s; na[o + 1] = dy * s; na[o + 2] = dz * s; }
    }
    pos.needsUpdate = nor.needsUpdate = true;
  }
}
