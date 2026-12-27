// Stage-building toolkit: merged vertex-coloured batches, one shared outline hull per batch,
// GPU particles, stepped halos, procedural skies and floors. Everything a stage makes goes through Stage and is freed by it.
import * as THREE from 'three';
import { toon } from '../actors/toon.js';

// Shared by every world material: fx.js raises uDim to push the backdrop back during supers without touching fighters.
export const GLOBAL = { uDim: { value: 0 }, uDimColor: { value: new THREE.Color(0x0b0d1a) } };
export const glc = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };
export function rng(seed = 1) { let s = seed >>> 0; const f = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f(); f.pick = (a) => a[Math.floor(f() * a.length)]; return f; }

export const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.55+vn(p*2.03+7.1)*.28+vn(p*4.1+3.7)*.17; }
float aastep(float e,float v){ float w=fwidth(v)*.75+1e-5; return smoothstep(e-w,e+w,v); }
float contour(float v,float n,float w){ float f=fract(v*n); float d=min(f,1.-f)/max(fwidth(v*n),1e-4); return 1.-smoothstep(w,w+1.,d); }
float posterize_(float v,float n){ float x=v*n, i=floor(x), f=x-i, w=fwidth(x)*.75+1e-4; return (i+smoothstep(1.-w,1.,f))/n; }
`;
const DIM_FRAG = 'gl_FragColor.rgb = mix(gl_FragColor.rgb, sRGBTransferOETF(vec4(uDimColor,1.)).rgb, uDim);'; // after colour conversion and fog

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

export class Batch {
  constructor() { this.parts = []; this.stack = [new THREE.Matrix4()]; this.verts = 0; }
  // Run fn with a nested transform.
  at(x, y, z, fn, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    this.stack.push(this.stack.at(-1).clone().multiply(m)); fn(this); this.stack.pop(); return this;
  }
  // o: p position, r euler, s scale, g bottom darkening (1 = none), sway [amp, pivotY local], flat normals, ink false
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    const { p = [0, 0, 0], r = [0, 0, 0], s = 1, g: gr = 0.84, sway, flat, ink = true, mtx } = o;
    if (mtx) _m.copy(mtx); else _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? _s.set(...s) : _s.set(s, s, s));
    _m.premultiply(this.stack.at(-1)); g.applyMatrix4(_m);
    if (_m.determinant() < 0) flip(g);
    if (flat || !g.attributes.normal) { g.deleteAttribute('normal'); g.computeVertexNormals(); }
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, h = Math.max(1e-4, g.boundingBox.max.y - y0);
    const P = g.attributes.position, n = P.count, col = new Float32Array(n * 3), sw = new Float32Array(n * 2);
    _c.set(color); const own = g.attributes.color;
    let pivot = 0, ph = 0; if (sway) { pivot = _p.set(0, sway[1], 0).applyMatrix4(this.stack.at(-1)).y; ph = g.boundingBox.min.x * 0.9 + g.boundingBox.min.z * 1.7; }
    for (let i = 0; i < n; i++) {
      const k = gr + (1 - gr) * ((P.getY(i) - y0) / h);
      col[i * 3] = _c.r * k * (own ? own.getX(i) : 1); col[i * 3 + 1] = _c.g * k * (own ? own.getY(i) : 1); col[i * 3 + 2] = _c.b * k * (own ? own.getZ(i) : 1);
      if (sway) { sw[i * 2] = sway[0] * Math.abs(P.getY(i) - pivot); sw[i * 2 + 1] = ph; }
    }
    this.parts.push({ pos: P.array, nor: g.attributes.normal.array, col, sw, n, ink }); this.verts += n; return this;
  }
  box(w, h, d, color, x, y, z, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), color, { p: [x, y, z], ...o }); }
  cyl(rt, rb, h, color, x, y, z, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 10, o.hs || 1, !!o.open), color, { p: [x, y, z], ...o }); }
  ball(r, color, x, y, z, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 2), color, { p: [x, y, z], ...o }); }
  torus(r, t, color, x, y, z, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.ts || 5, o.seg || 20, o.arc || Math.PI * 2), color, { p: [x, y, z], ...o }); }
  disc(r, color, x, y, z, o = {}) { return this.add(new THREE.CircleGeometry(r, o.seg || 24), color, { p: [x, y, z], ink: false, g: 1, ...o }); }
  quad(w, h, color, x, y, z, o = {}) { return this.add(new THREE.PlaneGeometry(w, h), color, { p: [x, y, z], ink: false, ...o }); }
  // Extruded 2D polygon in xy. depth 0 = flat card.
  poly(pts, color, x, y, z, o = {}) {
    const sh = new THREE.Shape(pts.map((a) => new THREE.Vector2(a[0], a[1])));
    const g = o.depth ? new THREE.ExtrudeGeometry(sh, { depth: o.depth, bevelEnabled: false, curveSegments: 6 }) : new THREE.ShapeGeometry(sh);
    return this.add(g, color, { p: [x, y, z], ink: !!o.depth, ...o });
  }
  // Rod between two points.
  rod(a, b, r, color, o = {}) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1));
    return this.add(new THREE.CylinderGeometry(o.r2 ?? r, r, L, o.seg || 5, 1), color, { mtx: m, ...o });
  }
  // Sagging cable; returns points along it.
  cable(a, b, sag, r, color, n = 10, o = {}) {
    const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); }
    for (let i = 0; i < n; i++) this.rod(pts[i], pts[i + 1], r, color, { seg: 3, ink: false, g: 1, ...o });
    return pts;
  }
  // Ship hull lofted along x (bow at +x). cols: [bottom, stripe, upper, deck]
  hull(L, B, H, cols, o = {}) {
    const N = o.n || 12, rings = [0, 0.42, 0.52, 1], pt = (i, k, side) => {
      const t = i / N, u = t < 0.55 ? 0.78 + 0.22 * Math.sin((t / 0.55) * Math.PI / 2) : Math.cos(((t - 0.55) / 0.45) * Math.PI / 2) ** 0.7, v = rings[k];
      const sheer = 1 + 0.3 * Math.max(0, (t - 0.5) * 2) ** 2 + 0.08 * (1 - t);
      const w = (B / 2) * u * (0.12 + 0.88 * Math.pow(v, 0.55)); const rake = Math.max(0, t - 0.6) * v * L * 0.14;
      return [-L / 2 + t * L + rake, v * H * sheer, side * w];
    };
    for (let k = 0; k < 3; k++) { const a = [];
      for (const s of [1, -1]) for (let i = 0; i < N; i++) { const A = pt(i, k, s), Bq = pt(i + 1, k, s), C = pt(i + 1, k + 1, s), D = pt(i, k + 1, s); s > 0 ? a.push(...A, ...Bq, ...C, ...A, ...C, ...D) : a.push(...A, ...C, ...Bq, ...A, ...D, ...C); }
      a.push(...pt(0, k, 1), ...pt(0, k + 1, 1), ...pt(0, k + 1, -1), ...pt(0, k, 1), ...pt(0, k + 1, -1), ...pt(0, k, -1)); this.add(raw(a), cols[k], { g: k === 0 ? 0.7 : 0.92, ...o }); }
    const d = []; for (let i = 0; i < N; i++) { const A = pt(i, 3, 1), Bq = pt(i + 1, 3, 1), C = pt(i + 1, 3, -1), D = pt(i, 3, -1); for (const q of [A, Bq, C, D]) q[1] -= H * 0.1; d.push(...A, ...Bq, ...C, ...A, ...C, ...D); }
    return this.add(raw(d), cols[3] ?? cols[2], { ink: false });
  }
  geometry(filter) {
    const ps = filter ? this.parts.filter(filter) : this.parts, n = ps.reduce((a, p) => a + p.n, 0);
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), sw = new Float32Array(n * 2); let o = 0;
    for (const p of ps) { pos.set(p.pos, o * 3); nor.set(filter ? smooth(p) : p.nor, o * 3); col.set(p.col, o * 3); sw.set(p.sw, o * 2); o += p.n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (!filter) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(sw, 2)); return g;
  }
}
function raw(a) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); g.computeVertexNormals(); return g; }
function flip(g) { for (const k of ['position', 'normal', 'color']) { const A = g.attributes[k]; if (!A) continue; const a = A.array; for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; } } }
// Averages face normals by position so the inverted hull has no gaps.
function smooth({ pos, n }) {
  const map = new Map(), key = (i) => `${Math.round(pos[i * 3] * 500)},${Math.round(pos[i * 3 + 1] * 500)},${Math.round(pos[i * 3 + 2] * 500)}`, keys = [], out = new Float32Array(n * 3);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromArray(pos, i * 3); b.fromArray(pos, i * 3 + 3).sub(a); c.fromArray(pos, i * 3 + 6).sub(a); b.cross(c).normalize();
    for (let j = 0; j < 3; j++) { const k = key(i + j); keys.push(k); let e = map.get(k); if (!e) map.set(k, e = { s: new THREE.Vector3(), l: [] });
      if (!e.l.some((q) => q.dot(b) > 0.95)) { e.l.push(b.clone()); e.s.add(b); } }
  }
  for (let i = 0; i < n; i++) { const v = map.get(keys[i]).s, l = v.length() || 1; out[i * 3] = v.x / l; out[i * 3 + 1] = v.y / l; out[i * 3 + 2] = v.z / l; }
  return out;
}

export class Stage {
  constructor(scene) {
    this.scene = scene; this.root = new THREE.Group(); this.root.name = 'stage'; scene.add(this.root);
    this.U = { uTime: { value: 0 } }; this.ticks = []; this.trash = []; this.front = []; this.prev = { fog: scene.fog, background: scene.background };
    GLOBAL.uDim.value = 0;
  }
  onTick(f) { this.ticks.push(f); }
  // near/far are measured from the fight plane, so zooming the camera out never fogs the fighters.
  fog(color, near, far) { this.scene.fog = new THREE.Fog(color, near + 10, far + 10); this.fogR = [near, far]; this.scene.background = new THREE.Color(color); }
  lights({ sun = 0xffffff, sunI = 2.6, sunPos = [-4, 9, 7], sky = 0xffffff, ground = 0x444444, hemiI = 1.4, rim = 0xffffff, rimI = 1.6, rimPos = [5, 4, -8] }) {
    const d = this.sun = new THREE.DirectionalLight(sun, sunI); d.position.set(...sunPos).normalize().multiplyScalar(16); d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048); Object.assign(d.shadow.camera, { left: -11, right: 11, top: 7.5, bottom: -4, near: 1, far: 34 }); d.shadow.bias = -0.0006; d.shadow.normalBias = 0.03;
    const h = this.hemi = new THREE.HemisphereLight(sky, ground, hemiI), r = this.rim = new THREE.DirectionalLight(rim, rimI); r.position.set(...rimPos);
    this.root.add(d, d.target, h, r); this.sunBase = sunI; this.hemiBase = hemiI;
  }
  // Injects time, dimming, optional sway and extra snippets in a built-in material.
  patch(m, { sway = 0, pars = '', body = '', emi = '', vert = '', uniforms = {}, dim = true } = {}) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.U, GLOBAL, uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aSway; uniform float uTime; varying vec3 vW;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\n${sway ? `{ float sw=aSway.x; transformed.x += sw*(sin(uTime*${sway.toFixed(2)}+aSway.y)+.5*sin(uTime*${(sway * 2.3).toFixed(2)}+aSway.y*2.1)); transformed.z += sw*.5*cos(uTime*${(sway * 0.8).toFixed(2)}+aSway.y); }` : ''}\n${vert}\n vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uTime,uDim; uniform vec3 uDimColor; varying vec3 vW;\n${pars || body ? NOISE : ''}\n${pars}`)
        .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 emi_=vec3(0.);\n${body}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += emi_;`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${emi}\n${dim ? DIM_FRAG : ''}`);
    };
    const key = `w${sway}|${pars}|${body}|${emi}|${vert}|${dim}`; m.customProgramCacheKey = () => key; return m;
  }
  mesh(geo, mat, parent = this.root) { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; }
  // front: hide while the camera is close. kind: 'toon' lit, 'flat' unlit with fog, 'glow' unlit without fog
  build(b, { kind = 'toon', ink = 0, inkColor = 0x0b0d1a, sway = 0, cast = false, receive = false, parent = this.root, mat = {}, side, front = false } = {}) {
    if (!b.parts.length) return null;
    const o = { vertexColors: true, side: side ?? THREE.FrontSide, ...mat };
    const m = kind === 'toon' ? toon(0xffffff, o) : new THREE.MeshBasicMaterial({ ...o, fog: kind === 'flat', toneMapped: false });
    const mesh = this.mesh(b.geometry(), this.patch(m, { sway }), parent); mesh.castShadow = cast; mesh.receiveShadow = receive;
    if (ink) { const im = this.patch(new THREE.MeshBasicMaterial({ color: inkColor, side: THREE.BackSide }), { sway, vert: `transformed += normal*${ink.toFixed(4)};` }); this.mesh(b.geometry((p) => p.ink), im, mesh); }
    if (front) this.front.push(mesh); b.parts = []; return mesh;
  }
  shader({ vert, frag, uniforms = {}, ...o }) {
    return new THREE.ShaderMaterial({ uniforms: { ...this.U, ...GLOBAL, ...uniforms }, fog: false, vertexShader: `uniform float uTime;\n${vert}`,
      fragmentShader: `uniform float uTime,uDim; uniform vec3 uDimColor;\n${NOISE}\n${frag}`, ...o });
  }
  // glsl must define vec3 sky(vec2 p, vec3 d); p.y=0 is the horizon, p = tangent-plane coordinates looking down -z.
  sky(glsl, uniforms = {}) {
    const mat = this.shader({ uniforms, depthWrite: false, depthTest: false, side: THREE.BackSide,
      vert: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }',
      frag: `varying vec3 vD;\n${glsl}\nvoid main(){ vec3 d=normalize(vD); vec2 p=d.xy/max(.15,-d.z); gl_FragColor=vec4(sky(p,d),1.);\n#include <colorspace_fragment>\n${DIM_FRAG} }` });
    const m = this.mesh(new THREE.SphereGeometry(10, 24, 16), mat); m.frustumCulled = false; m.renderOrder = -100; return m;
  }
  // body: may read vW (world pos) and write diffuseColor.rgb and emi_
  floor(color, { w = 160, z0 = 40, z1 = -60, y = 0, pars = '', body = '', uniforms = {} } = {}) {
    const g = new THREE.PlaneGeometry(w, z0 - z1).rotateX(-Math.PI / 2); g.translate(0, y, (z0 + z1) / 2);
    g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = this.mesh(g, this.patch(toon(color), { pars, body, uniforms })); m.receiveShadow = true; return m;
  }
  // Billboarded stepped glows. list: [x,y,z,size,color,intensity,flicker]
  halos(list, parent = this.root) {
    const n = list.length, P = [], C = [], A = [], c = new THREE.Color();
    for (const [x, y, z, s, col, i = 0.5, f = 0] of list) { c.set(col); c.r *= i; c.g *= i; c.b *= i; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); C.push(c.r, c.g, c.b); A.push(u, v, s, f); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 4));
    const m = this.mesh(g, this.shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vert: `attribute vec3 aC; attribute vec4 aA; varying vec3 vC; varying vec2 vU; void main(){ vU=aA.xy; float f=1.; if(aA.w>0.) f=.62+.38*sin(uTime*aA.w+position.x*3.); if(aA.w<0.) f=step(.5,fract(uTime*-aA.w+position.x*.37)); vC=aC*f;
        vec4 v=modelViewMatrix*vec4(position,1.); v.xy+=aA.xy*aA.z; gl_Position=projectionMatrix*v; }`,
      frag: `varying vec3 vC; varying vec2 vU; void main(){ float r=length(vU); float a=.34*(1.-aastep(1.,r))*(1.-r*.6)+.3*(1.-aastep(.62,r))+.36*(1.-aastep(.33,r)); gl_FragColor=vec4(sRGBTransferOETF(vec4(vC,1.)).rgb*a*(1.-uDim),1.); }` }), parent);
    m.frustumCulled = false; m.renderOrder = 5; return m;
  }
  // GPU particles in a wrapping box. len>0 draws streaks along velocity.
  motes({ n = 200, box = [24, 12, 16], center = [0, 6, -4], vel = [0, -1, 0], size = 0.03, len = 0, color = 0xffffff, alpha = 0.6, wobble = 0, additive = false, soft = false }) {
    const r = rng(n + 7), P = [], A = [];
    for (let i = 0; i < n; i++) { const p = [r(), r(), r()], s = r(); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(...p); A.push(u, v, s); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(A, 3));
    const V = (a) => ({ value: new THREE.Vector3(...a) });
    const m = this.mesh(g, this.shader({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uBox: V(box), uCen: V(center), uVel: V(vel), uP: { value: new THREE.Vector4(size, len, alpha, wobble) }, uCol: { value: new THREE.Color(color) } },
      vert: `attribute vec3 aA; uniform vec3 uBox,uCen,uVel; uniform vec4 uP; varying vec2 vU; varying float vF; void main(){ vU=aA.xy; float sp=.7+.6*aA.z;
        vec3 q=fract(position+uVel*uTime*sp/uBox); vF=smoothstep(0.,.08,q.y)*smoothstep(1.,.92,q.y); vec3 w=(q-.5)*uBox+uCen; w.x+=uP.w*sin(uTime*.9+aA.z*40.); w.y+=uP.w*.5*cos(uTime*.7+aA.z*60.);
        vec4 v=viewMatrix*vec4(w,1.); vec2 dir=normalize((mat3(viewMatrix)*uVel).xy+vec2(0.,1e-4)); float s=uP.x*(.6+.8*aA.z);
        v.xy += uP.y>0. ? dir*aA.y*uP.y*sp + vec2(-dir.y,dir.x)*aA.x*s : aA.xy*s; gl_Position=projectionMatrix*v; }`,
      frag: `uniform vec4 uP; uniform vec3 uCol; varying vec2 vU; varying float vF; void main(){ float a=uP.y>0.?1.-abs(vU.y):${soft ? '1.-length(vU)' : '1.-aastep(.9,length(vU))'}; if(a<=.01) discard; gl_FragColor=vec4(uCol,clamp(a,0.,1.)*uP.z*vF*(1.-uDim*.7));\n#include <colorspace_fragment>\n}` }));
    m.frustumCulled = false; m.renderOrder = 6; return m;
  }
  // Canvas-drawn sign or backdrop texture.
  canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.trash.push(t); return t; }
  card(tex, w, h, x, y, z, { r = [0, 0, 0], lit = false, parent, fog = true, transparent = false, color = 0xffffff } = {}) {
    const g = new THREE.PlaneGeometry(w, h); g.setAttribute('aSway', new THREE.BufferAttribute(new Float32Array(8), 2));
    const m = this.mesh(g, this.patch(lit ? toon(color, { map: tex, transparent }) : new THREE.MeshBasicMaterial({ color, map: tex, fog, transparent, toneMapped: false })), parent); m.position.set(x, y, z); m.rotation.set(...r); return m;
  }
  sign(text, { bg = '#0b0d1a', fg = '#f4ead2', w = 256, h = 96, size = 64, border } = {}) {
    return this.canvas(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); }
      g.fillStyle = fg; g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4, w - 24); });
  }
  // Translucent light cone, blended in display space so alpha reads as brightness, from origin along +x (rotate the returned mesh).
  beam(length, r0, r1, color, alpha, parent = this.root) {
    const g = new THREE.CylinderGeometry(r1, r0, length, 20, 1, true).rotateZ(-Math.PI / 2).translate(length / 2, 0, 0);
    const m = this.mesh(g, this.shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: new THREE.Color(color) }, uA: { value: alpha } },
      vert: 'varying float vL; varying vec3 vN,vV; void main(){ vL=uv.y; vec4 v=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-v.xyz; gl_Position=projectionMatrix*v; }',
      frag: 'uniform vec3 uCol; uniform float uA; varying float vL; varying vec3 vN,vV; void main(){ float e=abs(dot(normalize(vN),normalize(vV))); float a=uA*(1.-vL)*(.35+.65*smoothstep(.12,.5,e)); gl_FragColor=vec4(sRGBTransferOETF(vec4(uCol,1.)).rgb*a*(1.-uDim),1.); }' }), parent);
    m.renderOrder = 4; m.frustumCulled = false; return m;
  }
  update(dt, time, camera) {
    this.U.uTime.value = time; if (camera && this.scene.fog && this.fogR) { const d = camera.position.z; this.scene.fog.near = d + this.fogR[0]; this.scene.fog.far = d + this.fogR[1]; }
    if (camera) for (const m of this.front) m.visible = camera.position.z > 6.4 && camera.position.y > 1.15; // low foreground dressing steps aside for close-ups
    for (const f of this.ticks) f(dt, time, camera);
  }
  dispose() {
    this.root.traverse((o) => { o.geometry?.dispose(); if (o.material) for (const m of [].concat(o.material)) m.dispose(); if (o.isLight) o.dispose(); if (o.isInstancedMesh) o.dispose(); });
    for (const t of this.trash) t.dispose(); this.trash = []; this.ticks = []; this.root.removeFromParent(); this.root.clear();
    this.scene.fog = this.prev.fog ?? null; this.scene.background = this.prev.background ?? null; GLOBAL.uDim.value = 0;
  }
}
