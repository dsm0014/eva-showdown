// MUDSLIDE: a squat hill that got up. Slab-rock back, dripping mud skirt, excavator boom arm, clay hand, digger jaw.
import * as THREE from 'three';
import { Batch, ball, cone, plate, loft, mix, shade, ring, V, rng, lathe, cyl, slab, rock } from './kit.js';
import { Base } from './base.js';
export class Mudslide extends Base {
  constructor(pal, front) {
    super(pal, front, {
      hip: .95, legless: true, leanK: .5, flick: .12, stance: .5, hipZ: .55, cam: .55, layY: .0, layMax: .34, laySq: .62, crouch: .3, breath: 1.3, stride: .5, guard: { a: [.95, .85, 1.55], b: [1.1, 1.35, 1.2] }, win: { a: [.6, 3.1, 1.2], b: [.9, 1.5, 1.2] },
      front: { crown: [[-.3, 1.7, 0, -.4, 1, 0, .7], [-.3, 1.6, .35, -.4, 1, .4, .55], [-.3, 1.6, -.35, -.4, 1, -.4, .55], [-.6, 1.3, .5, -1, .7, .5, .6], [-.6, 1.3, -.5, -1, .7, -.5, .6], [-.8, .9, .2, -1, .3, .2, .55], [-.1, 1.4, .85, 0, .8, .8, .55], [-.1, 1.4, -.85, 0, .8, -.8, .55]], halo: { p: [-.7, .95, 0], r: 1.3 }, streak: { r: 1.55, y: 1.4 } },
    });
    const { body, armor, glow, accent } = this.pal, dk = shade(body, -.09), md = shade(body, .03), rk = armor, rk2 = shade(armor, -.12), steel = shade(accent, -.02), iron = 0x2e2f38, r = rng(5), b = new Batch();
    // hill mass
    b.add(ball(1, 26, 18), body, { p: [-.12, .35, 0], s: [.88, .95, 1.02], c2: md, roil: .018 }); b.add(ball(1, 20, 14), dk, { p: [-.1, -.35, 0], s: [.98, .52, 1.1], c2: body, roil: .03 });
    for (const s of [1, -1]) { b.add(ball(1, 16, 12), body, { p: [.02, .78, s * .74], s: [.48, .46, .42], c2: md, roil: .02 }); b.add(rock(.36, 11 + s, .2), rk2, { p: [-.05, 1.12, s * .8], s: [1.2, .7, 1], c2: rk, flat: true, r: [s * .4, 0, 0] }); }
    // slab back: overlapping strata plates
    const sl = [[-.42, 1.62, 0, .62, .95, .1], [-.36, 1.5, .42, .52, .8, -.35], [-.36, 1.5, -.42, .52, .8, .4], [-.7, 1.15, .22, .6, .85, .2], [-.7, 1.1, -.3, .6, .8, -.2], [-.78, .72, .55, .5, .7, .3], [-.8, .7, -.55, .5, .7, -.3], [-.95, .55, .05, .62, .7, .05], [-.5, .95, .82, .42, .6, -.5], [-.5, .95, -.82, .42, .6, .5]];
    sl.forEach(([x, y, z, w, h, tw], i) => { const j = () => (r() - .5) * .12; const pts = [[-w / 2 + j(), -h / 2], [w / 2 + j(), -h / 2 + j()], [w / 2 + j(), h * .2 + j()], [w * .22 + j(), h / 2 + j()], [-w * .2 + j(), h * .42 + j()], [-w / 2 + j(), h * .1 + j()]];
      const ang = Math.max(.15, 1.75 - y) * .75; b.add(plate(pts, .2, .045), i % 3 ? rk2 : shade(rk2, -.05), { p: [x, y - .12, z], r: [0, -Math.PI / 2 + tw, ang * .0], c2: rk, order: 'YXZ', });
      b.add(plate(pts.map((q) => [q[0] * .8, q[1] * .75]), .12, .03), rk2, { p: [x - .13, y - .16, z * 1.05], r: [-.18, -Math.PI / 2 + tw, 0], order: 'YXZ', c2: shade(rk, .06) }); });
    for (let i = 0; i < 9; i++) b.add(rock(.1 + r() * .09, i, .3), rk2, { p: [-.2 - r() * .6, 1.0 + r() * .35, (r() - .5) * 1.5], c2: rk, flat: true });
    // crooked hazard lamp and stake on the summit
    b.rod([-.12, 1.3, .3], [-.05, 1.98, .36], .03, iron); b.add(slab(.34, .12, .03, .008), accent, { p: [-.05, 1.72, .35], r: [0, .7, .1] }); for (let i = 0; i < 3; i++) b.add(slab(.05, .125, .036, .004), iron, { p: [-.05 + (i - 1) * .085, 1.72 + (i - 1) * .008, .35 - (i - 1) * .072], r: [0, .7, .5], ink: 0 }); b.add(cyl(.07, .085, .1, 10), iron, { p: [-.05, 1.98, .36] }); b.add(ball(.075, 10, 8), glow, { p: [-.05, 2.06, .36], glow: 1 });
    // brow & headlight eyes
    b.add(plate([[-.62, -.05], [.62, -.05], [.7, .1], [.3, .22], [0, .16], [-.3, .22], [-.7, .1]], .22, .04), rk2, { p: [.62, .92, 0], r: [0, Math.PI / 2, 0], c2: rk, order: 'YXZ' });
    for (const s of [1, -1]) { b.add(cyl(.15, .13, .2, 14), iron, { p: [.74, .78, s * .36], r: [0, 0, -Math.PI / 2] }); b.add(ring(.15, .028, 18, 6), steel, { p: [.84, .78, s * .36], r: [0, Math.PI / 2, 0] }); b.add(ball(.125, 12, 8), mix(glow, 0xffffff, .35), { p: [.83, .78, s * .36], s: [.4, 1, 1], glow: 1, ink: 0 }); b.add(slab(.12, .03, .34, .008), iron, { p: [.86, .9, s * .36], r: [0, 0, -.35 - .0 * s] }); }
    // upper jaw + dark maw
    b.add(ball(1, 18, 12), 0x140c0c, { p: [.42, .4, 0], s: [.42, .28, .6], ink: 0 }); b.add(ball(.16, 10, 8), glow, { p: [.45, .34, 0], s: [1, .5, 2.2], glow: .55, ink: 0 });
    for (let i = 0; i < 7; i++) b.add(cone(.07, .2, 4), 0xe9e2d0, { p: [.76 - Math.abs(i - 3) * .035, .56, (i - 3) * .165], r: [Math.PI, .78, 0], c2: 0xb9ad93 });
    // skirt of thick mud lobes and drips
    b.add(lathe([[.0, -1.2], [.7, -1.16], [1.12, -.98], [1.1, -.7], [.98, -.35], [.86, 0], [0, .2]], 30), dk, { c2: body, s: [.96, 1, 1.1], roil: .03 });
    for (let k = 0; k < 2; k++) for (let i = 0; i < 13; i++) { const a = (i + k * .5) / 13 * 6.283 + (r() - .5) * .18, x = Math.cos(a), z = Math.sin(a), l = k ? .62 + .2 * r() : .28 + .42 * r(), o = k ? 0 : .07, w = k ? .3 : .24 + .08 * r();
      b.add(loft([[x * .6, .16, z * .72], [x * (.92 + o), -.1, z * (1.05 + o)], [x * (1.0 + o), -.1 - l * .5, z * (1.13 + o)], [x * (1.04 + o), -.12 - l * .8, z * (1.17 + o)], [x * (1.05 + o), -.14 - l, z * (1.18 + o)]], [w * .8, w * 1.05, w * .8, w * .46, k ? .16 : .05], { seg: 13, rad: 9 }), k ? dk : body, { roil: .035, ink: .7, c2: k ? body : md, sway: (X, y) => [.04 * Math.max(0, -y), 0, .04 * Math.max(0, -y), i * 1.3] });
      if (!k && i % 2) b.add(ball(.05, 7, 6), body, { p: [x * (1.06 + o), -.2 - l, z * (1.19 + o)], s: [1, 1.5, 1] }); }
    b.light([.95, .4, 0], glow, .75, .8);
    this.mk(b, this.body, { ink: .028 });
    // mud puddle
    const pd = new Batch(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, q = .75 + r() * .45; pd.add(ball(1, 14, 8), dk, { p: [Math.cos(a) * q, .0, Math.sin(a) * q], s: [.42 + r() * .2, .1 + r() * .07, .4 + r() * .2], c2: md, roil: .04 }); } pd.add(ball(1, 20, 8), dk, { s: [1.05, .2, 1.1], c2: body }); this.pud = this.mk(pd, this.rig, { ink: .024 });
    // lower jaw: excavator bucket lip
    const jw = new Batch(); jw.add(loft([[.0, 0, -.56], [.42, -.03, -.42], [.55, -.04, 0], [.42, -.03, .42], [0, 0, .56]], [.12, .15, .16, .15, .12], { seg: 18, rad: 8, squash: 1.1 }), steel, { c2: shade(steel, .06) }); for (let i = 0; i < 6; i++) { const z = (i - 2.5) * .175; jw.add(slab(.13, .26, .1, .02), iron, { p: [.58 - Math.abs(i - 2.5) * .05, .14, z], r: [0, 0, -.15], c2: 0xd9d9e0 }); } for (const s of [1, -1]) jw.add(cyl(.12, .12, .1, 12), iron, { p: [0, .02, s * .6], r: [Math.PI / 2, 0, 0] }); this.jaw = this.mk(jw, this.body, { ink: .024 }); this.jaw.position.set(.32, .2, 0);
    // bucket arm (right): boom, stick with piston, toothed bucket
    const u = new Batch(), l = new Batch(), e = new Batch();
    u.add(plate([[-.13, .1], [.13, .1], [.2, -.45], [.1, -.86], [-.1, -.86], [-.05, -.45]], .2, .03), steel, { c2: shade(steel, .05) }); u.add(cyl(.17, .17, .32, 14), iron, { r: [Math.PI / 2, 0, 0] }); u.rod([-.16, -.1, .0], [-.13, -.5, 0], .05, iron); u.rod([-.13, -.5, 0], [-.08, -.82, 0], .028, 0xcfd3da); for (let i = 0; i < 3; i++) u.add(slab(.07, .14, .215, .004), iron, { p: [.08, -.2 - i * .2, 0], r: [0, 0, .7], ink: 0 });
    l.add(cyl(.14, .14, .3, 14), iron, { r: [Math.PI / 2, 0, 0] }); l.add(plate([[-.1, .06], [.12, .08], [.1, -.5], [.07, -.76], [-.07, -.76], [-.1, -.4]], .17, .025), steel); l.rod([.15, -.05, 0], [.17, -.4, 0], .045, iron); l.rod([.17, -.4, 0], [.13, -.74, 0], .026, 0xcfd3da); 
    // bucket profile extruded sideways, open to +x
    const bp = [[-.12, .12], [.14, .1], [.1, .0], [-.02, -.06], [-.12, -.22], [-.08, -.42], [.1, -.55], [.4, -.56], [.4, -.63], [.06, -.64], [-.19, -.48], [-.24, -.2]]; e.add(plate(bp, .74, .02), steel, { c2: shade(steel, .06) }); for (const s of [1, -1]) e.add(plate([[-.12, .06], [.12, .06], [.42, -.56], [.06, -.62], [-.18, -.46], [-.22, -.18]], .05, .012), shade(steel, -.08), { p: [0, 0, s * .36] });
    for (let i = 0; i < 5; i++) e.add(plate([[0, .05], [.17, .03], [.28, -.01], [.17, -.05], [0, -.05]], .08, .015), 0xd9d9e0, { p: [.36, -.59, (i - 2) * .165] }); e.add(ball(1, 12, 8), body, { p: [.1, -.36, 0], s: [.22, .16, .32], c2: md, roil: .04 }); e.add(cyl(.09, .09, .4, 10), iron, { r: [Math.PI / 2, 0, 0] });
    this.aR = this.limb(u, l, e, .84, .78, { hint: 1, stretch: 1.3, ink: .024 });
    // clay hand arm (left)
    const cu = new Batch(), cl = new Batch(), ch = new Batch(); cu.add(loft([[0, .1, 0], [0, -.35, 0], [0, -.8, 0]], [.3, .27, .21], { rad: 12 }), body, { c2: body, roil: .02 }); cl.add(loft([[0, .05, 0], [0, -.35, 0], [0, -.76, 0]], [.21, .31, .27], { rad: 12 }), body, { roil: .02 }); for (let i = 0; i < 5; i++) cl.add(rock(.12 + r() * .06, i + 30, .25), rk2, { p: [-.2 + r() * .1, -.15 - i * .12, (r() - .5) * .35], c2: rk, flat: true }); for (let i = 0; i < 4; i++) cl.add(loft([[.05, -.2 - i * .13, .24 - i * .16], [.05, -.42 - i * .13, .31 - i * .2], [.04, -.56 - i * .13, .3 - i * .2]], [.09, .07, .02], { seg: 6, rad: 7 }), dk, { roil: .02, ink: .35, c2: body });
    ch.add(ball(1, 16, 12), body, { p: [0, -.18, 0], s: [.2, .3, .36], c2: md, roil: .015 }); for (let i = 0; i < 4; i++) { const z = (i - 1.5) * .185; ch.add(loft([[0, -.34, z], [-.05, -.55, z * 1.25], [.03, -.72 + Math.abs(i - 1.4) * .05, z * 1.35], [.13, -.8 + Math.abs(i - 1.4) * .05, z * 1.35]], [.115, .11, .095, .05], { rad: 8 }), body, { c2: md }); } ch.add(loft([[.05, -.08, .28], [.2, -.22, .4], [.3, -.42, .34]], [.12, .11, .05], { rad: 8 }), body, { c2: md }); ch.add(ball(.1, 10, 8), glow, { p: [.17, -.2, 0], s: [.4, 1, 1], glow: .6, ink: .5 });
    this.aL = this.limb(cu, cl, ch, .76, .76, { hint: -1, stretch: 1.35, ink: .026 });
    // falling drips
    const db = new Batch(); db.add(lathe([[0, -.09], [.05, -.07], [.055, -.02], [.02, .06], [0, .12]], 8), body, { c2: md }); this.drip = this.k.inst(db, 18, { ink: .014 }); this.rig.add(this.drip); this.dr = Array.from({ length: 18 }, (_, i) => [i / 18 * 6.283, r(), .7 + r() * .7, .7 + r()]); this.o = new THREE.Object3D();
    this.anchorAt('chest', this.body, .6, .6, 0); this.anchorAt('head', this.body, .7, .85, 0); this.anchorAt('handR', this.aR.end, .1, -.4, 0); this.anchorAt('handL', this.aL.end, 0, -.4, 0); this.buildFront();
  }
  update(f, dt, time) {
    const m = this.m, c = this.begin(f, dt, time), t = this.time; const chew = m.anim === 'grab' || f.state === 'grabbing' || m.anim === 'super' ? .9 : .12; this.jaw.rotation.z = -.12 - Math.abs(Math.sin(t * 1.1)) * .1 - chew * (.25 + .4 * Math.max(0, c.atk)) - .5 * c.open;
    this.bp(this.aR.S, 0, .82, .98); this.bp(this.aL.S, 0, .82, -.98); this.aR.pole.set(-.35, 1, .5); this.aL.pole.set(-.6, -.5, -.8); this.aR.solve(this.R); this.aL.solve(this.L); this.aR.end.rotateZ(.35 - 1.1 * c.atk + .4 * Math.sin(t * .9) * .3); this.aL.end.scale.set(1 + .0 * t, 1 + .15 * c.atk, 1 + .2 * c.open);
    const g = Math.sin(m.gait * 2) * .06 * (f.state === 'walkF' || f.state === 'walkB' ? 1 : 0); this.pud.position.set(c.bx * .75, -(f.y || 0), 0); const air = f.y > .06 || c.lay > .5 ? .45 : 1; this.pa2 = (this.pa2 ?? 1) + (air - (this.pa2 ?? 1)) * Math.min(1, dt * 10); this.pud.rotation.z = -Math.atan(Math.tan(c.lay) * c.sw / c.sq); this.pud.scale.set(this.pa2 * (1 + g), 1, this.pa2 * (1 - g));
    for (let i = 0; i < 18; i++) { const q = this.dr[i], u = (t * q[3] * .8 + q[1]) % 1, y = q[2] * (1 - u * u); this.o.position.set(Math.cos(q[0]) * 1.12 + c.bx * .9, y + .02, Math.sin(q[0]) * 1.22); const s = Math.min(1, u * 5) * (1 - Math.max(0, u - .9) * 6); this.o.scale.set(s, s * (1 + u * .6), s); this.o.updateMatrix(); this.drip.setMatrixAt(i, this.o.matrix); } this.drip.instanceMatrix.needsUpdate = true; this.drip.visible = c.lay < .5;
    this.finish(dt);
  }
}
