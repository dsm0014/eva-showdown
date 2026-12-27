// Limb solvers and small rig helpers. Everything is solved in rig space, no per-frame allocation.
import * as THREE from 'three';
const V3 = THREE.Vector3, d = new V3(), e = new V3(), pl = new V3(), X = new V3(), Y = new V3(), Z = new V3(), m4 = new THREE.Matrix4(), ID = new THREE.Quaternion();
// point local -Y along dir, local +X toward hint
export function orient(q, dir, hint) {
  Y.copy(dir).negate().normalize(); X.copy(hint).addScaledVector(Y, -hint.dot(Y)); if (X.lengthSq() < 1e-6) X.set(1, 0, 0.01).addScaledVector(Y, -Y.x); X.normalize(); Z.crossVectors(X, Y); m4.makeBasis(X, Y, Z); return q.setFromRotationMatrix(m4);
}
export class Limb {
  // meshes hang along -Y; hint: +1 bone front faces the pole, -1 faces away
  constructor(parent, upper, lower, end, lu, ll, { hint = 1, stretch = 1.35, flat = false } = {}) {
    Object.assign(this, { upper, lower, end, lu, ll, hs: hint, st: stretch, flat }); this.S = new V3(); this.T = new V3(); this.K = new V3(); this.H = new V3(); this.pole = new V3(1, 0, 0); this.pitch = 0;
    for (const x of [upper, lower, end]) if (x) parent.add(x);
  }
  solve(target) {
    const { S, K, H, lu, ll } = this; d.copy(target).sub(S); let L = d.length() || 1e-4; const max = (lu + ll) * .995; let k = 1;
    if (L > max) { k = Math.min(L / max, this.st); if (L > max * k) { d.multiplyScalar(max * k / L); L = max * k; } } else if (L < Math.abs(lu - ll) + .05) { const n = Math.abs(lu - ll) + .05; d.multiplyScalar(n / L); L = n; }
    H.copy(S).add(d); d.divideScalar(L); const a = lu * k, b = ll * k, x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x));
    pl.copy(this.pole).addScaledVector(d, -this.pole.dot(d)); if (pl.lengthSq() < 1e-5) pl.set(0, 1, 0); pl.normalize();
    K.copy(S).addScaledVector(d, x).addScaledVector(pl, h); e.copy(pl).multiplyScalar(this.hs);
    this.upper.position.copy(S); orient(this.upper.quaternion, d.copy(K).sub(S), e); this.upper.scale.set(1, k, 1);
    this.lower.position.copy(K); orient(this.lower.quaternion, d.copy(H).sub(K), e); this.lower.scale.set(1, k, 1);
    if (this.end) { this.end.position.copy(H); if (this.flat) { const u = Math.min(1, Math.max(0, (H.y - .22) / .5)); this.end.quaternion.copy(ID).slerp(this.lower.quaternion, u * .85); } else this.end.quaternion.copy(this.lower.quaternion); }
    return this;
  }
}
// thigh / shin / metatarsal+foot. Foot target is the toe root at ground.
export class Digi {
  constructor(parent, thigh, shin, meta, foot, lt, ls, lm) { this.limb = new Limb(parent, thigh, shin, null, lt, ls, { stretch: 1.3 }); this.meta = meta; this.foot = foot; this.lm = lm; this.ank = new V3(); this.t = new V3(); this.e = new V3(); parent.add(meta, foot); this.limb.pole.set(1, .15, 0); }
  solve(hip, toe) {
    const l = this.limb, e = this.e; l.S.copy(hip); const up = Math.min(1, Math.max(0, (toe.y - .1) / 1.2)); d.copy(hip).sub(toe).normalize(); e.set(-.62, .78, 0).lerp(d, up * .8).normalize();
    this.ank.copy(toe).addScaledVector(e, this.lm); l.solve(this.ank); this.t.copy(l.H).addScaledVector(e, -this.lm);
    this.meta.position.copy(l.H); orient(this.meta.quaternion, d.copy(e).negate(), l.pole); this.foot.position.copy(this.t); this.foot.quaternion.copy(ID).slerp(this.meta.quaternion, up * .8);
  }
}
const o = new THREE.Object3D();
// fan of panels hung along an arm: elbow K -> tip; writes `n` instance matrices from offset
export function fan(im, off, n, A, K, H, open, len, side, time, flut, spread = 1, bx = -.55, by = -1) {
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    if (u < .3) d.copy(A).lerp(K, .35 + u / .3 * .65); else d.copy(K).lerp(H, (u - .3) / .7 * 1.12);
    e.copy(H).sub(K).normalize(); pl.set(bx, by, 0).normalize(); const w = Math.pow(u, 1.5) * (.1 + .9 * open); pl.lerp(e, w).normalize();
    if (open > .01) pl.x -= (1 - u) * .7 * open; pl.y += Math.sin(time * 9 + i * .55) * flut; pl.z += side * (.05 + .1 * open); pl.normalize();
    o.position.copy(d); o.position.z += side * (.015 + i * .021); Z.set(0, 0, 1); const l = len(u, i); X.crossVectors(pl, Z).normalize(); orient(o.quaternion, d.copy(pl), X); o.scale.set(spread * (.8 + .4 * l), l, 1); o.updateMatrix(); im.setMatrixAt(off + i, o.matrix);
  }
}
export const tmpObj = o;
