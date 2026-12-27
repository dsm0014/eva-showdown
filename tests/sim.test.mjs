import test from 'node:test';
import assert from 'node:assert/strict';
import { createFight, hurtbox, heightOf } from '../src/sim/fight.js';
import { getMoves, ANIMS, PROJECTILES, IDS, STATS } from '../src/sim/moves.js';
import { createAI } from '../src/sim/ai.js';
import { runMatch, toFight, mirror } from '../src/sim/drive.js';
import { LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL, ASCEND, GRAB } from '../src/sim/input.js';

const SLOTS = ['5L', '5LL', '5H', '6H', '2L', '2H', 'jL', 'jH', 'S', '6S', '2S', 'jS', 'X', 'G'];
const BTN = { '5L': LIGHT, '5H': HEAVY, '6H': RIGHT | HEAVY, '2L': DOWN | LIGHT, '2H': DOWN | HEAVY, jL: LIGHT, jH: HEAVY, S: SPECIAL, '6S': RIGHT | SPECIAL, '2S': DOWN | SPECIAL, jS: SPECIAL, X: SPECIAL | HEAVY, G: GRAB };
const STATES = new Set('intro idle walkF walkB crouch jump dash backdash attack block crouchblock hit crouchhit launch knockdown getup grabbing grabbed ascend revert win lose ko'.split(' '));
const EVENTS = new Set('hit block swing shoot projHit jump land dash grab tech ascend revert super guardbreak wallbounce ko round fight timeup roundEnd matchEnd'.split(' '));

const rand = (seed) => () => (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296;
/** Random but human-shaped input: holds things for a while. */
function mash(seed, buttons = [LIGHT, HEAVY, SPECIAL, GRAB, ASCEND]) {
  const r = rand(seed); let dir = 0, btn = 0, n = 0;
  return () => { if (n-- <= 0) { n = Math.floor(r() * 9); dir = [0, LEFT, RIGHT, DOWN, UP | RIGHT, UP | LEFT, UP, RIGHT, RIGHT | DOWN][Math.floor(r() * 9)]; btn = r() < 0.7 ? buttons[Math.floor(r() * buttons.length)] | (r() < 0.12 ? buttons[Math.floor(r() * buttons.length)] : 0) : 0; } else if (n % 3 === 0) btn = 0; return dir | btn; };
}
const newFight = (a, b, o = {}) => toFight(createFight({ p1: { id: a, front: 'surge' }, p2: { id: b, front: 'eye' }, seed: 1, ...o }));
const pickView = (f) => [f.x, f.y, f.vx, f.vy, f.facing, f.hp, f.meter, f.mode, f.formTime, f.state, f.t, f.move && f.move.id, f.phase, f.hitstop, f.combo, f.comboDamage, f.crouching, f.flash, f.guard];
const checkSane = (S) => {
  for (const f of S.fighters) {
    for (const k of ['x', 'y', 'vx', 'vy', 'hp', 'meter', 'formTime', 'phase', 'guard', 'flash']) assert.ok(Number.isFinite(f[k]), `${f.id}.${k} = ${f[k]} in ${f.state}`);
    assert.ok(STATES.has(f.state), f.state);
    assert.ok(Math.abs(f.x) <= 7.5 && f.y >= 0 && f.hp >= 0 && f.hp <= f.maxHp && f.meter >= 0 && f.meter <= 300 && f.phase >= 0 && f.phase <= 3);
    if (f.state === 'attack' || f.state === 'grabbing') assert.ok(f.move, 'move missing in ' + f.state); else assert.equal(f.move, null);
  }
  for (const p of S.projectiles) { assert.ok(PROJECTILES.includes(p.kind), p.kind); for (const k of ['x', 'y', 'vx', 'vy', 'r', 't', 'life', 'dir']) assert.ok(Number.isFinite(p[k]), p.kind + '.' + k); }
};

test('movesets are complete, valid and distinct', () => {
  const names = new Set();
  for (const id of IDS) {
    const { human, form } = getMoves(id);
    assert.deepEqual(Object.keys(human).sort(), [...SLOTS].sort());
    assert.deepEqual(Object.keys(form).sort(), SLOTS.map((s) => 'f' + s).sort());
    for (const m of [...Object.values(human), ...Object.values(form)]) {
      assert.ok(m.name && m.input && m.desc, id + m.id);
      assert.ok(ANIMS.includes(m.anim), m.anim); assert.ok(['light', 'heavy', 'special', 'super', 'grab'].includes(m.kind));
      for (const s of [...(m.shots || []), ...(m.landShots || [])]) assert.ok(PROJECTILES.includes(s.kind), s.kind);
      if (m.kind === 'special' || m.kind === 'super') { assert.ok(!names.has(m.name), 'duplicate ' + m.name); names.add(m.name); }
    }
    assert.ok(human['5L'].startup <= 6 && human['5H'].startup >= 10 && human['5H'].startup <= 13);
  }
});

test('same inputs, same fight', () => {
  const run = () => { const f = newFight('static', 'ansel'), a = mash(5), b = mash(6), log = []; for (let i = 0; i < 4000; i++) { f.step(a(), b()); if (i % 50 === 0) log.push(JSON.stringify(f.state.fighters.map(pickView)), f.state.projectiles.length); } return log.join(); };
  assert.equal(run(), run());
});

test('P1 and P2 are exact mirror images', () => {
  for (let n = 0; n < 30; n++) {
    const a = IDS[n % 10], b = IDS[(n * 3 + 1 + Math.floor(n / 10)) % 10];
    const f = createFight({ p1: { id: a, front: 'surge' }, p2: { id: b, front: 'eye' } }), g = createFight({ p1: { id: b, front: 'eye' }, p2: { id: a, front: 'surge' } });
    const i1 = mash(100 + n), i2 = mash(900 + n);
    for (let i = 0; i < 2500; i++) {
      const u = i1(), v = i2();
      f.step(u, v); g.step(mirror(v), mirror(u));
      for (const k of [0, 1]) {
        const p = f.state.fighters[k], q = g.state.fighters[1 - k];
        const pv = pickView(p), qv = pickView(q); for (const j of [0, 2, 4]) qv[j] = -qv[j] + 0; pv[0] += 0; pv[2] += 0;
        assert.deepEqual(pv.map((x) => (x === 0 ? 0 : x)), qv.map((x) => (x === 0 ? 0 : x)), `${a} v ${b} frame ${i} fighter ${k}`);
      }
      assert.equal(f.state.projectiles.length, g.state.projectiles.length);
    }
  }
});

test('every move runs from real inputs and returns to neutral', () => {
  for (const id of IDS) for (const mode of ['human', 'form']) for (const slot of SLOTS) for (const dist of [1.3, 4]) {
    const f = newFight(id, 'wick', { training: true }), [me, op] = f.state.fighters, want = (mode === 'form' ? 'f' : '') + slot;
    if (mode === 'form') { me.meter = 200; f.step(ASCEND, 0); for (let i = 0; i < 120; i++) f.step(0, 0); assert.equal(me.mode, 'form'); }
    for (let i = 0; i < 60; i++) f.step(0, 0);
    me.meter = 300; me.x = -dist / 2; op.x = dist / 2;
    if (slot[0] === 'j') { f.step(UP, 0); for (let i = 0; i < 14; i++) f.step(0, 0); }
    if (slot === '5LL') { op.x = me.x + 1.1; f.step(LIGHT, 0); f.step(0, 0); }
    let seen = null, kinds = 0, maxPhase = 0;
    for (let i = 0; i < 420; i++) {
      const again = slot === '5LL' && i > 3 && i % 2 === 0 && !seen;
      f.step(i < 2 && slot !== '5LL' ? BTN[slot] : again ? LIGHT : 0, 0); checkSane(f.state);
      if (me.move && me.move.id === want) { seen = me.move; maxPhase = Math.max(maxPhase, me.phase); }
      kinds += f.events.filter((e) => e.type === 'shoot').length;
    }
    assert.ok(seen, `${id} ${want} never came out at ${dist}`);
    assert.ok(maxPhase >= 1, `${id} ${want} never became active`);
    if (seen.shots) assert.ok(kinds > 0, `${id} ${want} made no projectile`);
    assert.ok(['idle', 'crouch'].includes(me.state), `${id} ${want} stuck in ${me.state}`);
  }
});

test('ascend costs 200, shoves, runs out and reverts; final front ends the form', () => {
  for (const [front, frames] of [['surge', 720], ['eye', 960]]) {
    const f = toFight(createFight({ p1: { id: 'imke', front }, p2: { id: 'voss', front: 'eye' } })), [me, op] = f.state.fighters;
    me.meter = 199; f.step(ASCEND, 0); f.step(0, 0); assert.equal(me.state, 'idle');
    for (let i = 0; i < 10; i++) f.step(0, 0);
    me.meter = 230; me.x = -1; op.x = 1; f.step(ASCEND, 0);
    assert.equal(me.state, 'ascend'); assert.equal(me.meter, 30); assert.ok(f.state.superFreeze > 0); assert.ok(f.events.some((e) => e.type === 'ascend' && e.front === front));
    let n = 0, reverted = false;
    while (me.mode !== 'form') f.step(0, 0);
    assert.equal(heightOf(me), 3.2);
    while (me.mode === 'form' && n++ < 2000) { f.step(0, 0); reverted ||= f.events.some((e) => e.type === 'revert'); }
    assert.ok(op.x > 2, 'shoved'); assert.ok(reverted); assert.ok(Math.abs(n - frames) < 60, front + ' lasted ' + n);
    assert.equal(me.mode, 'human');
    for (let i = 0; i < 40; i++) f.step(0, 0);
    me.meter = 300; f.step(ASCEND, 0); for (let i = 0; i < 100; i++) f.step(0, 0);
    f.step(HEAVY | SPECIAL, 0); assert.equal(me.move.id, 'fX'); for (let i = 0; i < 300; i++) f.step(0, 0);
    assert.equal(me.mode, 'human'); assert.equal(me.state, 'idle');
  }
});

test('throws: connect, tech, and lose to jumping; command throws cannot be teched', () => {
  const go = (in2, id = 'osei', btn = GRAB) => { const f = newFight(id, 'bastian'), [a, b] = f.state.fighters; a.x = -0.5; b.x = 0.5; const ev = []; for (let i = 0; i < 150; i++) { f.step(i < 2 ? btn : 0, in2(i)); ev.push(...f.events.map((e) => e.type)); } return { ev, b, a }; };
  let r = go(() => 0); assert.ok(r.ev.includes('grab') && r.b.hp < r.b.maxHp);
  r = go((i) => (i === 12 ? GRAB : 0)); assert.ok(r.ev.includes('tech')); assert.equal(r.b.hp, r.b.maxHp);
  r = go((i) => (i < 3 ? GRAB : 0)); assert.ok(r.ev.includes('tech'), 'simultaneous'); assert.equal(r.a.hp, r.a.maxHp);
  r = go((i) => (i < 2 ? UP : 0)); assert.ok(!r.ev.includes('grab'));
  r = go((i) => (i % 2 ? GRAB : 0) * (i > 12), 'bastian', RIGHT | SPECIAL); assert.ok(r.ev.includes('grab') && !r.ev.includes('tech') && r.b.hp < r.b.maxHp);
});

test('guarding: high, low, chip, guard break', () => {
  const go = (btn, hold) => { const f = newFight('wick', 'wick'), [a, b] = f.state.fighters; a.x = -0.55; b.x = 0.55; const ev = []; for (let i = 0; i < 60; i++) { f.step(i < 2 ? btn : 0, hold); ev.push(...f.events.map((e) => e.type)); } return ev; };
  assert.ok(go(LIGHT, RIGHT).includes('block')); assert.ok(go(DOWN | LIGHT, RIGHT).includes('hit')); assert.ok(go(DOWN | LIGHT, RIGHT | DOWN).includes('block'));
  assert.ok(go(RIGHT | HEAVY, RIGHT | DOWN).includes('hit')); assert.ok(go(RIGHT | HEAVY, RIGHT).includes('block'));
  const f = newFight('sunniva', 'wick'), [a, b] = f.state.fighters; let broke = false;
  for (let i = 0; i < 900 && !broke; i++) { if (a.state === 'idle') a.x = b.x - 1; f.step(i % 8 < 2 ? HEAVY : 0, RIGHT); broke = f.events.some((e) => e.type === 'guardbreak'); }
  assert.ok(broke);
});

test('storm forms can be ducked and hit', () => {
  const f = newFight('wick', 'osei'), [a, b] = f.state.fighters; a.meter = 200; f.step(ASCEND, 0); for (let i = 0; i < 120; i++) f.step(0, DOWN);
  a.x = -0.8; b.x = 0.8; let hit = 0; for (let i = 0; i < 30; i++) { f.step(i < 2 ? LIGHT : 0, DOWN); hit += f.events.filter((e) => e.type === 'hit').length; } assert.equal(hit, 0, 'form jab passes over a crouching human');
  assert.ok(hurtbox(a)[3] > 3 && hurtbox(b)[3] < 1.1);
});

test('no infinites: mashing and random strings stay bounded', () => {
  let worst = 0, longest = 0, held = 0;
  for (let n = 0; n < 160; n++) {
    const id = IDS[n % 10], foe = IDS[(n * 7 + 3) % 10], f = newFight(id, foe, { training: true }), [me, op] = f.state.fighters, inp = mash(n * 31 + 7, [LIGHT, LIGHT, HEAVY, SPECIAL]);
    if (n % 2) { me.x = 5.2; op.x = 6.9; }
    const form = n % 4 > 1; let t = 0, sup = false;
    for (let i = 0; i < 2500; i++) {
      if (form && me.mode === 'human' && me.state === 'idle') me.meter = 200;
      if (me.meter > 90 && me.meter < 200) me.meter = 0;
      const m = form && me.mode === 'human' ? ASCEND * (i % 2) : (inp() & ~(LEFT | UP)) | (n % 8 === 5 && i % 40 < 3 ? UP : 0) | (i % 5 === 0 ? RIGHT : 0);
      f.step(m, 0); checkSane(f.state);
      if (me.move && me.move.kind === 'super') sup = true;
      if (me.combo === 0) { t = 0; sup = false; } else t++;
      if (!sup) worst = Math.max(worst, me.comboDamage / op.maxHp);
      longest = Math.max(longest, me.combo); held = Math.max(held, t);
    }
  }
  assert.ok(worst < 0.65, 'worst ' + worst); assert.ok(worst > 0.15, 'combos exist'); assert.ok(longest <= 25, 'longest ' + longest); assert.ok(held < 700, 'held ' + held);
});

test('training refills and never ends', () => {
  const f = newFight('wick', 'voss', { training: true }), inp = mash(3);
  for (let i = 0; i < 9000; i++) f.step(inp(), 0);
  assert.equal(f.state.phase, 'fight'); assert.equal(f.state.timer, Infinity);
  for (let i = 0; i < 400; i++) f.step(0, 0);
  assert.equal(f.state.fighters[1].hp, STATS.voss.hp);
});

test('timer: time up decides by life left', () => {
  const f = newFight('wick', 'voss', { time: 2, rounds: 1 }); f.state.fighters[1].hp -= 50; const ev = [];
  for (let i = 0; i < 600; i++) { f.step(0, 0); ev.push(...f.events.map((e) => e.type)); }
  assert.ok(ev.includes('timeup') && ev.includes('matchEnd')); assert.equal(f.state.matchWinner, 0);
});

test('dash, launcher into air combo, super cancel', () => {
  const f = newFight('marisol', 'wick'), [a, b] = f.state.fighters; f.step(RIGHT, 0); f.step(0, 0); f.step(RIGHT, 0); assert.equal(a.state, 'dash');
  for (let i = 0; i < 40; i++) f.step(0, 0);
  a.x = -0.45; b.x = 0.45; let best = 0, air = false;
  for (let i = 0; i < 120; i++) { f.step(i < 2 ? DOWN | HEAVY : i < 34 ? UP | RIGHT : i % 6 < 2 ? (i % 12 < 6 ? LIGHT : HEAVY) : 0, 0); best = Math.max(best, a.combo); air ||= a.y > 0.5 && a.combo > 1; }
  assert.ok(best >= 2 && air, 'air combo ' + best);
  const g = newFight('wick', 'voss'), [c, d] = g.state.fighters; c.meter = 100; c.x = -0.5; d.x = 0.5; let X = false;
  for (let i = 0; i < 90; i++) { g.step(i < 2 ? HEAVY : i > 14 && i < 18 ? SPECIAL | HEAVY : 0, 0); X ||= c.move?.id === 'X' && c.combo > 0; }
  assert.ok(X);
});

test('events are from the contract', () => {
  runMatch({ p1: { id: 'marisol', front: 'surge' }, p2: { id: 'sunniva', front: 'eye' } }, createAI({ level: 6, seed: 1 }), createAI({ level: 6, seed: 2 }), { onStep(f) { for (const e of f.events) { assert.ok(EVENTS.has(e.type), e.type); assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y), e.type + ' position'); } } });
});
