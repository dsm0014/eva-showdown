// HUMANS: ten procedurally modelled, cel-shaded fighters. See human/ for geometry kit, builders and the pose library.
import * as THREE from 'three';
import { byId } from '../data/cast.js';
import { toon, INK } from './toon.js';
import { makeCtx, gearUp, FACE_W, D, clamp, lerp, smooth } from './human/body.js';
import { drawFace, EXPR } from './human/face.js';
import { BUILDERS } from './human/cast.js';
import { CH, NCH, mixPose, poseSet } from './human/poses.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), m4 = new THREE.Matrix4(), eul = new THREE.Euler();
const easeOut = (t) => 1 - (1 - t) ** 3, easeIO = (t) => t * t * (3 - 2 * t);
const SWAP = (() => { const s = new Int16Array(NCH), g = new Float32Array(NCH).fill(1); for (const k in CH) { const i = CH[k]; s[i] = i; const o = k.length > 1 && k[0] === 'L' ? 'R' + k.slice(1) : k[0] === 'R' ? 'L' + k.slice(1) : null; if (o && CH[o] !== undefined) s[i] = CH[o]; } for (const k of ['px', 'hy', 'hr', 'sy', 'sr', 'ny', 'nr', 'spin']) g[CH[k]] = -1; return { s, g }; })();

let inkMat = null; // ink with per-vertex width, shared by every human
function inkM() {
  if (inkMat) return inkMat;
  inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 3 });
  inkMat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float inkw;\nvarying float vFace;').replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * inkw * 0.0078;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFace = -dot(normalize(transformedNormal), normalize(-mvPosition.xyz));'); // three negates transformedNormal for BackSide
    // cloth that skinning turned inside out would show its hull as a black patch: a real hull fragment has its normal facing away
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFace;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vFace > 0.3) discard;'); };
  inkMat.customProgramCacheKey = () => 'humanInk'; return inkMat;
}

export function createHuman(id, skinIndex = 0) { return new Human(id, skinIndex); }

class Human {
  constructor(id, skinIndex) {
    const data = byId[id], sk = data.skins[skinIndex] || data.skins[0], b = BUILDERS[id];
    this.id = id; this.data = data; this.skin = sk;
    const c = this.c = makeCtx(b.cfg(sk.gear), sk.human, sk.gear); c.form = sk.form;
    b.build(c); gearUp(c); c.rig.finish();
    this.root = new THREE.Group(); this.root.name = 'human:' + id;
    this.turn = new THREE.Group(); this.root.add(this.turn);
    this.scale = data.build.height / 1.75; this.turn.scale.setScalar(this.scale); this.turn.add(c.rig.bones.hips);
    this.disposables = []; this.#meshes(b);
    this.B = c.rig.bones; this.ps = poseSet(id);
    this.cur = new Float32Array(this.ps.st); this.from = new Float32Array(this.cur); this.tgt = new Float32Array(this.cur); this.tmp = new Float32Array(NCH); this.mir = new Float32Array(NCH);
    this.state = null; this.key = ''; this.blend = 1; this.blendT = 0.1; this.clock = Math.random() * 5 + 1; this.gait = 0; this.yaw = null; this.last = V(); this.fresh = true; this.stow = 0;
    this.expr = ''; this.nextBlink = 2; this.v0 = 5; this.hitAlt = 0; this.st = 0; this.lieY = c.cfg.torso[4][2] - 0.1 + (id === 'static' ? 0.12 : 0) + (id === 'sunniva' ? 0.05 : 0);
    this.dummy = { state: 'idle', t: 0, facing: 1, y: 0 };
    this.pose(this.ps.st); this.yaw = Math.PI / 2; this.#apply(1, 1 / 60, 0); this.setExpr('neutral');
  }
  #meshes(b) {
    const { B, rig, cfg, hc, pal } = this.c, S = rig.skeleton, add = (geo, mat, order = 0, shadow = false) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(S, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = order; m.castShadow = shadow; this.turn.add(m); return m; };
    const main = B.build('main'); this.disposables.push(main);
    this.mat = toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide, emissive: 0xffffff, emissiveIntensity: 0 });
    this.body = add(main, this.mat, 0, true); this.body.receiveShadow = false; add(main, inkM()).userData.isInk = true;
    const g = B.build('glow'); if (g) { this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); add(g, this.glowMat); this.disposables.push(g, this.glowMat); }
    const cl = B.build('clear'); if (cl) { this.clearMat = toon(0xffffff, { vertexColors: true, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffffff, emissiveIntensity: 0.06 }); add(cl, this.clearMat, 3); this.disposables.push(cl, this.clearMat); }
    const f = B.build('face'), p = f.attributes.position, uv = new Float32Array(p.count * 2), w = FACE_W * cfg.headS;
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - hc[0]) / (w * (cfg.headW || 1)) + 0.5; uv[i * 2 + 1] = (p.getY(i) - hc[1] + 0.03 * cfg.headS) / w + 0.5; }
    f.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.faceTex = drawFace({ ...b.face(pal), skin: pal.skin });
    this.faceMat = toon(0xffffff, { map: this.faceTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, emissive: 0xffffff, emissiveIntensity: 0 });
    add(f, this.faceMat, 1); this.disposables.push(f, this.faceTex, this.faceMat, this.mat);
  }

  setExpr(e) { const m = this.facing < 0 ? -1 : 1, k = e + m; if (k === this.expr) return; this.expr = k; const i = EXPR[e], t = this.faceTex; t.repeat.set(m / 3, 0.5); t.offset.set((i % 3) / 3 + (m < 0 ? 1 / 3 : 0), i < 3 ? 0.5 : 0); }
  setFlash(a) { this.mat.emissiveIntensity = this.faceMat.emissiveIntensity = a * 0.9; if (this.clearMat) this.clearMat.emissiveIntensity = 0.06 + a * 0.8; }
  anchor(name) { const o = V(); const m = this.facing < 0; const b = name === 'chest' ? this.B.chest : name === 'head' ? this.B.head : name === 'handL' ? (m ? this.B.handR : this.B.handL) : (m ? this.B.handL : this.B.handR);
    b.updateWorldMatrix(true, false); if (name === 'chest') o.set(0, 0.12, 0.05); else if (name === 'head') o.set(0, 0.13, 0); else o.set(0, -0.06, 0); return b.localToWorld(o); }
  dispose() { this.root.removeFromParent(); for (const d of this.disposables) d.dispose(); this.c.rig.skeleton.dispose(); }

  pose(p) { this.cur.set(p); this.blend = 1; }

  // ---- state -> target pose
  update(f, dt = 1 / 60, time) {
    f = f || this.dummy; dt = Math.min(dt, 0.05); const frozen = f.hitstop > 0, P = this.ps, T = this.tgt, t = f.t || 0; this.clock += frozen ? 0 : dt;
    const face = f.facing === -1 ? -1 : 1; if (face !== this.facing) { this.facing = face; this.expr = ''; }
    const st = f.state || 'idle', key = st + (f.move ? f.move.id + f.move.anim : '');
    if (key !== this.key || t < this.lastT) {
      const re = key === this.key; this.key = key; this.state = st;
      this.from.set(this.cur); const wrap = (k) => { let v = this.from[CH[k]] % 360; if (v > 180) v -= 360; if (v < -180) v += 360; this.from[CH[k]] = v; }; wrap('spin'); wrap('hp');
      this.blend = 0; this.blendT = { attack: 0.055, hit: 0.035, crouchhit: 0.035, launch: 0.05, block: 0.05, crouchblock: 0.05, idle: 0.16, walkF: 0.12, walkB: 0.12, crouch: 0.09, jump: 0.07, dash: 0.05, backdash: 0.05, knockdown: 0.07, getup: 0.14, grabbed: 0.06, grabbing: 0.07, ko: 0.08, win: 0.3, lose: 0.3, ascend: 0.12, revert: 0.12, intro: 0.001 }[st] ?? 0.1;
      if (st === 'hit') this.hitAlt = (this.hitAlt + 1) % 3; if (st === 'launch' || st === 'ko') { this.v0 = Math.max(0.01, f.vy || 0); this.hp0 = this.from[CH.hp]; }
    }
    this.lastT = t; let expr = 'neutral'; this.frameT = t;
    switch (st) {
      case 'idle': T.set(P.st); P.idle(T, this.clock); break;
      case 'walkF': case 'walkB': this.#walk(T, f, dt, st === 'walkF' ? 1 : -1, frozen); break;
      case 'crouch': T.set(P.crouch); T[CH.py] += Math.sin(this.clock * 3) * 0.006; T[CH.sp] += Math.sin(this.clock * 3) * 1.2; break;
      case 'jump': { const vy = f.vy ?? Math.cos(t * 0.09); if (t < 4 && !(f.y > 0.05)) { T.set(P.crouch); T[CH.py] = -0.24; } else { mixPose(T, P.fall, P.rise, smooth(-3.5, 3.5, vy)); mixPose(T, T, P.air, Math.exp(-((vy / 2.5) ** 2)) * 0.8); } break; }
      case 'dash': { T.set(P.dash); const k = Math.sin(clamp(t / 16) * Math.PI); T[CH.pz] += k * 0.05; T[CH.Lfy] += k * 0.07; break; }
      case 'backdash': { T.set(P.backdash); const k = Math.sin(clamp(t / 18) * Math.PI); T[CH.Lfy] += k * 0.08; T[CH.Rfy] += k * 0.1; T[CH.py] += k * 0.05; break; }
      case 'attack': expr = 'attack'; this.#attack(T, f); break;
      case 'block': case 'crouchblock': { T.set(P[st]); const k = Math.exp(-t / 5); T[CH.pz] -= k * 0.06; T[CH.hp] -= k * 6; expr = 'hurt'; if (t > 14) expr = 'neutral'; break; }
      case 'hit': case 'crouchhit': { expr = 'hurt'; const a = st === 'crouchhit' ? P.crouchhit : [P.hitHigh, P.hitLow, P.hitHigh][this.hitAlt], b = st === 'crouchhit' ? P.crouch : P.st; mixPose(T, b, a, t < 5 ? 1.12 - t * 0.02 : Math.max(0.12, Math.exp(-(t - 5) / 16))); if (this.hitAlt === 2 && st === 'hit') { T[CH.nr] *= -1.6; T[CH.ny] += 34; T[CH.sy] *= -1.4; } break; }
      case 'launch': expr = 'hurt'; this.#air(T, f, t); break;
      case 'knockdown': { expr = t < 16 ? 'hurt' : 'ko'; T.set(P.lie); this.#lie(T, t); break; }
      case 'getup': { expr = 'neutral'; const a = clamp(t / 26); if (a < 0.45) { mixPose(T, P.lie, P.sit, easeIO(a / 0.45)); if (a < 0.12) this.#lie(T, 60); } else if (a < 0.75) mixPose(T, P.sit, P.crouch, easeIO((a - 0.45) / 0.3)); else mixPose(T, P.crouch, P.st, easeIO((a - 0.75) / 0.25)); break; }
      case 'grabbing': { expr = 'attack'; T.set(P.grabbing); const k = Math.min(1, t / 14); T[CH.hp] -= k * 10; T[CH.Lu] += k * 0.22; T[CH.Ru] += k * 0.22; T[CH.sp] -= k * 8; break; }
      case 'grabbed': { expr = 'hurt'; T.set(P.grabbed); const w = this.clock * 13; T[CH.Lfz] += Math.sin(w) * 0.1; T[CH.Rfz] -= Math.sin(w) * 0.1; T[CH.nr] += Math.sin(w * 0.7) * 6; break; }
      case 'ascend': { const k = smooth(12, 26, t); expr = k > 0.5 ? 'attack' : 'neutral'; mixPose(T, P.gather, P.ascend, k * (1 + 0.12 * Math.sin(clamp((t - 18) / 14) * Math.PI))); const s = Math.sin(this.clock * 46) * (t < 20 ? 1.6 : 0.8); T[CH.hr] += s; T[CH.sr] -= s; T[CH.py] += Math.sin(this.clock * 3) * 0.02 * k; break; }
      case 'revert': { expr = 'hurt'; if (t < 30) mixPose(T, P.ascend, P.kneel, easeIO(clamp(t / 16))); else mixPose(T, P.kneel, P.st, easeIO(clamp((t - 30) / 18))); T[CH.sp] += Math.sin(this.clock * 7) * 2; break; }
      case 'intro': { const s = t / 60, end = P.intro[P.intro.length - 1][0] + 0.75; this.#seq(T, P.intro, s, 0.28); if (s > end) { this.tmp.set(P.st); P.idle(this.tmp, this.clock); mixPose(T, T, this.tmp, easeIO(clamp((s - end) / 0.35))); } expr = s > 1 && s < end ? (this.data.boss ? 'neutral' : 'win') : 'neutral'; break; }
      case 'win': { expr = t > 24 ? 'win' : 'neutral'; this.#seq(T, P.win, t / 60, 0.3); const c = this.clock; T[CH.py] += Math.sin(c * 2.2) * 0.005; T[CH.sp] += Math.sin(c * 2.2) * 1.3; T[CH.nr] += Math.sin(c * 1.1) * 2.5; if (this.id === 'bastian' && t > 60) { const h = Math.abs(Math.sin(c * 7)); T[CH.py] += h * 0.012; T[CH.sp] -= h * 4; } if (this.id === 'wick' && t > 60) T[CH.Rf] += Math.sin(c * 9) * 0.03; if (this.id === 'marisol' && t > 70) { const h = Math.abs(Math.sin(c * 5)); T[CH.py] += h * 0.05; T[CH.Lfp] += h * 30; T[CH.Rfp] += h * 30; T[CH.Ru] -= (1 - h) * 0.1; } if (this.id === 'static' && t > 50) { const h = Math.abs(Math.sin(c * 4)); T[CH.np] += h * 8; T[CH.py] -= h * 0.02; } break; }
      case 'lose': { expr = 'ko'; mixPose(T, P.st, P.kneel, easeIO(clamp(t / 36))); T[CH.sp] += Math.sin(this.clock * 3.4) * 2.5; break; }
      case 'ko': { expr = 'ko'; if (f.y > 0.06) this.#air(T, f, t); else { const k = clamp(t / 26); if (this.from[CH.hp] < -50) { T.set(P.lie); this.#lie(T, t); } else if (k < 0.5) { mixPose(T, P.hitHigh, P.sit, easeIO(k * 2) * 0.55); T[CH.hp] = lerp(-18, -48, k * 2); T[CH.pz] = -0.2 * k; } else { mixPose(T, P.sit, P.lie, easeIO(k * 2 - 1)); T[CH.hp] = lerp(-48, -90, easeIO(k * 2 - 1)); this.#lie(T, (t - 26)); } } break; }
      default: T.set(P.st); P.idle(T, this.clock);
    }
    if (!frozen) { this.blend = Math.min(1, this.blend + dt / this.blendT); if (st === 'attack' && f.phase >= 1) this.blend = 1; }
    if (this.blend < 1) mixPose(this.cur, this.from, T, easeOut(this.blend)); else this.cur.set(T);
    // face
    if (expr === 'neutral') { this.nextBlink -= dt; if (this.nextBlink < 0) { expr = 'blink'; if (this.nextBlink < -0.11) this.nextBlink = 1.4 + Math.random() * 3.5; } }
    this.setExpr(expr);
    // turning swings through the camera side
    const goal = face * Math.PI / 2; if (this.yaw === null || this.fresh) this.yaw = goal; else { const d = goal - this.yaw; this.yaw += Math.sign(d) * Math.min(Math.abs(d), Math.max(dt * 6, Math.abs(d) * (1 - Math.exp(-dt * 22)))); }
    if (this.glowMat) this.glowMat.color.setScalar(0.92 + 0.14 * Math.sin(this.clock * 9) * Math.sin(this.clock * 5.3));
    const shake = frozen && /hit|launch|grabbed/.test(st) ? Math.sin((f.hitstop || 0) * 2.6) * 0.022 : 0; this.turn.position.x = shake;
    this.#apply(face, dt, f.y ?? this.root.position.y);
  }
  #lie(T, t) { T[CH.py] = -0.79 + this.lieY + 0.0; if (t < 14 && t >= 0) { const k = Math.sin(clamp(t / 14) * Math.PI) * (1 - t / 20); T[CH.py] += k * 0.1; T[CH.Lfy] += k * 0.28; T[CH.Rfy] += k * 0.22; T[CH.Lu] += k * 0.3; T[CH.Lf] += k * 0.5; T[CH.Rf] += k * 0.4; T[CH.np] += k * 16; } }
  #air(T, f, t) {
    const P = this.ps; T.set(P.limp); const v = f.vy ?? (1 - t / 22) * this.v0; if (v > this.v0) this.v0 = v;
    const pr = clamp((this.v0 - v) / (2 * this.v0 + 0.01)), full = this.v0 > 5.2;
    T[CH.hp] = full ? lerp(-35, -450, pr ** 0.92) : lerp(-32, -98, pr); if (!full && this.v0 < 0.5) T[CH.hp] = -80;
    T[CH.hy] = -14 + Math.sin(t * 0.12) * 16; T[CH.Lu] += Math.sin(t * 0.3) * 0.16; T[CH.Ru] += Math.cos(t * 0.27) * 0.16; T[CH.Lfz] += Math.sin(t * 0.22) * 0.1; T[CH.Rfz] -= Math.sin(t * 0.22) * 0.1;
    T[CH.pdu] = -Math.cos(T[CH.hp] * D); T[CH.pdf] = -Math.sin(T[CH.hp] * D); // held things tumble along
    T[CH.py] = lerp(-0.55, -0.02, smooth(0.0, 1.0, f.y || 0)) + this.lieY * 0.5;
  }
  #seq(T, list, s, bl) { let i = 0; while (i < list.length - 1 && s > list[i + 1][0]) i++; T.set(list[i][1]); const k = i < list.length - 1 ? smooth(list[i + 1][0] - bl, list[i + 1][0], s) : 1; if (i < list.length - 1 && k > 0) mixPose(T, T, list[i + 1][1], k); }
  #walk(T, f, dt, dir, frozen) {
    const P = this.ps, g = P.gait, A = g.walk, vx = Math.abs(f.vx || 0) * (f.vx > 30 ? 1 / 60 : 1); T.set(P.st);
    if (!frozen) this.gait += dir * Math.PI * (vx > 0.1 ? clamp(vx / this.scale / (2 * A), 1.2, 4.6) : 2.1) * dt;
    const p = this.gait * 1, step = (sd, ph) => { const c = Math.cos(ph), s = Math.sin(ph); T[CH[sd + 'fz']] = T[CH[sd + 'fz']] * 0.55 + c * A; const l = Math.max(0, -s) * g.lift; T[CH[sd + 'fy']] += l; T[CH[sd + 'fp']] = lerp(T[CH[sd + 'fp']], -10, smooth(0.3, 1, c)) + Math.max(0, -c) * 28 + l * 120; };
    step('L', p); step('R', p + Math.PI);
    T[CH.py] += Math.cos(p * 2) * -0.014 - 0.02; T[CH.hp] += dir > 0 ? 4 : -4; T[CH.hy] += Math.cos(p) * -7; T[CH.sy] += Math.cos(p) * 11; T[CH.hr] += Math.sin(p) * 1.6; T[CH.Lf] -= Math.cos(p) * 0.06; T[CH.Rf] += Math.cos(p) * 0.06; T[CH.Lu] += Math.sin(p * 2) * 0.02; T[CH.Ru] -= Math.sin(p * 2) * 0.02;
    if (this.id === 'static') { T[CH.np] += Math.abs(Math.sin(p)) * 10; T[CH.sr] += Math.sin(p) * 6; } if (this.id === 'bastian') T[CH.hr] += Math.sin(p) * 3.5; if (this.id === 'osei') { T[CH.Rf] += Math.cos(p) * 0.08; T[CH.pdf] = -Math.cos(p) * 0.22; }
  }
  #attack(T, f) {
    const ph = f.phase || 0, A = this.ps.anims[f.move?.anim] || this.ps.anims.jab, C = this.cur; let s; const mv = f.move || {}, air = f.y > 0.05 || /^f?j/.test(mv.id || ''), low = /^f?2/.test(mv.id || '');
    const back = air ? this.ps.fall : low ? this.ps.crouch : this.ps.st, strike = A.s, settle = A.f || A.s;
    if (ph < 1) { const w = ph < 0.62 ? easeOut(ph / 0.62) : 1; mixPose(T, A.base, A.a, w * (1 + 0.06 * Math.sin(ph * 9))); if (ph > 0.68) { s = ((ph - 0.68) / 0.32) ** 2.2 * 0.8; mixPose(T, T, strike, s); if (A.spin) T[CH.spin] = A.a[CH.spin] + s * 70; } }
    else if (ph < 2) {
      const k = ph - 1; s = k < 0.22 ? lerp(0.86, 1.1, easeOut(k / 0.22)) : lerp(1.1, 1, smooth(0.22, 0.5, k)); mixPose(T, A.a, strike, s); if (A.f) mixPose(T, T, settle, smooth(0.35, 1, k));
      if (A.spin) T[CH.spin] = 56 + (A.spin - 56) * k; if (A.tele) { T[CH.spin] = 60 + 480 * k; T[CH.sq] = Math.sin(k * Math.PI) * 0.86; T[CH.py] += Math.sin(k * Math.PI) * 0.12; }
      if (A.run) { const r = (f.t || 0) * 0.62; T[CH.Lfz] = Math.cos(r) * 0.42; T[CH.Rfz] = -Math.cos(r) * 0.42; T[CH.Lfy] = Math.max(0, Math.sin(r)) * 0.2; T[CH.Rfy] = Math.max(0, -Math.sin(r)) * 0.2; T[CH.Lfp] = 20 + Math.max(0, -Math.cos(r)) * 45; T[CH.Rfp] = 20 + Math.max(0, Math.cos(r)) * 45; }
      if (A.flurry && k < 0.72) { const r = k / 0.72 * 5, i = r | 0, u = smooth(0, 0.45, r - i) * (1 - smooth(0.7, 1, r - i) * 0.5), B = this.ps.anims[['jab', 'cross', 'upper', 'jab', 'heavy'][i]], pz = lerp(0.05, 0.2, k); mixPose(T, B.a, B.s, u * 1.05); T[CH.pz] += pz; T[CH.st] = 1; T[CH.Lfz] = 0.42; T[CH.Rfz] = -0.3; T[CH.Lfy] = T[CH.Rfy] = 0; }
    } else { const k = ph - 2, e = easeIO(clamp((k - 0.12) / 0.88)); mixPose(T, settle, back, e); if (A.spin) T[CH.spin] = A.spin; if (A.tele) T[CH.spin] = 540 + 180 * easeOut(clamp(k * 2)), T[CH.sq] = 0; T[CH.st] = k < 0.55 ? strike[CH.st] : 0; }
    if (air && A.base !== this.ps.air) { const K = this.ps.air, w = 1; for (const c of ['Lfo', 'Lfy', 'Lfz', 'Lfp', 'Rfo', 'Rfy', 'Rfz', 'Rfp']) if (!(A === this.ps.anims.kick && c[0] === 'R')) T[CH[c]] = lerp(T[CH[c]], K[CH[c]], w); T[CH.py] = Math.max(T[CH.py], -0.02); }
  }

  // ---- pose -> bones
  #world(b, q) { b.wq.copy(q); b.quaternion.copy(b.par.wq).invert().multiply(q); }
  #place(b) { b.wp.copy(b.lp).applyQuaternion(b.par.wq).add(b.par.wp); }
  #lean(out, pit, rol, yaw) { return out.setFromAxisAngle(AX, pit * D).multiply(q3.setFromAxisAngle(AZ, rol * D)).multiply(q3.setFromAxisAngle(AY, yaw * D)); }
  #apply(face, dt, y) {
    const B = this.B, c = this.c, cfg = c.cfg; let p = this.cur;
    if (face < 0) { const m = this.mir; for (let i = 0; i < NCH; i++) m[i] = p[SWAP.s[i]] * SWAP.g[i]; p = m; }
    const g = (k) => p[CH[k]], turn = this.turn; const dyaw = this.yaw - (this.lastYaw ?? this.yaw); this.lastYaw = this.yaw; turn.rotation.y = this.yaw;
    const sq = g('sq'), S = this.scale; turn.scale.set(S * (1 - sq), S * (1 + sq * 0.35), S * (1 - sq));
    const spin = g('spin') * D, qs = this.qs || (this.qs = Q()); qs.setFromAxisAngle(AY, spin);
    const hp = g('hp'), hy = g('hy'), hr = g('hr'), sp = g('sp'), sy = g('sy'), sr = g('sr');
    const hips = B.hips; hips.wp.set(g('px'), 0.93 + g('py'), g('pz')).applyQuaternion(qs); this.#lean(q1, hp, hr, hy); hips.wq.copy(qs).multiply(q1);
    const legs = [['L', 1], ['R', -1]], lloc = g('lloc');
    // feet first: if a planted foot is out of reach, sink the hips rather than let it slide
    for (const [s, sd] of legs) {
      const b = B['foot' + s], tg = b.tg || (b.tg = V()), q = b.tq || (b.tq = Q()), pole = b.pl || (b.pl = V()), fy = g(s + 'fy');
      eul.set(g(s + 'fp') * D, sd * g(s + 'fw') * D, 0, 'YXZ'); q.setFromEuler(eul); pole.set(sd * (g(s + 'fk') + Math.sin(g(s + 'fw') * D) * 0.7), 0.42, 1);
      t1.set(sd * g(s + 'fo'), fy, g(s + 'fz')).add(t2.set(0, cfg.ankle, -0.092).applyQuaternion(q)); // ankle from ball contact
      if (lloc > 0.001) { t3.set(sd * g(s + 'fo'), fy - 0.93 + 0.08, g(s + 'fz')).applyQuaternion(hips.wq).add(hips.wp); t4.copy(t1).applyQuaternion(qs); tg.copy(t4).lerp(t3, lloc); q2.copy(hips.wq).multiply(q); q1.copy(qs).multiply(q); q.copy(q1).slerp(q2, lloc); t3.copy(pole).applyQuaternion(hips.wq); pole.applyQuaternion(qs).lerp(t3, lloc); if (tg.y < 0.05) tg.y = 0.05; }
      else { tg.copy(t1).applyQuaternion(qs); q.premultiply(qs); pole.applyQuaternion(qs); }
    }
    if (lloc < 0.5) for (let it = 0; it < 2; it++) for (const [s] of legs) { if (g(s + 'fy') > 0.03) continue; const b = B['foot' + s]; t1.copy(B['leg' + s].lp).applyQuaternion(hips.wq).add(hips.wp); const dx = t1.x - b.tg.x, dz = t1.z - b.tg.z, L = 0.812, h = Math.sqrt(Math.max(0.01, L * L - dx * dx - dz * dz)), over = t1.y - b.tg.y - h; if (over > 0) hips.wp.y -= over; }
    hips.position.copy(hips.wp); hips.quaternion.copy(hips.wq);
    for (const [s] of legs) this.#leg(s);
    // spine
    this.#lean(q1, hp + sp * 0.5, hr + sr * 0.5, hy + sy * 0.5); q1.premultiply(qs); this.#place(B.spine); this.#world(B.spine, q1);
    this.#lean(q1, hp + sp, hr + sr, hy + sy); q1.premultiply(qs); this.#place(B.chest); this.#world(B.chest, q1);
    const nl = g('nloc'); eul.set(g('np') * D, (g('ny') - face * 4 * (1 - nl)) * D, g('nr') * D, 'YXZ'); q1.setFromEuler(eul); q2.copy(qs).multiply(q1); if (nl > 0.001) q2.slerp(q1.premultiply(B.chest.wq), nl);
    this.#place(B.neck); q1.copy(B.chest.wq).slerp(q2, 0.45); this.#world(B.neck, q1); this.#place(B.head); this.#world(B.head, q2);
    for (const [s, sd] of legs) this.#arm(s, sd, g, qs);
    this.#props(g, qs, face, dt);
    this.#strands(dt, dyaw, y);
    this.fresh = false;
  }
  #leg(s) {
    const B = this.B, u = B['leg' + s], l = B['shin' + s], f = B['foot' + s], a = 0.41, b = l.lp.length() && f.lp.length(); this.#place(u);
    t1.copy(f.tg).sub(u.wp); let d = t1.length(); const mx = (a + b) * 0.998; if (d > mx) { t1.multiplyScalar(mx / d); d = mx; } if (d < 0.2) d = 0.2; t1.normalize();
    const pole = t2.copy(f.pl).addScaledVector(t1, -f.pl.dot(t1)).normalize(), ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const x = t3.crossVectors(pole, t1).normalize(); t4.copy(t1).multiplyScalar(ca).addScaledVector(pole, sa); // thigh direction
    this.#basis(q1, x, t4); this.#world(u, q1); this.#place(l); t5.copy(t1).multiplyScalar(d).add(u.wp).sub(l.wp).normalize(); this.#basis(q1, x, t5); this.#world(l, q1); this.#place(f); this.#world(f, f.tq);
    const toe = B['toe' + s]; this.#place(toe); // ball of the foot stays flat while the heel lifts
    q1.copy(f.tq); eul.setFromQuaternion(f.tq, 'YXZ'); if (eul.x > 0 && eul.x < 1.4 && f.wp.y < 0.24) { q2.setFromAxisAngle(AX, -eul.x * 0.85); q1.multiply(q2); } this.#world(toe, q1);
  }
  #basis(q, x, down) { const y = t2.copy(down).negate(), z = V0.crossVectors(x, y); m4.makeBasis(x, y, z); return q.setFromRotationMatrix(m4); }
  #arm(s, sd, g, qs) {
    const B = this.B, u = B['arm' + s], l = B['fore' + s], h = B['hand' + s], ch = B.chest, a = 0.26, b = 0.245, L = a + b, loc = g('loc'); this.#place(u);
    t1.set(sd * g(s + 'o'), g(s + 'u'), g(s + 'f')).multiplyScalar(L); const pole = t5.set(sd * g(s + 'po'), g(s + 'pu'), g(s + 'pf'));
    if (loc > 0.001) { t2.copy(t1).applyQuaternion(ch.wq); t3.copy(pole).applyQuaternion(ch.wq); t1.applyQuaternion(qs).lerp(t2, loc); pole.applyQuaternion(qs).lerp(t3, loc); } else { t1.applyQuaternion(qs); pole.applyQuaternion(qs); }
    // the shoulder reaches after the hand
    let d = t1.length(); const ext = smooth(0.7, 1, d / L); t2.copy(t1).multiplyScalar(1 / (d || 1)); u.wp.addScaledVector(t2, ext * 0.05); u.wp.y += Math.max(0, t2.y) * smooth(0.4, 1, d / L) * 0.03;
    u.position.copy(t3.copy(u.wp).sub(ch.wp).applyQuaternion(q1.copy(ch.wq).invert()));
    if (d > L * 0.995) d = L * 0.995; if (d < 0.12) d = 0.12; t1.copy(t2);
    pole.addScaledVector(t1, -pole.dot(t1)).normalize(); const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sa = Math.sqrt(1 - ca * ca), x = t3.crossVectors(t1, pole).normalize();
    t4.copy(t1).multiplyScalar(ca).addScaledVector(pole, sa); this.#basis(q1, x, t4); this.#world(u, q1); this.#place(l); t4.copy(t1).multiplyScalar(d).add(u.wp).sub(l.wp).normalize(); this.#basis(q1, x, t4);
    const tw = -sd * g(s + 't') * D; q1.multiply(q2.setFromAxisAngle(AY, tw * 0.4)); this.#world(l, q1); this.#place(h);
    q1.multiply(q2.setFromAxisAngle(AY, tw * 0.6)).multiply(q2.setFromAxisAngle(AX, g(s + 'x') * D)); this.#world(h, q1);
    const cu = g(s + 'c'), k = this.id === 'bastian' ? 0.85 : 1; for (const [n, r] of [['fg', 86], ['fh', 104]]) B[n + s].quaternion.setFromAxisAngle(AZ, -sd * (4 + cu * r * k) * D);
    B['th' + s].quaternion.setFromEuler(eul.set(-0.1 + cu * 0.55, 0, -sd * cu * 0.75));
  }
  #props(g, qs, face, dt) {
    const c = this.c, B = this.B, main = face > 0 ? 'R' : 'L', sd = face > 0 ? -1 : 1, h = B['hand' + main], H = c.cfg.hand; // the weapon hand is always the rear, camera-side one
    const grip = (out) => out.set(-sd * 0.03 * H, -0.068 * H, 0.004).applyQuaternion(h.wq).add(h.wp);
    const aim = (out) => { t1.set(sd * g('pdo'), g('pdu'), g('pdf')).applyQuaternion(qs).normalize(); t2.set(1, 0, 0).applyQuaternion(qs); if (Math.abs(t2.dot(t1)) > 0.95) t2.set(0, 0, 1).applyQuaternion(qs); t2.addScaledVector(t1, -t2.dot(t1)).normalize(); return this.#basis(out, t3.copy(t2), t4.copy(t1)); };
    const set = (b, p, q) => { b.wp.copy(p); b.wq.copy(q); q3.copy(B.hips.wq).invert(); b.position.copy(p).sub(B.hips.wp).applyQuaternion(q3); b.quaternion.copy(q3).multiply(q); };
    const M = c.props.main; if (M) { grip(t5); if (M.off) t5.addScaledVector(t1.set(sd, 0, 0).applyQuaternion(h.wq), M.off); aim(q1);
      const tip = t5.y + (g('pdu') / (Math.hypot(g('pdo'), g('pdu'), g('pdf')) || 1)) * M.len; if (tip < 0.012 && g('lloc') < 0.5) t5.y += 0.012 - tip > 0.3 ? 0 : 0.012 - tip; else if (t5.y < 0.05) t5.y = 0.05; set(M.bone, t5, q1); }
    const W = c.props.stow; if (W) {
      const use = clamp(g('st')) * (this.uses(W) ? 1 : 0); this.stow += clamp(use - this.stow, -dt * 9, dt * 16); const k = easeIO(clamp(this.stow)), at = W.at, pb = B[at.bone];
      const sp = W.sp || (W.sp = V()), sq = W.sq || (W.sq = Q().setFromEuler(new THREE.Euler(...(at.rot || [0, 0, 0])))); sp.set(...at.p).applyQuaternion(pb.wq).add(pb.wp); q2.copy(pb.wq).multiply(sq);
      if (at.swing) { t1.set(0, -1, 0).applyQuaternion(q2); t2.set(0, -1, 0); q3.setFromUnitVectors(t1, t2); q2.premultiply(q1.identity().slerp(q3, 0.75)); }
      if (k > 0.001) { grip(t5); aim(q1); sp.lerp(t5, k); q2.slerp(q1, k); } const qq = this.q9 || (this.q9 = Q()); qq.copy(q2); set(W.bone, sp, qq);
    }
  }
  uses(W) { const a = this.key; if (!a.startsWith('attack') && !a.startsWith('intro')) return false; if (a.startsWith('intro')) return true; for (const u of W.use) if (a.endsWith(u)) return true; return false; }

  // ---- cloth, hair, cables
  #strands(dt, dyaw, y) {
    const c = this.c, B = this.B, r = this.root.position, S = this.scale; const mx = (r.x - this.last.x) / S, my = (r.y - this.last.y) / S; this.last.copy(r);
    const reset = this.fresh || Math.abs(mx) > 0.6 || Math.abs(my) > 0.8, cy = Math.cos(-this.yaw), sn = Math.sin(-this.yaw), dx = mx * cy * 0.75, dz = -mx * sn * 0.75, dy = my * 0.55, ca = Math.cos(-dyaw * 0.8), sa = Math.sin(-dyaw * 0.8), floor = 0.012 - (y || 0) / S, N = clamp(Math.round(dt * 60), 1, 3), wind = this.clock;
    const cap = this.caps || (this.caps = { legs: [['legL', 'shinL', 0.088, 0.066], ['legR', 'shinR', 0.088, 0.066], ['shinL', 'footL', 0.066, 0.055], ['shinR', 'footR', 0.066, 0.055]], arms: [['armL', 'foreL', 0.058, 0.05], ['armR', 'foreR', 0.058, 0.05], ['foreL', 'handL', 0.05, 0.045], ['foreR', 'handR', 0.05, 0.045]] });
    const tl = c.cfg.tl; t1.copy(B.shinL.wp).sub(B.shinR.wp).applyQuaternion(q1.copy(B.hips.wq).invert()); const stride = clamp(t1.z * 3.2, -1.6, 1.6);
    for (const ch of c.rig.chains) {
      const n = ch.p.length, P = ch.p, O = ch.q, pw = ch.par.wq, pp = ch.par.wp, R = ch.R || (ch.R = P.map(() => V()));
      for (let i = 0; i < n; i++) R[i].copy(ch.rest[i]).applyQuaternion(pw).add(pp);
      if (ch.follow) { // skirts are carried by the thighs and shins, then relaxed by the spring
        const wl = smooth(-0.55, 0.55, Math.sin(ch.th) + Math.cos(ch.th) * stride), F = ch.follow; // front panels go with the leading leg, back panels with the trailing one
        for (let i = 1; i < n; i++) { const b = ch.bind[i], f = F * Math.min(1, i / 1.6); t4.set(0, 0, 0); for (let s = 0; s < 2; s++) { const w = s ? 1 - wl : wl; if (w < 0.01) continue; const up = s ? B.legR : B.legL, lo = s ? B.shinR : B.shinL, q = (1 - smooth(0.42, 0.62, b.y)) * smooth(-0.1, 0.65, (lo.wp.y - (s ? B.footR : B.footL).wp.y) / 0.4); t2.copy(b).sub(up.bp).applyQuaternion(up.wq).add(up.wp); if (q > 0) { t3.copy(b).sub(lo.bp).applyQuaternion(lo.wq).add(lo.wp); t2.lerp(t3, q); } t4.addScaledVector(t2, w); } R[i].lerp(t4, f); }
      }
      if (ch.pin) { t1.copy(B.foreR.wp).lerp(B.handR.wp, 0.9); R[n - 1].copy(t1); }
      if (reset) for (let i = 0; i < n; i++) { P[i].copy(R[i]); O[i].copy(R[i]); }
      else for (let i = 1; i < n; i++) for (const v of [P[i], O[i]]) { const x = v.x * ca + v.z * sa - dx, z = -v.x * sa + v.z * ca - dz; v.x = x; v.z = z; v.y -= dy; }
      P[0].copy(R[0]);
      for (let it = reset ? -24 : 0; it < N; it++) for (let i = 1; i < n; i++) {
        const v = P[i], o = O[i], vx = (v.x - o.x) * ch.damp, vy = (v.y - o.y) * ch.damp, vz = (v.z - o.z) * ch.damp; o.copy(v);
        const k = ch.k; v.x += vx + (R[i].x - v.x) * k; v.y += vy + (R[i].y - v.y) * k - ch.g; v.z += vz + (R[i].z - v.z) * k;
        if (ch.wind) { v.z -= 0.0011 * ch.wind * (1 + Math.sin(wind * 3.1 + i * 0.9)); v.x += 0.0009 * ch.wind * Math.sin(wind * 2.3 + i * 1.3 + ch.len[0] * 40); }
        if (ch.hit) {
          if (ch.hit === 'torso') { this.#push(v, B.hips.wp, B.chest.wp, 0.15 * (c.cfg.torso[4][2] / 0.103), 0.14 * (c.cfg.torso[4][2] / 0.103), ch.r); this.#push(v, B.chest.wp, B.neck.wp, 0.14 * (c.cfg.torso[4][2] / 0.103), 0.08, ch.r); this.#push(v, B.legL.wp, B.shinL.wp, 0.1 * tl, 0.08 * tl, ch.r); this.#push(v, B.legR.wp, B.shinR.wp, 0.1 * tl, 0.08 * tl, ch.r); }
          else for (const [a, b, ra, rb] of cap[ch.hit]) this.#push(v, B[a].wp, B[b].wp, ra * (ch.hit === 'legs' ? tl : 1), rb * (ch.hit === 'legs' ? tl : 1), ch.r);
        }
        t1.copy(v).sub(P[i - 1]); const d = t1.length() || 1e-4, l = ch.len[i - 1]; v.copy(P[i - 1]).addScaledVector(t1, (ch.follow ? clamp(d, l * 0.85, l * 1.5) : l) / d);
        if (ch.hit === 'legs') { for (const [a, b, ra, rb] of cap.legs) this.#push(v, B[a].wp, B[b].wp, ra * tl, rb * tl, ch.r); }
        if (!ch.wind && !ch.pin) { const m = (ch.max || 0.12) * i + 0.03; t1.copy(v).sub(R[i]); const e = t1.length(); if (e > m) v.copy(R[i]).addScaledVector(t1, m / e); } // never let cloth flip inside out
        if (v.y < floor) v.y = floor;
      }
      if (ch.pin) P[n - 1].copy(R[n - 1]);
      q3.copy(pw).invert();
      for (let i = 0; i < n - 1; i++) { const b = ch.bones[i]; t1.copy(ch.dir[i]).applyQuaternion(pw); t2.copy(P[i + 1]).sub(P[i]); if (ch.follow) b.scale.y = t2.length() / ch.len[i]; t2.normalize(); q1.setFromUnitVectors(t1, t2).multiply(pw); b.position.copy(P[i]).sub(pp).applyQuaternion(q3); b.quaternion.copy(q3).multiply(q1); }
    }
  }
  #push(v, a, b, ra, rb, r) { t1.copy(b).sub(a); const L = t1.lengthSq() || 1e-6; t2.copy(v).sub(a); const t = clamp(t2.dot(t1) / L); t2.addScaledVector(t1, -t); const R = lerp(ra, rb, t) + r, d = t2.lengthSq(); if (d < R * R && d > 1e-8) v.addScaledVector(t2, (R / Math.sqrt(d) - 1) * 0.9); }
}
const V0 = V();
