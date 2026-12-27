// Sim state -> springy body/hand/foot targets, in rig space (+x forward, +y up, +z the form's right side, metres).
// Forms read `m.c` and interpret it with their own anatomy. `lead` is the camera-side hand so strikes stay visible.
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
// a: lead hand, b: other hand, k: lead foot, j: other foot; bx/by body shift; n: neck/beak target
const ATK = {
  jab: [{ bx: -.1, lean: -.06, twist: -.3, a: [.1, 2.0, .6] }, { bx: .45, lean: .2, twist: .5, a: [2.45, 2.0, .15], b: [.4, 1.7, .5] }],
  cross: [{ bx: -.12, lean: -.05, twist: .45, b: [-.3, 2.0, .7] }, { bx: .6, lean: .28, twist: -.65, b: [2.7, 1.9, .1], a: [.2, 1.7, .7] }],
  kick: [{ bx: -.1, lean: -.1, twist: -.3, k: [.5, 1.0, .25] }, { bx: .35, lean: -.38, twist: .4, k: [2.5, 1.55, .2], a: [-.5, 2.0, .9], b: [.6, 2.1, .6] }],
  heavy: [{ bx: -.35, by: -.08, lean: -.3, twist: -.9, a: [-1.1, 2.5, .9], b: [.9, 1.9, .5] }, { bx: .85, by: -.12, lean: .42, twist: .85, a: [2.95, 1.6, 0], b: [-.6, 1.5, .8], en: 1 }],
  overhead: [{ bx: -.2, by: .12, lean: -.35, a: [-.3, 4.0, .4], b: [-.3, 3.9, .4] }, { bx: .7, by: -.3, lean: .72, a: [2.6, .7, .35], b: [2.5, .7, .35], en: 1 }],
  sweep: [{ by: -.3, lean: .1, twist: -.5, k: [-.5, .3, .6], a: [.4, 1.2, .8] }, { bx: .3, by: -.5, lean: -.25, twist: .55, k: [2.6, .16, .1], a: [-.7, 1.1, .9], b: [.5, .8, .8] }],
  upper: [{ bx: .05, by: -.5, lean: .4, twist: -.5, a: [.3, .35, .7] }, { bx: .55, by: .22, lean: -.22, twist: .6, a: [1.65, 3.9, .1], b: [-.3, 1.3, .8], hp: .4, en: 1 }],
  lowpoke: [{ by: -.4, lean: .15, twist: -.35, a: [.1, .9, .7] }, { bx: .45, by: -.55, lean: .5, twist: .55, a: [2.55, .45, .1], b: [-.3, 1.2, .8] }],
  airkick: [{ lean: .1, k: [.4, .9, .25], j: [.0, .8, .3] }, { bx: .2, lean: -.3, twist: .35, k: [2.3, .55, .15], j: [-.3, .8, .3], a: [-.4, 2.2, 1], b: [-.2, 2.4, 1] }],
  airslam: [{ by: .1, lean: -.45, a: [-.4, 4.0, .4], b: [-.4, 3.9, .4], j: [-.4, .8, .3], k: [-.4, .8, .3] }, { bx: .3, lean: .8, a: [1.9, .1, .3], b: [1.8, .1, .3], j: [-.7, .7, .3], k: [-.6, .9, .3], en: 1 }],
  cast: [{ bx: -.25, lean: -.12, twist: -.35, a: [.35, 1.6, .5], b: [.45, 1.9, .4], en: .6 }, { bx: .35, lean: .22, twist: .3, a: [2.3, 1.95, .3], b: [1.9, 1.7, .6], open: 1, en: 1 }],
  castup: [{ by: -.35, lean: .25, a: [.6, .8, .5], b: [.6, .8, .5] }, { by: .18, lean: -.2, a: [.9, 3.95, .7], b: [.2, 3.9, .8], hp: .5, open: 1, en: 1 }],
  charge: [{ bx: -.45, by: -.35, lean: .15, twist: -.5, a: [-.4, 1.3, .8], b: [.2, 1.4, .6] }, { bx: 1.1, by: -.25, lean: .78, twist: .4, a: [1.95, 1.4, .5], b: [-.8, 1.9, 1], open: .4, en: 1 }],
  spin: [{ by: -.2, twist: -.9, a: [-.6, 1.8, 1], b: [.6, 1.8, .7] }, { bx: .4, lean: .12, a: [1.9, 1.9, 1.3], b: [.4, 1.9, 1.9], open: 1, en: 1, spin: 2 }],
  slam: [{ by: .2, lean: -.3, a: [-.1, 3.9, .7], b: [-.1, 3.9, .7], en: .5 }, { bx: .5, by: -.6, lean: .7, a: [2.0, .12, .6], b: [1.8, .12, .8], open: .8, en: 1 }],
  counter: [{ bx: -.15, by: -.1, a: [.7, 2.2, .1], b: [.7, 1.8, .1] }, { bx: -.2, by: -.12, lean: -.1, a: [.95, 2.3, -.1], b: [1.0, 1.8, -.1], open: .5, en: .8 }],
  teleport: [{ by: -.3, a: [.3, 1.5, .2], b: [.3, 1.5, .2], en: 1 }, { a: [.2, 2.6, .1], b: [.2, 2.6, .1], en: 1 }],
  grab: [{ bx: -.15, lean: -.1, a: [.5, 2.2, 1.3], b: [.5, 2.0, 1.3], grip: 0 }, { bx: .75, lean: .4, a: [2.4, 1.7, .3], b: [2.3, 1.4, .3], grip: .8, open: .5 }],
  super: [{ bx: -.3, by: -.5, lean: .3, a: [.4, 1.3, .2], b: [.4, 1.3, .2], en: 1 }, { bx: .5, by: .25, lean: -.12, a: [2.3, 2.9, .5], b: [1.7, 1.5, 1], open: 1, en: 1.6, hp: .2 }],
};
// forms without legs answer kick-type moves with a body check and a long arm instead
const LEGLESS = {
  kick: [{ bx: -.25, twist: .5, b: [-.5, 1.1, 1.0] }, { bx: .5, lean: .12, twist: -.55, b: [2.6, 1.35, .15], a: [.1, 2.1, .9] }],
  sweep: [{ by: -.25, twist: -.6, a: [-.7, .5, 1.1] }, { bx: .45, by: -.4, lean: .25, twist: .65, a: [2.65, .25, .1], b: [-.2, 1.6, .9] }],
  airkick: [{ lean: -.2, a: [-.2, 2.6, .9] }, { bx: .3, lean: .4, twist: .4, a: [2.25, .55, .15], b: [-.3, 2.2, .9] }],
};
const KEYS = 'bx by lean twist roll hp rx ry rz lx ly lz frx fry frz flx fly flz nx ny open en grip lay ly0 cam sq sw atk'.split(' ');
export class Motion {
  // cfg: guard {a,b}, stance (half foot spread x), hipZ, cam (torso yaw to camera), poses (overrides), floats, neck:[x,y], freq, layY
  constructor(cfg, surge) {
    this.cfg = cfg; this.surge = surge; this.c = Object.fromEntries(KEYS.map((k) => [k, 0])); this.v = Object.fromEntries(KEYS.map((k) => [k, 0])); this.t = Object.fromEntries(KEYS.map((k) => [k, 0]));
    this.c.sq = this.c.sw = 1; this.yaw = null; this.spin = 0; this.gait = 0; this.w = this.s = 0; this.lead = 1; this.first = true; this.anim = null;
    this.table = {}; const src = cfg.legless ? { ...ATK, ...LEGLESS } : ATK; for (const k in src) this.table[k] = [{ ...src[k][0], ...(cfg.poses?.[k]?.[0] || {}) }, { ...src[k][1], ...(cfg.poses?.[k]?.[1] || {}) }];
  }
  guard() {
    const t = this.t, g = this.cfg, L = this.lead, a = g.guard.a, b = g.guard.b;
    for (const k of KEYS) t[k] = 0; t.sq = t.sw = 1; t.cam = -L * (g.cam ?? .35); t.grip = .5; t.nx = g.neck?.[0] ?? 0; t.ny = g.neck?.[1] ?? 0;
    this.hand(1, a); this.hand(0, b); const s = g.stance ?? .35, z = g.hipZ ?? .4; this.foot(1, -s, 0, z); this.foot(0, s, 0, z);
  }
  hand(lead, p) { const t = this.t, L = this.lead; if ((lead ? 1 : -1) * L > 0) { t.rx = p[0]; t.ry = p[1]; t.rz = p[2]; } else { t.lx = p[0]; t.ly = p[1]; t.lz = -p[2]; } }
  handMix(lead, p, w) { const t = this.t, L = this.lead; if ((lead ? 1 : -1) * L > 0) { t.rx += (p[0] - t.rx) * w; t.ry += (p[1] - t.ry) * w; t.rz += (p[2] - t.rz) * w; } else { t.lx += (p[0] - t.lx) * w; t.ly += (p[1] - t.ly) * w; t.lz += (-p[2] - t.lz) * w; } }
  foot(lead, x, y, z) { const t = this.t; if ((lead ? 1 : -1) * this.lead > 0) { t.frx = x; t.fry = y; t.frz = z; } else { t.flx = x; t.fly = y; t.flz = -z; } }
  footMix(lead, p, w) { const t = this.t; if ((lead ? 1 : -1) * this.lead > 0) { t.frx += (p[0] - t.frx) * w; t.fry += (p[1] - t.fry) * w; t.frz += (p[2] - t.frz) * w; } else { t.flx += (p[0] - t.flx) * w; t.fly += (p[1] - t.fly) * w; t.flz += (-p[2] - t.flz) * w; } }
  pose(P, w) {
    if (w <= 0) return; const t = this.t, L = this.lead;
    for (const k in P) {
      if (k === 'a') this.handMix(1, P.a, w); else if (k === 'b') this.handMix(0, P.b, w); else if (k === 'k') this.footMix(1, P.k, w); else if (k === 'j') this.footMix(0, P.j, w);
      else if (k === 'n') { t.nx += (P.n[0] - t.nx) * w; t.ny += (P.n[1] - t.ny) * w; } else if (k === 'spin') continue;
      else { const v = k === 'twist' || k === 'roll' ? P[k] * L : P[k]; t[k] += (v - t[k]) * w; }
    }
  }
  update(f, dt, time) {
    const t = this.t, c = this.c, g = this.cfg, st = f.state || 'idle', T = f.t || 0, facing = f.facing || 1, air = (f.y || 0) > .06, sg = this.surge;
    if (st !== 'attack' || this.first) this.lead = facing > 0 ? 1 : -1;
    const wantYaw = facing > 0 ? -.44 : -Math.PI + .44; if (this.yaw === null) this.yaw = wantYaw; this.yaw += (wantYaw - this.yaw) * (1 - Math.exp(-dt * 13));
    this.guard(); let om = 11, ze = .75; this.w = this.s = 0; this.spin = 0; this.anim = null;
    const br = time * (sg ? 3.4 : 1.7), S = Math.sin(br), sway = Math.sin(br * .5);
    t.by += S * .035 * (g.breath ?? 1); t.lean += S * .02; t.ry += S * .05; t.ly += Math.sin(br - .5) * .05; t.roll += sway * .015; t.en = .15 + .1 * S; t.hp = Math.sin(br * .5) * .04;
    const step = (dir, sp, len, lift) => {
      this.gait += dt * sp * dir; const p = this.gait, a = g.stride ?? 1;
      this.foot(1, Math.cos(p) * len * a, Math.max(0, Math.sin(p)) * lift, g.hipZ ?? .4); this.foot(0, -Math.cos(p) * len * a, Math.max(0, -Math.sin(p)) * lift, g.hipZ ?? .4);
      t.by += -Math.abs(Math.cos(p)) * .09 + .03; t.twist += Math.cos(p) * -.13 * this.lead; t.roll += Math.sin(p) * .06 * this.lead; const sw = Math.cos(p) * .25; if (this.lead > 0) { t.rx -= sw; t.lx += sw; } else { t.lx -= sw; t.rx += sw; }
    };
    const crouch = () => { t.by -= g.crouch ?? .5; t.lean += .22; t.ry -= .5; t.ly -= .5; t.rx += .15; t.lx += .1; t.ny -= .55; this.foot(1, -(g.stance ?? .35) * 1.3, 0, (g.hipZ ?? .4) * 1.25); this.foot(0, (g.stance ?? .35) * 1.3, 0, (g.hipZ ?? .4) * 1.25); };
    const tuck = (k = 1) => { this.foot(1, -.35, .55 * k, g.hipZ ?? .4); this.foot(0, .15, .75 * k, g.hipZ ?? .4); };
    const HIT = (a) => { t.bx -= .4 * a; t.lean -= .5 * a; t.hp += .6 * a; t.twist += .35 * a * this.lead; t.rx -= .35 * a; t.lx -= .35 * a; t.ry += .2 * a; t.ly -= .3 * a; t.rz += .4 * a; t.lz -= .4 * a; t.nx -= .5 * a; };
    const down = (k, sink = 0) => { t.lay = (g.layMax ?? 1.42) * k; if (g.flatDown) t.cam *= 1 - k; t.sq = 1 - (1 - (g.laySq ?? 1)) * k; t.sw = 2 - t.sq; t.ly0 = (g.layY ?? .45) * k - sink; t.hp = -.2 * k; this.handMix(1, [-.4, 2.7, 1.2], k * .8); this.handMix(0, [.4, 2.3, 1.1], k * .8); this.footMix(1, [.5, .1, .5], k); this.footMix(0, [.1, .05, .55], k); t.open = .6 * k; };
    switch (st) {
      case 'intro': { const k = ss(0, 50, T); t.by -= .5 * (1 - k); t.lean += .4 * (1 - k); const h = ss(30, 60, T) * (1 - ss(85, 110, T)); t.open = h; this.handMix(1, [1.0, 3.0, 1.2], h); this.handMix(0, [.6, 2.6, 1.3], h); t.en = h; break; }
      case 'walkF': step(1, sg ? 6.6 : 5.4, .55, .32); t.lean += .1; om = 16; break;
      case 'walkB': step(-1, sg ? 5.6 : 4.8, .45, .25); t.lean -= .08; om = 16; break;
      case 'crouch': crouch(); break;
      case 'jump': { tuck(); const v = f.vy || 0; t.lean += v > 0 ? .12 : -.05; t.open = v > 0 ? .3 : .9; const u = clamp(-v / 6, -1, 1) * .5; t.ry += u; t.ly += u; t.rz += .35; t.lz -= .35; break; }
      case 'dash': t.lean += .6; t.bx += .3; t.by -= .22; this.handMix(1, [-.7, 1.7, .9], .8); this.handMix(0, [-.6, 1.5, .9], .8); this.foot(1, -.9, .25, g.hipZ ?? .4); this.foot(0, .7, .1, g.hipZ ?? .4); t.en = .7; om = 22; break;
      case 'backdash': t.lean -= .35; t.bx -= .25; t.by -= .15; this.foot(1, -.6, .1, g.hipZ ?? .4); this.foot(0, .7, .3, g.hipZ ?? .4); om = 22; break;
      case 'block': this.handMix(1, [.85, 2.45, .05], 1); this.handMix(0, [.95, 1.9, .05], 1); t.lean -= .1; t.bx -= .15; t.by -= .1; t.hp -= .2; t.grip = 1; t.nx -= .4; t.en = .4; om = 22; if (air) tuck(.8); break;
      case 'crouchblock': crouch(); this.handMix(1, [.9, 1.7, .05], 1); this.handMix(0, [1, 1.2, .05], 1); t.grip = 1; om = 22; break;
      case 'hit': HIT(1 - ss(6, 26, T) * .8); if (air) tuck(.7); om = 26; ze = .5; break;
      case 'crouchhit': crouch(); HIT(.8 * (1 - ss(6, 26, T) * .8)); om = 26; ze = .5; break;
      case 'grabbed': HIT(.8); t.by += .15; this.foot(1, -.3, .25, .3); this.foot(0, .2, .35, .3); t.roll += Math.sin(time * 22) * .05; om = 20; break;
      case 'launch': { const v = f.vy || 0; HIT(.8); t.lay = clamp(.95 - v * .07, .35, 1.42); t.ly0 = .35; if (g.flatDown) t.cam *= .5; tuck(.5); this.handMix(1, [1.0, 3.0, .9], .8); this.handMix(0, [1.2, 2.5, .9], .8); t.open = .7; om = 14; ze = .6; break; }
      case 'knockdown': down(1); om = 17; ze = .6; break;
      case 'getup': { const k = 1 - ss(2, 24, T); down(k); if (k < .8) { t.by -= .4 * k + .12; t.lean += .4 * ss(0, 1, k * 2); } om = 14; break; }
      case 'ko': { down(1); t.en = -.6; t.open = .1; om = 12; ze = .62; break; }
      case 'grabbing': this.pose(this.table.grab[1], 1); t.by += Math.sin(T * .3) * .05; t.lean -= .35 * ss(8, 30, T); { const h = ss(6, 26, T); t.ry += h * 1.3; t.ly += h * 1.3; } t.grip = 1; om = 20; break;
      case 'ascend': { const k = ss(4, 34, T), o = ss(26, 46, T); t.sq = .25 + .75 * k; t.sw = .25 + .75 * k; t.by -= .6 * (1 - k); t.lean += .6 * (1 - o) - .2 * o; this.handMix(1, [.3, 1.3, .2], 1 - o); this.handMix(0, [.3, 1.3, .2], 1 - o); this.handMix(1, [1.0, 3.3, 1.5], o); this.handMix(0, [.2, 3.0, 1.6], o); t.open = o; t.en = 1.4; t.hp = .5 * o; om = 18; ze = .6; break; }
      case 'revert': { const k = ss(0, 26, T); t.sq = 1 - .75 * k; t.sw = 1 - .6 * k; t.by -= .7 * k; t.lean += .5 * k; t.en = .8; break; }
      case 'win': { const h = ss(6, 34, T), p = Math.sin(time * 2.4) * .12; this.handMix(1, [.7, 3.5 + p, 1.0], h); this.handMix(0, [.3, 1.55, 1.1], h); t.lean -= .14 * h; t.hp += .35 * h; t.open = h; t.en = 1; t.by += .08 * h; if (g.win) this.pose(g.win, h); break; }
      case 'lose': { const h = ss(0, 40, T); t.by -= .45 * h; t.lean += .5 * h; t.hp -= .6 * h; this.handMix(1, [.6, .6, .6], h); this.handMix(0, [.7, .5, .6], h); t.en = -.4; t.nx -= .1 * h; t.ny -= .8 * h; break; }
      case 'attack': {
        const an = this.table[f.move?.anim] ? f.move.anim : 'jab', p = f.phase ?? 0, [A, B] = this.table[an]; this.anim = an;
        const low = /^.?2/.test(f.move?.id || '') || an === 'lowpoke' || an === 'sweep' || f.crouching; if (air) tuck(.8); else if (low && !B.by) crouch();
        const w = p < .7 ? ss(0, .55, p) : 1 - ss(.7, .92, p), s = p < 1 ? ss(.66, .95, p) : 1 - ss(2.05, 2.95, p); this.w = w; this.s = s;
        this.pose(A, w); this.pose(B, s); if (p > 1 && p < 2.3) { const k = Math.sin(clamp((p - 1) / 1.3) * Math.PI) * .12; t.bx += k; t.lean += k * (B.lean > 0 ? .8 : -.2); }
        if (!air && B.bx > .3 && !B.k) { this.footMix(0, [(g.stance ?? .35) + B.bx * .9, 0, g.hipZ ?? .4], s); this.footMix(1, [-(g.stance ?? .35) - .2, 0, g.hipZ ?? .4], s); }
        if (B.spin) this.spin = ss(.8, 2.4, p) * B.spin * Math.PI * 2 * this.lead;
        if (an === 'teleport') { const k = ss(.35, .95, p) * (1 - ss(2.05, 2.7, p)); t.sw = 1 - .94 * k; t.sq = 1 + .35 * k; }
        t.atk = s; om = p > .6 && p < 2 ? 38 : 17; ze = p >= 2 ? .68 : .82; if (an === 'super' && s > .5) { t.bx += Math.sin(time * 60) * .02; t.by += Math.sin(time * 47) * .02; }
        break; }
    }
    if (air && st === 'idle') tuck(); g.adjust?.(this, f, time);
    if (this.first) { for (const k of KEYS) c[k] = t[k]; this.first = false; return; }
    const n = Math.max(1, Math.ceil(dt * 120)), h = Math.min(dt, .05) / n, k2 = om * om, d = 2 * ze * om, vv = this.v;
    for (let i = 0; i < n; i++) for (const k of KEYS) { vv[k] += (k2 * (t[k] - c[k]) - d * vv[k]) * h; c[k] += vv[k] * h; }
    if (c.sw < .04) c.sw = .04; if (c.sq < .1) c.sq = .1;
  }
}
