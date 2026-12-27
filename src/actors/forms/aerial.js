// AERIAL: stick insect of lattice radio mast. Four stilt legs, two truss arms, speaker chest, caged plasma head, cable tail.
import * as THREE from 'three';
import { Batch, ball, cone, plate, loft, mix, shade, ring, V, rng, lathe, cyl, slab, DynTube } from './kit.js';
import { Base } from './base.js'; import { Limb } from './rig.js';
// lattice mast hanging down -y
export function truss(b, L, w0, w1, n, c, c2, o = {}) {
  const C = [], N = 3; for (let i = 0; i <= n; i++) { const u = i / n, w = w0 + (w1 - w0) * u; C.push(Array.from({ length: N }, (_, j) => { const a = j / N * 6.283 + .5; return [Math.cos(a) * w, -u * L, Math.sin(a) * w]; })); }
  for (let j = 0; j < N; j++) { b.rod(C[0][j], C[n][j], o.r || .022, c, { n: 5, r2: (o.r || .022) }); for (let i = 0; i < n; i++) { b.rod(C[i][j], C[i + 1][(j + 1) % N], .011, c2, { n: 4 }); b.rod(C[i][j], C[i][(j + 1) % N], .012, c2, { n: 4 }); } } return b;
}
export class Aerial extends Base {
  constructor(pal, front) {
    super(pal, front, {
      hip: 1.78, stance: .75, hipZ: .55, cam: .35, layY: .3, crouch: .75, stride: 1.1, guard: { a: [1.15, 2.05, .6], b: [.8, 2.35, .7] }, poses: { kick: [{ k: [.8, 1.4, .3] }, {}] },
      front: { crown: [[.42, 1.42, 0, -.2, 1, 0, .5], [.36, 1.36, .2, -.3, .9, .6, .42], [.36, 1.36, -.2, -.3, .9, -.6, .42], [0, .72, 0, -.9, .6, 0, .55], [-.3, .3, 0, -.8, .8, 0, .55], [.1, .85, .14, -.7, .6, .6, .45], [.1, .85, -.14, -.7, .6, -.6, .45]], halo: { p: [.2, 1.0, 0], r: .85 }, streak: { r: 1.05, y: 1.8 } },
    });
    const { body, armor, glow, accent } = this.pal, st = mix(body, 0xffffff, .12), st2 = mix(body, armor, .55), dk = shade(body, -.1), r = rng(9), b = new Batch();
    // abdomen: long tapered mast running back & down, thorax mast rising forward
    const mb = new Batch(); truss(b, .001, .1, .1, 1, st, st2);
    const seg = (A, B, w0, w1, n) => { const d = V(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(); const q = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d.normalize()); const pt = (i, j) => { const u = i / n, w = w0 + (w1 - w0) * u, a = j / 4 * 6.283 + .785; return V(Math.cos(a) * w, -u * L, Math.sin(a) * w).applyQuaternion(q).add(V(...A)).toArray(); }; for (let j = 0; j < 4; j++) { b.rod(pt(0, j), pt(n, j), .024, st, { n: 5 }); for (let i = 0; i < n; i++) { b.rod(pt(i, j), pt(i + 1, (j + 1) % 4), .012, st2, { n: 4 }); b.rod(pt(i, j), pt(i, (j + 1) % 4), .014, st, { n: 4 }); } } };
    seg([-.12, .0, 0], [-1.15, .28, 0], .16, .05, 6); seg([-.1, .02, 0], [.36, .95, 0], .13, .15, 5);
    b.add(slab(.42, .3, .36, .05), dk, { p: [-.08, .02, 0], c2: body }); b.add(slab(.2, .1, .38, .02), armor, { p: [-.08, .14, 0] }); for (let i = 0; i < 4; i++) b.add(ball(.025, 6, 5), i % 2 ? glow : accent, { p: [.14, .0, -.12 + i * .08], glow: 1, ink: 0 });
    // insulator discs along abdomen; beacon at tail tip
    for (let i = 0; i < 4; i++) { const u = .3 + i * .19; b.add(lathe([[0, -.03], [.15 - i * .02, -.03], [.17 - i * .022, 0], [.09, .03], [0, .03]], 14), armor, { p: [-.12 - u * 1.03, u * .28, 0], r: [0, 0, 1.3] }); } b.add(ball(.075, 10, 8), accent, { p: [-1.2, .3, 0], glow: .95 }); b.rod([-1.15, .28, 0], [-1.35, .75, 0], .012, st, { n: 4 }); b.add(ball(.035, 8, 6), accent, { p: [-1.35, .75, 0], glow: 1 });
    // speaker chest
    const spk = (p, R, ry) => { const o = { r: [0, ry, -Math.PI / 2 - .12], order: 'YXZ' }; b.add(cyl(R * 1.08, R * .7, .2, 18), dk, { p, ...o, c2: body }); const f = V(1, -.12, 0).applyAxisAngle(V(0, 1, 0), ry).normalize(), q = (k) => [p[0] + f.x * k, p[1] + f.y * k, p[2] + f.z * k]; b.add(ring(R, .035, 26, 6), armor, { p: q(.1), r: [0, Math.PI / 2 + ry, 0] }); b.add(lathe([[R * .92, 0], [R * .75, -.02], [R * .35, -.1], [0, -.11]].reverse(), 20), 0x1a1822, { p: q(.12), ...o, ink: 0 }); b.add(ring(R * .62, .014, 22, 5), glow, { p: q(.105), r: [0, Math.PI / 2 + ry, 0], glow: .9, ink: 0 }); b.add(ball(R * .3, 12, 8), glow, { p: q(.06), glow: .75, ink: .4 }); };
    spk([.4, .52, 0], .27, 0); spk([.36, .82, .22], .15, -.45); spk([.36, .82, -.22], .15, .45); this.spk = true;
    for (const s of [1, -1]) { b.add(ball(.11, 10, 8), dk, { p: [.2, .82, s * .24] }); b.rod([.2, .7, 0], [.2, .82, s * .26], .035, st); b.rod([.1, .6, s * .1], [-.25, 1.35, s * .3], .01, st2, { n: 4 }); b.add(ball(.034, 8, 6), accent, { p: [-.25, 1.36, s * .3], glow: 1 }); for (let i = 0; i < 4; i++) { const u = .45 + i * .15; b.rod([.1 - .35 * u - .1, .6 + .75 * u, s * (.1 + .2 * u)], [.1 - .35 * u + .1, .6 + .75 * u + .03, s * (.1 + .2 * u)], .007, st2, { n: 4 }); } }
    this.mk(b, this.body, { ink: .013 });
    // head: plasma ball in wire cage
    this.head = new THREE.Group(); this.body.add(this.head); this.head.position.set(.42, 1.16, 0); const h = new Batch();
    for (let i = 0; i < 6; i++) h.add(ring(.3, .014, 30, 5), st2, { r: [0, i / 6 * Math.PI, 0] }); for (const y of [-.17, 0, .17]) h.add(ring(Math.sqrt(.09 - y * y), y ? .012 : .022, 28, 5), y ? st2 : armor, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }); h.add(cyl(.09, .12, .07, 10), dk, { p: [0, .3, 0] }); h.add(cyl(.12, .09, .1, 10), dk, { p: [0, -.31, 0] }); h.rod([0, .32, 0], [0, .55, 0], .013, st); h.add(ball(.04, 8, 6), accent, { p: [0, .57, 0], glow: 1 });
    for (const s of [1, -1]) { h.rod([.05, .3, s * .05], [.55, .5, s * .32], .01, st, { n: 5 }); h.rod([.55, .5, s * .32], [.78, .36, s * .42], .008, st, { n: 4 }); h.add(ball(.032, 8, 6), accent, { p: [.78, .36, s * .42], glow: 1 }); } this.mk(h, this.head, { ink: .011 });
    const pl = new Batch(); pl.add(ball(.21, 26, 18), glow, { roil: .05 }); this.plasma = this.mk(pl, this.head, { ink: 0, mat: this.k.fxMat('plasma', { side: THREE.FrontSide }), shadow: false }); const co = new Batch(); co.add(ball(.06, 12, 8), 0xffffff, { glow: 1, ink: 0 }); for (const s of [1, -1]) co.add(ball(.034, 8, 6), 0x101018, { p: [.215, .02, s * .08], s: [.5, 1.7, 1], ink: 0 }); this.core = this.mk(co, this.head, { ink: 0 });
    // arcs inside / sparks: bolt lines on arms handled by front. arms:
    const beacon = (B, y, R = .05) => { B.add(cyl(R * 1.1, R * 1.3, .05, 8), dk, { p: [0, y + .05, 0] }); B.add(ball(R, 9, 7), accent, { p: [0, y, 0], glow: .95 }); };
    const arm = () => { const u = new Batch(), l = new Batch(), e = new Batch(); truss(u, .82, .085, .06, 6, st, st2, { r: .019 }); l.add(ball(.075, 10, 8), armor); truss(l, .86, .06, .035, 7, st, st2, { r: .017 }); e.add(cyl(.05, .06, .1, 8), dk, { p: [0, -.02, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.094; e.add(loft([[Math.cos(a) * .03, -.03, Math.sin(a) * .03], [Math.cos(a) * .14, -.16, Math.sin(a) * .14], [Math.cos(a) * .05, -.36, Math.sin(a) * .05]], [.022, .02, .004], { seg: 8, rad: 5 }), st, { c2: armor }); } e.add(ball(.055, 10, 8), glow, { p: [0, -.16, 0], glow: 1 }); return this.limb(u, l, e, .82, .86, { hint: -1, stretch: 1.4, ink: .012 }); };
    this.aR = arm(); this.aL = arm();
    const leg = () => { const u = new Batch(), l = new Batch(); truss(u, .95, .07, .055, 6, st, st2, { r: .019 }); beacon(l, .1, .055); l.add(ball(.07, 10, 8), armor); truss(l, 1.95, .055, .03, 13, st, st2, { r: .017 }); l.add(lathe([[0, .06], [.05, .05], [.11, -.02], [.12, -.05], [0, -.05]], 10), dk, { p: [0, -1.97, 0] }); l.add(cyl(.04, .05, .14, 8), accent, { p: [0, -1.78, 0], glow: .3 }); return this.limb(u, l, null, .95, 1.95, { hint: 1, stretch: 1.15, ink: .012 }); };
    this.legs = [leg(), leg(), leg(), leg()]; this.B = [V(0, 0, 0), V(0, 0, 0)];
    this.cab = []; for (let i = 0; i < 3; i++) { const T = new DynTube(this.k, 16, 6, (u) => .022 + (u > .93 ? .025 : 0), [dk, accent, glow][i], { ink: .01, glow: i === 2 ? .5 : 0 }); this.rig.add(T.mesh); this.cab.push(T); }
    this.anchorAt('chest', this.body, .4, .55, 0); this.anchorAt('head', this.head); this.anchorAt('handR', this.aR.end, 0, -.2, 0); this.anchorAt('handL', this.aL.end, 0, -.2, 0); this.buildFront();
  }
  update(f, dt, time) {
    const c = this.begin(f, dt, time), t = this.time; this.head.rotation.set(Math.sin(t * 1.3) * .12, -(c.twist + c.cam) * .8, c.hp + c.lean * .7); const s = 1 + .08 * Math.sin(t * 13) * (this.surge ? 1.5 : .5) + .25 * Math.max(0, c.en) * .8; this.plasma.scale.setScalar(Math.min(1.35, s)); this.core.scale.setScalar(1.05 + .1 * Math.sin(t * 19)); this.head.position.y = 1.16 + Math.sin(t * 2.2) * .025;
    this.bp(this.aR.S, .2, .82, .26); this.bp(this.aL.S, .2, .82, -.26); this.aR.pole.set(-.5, .8, .7); this.aL.pole.set(-.5, .8, -.7); this.aR.solve(this.R); this.aL.solve(this.L);
    // tripod-ish insect gait: rear pair mirrors the opposite front foot
    this.B[0].set(c.flx - .95 + .1, c.fly * .9, .85); this.B[1].set(c.frx - .95 + .1, c.fry * .9, -.85); if (this.m.s > .1 || this.m.w > .1) { this.B[0].x = Math.min(this.B[0].x, -.35); this.B[1].x = Math.min(this.B[1].x, -.35); this.B[0].y *= .2; this.B[1].y *= .2; } const L = this.legs, F = [this.FR, this.FL, this.B[0], this.B[1]]; this.FR.x += .3; this.FL.x += .3; 
    for (let i = 0; i < 4; i++) { const z = i % 2 ? -1 : 1, rear = i > 1; F[i].y += .06; this.bp(L[i].S, rear ? -.22 : .06, .05, z * .16); L[i].pole.set(rear ? -.55 : .5, 1.1, z * .85); L[i].solve(F[i]); }
    for (let i = 0; i < 3; i++) { this.bp(this.v1, -.75 - i * .15, .1 + i * .03, (i - 1) * .05); const T = this.cab[i], d = this.k.u.uDrag.value; for (let j = 0; j < 16; j++) { const u = j / 15, w = u * (.12 + .05 * i); T.set(j, this.v1.x - u * .35 + d.x * u * u * 1.4 + Math.sin(t * 2.2 - u * 4 + i * 2) * w, Math.max(.05, this.v1.y - Math.sin(u * 1.57) * (1.15 + i * .2)), this.v1.z + Math.cos(t * 1.7 - u * 4 + i) * w); } T.commit(); }
    this.finish(dt);
  }
}
