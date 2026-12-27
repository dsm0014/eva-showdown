// CPU opponent. Reads the fight through a delayed view of the other fighter, plans short button phrases and presses
// them like a person would: with releases, hesitation and mistakes. Seeded, so the same match replays the same way.
import { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL, ASCEND, GRAB, mirror } from './input.js';
import { widthOf, airborne } from './fight.js';

function rng(seed) { // mulberry32
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const lerp = (a, b, k) => a + (b - a) * k;
// Phrases are written facing right: F = forward, B = back.
const F = RIGHT, B = LEFT;
const BTN = { '5L': LIGHT, '5LL': LIGHT, '5H': HEAVY, '6H': F | HEAVY, '2L': DOWN | LIGHT, '2H': DOWN | HEAVY, jL: LIGHT, jH: HEAVY, S: SPECIAL, '6S': F | SPECIAL, '2S': DOWN | SPECIAL, jS: SPECIAL, X: SPECIAL | HEAVY, G: GRAB };
// Preferred distance, pressure, love of jumping, love of specials.
const STYLE = {
  wick: [2.2, 1.0, 1.0, 1.0], marisol: [1.2, 1.4, 1.6, 0.9], imke: [4.6, 0.6, 0.7, 1.5], bastian: [1.1, 1.3, 0.7, 1.1], sunniva: [2.2, 1.1, 0.7, 1.2],
  static: [2.6, 1.0, 1.2, 1.4], osei: [1.8, 0.8, 0.7, 1.1], voss: [3.6, 0.7, 0.7, 1.4], lenka: [2.3, 0.8, 0.8, 1.2], ansel: [2.4, 0.9, 0.9, 1.2],
};
const STUN = new Set(['hit', 'crouchhit', 'launch', 'knockdown', 'getup']);
const FREE = new Set(['idle', 'walkF', 'walkB', 'crouch', 'block', 'crouchblock']);

export function createAI({ level = 3, seed = 1 } = {}) {
  const k = Math.max(0, Math.min(7, level)) / 7, rnd = rng(seed + 1), chance = (p) => rnd() < p;
  const P = {
    delay: Math.round(lerp(36, 12, k)), think: lerp(40, 5, k), block: lerp(0.12, 0.9, k), anti: lerp(0.04, 0.8, k), punish: lerp(0.04, 0.9, k),
    combo: lerp(0.12, 0.94, k), tech: lerp(0.03, 0.7, k), special: lerp(0.35, 1, k), idle: lerp(9, 0.4, k), press: lerp(0.45, 1.1, k), dodge: lerp(0.05, 0.75, k),
  };
  let hist = [], plan = [], wait = 0, stroll = 0, last = 0, judged = {}, comboKey = '', jumpKey = 0, stunRoll = null, guardFor = 0, guardLow = false, holdS = 0;

  const reset = () => { hist = []; plan = []; wait = 0; stroll = 0; last = 0; judged = {}; comboKey = ''; jumpKey = 0; stunRoll = null; guardFor = 0; holdS = 0; };
  const say = (...steps) => { plan = steps.map(([m, n]) => ({ m, n })); };
  const press = (slot, pre = 0) => say(...(pre ? [[0, pre]] : []), [0, 1], [BTN[slot], 2], [BTN[slot] & (LEFT | RIGHT | DOWN), 2]);

  function view(op) {
    return { x: op.x, y: op.y, state: op.state, t: op.t, move: op.move, serial: op.serial, phase: op.phase, vy: op.vy, vx: op.vx, contact: op.contact, hidden: op.hidden };
  }

  function think(fight, idx) {
    const S = fight.state, me = S.fighters[idx], op = S.fighters[1 - idx];
    if (S.phase !== 'fight') { reset(); return 0; }
    if (S.superFreeze > 0) return last & (LEFT | RIGHT | DOWN | SPECIAL);
    hist.push(view(op)); if (hist.length > 60) hist.shift();
    const seen = hist[Math.max(0, hist.length - 1 - P.delay - (op.hidden ? 6 : 0))];
    const rel = decide(S, me, op, seen);
    last = me.facing > 0 ? rel : mirror(rel);
    return last;
  }
  function run() {
    const s = plan[0]; if (!s) return 0;
    if (--s.n <= 0) plan.shift();
    return s.m;
  }

  function decide(S, me, op, seen) {
    const human = me.mode === 'human', pre = human ? '' : 'f', M = me.moves[me.mode], mv = (slot) => M[pre + slot];
    const st = STYLE[me.id], d = Math.abs(op.x - me.x), near = d - widthOf(op), opAir = airborne(op);

    if (me.state === 'grabbed') {
      if (stunRoll === null) { stunRoll = chance(P.tech) ? 3 + Math.floor(rnd() * 9) : 0; }
      return stunRoll && me.t === stunRoll ? GRAB : 0;
    }
    if (STUN.has(me.state) || (me.stun > 0)) {
      plan = []; wait = 0; holdS = 0;
      if (stunRoll === null) stunRoll = rnd();
      if (me.state === 'getup') {
        const rev = mv('2S');
        if (rev.invuln && me.jam <= 0 && d < 1.6 && me.t >= 15 && stunRoll > 0.88) return me.t === 16 ? DOWN | SPECIAL : DOWN;
        return stunRoll < P.block + 0.1 ? guard(seen, me, op) : 0;
      }
      if (me.state === 'knockdown') return stunRoll < 0.5 * k && me.t % 4 < 2 ? UP : 0;
      return stunRoll < P.block + 0.12 ? guard(seen, me, op) : 0;
    }
    stunRoll = null;

    if (me.state === 'attack') return attackPlan(S, me, op, mv, d);
    if (me.state === 'jump') return airPlan(me, op, mv, d);
    comboKey = '';
    if (!FREE.has(me.state) && me.state !== 'dash') { return plan.length ? run() : 0; }

    // --- react ---
    const r = react(S, me, op, seen, mv, d, near);
    if (r !== null) return r;
    if (guardFor > 0) { guardFor--; plan = []; return guardLow ? B | DOWN : B; }
    if (plan.length) return run();
    if (wait > 0) { wait--; return stroll; }

    // --- choose ---
    const c = [];
    const add = (w, fn) => { if (w > 0) c.push([w, fn]); };
    const inR = (m, slack = 0.05) => near + slack <= m.range;
    const down = seen.state === 'knockdown' || seen.state === 'getup' || seen.state === 'launch';
    const zoning = S.projectiles.some((p) => p.owner !== me.idx);
    if (human && me.meter >= 200) add((down || d > 2.2 ? 5 : 1.6) * (me.hp < me.maxHp * 0.5 ? 2 : 1) * lerp(0.35, 1.2, k) * 2, () => say([0, 1], [ASCEND, 2]));
    if (!down) {
      const p = P.press * st[1];
      if (inR(mv('5L'))) add(3 * p, () => press('5L'));
      if (inR(mv('2L'))) add(2.6 * p, () => press('2L'));
      if (inR(mv('5H'))) add(1.8 * p, () => press('5H'));
      if (inR(mv('6H'))) add(1.0 * p * (seen.state.includes('crouch') ? 2.2 : 1), () => press('6H'));
      if (inR(mv('2H'), 0.15)) add(0.6 * p, () => press('2H'));
      if (d - widthOf(op) - widthOf(me) < mv('G').grab.reach - 0.03 && !opAir) add(1.7 * p * (seen.state.includes('block') ? 2.4 : 1), () => press('G'));
    }
    if (me.jam <= 0) for (const slot of ['S', '6S', '2S', 'jS']) {
      const m = mv(slot), [role, lo, hi, w0] = m.ai;
      if (d < lo || d > hi) continue;
      if (m.max && S.projectiles.filter((p) => p.owner === me.idx && m.shots.includes(p.q)).length >= m.max) continue;
      let w = w0 * P.special * st[3] * 0.55;
      if (role === 'antiair') w *= 0.12;
      else if (role === 'counter') w *= seen.state === 'attack' || opAir || d < 1.4 ? 0.6 : 0.15;
      else if (role === 'guard') w *= zoning ? 1.2 : 0.3;
      else if (role === 'grab') w *= opAir || down ? 0 : seen.state.includes('block') ? 1.8 : 0.9;
      else if (role === 'setup' || role === 'trap') w *= down || d > 3 ? 1.5 : 0.6;
      else if (role === 'rush') w *= down ? 0.1 : 0.6;
      else if (role === 'zone') w *= down ? 0.3 : 0.9;
      else if (role === 'poke') w *= down ? 0.1 : 1;
      if (role === 'dive') { add(w * 0.5 * st[2], () => { jumpKey = 1; say([0, 1], [UP | F, 3]); }); continue; }
      add(w, () => { press(slot); if (m.hold) holdS = d > 3 ? Math.floor(rnd() * m.hold.max) : 0; });
    }
    if (me.meter >= 100) {
      const m = mv('X'), [role, lo, hi] = m.ai;
      if (d >= lo && d <= hi && !down && !(role === 'grab' && opAir)) {
        const w = human ? (me.meter > 285 ? 1 : 0.25) : me.formTime < 0.4 ? 5 : 0.4;
        add(w * lerp(0.3, 1, k), () => press('X'));
      }
    }
    const far = d - st[0] * (human ? 1 : 1.25);
    add(1.2 + Math.max(0, far) * 1.6 * st[1], () => { if (far > 1.4 && chance(0.45)) say([F, 2], [0, 2], [F, 12]); else walk(F, 8 + rnd() * 16); });
    if (far < -0.4) add(1.1 * Math.min(2, -far) * (2 - st[1]), () => { if (chance(0.3 * k + 0.05)) say([B, 2], [0, 2], [B, 3]); else walk(B, 8 + rnd() * 14); });
    if (d > 1.6 && d < 4) add(0.9 * st[2] * lerp(0.6, 1, k), () => { jumpKey = 0; say([0, 1], [UP | F, 3]); });
    // Most blows are too quick to react to, so in someone's range a good player guards on suspicion.
    const theirs = op.mode === 'form' ? 3.1 : 1.9;
    if (d < theirs && !down) add(6 * k * k * (2 - st[1] * 0.8), () => { guardFor = 10 + Math.floor(rnd() * 18); guardLow = !opAir && chance(0.7); });
    add(P.idle, () => walk(chance(0.3) ? DOWN : 0, 10 + rnd() * 20));

    let tot = 0; for (const [w] of c) tot += w;
    let q = rnd() * tot, i = 0; while (i < c.length - 1 && (q -= c[i][0]) > 0) i++;
    c[i][1]();
    if (!wait) wait = Math.floor(P.think * (0.4 + rnd()));
    if (plan.length) stroll = d < theirs + 0.6 && chance(0.85 * k) ? B | DOWN : 0; // come back to a guard, not to a daydream
    return plan.length ? run() : stroll;
  }
  function walk(dir, n) { stroll = dir; wait = Math.floor(n); }

  function guard(seen, me, op) {
    const m = seen.state === 'attack' ? seen.move : null;
    // Lights come too fast to see: crouch-guard by default, stand for jump-ins and visible overheads.
    const high = airborne(op) || (m && m.level === 'high');
    return high ? B : B | DOWN;
  }

  function react(S, me, op, seen, mv, d, near) {
    // Incoming attacks: decide once per swing.
    if (seen.state === 'attack' && seen.move && seen.phase < 2 && seen.serial === op.serial && op.state === 'attack') {
      const m = seen.move, key = 'a' + seen.serial, reach = m.shots && !m.box ? 0 : m.range + widthOf(me) + 0.5;
      if (d < reach && !(key in judged)) judged[key] = rnd();
      if (key in judged && !judged[key + 'x']) {
        const roll = judged[key];
        if (m.grab) { if (roll < P.dodge) { judged[key + 'x'] = 1; jumpKey = 0; say([0, 1], [UP | B, 3]); return run(); } } else if (m.counter) { // someone is waiting to be hit: throw them, or wait it out
          judged[key + 'x'] = 1;
          if (roll < P.punish && d - widthOf(op) - widthOf(me) < mv('G').grab.reach) { press('G'); return run(); }
          if (roll < P.punish) { walk(B, 16); plan = []; return stroll; }
        } else if (roll < P.block) { plan = []; return guard(seen, me, op); }
      }
    }
    // Whiffed or blocked and still recovering: punish.
    if (seen.state === 'attack' && seen.move && op.state === 'attack' && op.serial === seen.serial && op.phase >= 1.6) {
      const m = seen.move, key = 'p' + seen.serial, left = m.startup + m.active + m.recovery - (seen.t + P.delay) + (op.hitstop || 0);
      if (!(key in judged) && left > 4 && !(m.shots && d > 3.5)) {
        judged[key] = 1;
        if (chance(P.punish)) {
          const opts = me.meter >= 100 && me.mode === 'form' ? ['X', '5H', '5L', '6S'] : me.meter >= 100 && me.meter < 150 ? ['5H', 'X', '5L', '6S'] : ['2H', '5H', '5L', '6S'];
          for (const slot of opts) { const v = mv(slot); if (v.startup <= left + 2 && near + 0.1 <= Math.min(v.range, v.ai ? v.ai[2] : 9) && !(v.kind === 'special' && me.jam > 0)) { press(slot); return run(); } }
          if (d < 3.5) { say([F, 2], [0, 2], [F, 7]); return run(); }
        }
      }
    }
    // Jump-ins.
    if (seen.y > 0.5 && op.y > 0.3 && op.vy < 2 && d < (me.mode === 'form' ? 3 : 2) && op.state !== 'launch') {
      const key = 'j';
      if (!judged[key]) {
        judged[key] = 1 + rnd();
        if (judged[key] - 1 < P.anti) {
          const aa = mv('2S'); press(aa.ai[0] === 'antiair' && me.jam <= 0 && d < aa.ai[2] && chance(0.6) ? '2S' : '2H'); return run();
        }
      }
      if (judged[key] - 1 < P.anti + P.block * 0.5 && !plan.length) return B;
    } else if (op.y === 0) judged.j = 0;
    // Projectiles.
    for (const p of S.projectiles) {
      if (p.owner === me.idx || p.t < P.delay * 0.5 && !p.len || p.beh === 'cloud') continue;
      const gap = Math.abs(p.x - me.x) - p.r, coming = (p.x - me.x) * p.vx < 0, sp = Math.abs(p.vx) / 60;
      let danger = coming && gap / (sp || 1) < 13 && Math.abs(p.y - 1) < 1.6;
      if (p.beh === 'beam') danger = p.dir * (me.x - p.x) > 0 && gap < p.len;
      if (p.beh === 'drop') danger = gap < 1.2;
      if (p.beh === 'mine') danger = gap < p.q.blast + 0.3 && (p.t > p.fuse - 20 || (p.q.prox && p.t > 16));
      if (p.beh === 'void') danger = gap < p.q.pullR;
      if (p.beh === 'pool') danger = false;
      if (!danger) continue;
      const key = 'q' + p.id; if (!(key in judged)) judged[key] = rnd();
      const roll = judged[key];
      if (roll < P.block * 0.92) {
        const duck = p.y - p.r > (me.mode === 'form' ? 2.2 : 1.15);
        if (duck) { plan = []; return DOWN; }
        if (!p.isSuper && p.beh !== 'beam' && !judged[key + 'x']) {
          judged[key + 'x'] = 1;
          const g = mv('2S');
          if ((g.reflect || g.ai[0] === 'guard') && me.jam <= 0 && roll < 0.25) { press('2S'); if (g.hold) holdS = 14; return run(); }
          if (roll < 0.35 && p.y < 1.4 && d > 2) { jumpKey = 0; say([0, 1], [UP | F, 3]); return run(); }
        }
        if (!plan.length) return p.q.level === 'low' ? B | DOWN : p.y > 1.5 || airborne(op) ? B : B | DOWN;
      }
    }
    const ks = Object.keys(judged); if (ks.length > 80) { const j = judged.j; judged = { j }; }
    return null;
  }

  function attackPlan(S, me, op, mv, d) {
    const m = me.move;
    if (m.hold && holdS > 0 && me.t <= m.hold.at) { if (me.charge) holdS--; return BTN[m.slot] & ~F; }
    if (plan.length) return run();
    if (!me.contact || me.t > m.startup + m.active + m.recovery * 0.55) return 0;
    const key = me.serial + (m.multi && me.hitIdx < m.multi - 1 ? 'w' : 'd');
    if (comboKey === key) return m.jumpCancel && jumpKey === 2 ? UP | F : 0;
    comboKey = key;
    if (key.endsWith('w')) return 0;
    const hit = me.contact === 'hit', go = chance(hit ? P.combo : P.combo * 0.55), lead = Math.round(lerp(4, 0, k));
    if (!go) return 0;
    const next = (slot) => { press(slot, lead); return run(); };
    const canX = me.meter >= 100 && !(op.meter > 0 && me.mode === 'human' && me.meter > 140 && me.meter < 250 && op.hp > op.maxHp * 0.25), X = mv('X');
    switch (m.slot) {
      case '5L': case '2L': return next(chance(0.8) ? '5LL' : '5H');
      case '5LL': return next(hit ? (chance(0.6) ? '5H' : '2H') : chance(0.5) ? '5H' : chance(0.5) ? '6H' : 'S');
      case '5H': case '6H': {
        if (hit && canX && chance(0.55) && X.ai[0] !== 'grab') return next('X');
        if (me.jam > 0) return 0;
        const opts = ['S', '6S', '2S'].filter((s) => { const v = mv(s); return !['counter', 'guard', 'trap', 'grab', 'setup'].includes(v.ai[0]) && d - widthOf(op) + 0.3 <= v.range && !(v.ai[0] === 'antiair' && op.y <= 0 && !hit); });
        if (!hit && chance(0.6)) return 0;
        return opts.length ? next(opts[Math.floor(rnd() * opts.length)]) : 0;
      }
      case '2H': if (hit) { jumpKey = 2; say([UP | F, 14]); return run(); } return 0;
      case 'S': case '6S': case '2S': return hit && canX && chance(0.5) && X.ai[0] !== 'grab' && d < X.ai[2] ? next('X') : 0;
      case 'jL': return next('jH');
      case 'jH': return me.jam <= 0 && chance(0.6) ? next('jS') : 0;
      default: return 0;
    }
  }

  function airPlan(me, op, mv, d) {
    if (me.y <= 0) return plan.length ? run() : jumpKey === 2 ? UP | F : 0;
    if (plan.length) { const m = run(); return me.y > 0 && m & UP ? m & ~UP : m; }
    if (jumpKey === 2) { jumpKey = 3; press('jL', 1); return run(); }
    const key = 'air' + me.serial + (me.vy > 0);
    if (comboKey === key || me.vy > 1.5) return 0;
    const dive = mv('jS'), role = dive.ai[0];
    if (jumpKey === 1 || (role === 'zone' && d > dive.ai[1] && d < dive.ai[2] && chance(0.05 + 0.08 * k))) {
      if (me.jam <= 0 && !me.airUsed && (jumpKey !== 1 || d < 2.6 || me.y < 1.3)) { comboKey = key; jumpKey = 0; press('jS'); return run(); }
      return 0;
    }
    if (d - widthOf(op) < mv('jH').range + 0.15 && (me.y < 1.1 * (me.mode === 'form' ? 1.3 : 1) || op.y > 0.4)) {
      comboKey = key; if (chance(P.press + 0.2)) { press(chance(0.7) ? 'jH' : 'jL'); return run(); }
    }
    return 0;
  }

  return { think, level };
}
