// ORRERY: a walking brass weather computer. Barrel cabinet, barometer face, telescoping globe arms, tripod legs, weathervane.
import * as THREE from 'three';
import { Batch, ball, cone, plate, loft, mix, shade, ring, V, rng, lathe, cyl, slab, DynTube } from './kit.js';
import { Base } from './base.js'; import { Limb } from './rig.js';
export class Orrery extends Base {
  constructor(pal, front) {
    super(pal, front, {
      hip: 1.62, stance: .55, hipZ: .5, cam: .75, layY: .55, crouch: .45, guard: { a: [.95, 1.75, .75], b: [.45, 2.1, 1.0] }, win: { a: [.4, 3.2, .9], b: [.4, 3.0, 1] },
      front: { crown: [[0, .72, .3, 0, .8, .9, .45], [0, .72, -.3, 0, .8, -.9, .45], [-.3, .72, 0, -.8, .8, 0, .6], [-.2, .74, .2, -.5, 1, .5, .65], [-.2, .74, -.2, -.5, 1, -.5, .65], [-.5, .3, .3, -.9, .3, .6, .5], [-.5, .3, -.3, -.9, .3, -.6, .5]], halo: { p: [-.2, .5, 0], r: 1.05 }, streak: { r: 1.15, y: 1.7 } },
    });
    const { body, armor, glow, accent } = this.pal, dk = shade(body, -.14), md = body, lt = armor, paper = 0xf4ead2, inkc = 0x15131c, wood = mix(accent, body, .12), b = new Batch();
    // barrel: staves + hoops + dome
    const prof = (y) => .5 + .1 * Math.cos(y * 2.0);
    b.add(lathe([[0, -.62], [.34, -.62], [.42, -.5], [.55, -.2], [.585, .1], [.55, .4], [.46, .62], [0, .62]], 20), wood, { c2: shade(wood, .07), flat: true });
    for (const [y, R] of [[-.5, .435], [-.2, .565], [.41, .56], [.61, .475]]) b.add(ring(R, .038, 28, 6), md, { p: [0, y, 0], r: [Math.PI / 2, 0, 0], c2: lt });
    b.add(lathe([[.46, 0], [.42, .08], [.28, .16], [.12, .2], [.09, .3], [0, .31]], 18), md, { p: [0, .62, 0], c2: lt });
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; b.add(ball(.024, 6, 5), lt, { p: [Math.cos(a) * .475, .61, Math.sin(a) * .475], ink: .5 }); }
    // barometer face
    const F = .63; b.add(cyl(.45, .47, .16, 28), md, { p: [F - .1, .06, 0], r: [0, 0, -Math.PI / 2], c2: lt }); b.add(ring(.45, .05, 32, 8), lt, { p: [F, .06, 0], r: [0, Math.PI / 2, 0] }); b.add(cyl(.41, .41, .02, 28), paper, { p: [F + .005, .06, 0], r: [0, 0, -Math.PI / 2], glow: .25, ink: 0 });
    for (let i = 0; i <= 20; i++) { const a = -2.2 + i / 20 * 4.4, l = i % 5 ? .045 : .1; b.rod([F + .022, .06 + Math.cos(a) * .37, Math.sin(a) * .37], [F + .022, .06 + Math.cos(a) * (.37 - l), Math.sin(a) * (.37 - l)], i % 5 ? .006 : .013, i > 14 ? 0xd1363a : inkc, { n: 4, ink: 0 }); }
    for (let i = 0; i < 10; i++) { const a = 1.0 + i / 9 * 1.2; b.add(ball(.02, 5, 4), 0xff5b45, { p: [F + .022, .06 + Math.cos(a) * .22, Math.sin(a) * .22], ink: 0, glow: .5 }); }
    // glowing valve row + side drums + paper slots
    for (let i = 0; i < 5; i++) { b.add(cyl(.032, .036, .12, 8), glow, { p: [.4 + .04 * Math.cos((i - 2) * .5), -.45, (i - 2) * .12], glow: .9, ink: .6 }); b.add(cyl(.042, .042, .03, 8), md, { p: [.4 + .04 * Math.cos((i - 2) * .5), -.53, (i - 2) * .12] }); }
    for (const s of [1, -1]) { b.add(cyl(.2, .2, .15, 18), md, { p: [-.05, .16, s * .62], r: [Math.PI / 2, 0, 0], c2: lt }); b.add(cyl(.14, .14, .19, 14), dk, { p: [-.05, .16, s * .62], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) { const a = i * 1.257; b.add(cyl(.03, .03, .2, 6), glow, { p: [-.05 + Math.cos(a) * .085, .16 + Math.sin(a) * .085, s * .625], r: [Math.PI / 2, 0, 0], glow: .7, ink: 0 }); } b.add(slab(.3, .05, .1, .015), md, { p: [-.12, -.12, s * .56] }); }
    b.add(slab(.2, .5, .5, .05), md, { p: [-.56, .02, 0], c2: lt }); for (let i = 0; i < 5; i++) b.add(slab(.04, .04, .4, .01), dk, { p: [-.67, -.14 + i * .09, 0], ink: .4 });
    b.add(lathe([[0, -.2], [.2, -.16], [.3, -.04], [.34, 0], [0, 0]], 14), md, { p: [0, -.62, 0], flat: true });
    this.mk(b, this.body, { ink: .022 });
    const nb = new Batch(); nb.add(plate([[-.025, -.12], [.025, -.12], [.03, 0], [0, .35], [-.03, 0]], .02, .004), 0xc8262e, { r: [0, Math.PI / 2, 0], glow: .3, ink: .5 }); nb.add(ball(.042, 10, 8), lt); this.needle = this.mk(nb, this.body, { ink: .012 }); this.needle.position.set(F + .05, .06, 0);
    // tape ribbons
    const tp = new Batch(); for (const s of [1, -1]) for (let k = 0; k < 2; k++) { const pts = [], L = k ? 1.0 : 1.35; for (let j = 0; j <= 10; j++) { const u = j / 10; pts.push([-.12 - u * (.35 + k * .35), -.12 - Math.sin(u * 1.7) * L * .75, s * (.62 + .16 * Math.sin(u * 5 + k))]); } tp.add(loft(pts, [.055, .055], { seg: 26, rad: 4, squash: .1 }), paper, { sway: (x, y) => { const u = Math.max(0, -.12 - y); return [.14 * u, .02 * u, .13 * u, y * 5 + k]; } }); for (let j = 1; j < 13; j++) { const u = j / 13, x = -.12 - u * (.35 + k * .35), y = -.12 - Math.sin(u * 1.7) * L * .75, q = Math.max(0, -.12 - y); tp.add(ball(.017, 5, 4), inkc, { p: [x, y, s * (.62 + .16 * Math.sin(u * 5 + k)) + (j % 3 - 1) * .0], ink: 0, s: [1.4, 1, 1.4], sway: () => [.14 * q, .02 * q, .13 * q, y * 5 + k] }); } }
    this.mk(tp, this.body, { ink: .012 });
    // weathervane head: spinning cups + arrow with a lit eye housing
    this.head = new THREE.Group(); this.body.add(this.head); this.head.position.set(0, .95, 0); const h = new Batch();
    h.rod([0, -.05, 0], [0, .52, 0], .022, dk); h.add(ball(.13, 14, 10), md, { p: [0, .1, 0], c2: lt }); h.add(cyl(.075, .09, .1, 12), dk, { p: [.12, .1, 0], r: [0, 0, -Math.PI / 2] }); h.add(ball(.066, 10, 8), glow, { p: [.16, .1, 0], glow: 1, ink: 0 });
    h.rod([-.42, .3, 0], [.42, .3, 0], .018, md); h.add(plate([[.2, .12], [0, 0], [-.2, .12], [0, -.32]].map(([x, y]) => [x * .75, y * .8]), .04, .01), 0xd1363a, { p: [.4, .3, 0], r: [0, 0, Math.PI / 2] }); h.add(plate([[0, -.02], [-.3, -.16], [-.24, 0], [-.3, .22], [-.14, .15]], .03, .01), lt, { p: [-.22, .3, 0] }); 
    h.add(plate([[-.12, 0], [.02, -.02], [.14, .05], [.12, .12], [.03, .09], [-.02, .14], [-.1, .19], [-.17, .12]], .035, .01), lt, { p: [0, .5, 0] }); // tin gull
    this.mk(h, this.head, { ink: .016 }); const cu = new Batch(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; cu.rod([0, 0, 0], [Math.cos(a) * .3, 0, Math.sin(a) * .3], .011, dk, { n: 5 }); cu.add(new THREE.SphereGeometry(.07, 10, 6, 0, Math.PI), i ? lt : glow, { p: [Math.cos(a) * .3, 0, Math.sin(a) * .3], r: [0, -a, 0] }); } this.cups = this.mk(cu, this.body, { ink: .014, mat: this.k.uber({ side: THREE.DoubleSide }) }); this.cups.position.set(0, 1.21, 0);
    // three globes on orbit rails, each with a telescoping arm
    this.glb = []; this.rods = []; const gc = [[mix(accent, glow, .35), paper], [md, glow], [paper, 0xd1363a]];
    for (let i = 0; i < 3; i++) { const g = new Batch(), R = [.25, .22, .17][i], [A, B] = gc[i], r = rng(i * 7 + 3); g.add(ball(R, 20, 14), A, { c2: shade(A, .08) }); for (let j = 0; j < 7; j++) { const y = r() * 1.4 - .7, a = r() * 6.28, q = Math.sqrt(1 - y * y); g.add(ball(1, 9, 7), B, { p: [Math.cos(a) * q * R * .82, y * R * .82, Math.sin(a) * q * R * .82], s: [R * .36, R * .28, R * .36], ink: 0 }); } g.add(ring(R * 1.28, .016, 28, 5), lt, { r: [0, 0, 0], ink: .7 }); g.add(ring(R * 1.28, .012, 28, 5), md, { r: [1.2, .3, 0], ink: .7 }); g.rod([0, -R * 1.35, 0], [0, R * 1.35, 0], .02, md); g.add(ball(.035, 8, 6), glow, { p: [0, R * 1.38, 0], glow: 1 }); const M = this.mk(g, this.rig, { ink: .018 }); this.glb.push(M); 
      const rad = (u) => .045 - Math.floor(u * 3.99) * .009; const tube = new DynTube(this.k, 12, 7, rad, md, { c2: lt, ink: .014 }); this.rig.add(tube.mesh); this.rods.push(tube); }
    this.gp = [0, 1, 2].map(() => V(1, 1.6, 0)); this.j = V(0, 0, 0);
    // legs
    const leg = () => { const u = new Batch(), l = new Batch(), f = new Batch(); u.rod([0, 0, 0], [0, -.72, 0], .04, md, { r2: .055 }); u.add(ball(.085, 10, 8), lt); u.rod([.06, -.12, 0], [.06, -.6, 0], .016, dk); u.add(cyl(.06, .06, .12, 10), dk, { p: [0, -.36, 0] }); l.add(cyl(.09, .09, .1, 12), lt, { r: [Math.PI / 2, 0, 0] }); l.add(cyl(.045, .045, .12, 8), glow, { r: [Math.PI / 2, 0, 0], glow: .8, ink: 0 }); l.rod([0, 0, 0], [0, -.6, 0], .046, md); l.rod([0, -.5, 0], [0, -1.22, 0], .026, lt); l.add(cyl(.055, .055, .06, 10), dk, { p: [0, -.6, 0] });
      f.add(lathe([[0, .1], [.05, .1], [.07, .05], [.17, .0], [.18, -.04], [0, -.04]], 10), md, { c2: lt, flat: true }); return this.limb(u, l, f, .72, 1.24, { flat: true, ink: .018, stretch: 1.25 }); };
    this.legs = [leg(), leg(), leg()]; this.FB = V(0, 0, 0);
    this.anchorAt('chest', this.body, .3, .06, 0); this.anchorAt('head', this.head, 0, .15, 0); this.anchorAt('handR', this.glb[0]); this.anchorAt('handL', this.glb[1]); this.nd = 0; this.nv = 0; this.buildFront();
  }
  update(f, dt, time) {
    const c = this.begin(f, dt, time), t = this.time, st = f.state, atk = st === 'attack' ? Math.max(this.m.w, this.m.s) : st === 'block' || st === 'crouchblock' || st === 'grabbing' || st === 'win' || st === 'ascend' ? 1 : 0; this.act = (this.act || 0) + (atk - (this.act || 0)) * (1 - Math.exp(-dt * 16));
    this.head.rotation.set(0, -c.cam - c.twist * .8 + Math.sin(t * .9) * .25 * (1 - this.act), c.lean * .8 + c.hp); this.cups.rotation.y = t * (3 + 5 * Math.max(0, c.en));
    const want = (this.surge ? .9 : -.6) + Math.sin(t * 2.3) * .3 + c.en * 1.1 + Math.sin(t * 17) * .06 * (this.surge ? 1 : 0); this.nv += ((want - this.nd) * 90 - this.nv * 7) * Math.min(dt, .03); this.nd += this.nv * Math.min(dt, .03); this.needle.rotation.x = this.nd;
    for (let i = 0; i < 3; i++) { // orbit <-> strike
      const a = t * 1.15 + i * 2.094, g = this.gp[i], x = c.bx * .8 + Math.cos(a) * 1.1, y = 1.72 + i * .22 + c.by + Math.sin(a * 1.0 + i) * .22, z = Math.sin(a) * 1.02, w = i < 2 ? this.act : this.act * .55; const T = i === 0 ? this.R : i === 1 ? this.L : this.v1.set((c.rx + c.lx) * .4, Math.max(c.ry, c.ly) * .8 + .5, 0);
      g.set(x + (T.x - x) * w, y + (T.y - y) * w, z + (T.z - z) * w); if (c.lay > .3) g.y = Math.max(.25, g.y); this.glb[i].position.copy(g); this.glb[i].rotation.set(.3, t * (1.6 - i * .3), .4); const s = 1 + (i < 2 ? c.atk * .25 : 0); this.glb[i].scale.set(s, s, s);
      const R = this.rods[i]; this.bp(this.v1, Math.cos(a) * .1, .5 - i * .12, i === 0 ? .5 : i === 1 ? -.5 : 0); if (i === 2) this.bp(this.v1, -.45, .5, 0); this.j.copy(this.v1).lerp(g, .45); this.j.y += .3 * (1 - w * .7); this.v2.copy(this.j).lerp(g, .5); R.bezier(this.v1, this.j, this.v2, g); R.commit();
    }
    const H = [[.18, -.68, .3], [.18, -.68, -.3], [-.34, -.66, 0]]; this.FB.set(-(.75) + (c.frx + c.flx) * .25, Math.max(0, Math.min(.3, Math.max(c.fry, c.fly) * .4)), 0); if (f.y > .06) this.FB.set(-.6, .5, 0);
    for (let i = 0; i < 3; i++) { const l = this.legs[i], T = i === 0 ? this.FR : i === 1 ? this.FL : this.FB; T.y += .05; this.bp(l.S, H[i][0], H[i][1], H[i][2]); l.pole.set(i === 2 ? -1 : .55, 1.1, i === 0 ? .9 : i === 1 ? -.9 : .01); l.solve(T); }
    this.finish(dt);
  }
}
