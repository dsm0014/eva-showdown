// THUNDERHEAD: hulking cumulonimbus with a lighthouse lantern room burning in an open ribcage.
import * as THREE from 'three';
import { Batch, ball, cyl, ring, lathe, loft, puffs, rng, mix, shade, slab, V, cone } from './kit.js';
import { Base, crownArc } from './base.js';
export class Thunderhead extends Base {
  constructor(pal, front) {
    super(pal, front, {
      hip: 1.22, stance: .42, hipZ: .48, cam: .5, layY: .92, breath: 1.4, guard: { a: [.5, 1.05, 1.4], b: [1.15, 1.75, 1.0] },
      front: { crown: crownArc(-.25, 1.35, 0, .55, .1, Math.PI - .1, 9, .5, .8, -.25), halo: { p: [-.45, 1.25, 0], r: 1.15 }, streak: { r: 1.35, y: 1.8 } },
    });
    const { body, armor, glow, accent } = this.pal, r = rng(7), dk = shade(body, -.09, .1), lo = shade(body, .02, .08), hi = mix(armor, 0xffffff, .3), md = mix(body, armor, .45), brass = mix(accent, body, .15);
    // --- torso
    const b = new Batch();
    puffs(b, [-.02, .05, 0], [.5, .3, .52], 12, [.17, .26], r, dk, md);                       // belly / hips
    puffs(b, [-.45, .72, 0], [.26, .55, .5], 14, [.2, .3], r, dk, md);                          // back wall
    puffs(b, [-.38, 1.42, 0], [.46, .42, .55], 16, [.24, .36], r, lo, hi);                      // hump
    for (const s of [1, -1]) puffs(b, [-.08, 1.24, s * .82], [.42, .4, .4], 15, [.2, .32], r, lo, hi);  // shoulders
    for (let i = 0; i < 6; i++) b.add(ball(1, 14, 10), md, { p: [-.85 + i * .13, 1.86 + Math.sin(i * 2) * .04, (i % 2 - .5) * .5], s: [.26, .11, .24], c2: hi, roil: .05 }); // anvil
    for (const s of [1, -1]) for (let i = 0; i < 5; i++) { // ribs
      const y = .12 + i * .21, R = .56 + .1 * Math.sin(i / 4 * 3.1), op = .2 + .03 * i;
      b.add(loft([[-.4, y + .1, s * .16], [-.18, y + .07, s * R * .96], [.2, y - .01, s * R], [.56, y - .07, s * (op + .2)], [.68, y - .05, s * (op + .06)]], [.075, .07, .062, .055, .03], { seg: 14, rad: 7 }), shade(armor, -.05), { c2: armor });
      b.add(ball(.032, 6, 5), brass, { p: [.24, y - .015, s * (R + .055)] });
    }
    const LX = .2;
    b.rod([-.4, .1, 0], [LX, .1, 0], .09, shade(brass, -.1)); b.rod([LX, 1.0, 0], [LX - .1, 1.35, 0], .07, brass);
    const lan = (g, c, o) => { const p = o.p || [0, 0, 0]; b.add(g, c, { ...o, p: [LX + p[0] * 1.25, .12 + p[1] * 1.15, p[2] * 1.25], s: Array.isArray(o.s) ? o.s.map((q) => q * 1.22) : 1.22 * (o.s || 1) }); };
    lan(lathe([[0, -.09], [.2, -.09], [.33, 0], [.33, .05], [.27, .06], [.27, .1], [0, .1]], 12), brass, { flat: true }); lan(ring(.32, .015, 24, 5), accent, { p: [0, .19, 0], r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283, c = Math.cos(a), q = Math.sin(a); b.rod([LX + c * .4, .15, q * .4], [LX + c * .4, .34, q * .4], .014, accent, { n: 4 }); if (i % 2) b.rod([LX + c * .28, .2, q * .28], [LX + c * .28, .8, q * .28], .016, shade(brass, -.2), { n: 4 }); }
    lan(lathe([[0, 0], [.28, 0], [.29, .03], [.22, .1], [.1, .2], [.05, .22], [.05, .27], [.075, .3], [0, .36]], 12), brass, { p: [0, .59, 0], c2: shade(brass, .15), flat: true });
    lan(ball(.15, 14, 10), mix(glow, 0xffffff, .55), { p: [0, .33, 0], s: [1, 1.3, 1], glow: 1, ink: 0 }); for (let i = 0; i < 5; i++) lan(ring(.19 - Math.abs(i - 2) * .02, .014, 20, 5), glow, { p: [0, .13 + i * .1, 0], r: [Math.PI / 2, 0, 0], glow: 1, ink: 0 });
    b.light([LX, .5, 0], glow, 1.15, 1.1); this.mk(b, this.body, { ink: .026 });
    const gl = new Batch(); gl.add(cyl(.27, .27, .62, 8), mix(glow, 0xffffff, .2), { p: [LX, .5, 0], glow: .5 }); this.glass = this.mk(gl, this.body, { ink: 0, mat: this.k.fxMat('glass', { op: .45 }), shadow: false });
    // sweeping light shafts
    const bm = new Batch(); for (const s of [1, -1]) { bm.add(new THREE.CylinderGeometry(.42, .07, 1.9, 14, 1, true), glow, { p: [s * 1.08, 0, 0], r: [0, 0, -s * Math.PI / 2], glow: (x, y) => .3 * Math.pow(.5 - y / 1.9, 1.3) }); }
    this.beam = this.mk(bm, this.body, { ink: 0, mat: this.k.fxMat('beam', { op: 1, additive: true }), shadow: false }); this.beam.position.set(.2, .5, 0);
    // --- head: small, sunk, oilskin sou'wester brim of cloud, two lit portholes
    this.head = new THREE.Group(); this.body.add(this.head); this.head.position.set(.3, 1.4, 0); const h = new Batch();
    h.add(ball(.2, 16, 12), dk, { s: [1, .95, .95], c2: md }); h.add(loft([[.02, -.1, 0], [.17, -.13, 0], [.24, -.08, 0]], [.13, .1, .05], { rad: 9, squash: 1.2 }), dk, { c2: md });
    for (const s of [1, -1]) { h.add(cyl(.05, .058, .06, 10), brass, { p: [.175, .03, s * .085], r: [0, -s * .35, Math.PI / 2] }); h.add(ball(.044, 10, 8), glow, { p: [.2, .03, s * .092], glow: 1, ink: 0 }); }
    h.add(lathe([[0, .2], [.09, .185], [.19, .08], [.2, .05], [.31, .0], [.3, -.025], [.19, .02], [0, .03]], 16), accent, { p: [-.02, .08, 0], r: [0, 0, .12], c2: shade(accent, .12) });
    this.mk(h, this.head, { ink: .02 });
    // --- arms
    const mkArm = () => {
      const u = new Batch(), l = new Batch(), f = new Batch();
      puffs(u, [0, -.32, 0], [.24, .42, .25], 11, [.13, .19], r, dk, md);
      for (let i = 0; i < 5; i++) { const y = -.1 - i * .155, R = .2 + .1 * Math.sin((i + .6) / 4.6 * 2.6); l.add(ring(R * .72, R * .56, 20, 10), mix(body, armor, .25 + .1 * i), { p: [0, y, 0], r: [Math.PI / 2, 0, i * .8], s: [1, 1, .62], roil: .035, c2: null }); l.add(ball(R, 12, 8), dk, { p: [0, y, 0], s: [1, .5, 1] }); }
      for (const [y, R] of [[-.24, .36], [-.62, .39]]) { l.add(cyl(R, R * 1.02, .11, 16), brass, { p: [0, y, 0] }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; l.add(ball(.03, 6, 5), shade(brass, .2), { p: [Math.cos(a) * R * 1.02, y, Math.sin(a) * R * 1.02], ink: .6 }); } }
      f.add(ball(.29, 16, 12), body, { p: [0, -.17, 0], c2: md, roil: .025, s: [1.05, .95, .95] });
      for (let i = 0; i < 4; i++) { f.add(ball(.115, 10, 8), mix(body, armor, .3), { p: [.14, -.33, -.2 + i * .135], s: [1.15, 1.05, .9], c2: mix(body, armor, .75), roil: .02 }); f.add(ball(.1, 10, 8), body, { p: [.27, -.2, -.19 + i * .13], c2: md }); }
      f.add(loft([[.1, 0, .2], [.27, -.08, .2], [.33, -.2, .08]], [.11, .1, .07]), body, { c2: md });
      return this.limb(u, l, f, .7, .74, { hint: -1, stretch: 1.4, ink: .024 });
    };
    this.aR = mkArm(); this.aL = mkArm();
    // --- legs: rain-column shins, riveted boots
    const mkLeg = () => {
      const u = new Batch(), l = new Batch(), f = new Batch();
      puffs(u, [0, -.24, 0], [.26, .32, .26], 9, [.14, .2], r, dk, md); puffs(l, [0, -.18, 0], [.23, .3, .23], 9, [.12, .17], r, dk, md);
      l.add(cyl(.27, .3, .1, 14), brass, { p: [0, -.42, 0] });
      f.add(loft([[-.22, .1, 0], [0, .16, 0], [.24, .06, 0], [.42, .02, 0]], [.16, .25, .2, .13], { squash: 1.1 }), dk, { c2: body }); f.add(slab(.74, .1, .46, .03), shade(brass, -.15), { p: [.08, -.09, 0], r: [0, 0, 0] });
      return this.limb(u, l, f, .52, .54, { flat: true, ink: .024 });
    };
    this.lR = mkLeg(); this.lL = mkLeg();
    // rain under the belly
    const rb = new Batch(); rb.add(cyl(.006, .012, .3, 4), mix(glow, armor, .6), { glow: .7 }); this.rain = this.k.inst(rb, 26, { ink: 0 }); this.rig.add(this.rain); this.rr = Array.from({ length: 26 }, () => [r() * 1.4 - .8, r(), r() * 1.5 - .75, .8 + r()]); this.o = new THREE.Object3D();
    this.anchorAt('chest', this.body, .12, .58, 0); this.anchorAt('head', this.head); this.anchorAt('handR', this.aR.end, 0, -.25, 0); this.anchorAt('handL', this.aL.end, 0, -.25, 0); this.buildFront();
  }
  update(f, dt, time) {
    const c = this.begin(f, dt, time), t = this.time; this.head.rotation.set(0, -c.twist * .6 - c.cam * .35, c.hp + c.lean * .6);
    this.bp(this.aR.S, -.02, 1.18, .92); this.bp(this.aL.S, -.02, 1.18, -.92); this.aR.pole.set(-.5, -.7, .75); this.aL.pole.set(-.5, -.7, -.75); this.aR.solve(this.R); this.aL.solve(this.L);
    this.bp(this.lR.S, 0, .02, .36); this.bp(this.lL.S, 0, .02, -.36); this.FR.y += .16; this.FL.y += .16; this.lR.pole.set(1, 0, .35); this.lL.pole.set(1, 0, -.35); this.lR.solve(this.FR); this.lL.solve(this.FL);
    this.beam.rotation.y = t * (this.surge ? 2.6 : 1.1); this.beam.material.uniforms.uOp.value = Math.max(.15, .7 + c.en * .6);
    for (let i = 0; i < 26; i++) { const q = this.rr[i], y = 1.15 - ((t * q[3] * 1.3 + q[1]) % 1) * 1.05; this.o.position.set(q[0] + c.bx, y + c.by * .4, q[2]); this.o.updateMatrix(); this.rain.setMatrixAt(i, this.o.matrix); } this.rain.instanceMatrix.needsUpdate = true; this.rain.visible = c.lay < .5;
    this.finish(dt);
  }
}
