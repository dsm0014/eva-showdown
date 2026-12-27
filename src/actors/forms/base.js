// Base class for storm forms: scene graph, body transform, shared uniforms, and the SURGE / EYE front dressing.
import * as THREE from 'three';
import { Kit, Batch, loft, ball, lathe, boltGeo, mix, shade, rng, V, ring, cyl } from './kit.js';
import { Motion } from './motion.js';
import { Limb, tmpObj, orient } from './rig.js';

export class Base {
  // cfg extends Motion cfg with: hip (body height), front:{crown:[[x,y,z,dx,dy,dz,len]..], on:'body'|Object3D name, halo:{p,r}, streak:{y,r}}
  constructor(pal, front, cfg) {
    this.cfg = cfg; this.front = front; this.surge = front !== 'eye'; this.k = new Kit(pal, this.surge ? 'surge' : 'eye'); this.pal = this.k.pal;
    this.root = new THREE.Group(); this.rig = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.rig); this.rig.add(this.body); this.body.rotation.order = 'ZYX'; this.rig.rotation.order = 'ZYX';
    this.m = new Motion(cfg, this.surge); this.time = 0; this.anchors = {}; this.v1 = V(0, 0, 0); this.v2 = V(0, 0, 0); this.flick = 0; this.pa = this.surge ? 1 : .45;
    this.k.u.uRoil.value = this.surge ? 1.45 : .8;
  }
  mk(b, parent, o) { const m = this.k.mesh(b, o); if (parent) parent.add(m); return m; }
  // two-bone limb from batches (upper, lower, end)
  limb(u, l, e, lu, ll, o = {}) { const L = new Limb(this.rig, this.k.mesh(u, o), this.k.mesh(l, o), e ? this.k.mesh(e, o) : null, lu, ll, o); return L; }
  anchorAt(name, parent, x = 0, y = 0, z = 0) { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); this.anchors[name] = o; return o; }
  bp(out, x, y, z) { return out.set(x, y, z).applyMatrix4(this.body.matrix); }
  begin(f, dt, time) {
    const m = this.m, c = m.c, u = this.k.u; const hs = f.hitstop > 0 ? .15 : 1; this.time += dt * (this.surge ? 1.55 : .7) * hs; const t = this.time; m.update(f, dt, t); this.f = f;
    this.root.rotation.y = m.yaw; this.rig.rotation.set(0, m.spin, c.lay); this.rig.position.set(c.lay > .3 ? .9 * Math.min(1, c.lay / 1.4) : 0, c.ly0, 0); this.rig.scale.set(c.sw, c.sq, c.sw);
    this.body.position.set(c.bx, this.cfg.hip + c.by, 0); this.body.rotation.set(c.roll, c.twist + c.cam, -c.lean * (this.cfg.leanK ?? 1)); this.body.position.y = Math.max(this.cfg.minY ?? 0, this.body.position.y); this.body.updateMatrix();
    u.uTime.value = t; u.uPulse.value = Math.max(-1, c.en + (this.surge ? .25 * Math.sin(t * 9) : .1 * Math.sin(t * 2)));
    const dr = u.uDrag.value, tx = THREE.MathUtils.clamp(-(f.vx || 0) * (f.facing || 1) * .05, -.45, .45) - m.v.bx * .03, ty = THREE.MathUtils.clamp(-(f.vy || 0) * .035, -.3, .35), k = 1 - Math.exp(-dt * 8); dr.x += (tx - dr.x) * k; dr.y += (ty - dr.y) * k;
    this.flick *= Math.exp(-dt * 9); if (Math.sin(t * 7.3) + Math.sin(t * 11.9 + 1) + Math.sin(t * 3.1) > (this.surge ? 1.7 : 2.45)) this.flick = 1; u.uFlick.value = Math.max(this.flick, c.en > .8 ? .8 : 0) * (this.cfg.flick ?? 1);
    if (this.rand) { this.R.set(c.rx, c.ry, c.rz); this.L.set(c.lx, c.ly, c.lz); } else { this.rand = 1; this.R = V(c.rx, c.ry, c.rz); this.L = V(c.lx, c.ly, c.lz); this.FR = V(0, 0, 0); this.FL = V(0, 0, 0); }
    this.FR.set(c.frx, c.fry, c.frz); this.FL.set(c.flx, c.fly, c.flz); return c;
  }
  finish(dt) { const t = this.time; if (this.fx) this.surge ? this.surgeFx(t) : this.eyeFx(t, dt); }

  buildFront() {
    const c = this.cfg.front, k = this.k, p = this.pal, on = c.on ? this[c.on] : this.body;
    const hot = Math.max(p.accent.r, p.accent.g, p.accent.b) < .4 ? p.glow : p.accent; // muddy accents read as dirt, not lightning
    if (this.surge) {
      const b = new Batch(); b.add(boltGeo(1, .19, .045), hot === p.glow ? shade(p.glow, -.16) : p.accent, { c2: p.glow, glow: .85 });
      const n = c.crown.length + 5; this.bolts = k.inst(b, n, { ink: .02 }); on.add(this.bolts); this.nb = c.crown.length; this.crownQ = c.crown.map((q) => ({ p: V(q[0], q[1], q[2]), d: V(q[3], q[4], q[5]).normalize(), l: q[6] }));
      const sb = new Batch(); const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 1.25; pts.push([Math.cos(a), 0, Math.sin(a)]); } sb.add(loft(pts, [.001, .012, .02, .024, .014, .001], { seg: 20, rad: 5 }), hot, { glow: 1 });
      this.streak = k.inst(sb, 7, { ink: 0 }); this.rig.add(this.streak);
    } else {
      const b = new Batch(), h = c.halo, wob = (r, a, i) => r * (1 + .014 * Math.sin(a * 3 + i * 1.3) + .006 * Math.sin(a * 5 - i * 2));
      for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j < 40; j++) { const a = j / 40 * Math.PI * 2, r = wob(h.r * (.84 + i * .15), a, i); pts.push([Math.cos(a) * r, Math.sin(a) * r, i * .02]); }
        b.add(loft(pts, [[.012, .024, .012][i], [.012, .024, .012][i]], { closed: true, seg: 90, rad: 5 }), i === 1 ? p.glow : mix(p.glow, p.armor, .5), { glow: .85, ink: .5 }); }
      for (let j = 0; j < 24; j++) { const a = j / 24 * Math.PI * 2, r = h.r * 1.14, l = j % 6 ? .05 : .13; b.rod([Math.cos(a) * r, Math.sin(a) * r, .04], [Math.cos(a) * (r + l), Math.sin(a) * (r + l), .04], j % 6 ? .008 : .016, p.glow, { glow: .85, ink: .4, n: 4 }); }
      this.halo = new THREE.Group(); this.halo.add(k.mesh(b, { ink: .016, shadow: false })); on.add(this.halo); this.halo.position.set(...h.p);
      const d = new Batch(); d.add(lathe([[0, -.1], [.045, -.085], [.062, -.045], [.05, 0], [.022, .06], [0, .13]], 10), p.glow, { c2: mix(p.glow, 0xffffff, .6), glow: .55 }); this.drops = k.inst(d, 18, { ink: .014 }); this.rig.add(this.drops);
    }
    this.fx = true;
  }
  // unit vector towards the camera side (+z world), expressed in `parent` space
  camDir(parent) { parent.updateWorldMatrix(true, false); const e = parent.matrixWorld.elements; return (this.n ||= V(0, 0, 1)).set(e[2], e[6], e[10]).normalize(); }
  surgeFx(t) {
    const o = tmpObj, c = this.m.c, en = Math.max(0, c.en), n = this.nb, tick = Math.floor(t * 11);
    this.camDir(this.bolts.parent);
    for (let i = 0; i < n; i++) { const q = this.crownQ[i], j = Math.sin(tick * 12.9 + i * 78.2) * 43758.5, r = j - Math.floor(j); o.position.copy(q.p); this.v2.copy(q.d).negate(); this.v1.crossVectors(q.d, this.n).normalize(); orient(o.quaternion, this.v2, this.v1); o.rotateZ((r - .5) * .2); const w = 1.1 + .35 * r + .2 * q.l; o.scale.set((i % 2 ? 1 : -1) * w, 1.25 * q.l * (.85 + .3 * r + .3 * Math.min(1.4, en)), 1); if (o.scale.x < 0) { o.scale.x = -o.scale.x; o.rotateY(Math.PI); } o.updateMatrix(); this.bolts.setMatrixAt(i, o.matrix); }
    const s = this.cfg.front.streak || {}, R = s.r || 1.1, Y = s.y || 1.7;
    for (let i = 0; i < 5; i++) { const h = (x) => { const v = Math.sin((tick >> 1) * 3.7 * x + i * 51.3 * x) * 9543.5; return v - Math.floor(v); }; const a = h(1) * 6.28, on = h(2.3) > .55 - en * .3 ? 1 : 0; o.position.set(Math.cos(a) * R * .75, (h(1.7) - .5) * 1.5 + (s.by || .3), Math.sin(a) * R * .75); o.rotation.set(h(3.1) * 6, h(4.3) * 6, h(5.7) * 6); o.scale.set(.6 * on, on * (.35 + .35 * h(6.1)), .6 * on); o.updateMatrix(); this.bolts.setMatrixAt(n + i, o.matrix); }
    this.bolts.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 7; i++) { const u = (t * .55 + i / 7) % 1; o.position.set(c.bx, .25 + u * (Y + 1.1) + c.by * .5, 0); o.rotation.set(Math.sin(i * 2.1) * .28, -t * (5.5 + i * .7) - i * 2.4, Math.cos(i * 1.7) * .28); const r = R * (.85 + .3 * Math.sin(i * 3.3)) * (.6 + .6 * Math.sin(u * 3.14)); o.scale.set(r, .6 + 1.8 * Math.sin(u * 3.14), r); o.updateMatrix(); this.streak.setMatrixAt(i, o.matrix); }
    this.streak.instanceMatrix.needsUpdate = true;
  }
  eyeFx(t) {
    const o = tmpObj, c = this.m.c, h = this.cfg.front.halo, s = this.cfg.front.streak || {}, R = (s.r || 1.1) * 1.08; const y = (this.m.c.cam / (this.cfg.cam || .35));
    this.halo.rotation.set(0, -c.cam - c.twist - y * .22, 0); this.halo.children[0].rotation.z = t * .22; const op = 1 + .04 * Math.sin(t * 1.7) + .16 * c.open; this.halo.scale.set(op, op, 1);
    this.camDir(this.halo.parent); this.halo.position.set(...h.p).addScaledVector(this.n, -.45); this.halo.updateMatrix();
    for (let i = 0; i < 18; i++) { const z = .55 * (1 + .12 * Math.sin(t * 2 + i));
      if (i < 9) { const a = t * .32 + i / 9 * Math.PI * 2, r = h.r * 1.0; o.position.set(Math.cos(a) * r, Math.sin(a) * r, .07).applyMatrix4(this.halo.matrix); if (this.halo.parent === this.body) o.position.applyMatrix4(this.body.matrix); }
      else { const a = -t * .5 + i / 9 * Math.PI * 2; o.position.set(c.bx * .8 + Math.cos(a) * R, (s.y || 1.6) * .8 + c.by * .5 + Math.sin(a * 2 + t * .4) * .12, Math.sin(a) * R); }
      o.rotation.set(0, 0, 0); o.scale.set(z, z, z); o.updateMatrix(); this.drops.setMatrixAt(i, o.matrix); }
    this.drops.instanceMatrix.needsUpdate = true;
  }
  dispose() { this.root.removeFromParent(); this.k.dispose(); }
}
// arc of crown spikes helper: centre, radius, start/end angle in the z-y plane (0 = +z, PI/2 = up)
export function crownArc(cx, cy, cz, r, a0, a1, n, l0, l1, back = -.35) { const out = []; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = a0 + (a1 - a0) * u, m = Math.sin(u * Math.PI); out.push([cx, cy + Math.sin(a) * r, cz + Math.cos(a) * r, back, Math.sin(a), Math.cos(a), (l0 + (l1 - l0) * m) * (i % 2 ? .68 : 1)]); } return out; }
