// KESTREL GALE: slender raptor-woman of spiralling wind, wings of overlapping kite panels, digitigrade legs, ribbon tail.
import * as THREE from 'three';
import { Batch, ball, cone, plate, loft, mix, shade, ring, V, rng } from './kit.js';
import { Base } from './base.js'; import { Limb, Digi, fan } from './rig.js';
const N = 14;
export class Kestrel extends Base {
  constructor(pal, front) {
    super(pal, front, {
      hip: 1.55, stance: .34, hipZ: .24, cam: .3, layY: .3, crouch: .55, guard: { a: [.8, 1.95, .5], b: [.65, 2.25, .6] },
      poses: { jab: [{}, { open: .1 }], heavy: [{ open: .9 }, { open: .8 }], airkick: [{}, { open: .9 }], overhead: [{ open: 1 }, { open: .6 }], block: [{}, {}] },
      front: { crown: [[-.12, 1.42, 0, -.7, .9, 0, .55], [-.16, 1.36, .1, -.9, .6, .5, .5], [-.16, 1.36, -.1, -.9, .6, -.5, .5], [-.2, .9, .18, -.8, .5, .7, .55], [-.2, .9, -.18, -.8, .5, -.7, .55], [-.22, .65, .16, -1, .1, .6, .45], [-.22, .65, -.16, -1, .1, -.6, .45]], halo: { p: [-.3, 1.05, 0], r: .8 }, streak: { r: .85, y: 1.6 } },
    });
    const { body, armor, glow, accent } = this.pal, dk = shade(accent, -.03), lt = armor, b = new Batch();
    // torso: narrow waist, keel chest, wrapped wind bands
    b.add(loft([[-.02, -.1, 0], [-.02, .08, 0], [.04, .32, 0], [.1, .58, 0], [.06, .82, 0], [.03, 1.0, 0]], [.15, .19, .115, .25, .19, .085], { seg: 18, rad: 14, squash: (u) => 1 + .25 * Math.sin(u * 3.1) }), body, { c2: shade(body, .06) });
    b.add(plate([[-.02, -.3], [.12, -.16], [.17, .06], [.06, .22], [-.06, .1]], .1, .03), lt, { p: [.27, .6, 0], r: [0, 0, .1] }); // keel
    for (const s of [1, -1]) { b.add(plate([[-.14, -.16], [.12, -.1], [.2, .08], [.02, .17], [-.18, .1]], .05, .02), lt, { p: [.17, .68, s * .16], r: [s * -.25, s * -.7, -.1] }); b.add(plate([[-.15, 0], [.12, .1], [.2, .02], [.05, -.3], [-.12, -.42]], .05, .02), lt, { p: [0, .02, s * .2], r: [s * .25, 0, .1] }); b.add(ball(.13, 12, 9), dk, { p: [.02, .84, s * .25] }); b.add(plate([[-.16, -.06], [.12, -.1], [.2, .05], [-.06, .19], [-.32, .26]], .05, .02), lt, { p: [-.02, .9, s * .28], r: [s * -.6, s * .2, 0] }); }
    for (let i = 0; i < 3; i++) b.add(ring(.15 + .035 * i, .022, 22, 6), glow, { p: [.02 + i * .02, .2 + i * .09, 0], r: [Math.PI / 2 + .25, .1, 0], glow: .8, ink: .5 });
    b.add(ball(.065, 10, 8), glow, { p: [.36, .68, 0], glow: 1 });
    this.mk(b, this.body, { ink: .02 });
    // head: hooked visor beak, glowing eye slit, swept crest panels
    this.head = new THREE.Group(); this.body.add(this.head); this.head.position.set(.06, 1.07, 0); const h = new Batch();
    h.add(loft([[0, -.1, 0], [0, .02, 0]], [.075, .08], { seg: 2 }), dk); h.add(ball(.16, 16, 12), dk, { p: [0, .12, 0], s: [1.15, 1, .85] });
    h.add(loft([[-.12, .2, 0], [.08, .23, 0], [.27, .16, 0], [.4, .02, 0], [.4, -.09, 0]], [.09, .155, .115, .06, .004], { seg: 16, rad: 10, squash: .95 }), body, { c2: body });
    h.add(loft([[.05, .06, 0], [.2, .05, 0], [.31, .02, 0]], [.09, .06, .01], { rad: 8 }), lt);
    for (const s of [1, -1]) { h.add(plate([[-.1, .02], [.1, -.035], [.16, .0], [.02, .055]], .03, .008), glow, { p: [.13, .14, s * .118], r: [0, s * -.28, -.06], glow: 1, ink: .7 }); for (let i = 0; i < 3; i++) h.add(plate([[0, -.045], [-.34 - .1 * i, -.09], [-.6 + .1 * i, 0], [-.3, .08], [0, .05]], .022, .008), i === 1 ? glow : i ? lt : body, { p: [-.05, .19 - i * .06, s * (.07 + i * .03)], r: [0, s * (.16 + i * .16), -.5 + i * .27], sway: (x) => [0, x * -.05, x * -.06, i], glow: i === 1 ? .5 : 0 }); }
    this.mk(h, this.head, { ink: .018 });
    // arms (wing spars)
    const arm = () => { const u = new Batch(), l = new Batch(); u.add(loft([[0, .02, 0], [0, -.3, 0], [0, -.66, 0]], [.075, .085, .05]), body); u.rod([0, -.02, 0], [0, -.66, 0], .03, dk); l.add(loft([[0, .03, 0], [.02, -.2, 0], [0, -.74, 0]], [.06, .085, .042]), dk); l.add(plate([[-.02, .1], [.09, -.02], [.1, -.4], [.03, -.6], [-.01, -.5]], .1, .025), lt, { p: [.02, 0, 0] });
      for (let i = 0; i < 3; i++) l.add(loft([[0, -.72, (i - 1) * .04], [.05, -.9, (i - 1) * .075], [.12, -1.03, (i - 1) * .06]], [.026, .024, .003], { seg: 6, rad: 6 }), i === 1 ? glow : lt, { glow: i === 1 ? .6 : 0 }); return this.limb(u, l, null, .64, .74, { hint: -1, stretch: 1.45, ink: .018 }); };
    this.aR = arm(); this.aL = arm();
    // kite panels
    const p = new Batch(); p.add(plate([[0, .03], [.105, -.2], [.12, -.62], [0, -1], [-.09, -.62], [-.075, -.2]], .016, .006), 0xffffff, { c2: 0xb8b8c0, sway: (x, y) => [0, 0, y * .03, y * 2] }); p.add(plate([[0, 0], [.022, -.3], [0, -.97], [-.022, -.3]], .034, .004), 0x30303c, { ink: 0 }); p.add(plate([[-.08, -.3], [.105, -.3], [.112, -.36], [-.085, -.36]], .026, .002), 0x8a8a98, { ink: 0 });
    this.pan = this.k.inst(p, N * 2 + 10, { ink: .014, colors: true }); this.rig.add(this.pan); const cs = [body, lt, body, glow, lt];
    for (let i = 0; i < N * 2 + 10; i++) this.pan.setColorAt(i, i >= N * 2 ? cs[(i - N * 2) % 5] : cs[(i % N) % 5]);
    // legs
    const leg = (s) => { const u = new Batch(), l = new Batch(), m = new Batch(), f = new Batch();
      u.add(loft([[0, .06, 0], [.03, -.2, 0], [0, -.6, 0]], [.14, .165, .06], { rad: 12 }), body); u.add(plate([[-.12, .05], [.13, .06], [.16, -.2], [.02, -.46], [-.1, -.3]], .06, .02), lt, { p: [.03, 0, s * .1], r: [0, 0, 0] });
      l.add(loft([[0, .02, 0], [-.03, -.2, 0], [0, -.6, 0]], [.062, .08, .035]), dk); l.add(cone(.06, .3, 5), lt, { p: [.05, .1, 0], r: [0, 0, -.2] });
      m.add(loft([[0, 0, 0], [0, -.2, 0], [0, -.46, 0]], [.045, .035, .04]), glow, { glow: .35 }); m.add(loft([[-.02, .02, 0], [-.12, .12, 0], [-.2, .28, 0]], [.035, .03, .003], { seg: 6, rad: 6 }), lt);
      for (const a of [-.5, 0, .5]) f.add(loft([[0, .02, 0], [.14, .08, a * .14], [.26, .03, a * .26], [.36, -.035, a * .34]], [.045, .042, .035, .003], { seg: 8, rad: 7 }), dk, { c2: lt }); f.add(loft([[0, .02, 0], [-.1, .05, 0], [-.19, -.03, 0]], [.04, .03, .003], { seg: 6, rad: 6 }), dk);
      const M = (x) => this.k.mesh(x, { ink: .018 }); return new Digi(this.rig, M(u), M(l), M(m), M(f), .62, .62, .46); };
    this.lR = leg(1); this.lL = leg(-1);
    // ribbon tail: three long streamers, plus translucent wind helix round the legs and torso
    this.tail = new THREE.Group(); this.body.add(this.tail); this.tail.position.set(-.12, 0, 0); const tb = new Batch();
    for (let i = 0; i < 3; i++) { const z = (i - 1) * .1, pts = [], n = 9; for (let j = 0; j <= n; j++) pts.push([-j / n * (1.75 - .25 * Math.abs(i - 1)), -.0 - Math.sin(j / n * 2.2) * .35 + i * .04, z * (1 + j * .25)]); tb.add(loft(pts, [.03, .055, .07, .075, .06, .004], { seg: 30, rad: 6, squash: (u) => .16 }), [glow, body, lt][i], { sway: (x) => [0, .1 * x * x * .55, .16 * Math.abs(x), x * 3.6 + i], glow: i ? 0 : .5 }); for (let j = 1; j < 4; j++) tb.add(plate([[0, .09], [.07, 0], [0, -.09], [-.07, 0]], .02, .006), i === 1 ? lt : dk, { p: [-j * .43, -Math.sin(j * .43 / 1.7 * 2.2) * .35 + i * .04, z * (1 + j * 2.2 * .25)], sway: () => { const x = -j * .43; return [0, .1 * x * x * .55, .16 * Math.abs(x), x * 3.6 + i]; } }); }
    this.mk(tb, this.tail, { ink: .014 });
    const w = new Batch(); for (let i = 0; i < 3; i++) { const pts = []; for (let j = 0; j <= 22; j++) { const u = j / 22, a = u * 8 + i * 2.1, R = .62 - .33 * Math.sin(u * 2.6) + .1 * u; pts.push([Math.cos(a) * R, u * 2.1, Math.sin(a) * R]); } w.add(loft(pts, [.005, .07, .09, .06, .005], { seg: 60, rad: 5, squash: .2 }), mix(armor, glow, .4), { glow: .85, seed: i * .3 }); }
    this.wind = this.mk(w, this.rig, { ink: 0, mat: this.k.fxMat('mist', { op: .75 }), shadow: false });
    this.e1 = V(0, 0, 0); this.e2 = V(0, 0, 0); this.anchorAt('chest', this.body, .15, .65, 0); this.anchorAt('head', this.head, .1, .12, 0); this.anchorAt('handR', this.aR.lower, 0, -.9, 0); this.anchorAt('handL', this.aL.lower, 0, -.9, 0); this.buildFront();
    this.len = (u) => .44 + .8 * Math.pow(u, 1.2); this.tl = (u) => .55 + .3 * u;
  }
  update(f, dt, time) {
    const c = this.begin(f, dt, time), t = this.time; this.head.rotation.set(0, -(c.twist + c.cam) * .7, c.hp + c.lean * .75);
    const op = Math.min(1, Math.max(0, .24 + c.open + (f.y > .06 ? .35 : 0))), fl = .035 + .05 * Math.min(1, c.en); if (op > .5) { this.R.z += .25 * op; this.L.z -= .25 * op; }
    this.bp(this.aR.S, 0, .86, .26); this.bp(this.aL.S, 0, .86, -.26); this.aR.pole.set(-1, -.35, .45); this.aL.pole.set(-1, -.35, -.45); this.aR.solve(this.R); this.aL.solve(this.L);
    fan(this.pan, 0, N, this.aR.S, this.aR.K, this.aR.H, op, this.len, 1, t, fl, 1, -1, -.62); fan(this.pan, N, N, this.aL.S, this.aL.K, this.aL.H, op, this.len, -1, t, fl, 1, -1, -.62);
    // tail coverts
    this.bp(this.e1, -.1, .1, .16); this.bp(this.e2, -.45, .0, .3); for (const s of [1, -1]) { this.bp(this.e1, -.08, .08, .14 * s); this.bp(this.e2, -.3, .0, .2 * s); fan(this.pan, N * 2 + (s > 0 ? 0 : 5), 5, this.e1, this.e1, this.e2, op * .7, this.tl, s, t, fl); } this.pan.instanceMatrix.needsUpdate = true;
    this.bp(this.v1, 0, -.02, .13); this.FR.y += .05; this.FL.y += .05; this.lR.solve(this.v1, this.FR); this.bp(this.v1, 0, -.02, -.13); this.lL.solve(this.v1, this.FL);
    this.tail.rotation.set(0, Math.sin(t * 1.6) * .15 - c.twist * .8, .1 + c.lean * .7 + Math.sin(t * 2.1) * .06 - this.k.u.uDrag.value.y); this.wind.rotation.y = -t * 2.2; this.wind.position.x = c.bx * .6; this.finish(dt);
  }
}
