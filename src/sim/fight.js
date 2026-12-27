// The fight. Pure JS, fixed 60 Hz step, no randomness and no wall clock: same inputs, same fight.
// Both fighters are updated from a snapshot and hits are gathered before any is applied, so P1 and P2 are exactly symmetric.
import { byId } from '../data/cast.js';
import { getMoves, STATS, FORM_STATS } from './moves.js';
import { InputBuffer, LEFT, RIGHT, UP, DOWN, LIGHT, HEAVY, SPECIAL, ASCEND, GRAB } from './input.js';

export const DT = 1 / 60, STAGE = 7.5, MAX_GAP = 9.5;
export const FORM_FRAMES = { surge: 720, eye: 960 };
export const ASCEND_COST = 200, SUPER_COST = 100, MAX_METER = 300;
const DAMAGE = 0.78; // global damage dial: sets how long a round lasts
const G = 24, INTRO = 110, KO_T = 110, END_T = 170;
const SCALE = [1, 1, 0.88, 0.76, 0.66, 0.56, 0.48, 0.4, 0.34, 0.28];
const JUGGLE_MAX = 5, COMBO_MAX = 18, COMBO_FRAMES = 420;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const NEUTRAL = new Set(['idle', 'walkF', 'walkB', 'crouch']);
const STUNNED = new Set(['hit', 'crouchhit', 'launch', 'knockdown', 'grabbed', 'ko']);
const CLASHES = new Set(['line', 'arc', 'wave', 'return', 'orbit', 'bob']);

function makeFighter(idx, cfg) {
  const cast = byId[cfg.id];
  if (!cast) throw new Error('unknown fighter ' + cfg.id);
  const stats = STATS[cfg.id];
  return {
    idx, id: cfg.id, front: cfg.front === 'eye' ? 'eye' : 'surge', x: 0, y: 0, vx: 0, vy: 0, facing: 1,
    hp: stats.hp, maxHp: stats.hp, meter: 0, mode: 'human', formTime: 0,
    state: 'intro', t: 0, move: null, phase: 0, hitstop: 0, combo: 0, comboDamage: 0, crouching: false, flash: 0,
    // additions to the contract, safe to read
    guard: 100, charge: 0, slow: 0, timeSlow: 0, jam: 0, hidden: false, counterHit: 0,
    // internals
    stats, cast, moves: getMoves(cfg.id), buf: new InputBuffer(),
  };
}
function resetFighter(f) {
  Object.assign(f, {
    x: f.idx ? 2.2 : -2.2, y: 0, vx: 0, vy: 0, kx: 0, facing: f.idx ? -1 : 1, hp: f.maxHp, mode: 'human', formTime: 0, formSpent: false,
    state: 'intro', t: 0, move: null, phase: 0, hitstop: 0, combo: 0, comboDamage: 0, crouching: false, flash: 0,
    guard: 100, guardWait: 0, charge: 0, slow: 0, timeSlow: 0, jam: 0, hidden: false, counterHit: 0,
    stun: 0, lag: 0, contact: null, hitIdx: -1, armorLeft: 0, serial: 0, invuln: 0, throwInv: 0, airUsed: false, airDashed: false, moveSpent: false,
    juggle: 0, cHits: 0, cDmg: 0, cT: 0, bounced: false, wallable: false, dead: false, grabMove: null, restT: 0,
  });
  f.buf.clear();
}

export const heightOf = (f) => (f.mode === 'form' ? FORM_STATS.height : f.cast.build.height);
export const widthOf = (f) => (f.mode === 'form' ? FORM_STATS.w : 0.27 + 0.06 * f.cast.build.bulk);
export const airborne = (f) => f.y > 0 || f.vy > 0;

/** World-space vulnerable box [x0,x1,y0,y1]. */
export function hurtbox(f) {
  const h = heightOf(f), w = widthOf(f);
  if (f.state === 'knockdown' || f.state === 'ko') return [f.x - h * 0.4, f.x + h * 0.4, f.y, f.y + 0.45];
  if (f.state === 'launch') return [f.x - w * 1.3, f.x + w * 1.3, f.y, f.y + h * 0.7];
  if (f.y > 0) return [f.x - w, f.x + w, f.y + h * 0.12, f.y + h];
  const top = f.crouching ? (f.mode === 'form' ? FORM_STATS.crouch : h * 0.62) : h;
  return [f.x - w, f.x + w, 0, top];
}
const moveBox = (f, b) => (f.facing > 0 ? [f.x + b[0], f.x + b[1], f.y + b[2], f.y + b[3]] : [f.x - b[1], f.x - b[0], f.y + b[2], f.y + b[3]]);
const overlap = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
const within = (w, t) => !!w && t >= w[0] && t < w[1];

/** World box of a live projectile, or null while it cannot touch anyone. */
export function projBox(p) {
  if (p.beh === 'beam' || p.beh === 'chain') return p.dir > 0 ? [p.x, p.x + p.len, p.y - p.r, p.y + p.r] : [p.x - p.len, p.x, p.y - p.r, p.y + p.r];
  if (p.beh === 'pool') return [p.x - p.r, p.x + p.r, 0, 0.3];
  if (p.beh === 'spike') return [p.x - p.r, p.x + p.r, 0, p.r * 2.6];
  return [p.x - p.r, p.x + p.r, p.y - p.r, p.y + p.r];
}

export function createFight(cfg) {
  const training = !!cfg.training;
  const need = cfg.rounds ?? 2;
  const limit = training || cfg.time === 0 || cfg.time === Infinity ? Infinity : cfg.time ?? 99;
  const fighters = [makeFighter(0, cfg.p1), makeFighter(1, cfg.p2)];
  const S = { frame: 0, phase: 'intro', phaseT: 0, round: 1, timer: limit, wins: [0, 0], winner: null, matchWinner: null, superFreeze: 0, fighters, projectiles: [] };
  const events = [];
  let nextId = 1, spawned = [];
  const emit = (type, o = {}) => events.push({ type, ...o });
  const at = (f, o = {}) => ({ x: f.x, y: f.y + heightOf(f) * 0.55, ...o });

  function startRound() {
    fighters.forEach(resetFighter);
    Object.assign(S, { phase: 'intro', phaseT: 0, timer: limit, winner: null, superFreeze: 0 });
    S.projectiles.length = 0;
    emit('round', { n: S.round, x: 0, y: 1.5 });
  }
  fighters.forEach(resetFighter);

  // ---- state helpers ------------------------------------------------------------------------------------------------
  function setState(f, state) {
    f.state = state; f.t = 0; f.phase = 0; f.charge = 0;
    if (state !== 'attack' && state !== 'grabbing') f.move = null;
    f.crouching = state === 'crouch' || state === 'crouchblock' || state === 'crouchhit';
  }
  function neutral(f, lag = 0) {
    if (airborne(f)) { setState(f, 'jump'); f.t = 10; } else { setState(f, f.buf.held & DOWN && !lag && S.phase === 'fight' ? 'crouch' : 'idle'); f.vx = 0; }
    f.lag = lag;
  }
  function addMeter(f, n) { f.meter = clamp(f.meter + n, 0, MAX_METER); }
  // Meter from contact is banked per source and paid out together, so a trade is worth the same to P1 and P2.
  const bank = (f, n, from) => { f.bank ||= [0, 0, 0]; f.bank[from] += n; };
  function payout() { for (const f of fighters) if (f.bank) { addMeter(f, f.bank[0] + f.bank[1] - f.bank[2]); f.bank = null; } }
  const invulnerable = (f) => f.invuln > 0 || f.state === 'knockdown' || f.state === 'getup' || f.state === 'grabbed' || (f.state === 'grabbing' && f.t <= f.move.grab.hold) ||
    f.state === 'ko' || f.state === 'win' || f.state === 'lose' || f.state === 'intro' || (f.state === 'ascend' && f.t < 34) || (f.state === 'revert' && f.t < 24) ||
    (f.state === 'backdash' && f.t < 7) || (f.state === 'attack' && within(f.move.invuln, f.t)) || (f.state === 'launch' && f.juggle >= JUGGLE_MAX);
  const throwable = (f) => !airborne(f) && !invulnerable(f) && f.throwInv <= 0 && f.stun <= 0 && !STUNNED.has(f.state) && f.state !== 'jump' && f.state !== 'ascend';

  function startMove(f, m) {
    if (m.kind === 'super') {
      if (!training || f.meter >= SUPER_COST) f.meter = Math.max(0, f.meter - SUPER_COST);
      S.superFreeze = Math.max(S.superFreeze, m.freeze);
      emit('super', at(f, { by: f.idx, id: m.id }));
      if (m.final) f.formSpent = true;
    }
    setState(f, 'attack');
    f.move = m; f.contact = null; f.hitIdx = -1; f.serial++;
    f.armorLeft = m.armor ? (m.final ? 9 : f.mode === 'form' ? 2 : 1) : 0;
    f.crouching = !!m.crouch;
    if (!airborne(f)) f.vx = 0;
    if (m.kind === 'special') addMeter(f, 2);
    if (m.air && m.slot === 'jS') f.airUsed = true;
  }

  function spawn(f, o, q, k = 0) {
    const m = f.move, d = f.facing, big = 1 + k;
    const p = {
      id: nextId++, owner: f.idx, skinOwner: f.idx, kind: q.kind, x: q.target ? f.sn.ox + q.x * d : f.x + q.x * d, y: q.target ? q.y : f.y + q.y,
      vx: (q.vx || 0) * d * (1 + k * 0.4), vy: q.vy || 0, r: (q.r || 0.25) * (1 + k * 0.5), t: 0, life: q.life, dir: q.vx < 0 ? -d : d, form: f.mode === 'form',
      len: q.beh === 'beam' ? q.len : 0, maxLen: q.len || 0, active: false,
      beh: q.beh, q, hp: q.hp || (f.mode === 'form' ? 2 : 1), hits: (q.hits ?? 1) + (k > 0.8 ? 1 : 0), next: 0, serial: f.serial, y0: f.y + q.y, bx: q.x * d,
      dmg: q.dmg * big, power: m.kind === 'super' ? 3 : 2, isSuper: m.kind === 'super', fuse: q.fuse || 0, reflected: false, dead: false, mult: outMult(f),
    };
    if (p.beh === 'beam') p.hp = 99;
    p.dir = p.dir < 0 ? -1 : 1;
    if (q.beh === 'void' || q.beh === 'cloud' || q.beh === 'pool' || q.beh === 'mine') p.x = clamp(p.x, -STAGE + 0.3, STAGE - 0.3);
    spawned.push(p);
    emit('shoot', { by: f.idx, kind: p.kind, x: p.x, y: p.y });
  }
  const outMult = (f) => DAMAGE * f.stats.dmg * (f.mode === 'form' && f.front === 'surge' ? 1.2 : 1);
  const inMult = (f) => (f.mode !== 'form' ? 1 : f.front === 'eye' ? 0.75 : 0.9);

  // ---- choosing an action -------------------------------------------------------------------------------------------
  function act(f, o, sn) {
    const b = f.buf, m = f.move, air = airborne(f), fwd = f.facing > 0 ? RIGHT : LEFT;
    let over = 0, cancel = false;
    if (f.state === 'attack') {
      const kara = f.t <= 3 && (m.slot === 'S' || m.slot === '6S' || m.slot === '2S' || m.kind === 'heavy') && !m.air;
      const live = f.contact && f.t <= m.startup + m.active + m.recovery * 0.6;
      if (kara && !live) {
        if (b.pressed(SPECIAL, 9) && b.pressed(HEAVY, 9) && trySuper(f)) return true;
        return false;
      }
      if (!live) return false;
      if (m.jumpCancel && f.contact === 'hit' && b.held & UP) { b.use(UP); jump(f, o); f.vx = f.facing * 1.4; f.jumpX = 1.7 * f.facing; return true; }
      over = m.rank; cancel = true;
    } else if (f.state === 'dash') { if (f.t < 7) return false; } else if (f.state === 'jump') { if (!air || f.moveSpent || f.t < 2) return false; } else if (!NEUTRAL.has(f.state) && !(f.state === 'block' && f.stun <= 0) && !(f.state === 'crouchblock' && f.stun <= 0)) return false;
    if (f.lag > 0) return false;

    if (!air && f.mode === 'human' && f.meter >= ASCEND_COST && b.pressed(ASCEND) && (!cancel || over <= 3)) {
      b.use(ASCEND); f.meter -= ASCEND_COST; setState(f, 'ascend'); f.vx = 0; S.superFreeze = Math.max(S.superFreeze, 36);
      emit('ascend', at(f, { by: f.idx, front: f.front })); return true;
    }
    if (!air && over < 7 && b.pressed(SPECIAL) && b.pressed(HEAVY) && trySuper(f)) return true;
    const pick = (slot, btn) => {
      const mv = f.moves[f.mode][(f.mode === 'form' ? 'f' : '') + slot];
      if (!mv || (cancel && mv.rank <= over)) return false;
      if (mv.kind === 'special') {
        if (f.jam > 0) return false;
        if (mv.max && S.projectiles.concat(spawned).filter((p) => p.owner === f.idx && !p.dead && mv.shots.includes(p.q)).length >= mv.max) return false;
      }
      b.use(btn); startMove(f, mv); return true;
    };
    if (!air && !cancel && b.pressed(GRAB) && pick('G', GRAB)) return true;
    if (b.pressed(SPECIAL)) {
      const d = b.dir[SPECIAL];
      if (air ? !f.airUsed && pick('jS', SPECIAL) : pick(d & DOWN ? '2S' : d & fwd ? '6S' : 'S', SPECIAL)) return true;
    }
    if (b.pressed(HEAVY)) {
      const d = b.dir[HEAVY];
      if (air ? pick('jH', HEAVY) : pick(d & DOWN ? '2H' : d & fwd ? '6H' : '5H', HEAVY)) return true;
    }
    if (b.pressed(LIGHT)) {
      const d = b.dir[LIGHT];
      if (air ? pick('jL', LIGHT) : cancel ? pick('5LL', LIGHT) : pick(d & DOWN ? '2L' : '5L', LIGHT)) return true;
    }
    if (cancel) return false;
    if (air) {
      if (f.stats.airdash && !f.airDashed && f.state === 'jump') for (const d of [LEFT, RIGHT]) if (b.dashed(d)) {
        b.useDash(d); f.airDashed = true; const s = d === RIGHT ? 1 : -1;
        f.vx = s * f.stats.dash * 0.95; f.vy = 1.6; f.jumpX = f.vx * 0.6; emit('dash', at(f, { by: f.idx })); return true;
      }
      return false;
    }
    for (const d of [LEFT, RIGHT]) if (b.dashed(d) && f.state !== 'dash') {
      b.useDash(d); setState(f, d === fwd ? 'dash' : 'backdash'); emit('dash', at(f, { by: f.idx })); return true;
    }
    if (b.held & UP) { b.use(UP); jump(f, o); return true; }
    if (f.state === 'dash') return false;

    // Standing around: crouch, guard, walk.
    const back = b.held & (fwd === RIGHT ? LEFT : RIGHT), down = b.held & DOWN, k = f.slow > 0 ? 0.5 : 1, st = f.stats, fm = f.mode === 'form' ? FORM_STATS.walk : 1;
    let want = 'idle'; f.vx = 0;
    if (back && sn.threat) want = down ? 'crouchblock' : 'block';
    else if (down) want = 'crouch';
    else if (back) { want = 'walkB'; f.vx = -f.facing * st.back * k * fm; } else if (b.held & fwd) { want = 'walkF'; f.vx = f.facing * st.walk * k * fm; }
    if (want !== f.state) setState(f, want);
    return false;
  }
  function trySuper(f) {
    if (f.meter < SUPER_COST) return false;
    f.buf.use(SPECIAL); f.buf.use(HEAVY); startMove(f, f.moves[f.mode][f.mode === 'form' ? 'fX' : 'X']); return true;
  }
  function jump(f) {
    const h = f.buf.held, dir = h & RIGHT ? 1 : h & LEFT ? -1 : 0;
    setState(f, 'jump'); f.jumpX = dir * f.stats.jx * (dir === f.facing ? 1 : 0.85); f.vx = 0;
  }

  // ---- one fighter, one frame ---------------------------------------------------------------------------------------
  function update(f, o, sn) {
    if (f.flash > 0) f.flash = Math.max(0, f.flash - 0.12);
    if (f.hitstop > 0) { f.hitstop--; return; }
    for (const k of ['slow', 'timeSlow', 'jam', 'throwInv', 'invuln']) if (f[k] > 0) f[k]--;
    if (f.guardWait > 0) f.guardWait--; else if (f.guard < 100) f.guard = Math.min(100, f.guard + 0.3);
    if (f.mode === 'form' && f.state !== 'ascend' && f.state !== 'grabbed' && S.phase === 'fight') {
      f.formTime = Math.max(0, f.formTime - 1 / FORM_FRAMES[f.front]);
      if (f.formSpent && !(f.state === 'attack' && f.move.final) && f.state !== 'grabbing') f.formTime = 0;
      if (f.front === 'eye' && f.hp > 0 && !f.dead && !STUNNED.has(f.state)) f.hp = Math.min(f.maxHp, f.hp + 0.05);
    }
    if (f.timeSlow > 0 && S.frame & 1 && !STUNNED.has(f.state) && !(f.stun > 0)) return;
    f.t++;
    const live = S.phase === 'fight' && !f.dead;
    if (f.stun > 0) f.stun--;

    if (f.mode === 'form' && f.formTime <= 0 && live && !airborne(f) && (NEUTRAL.has(f.state) || (f.state.endsWith('block') && f.stun <= 0))) {
      setState(f, 'revert'); f.vx = 0; emit('revert', at(f, { by: f.idx }));
    }
    if (live && !airborne(f) && (NEUTRAL.has(f.state) || f.state === 'dash' || f.state.endsWith('block')) && sn.ox !== f.x) f.facing = sn.ox > f.x ? 1 : -1;

    let acted = false;
    if (live) acted = act(f, o, sn); else if (f.state === 'walkF' || f.state === 'walkB' || f.state === 'crouch') { setState(f, 'idle'); f.vx = 0; }
    if (f.lag > 0) f.lag--;
    if (!acted) advance(f, o, live);
    integrate(f, o);
  }

  function advance(f, o, live) {
    switch (f.state) {
      case 'attack': return attackFrame(f, o);
      case 'jump':
        if (f.t === 4 && f.y === 0) {
          const s = (f.mode === 'form' ? FORM_STATS.jump : 1) * (f.slow > 0 ? 0.8 : 1);
          f.vy = f.stats.jump * s; f.vx = f.jumpX * s; f.y = 0.001; f.airUsed = f.airDashed = f.moveSpent = false; emit('jump', at(f, { by: f.idx, y: 0 }));
        }
        return;
      case 'dash':
        f.vx = f.facing * f.stats.dash * (f.t < 12 ? 1 : 0.5) * (f.slow > 0 ? 0.55 : 1);
        if (f.t >= 17) neutral(f);
        return;
      case 'backdash':
        f.vx = -f.facing * f.stats.dash * (f.t < 12 ? 0.92 : 0.25) * (f.slow > 0 ? 0.55 : 1);
        if (f.t >= 23) neutral(f);
        return;
      case 'block': case 'crouchblock': f.vx = 0; if (f.stun <= 0 && f.t > 1 && !live) neutral(f); return;
      case 'hit': case 'crouchhit': f.vx = 0; if (f.stun <= 0) { f.throwInv = 6; neutral(f); } return;
      case 'knockdown':
        f.vx = 0;
        if (f.dead) { setState(f, 'ko'); return; }
        if (f.t >= 26 || (f.t >= 12 && f.buf.held & (UP | LIGHT))) setState(f, 'getup');
        return;
      case 'getup': if (f.t >= 18) { f.invuln = 3; f.throwInv = 8; f.cHits = 0; neutral(f); } return;
      case 'ascend':
        if (f.t === 14) {
          f.mode = 'form'; f.formTime = 1; f.formSpent = false; f.guard = 100; f.slow = f.jam = f.timeSlow = 0;
          f.shove = true;
        }
        if (f.t >= 38) neutral(f);
        return;
      case 'revert':
        if (f.t === 10) { f.mode = 'human'; f.formTime = 0; f.formSpent = false; }
        if (f.t >= 30) { f.throwInv = 6; neutral(f); }
        return;
      case 'grabbing': return grabFrame(f, o);
      default:
    }
  }

  function attackFrame(f, o) {
    const m = f.move, s = m.startup, a = m.active, end = s + a + m.recovery;
    if (m.hold && f.t === m.hold.at && f.charge < m.hold.max && f.buf.held & SPECIAL && S.phase === 'fight') { f.charge++; f.t--; }
    const holding = m.untilLand && f.t >= s + a - 1 && airborne(f);
    if (holding) f.t = s + a - 1;
    if (f.t === s) emit('swing', at(f, { by: f.idx, power: m.power }));
    if (!airborne(f)) f.vx *= 0.8;
    if (m.step && f.t >= s - 4 && f.t < s) f.vx = f.facing * m.step * 1.5;
    for (const q of m.motion || []) {
      if ((f.t >= q.at && f.t < q.until) || (holding && q.until > s + a)) {
        f.vx = q.vx * f.facing * (f.slow > 0 ? 0.6 : 1);
        if (q.vy !== undefined && (f.t === q.at || m.untilLand) && (m.untilLand || !f.moveSpent)) { f.vy = q.vy; if (!m.air) { f.y = Math.max(f.y, 0.001); f.moveSpent = true; } }
      }
    }
    if (!holding && m.shots) for (const q of m.shots) if (f.t === q.at) spawn(f, o, q, m.hold ? f.charge / m.hold.max : 0);
    if (m.teleport && f.t === m.teleport.at) teleport(f, o);
    if (m.slowField && f.t === s) {
      emit('swing', at(f, { by: f.idx, power: 3, kind: 'slowField' }));
      f.wantSlow = m.slowField;
    }
    f.phase = f.t < s ? f.t / s : f.t < s + a ? 1 + (f.t - s) / a : Math.min(3, 2 + (f.t - s - a) / m.recovery);
    if (f.t >= end) neutral(f);
  }

  function teleport(f, o) {
    const ball = S.projectiles.find((p) => p.owner === f.idx && p.kind === 'ballLightning' && !p.dead);
    f.x = ball ? ball.x : f.sn.ox + (f.sn.ox >= f.x ? 1 : -1) * (f.mode === 'form' ? 1.7 : 1.0);
    const lim = STAGE - widthOf(f);
    // No room behind them: arrive in front instead.
    if (!ball && Math.abs(f.x) > lim) f.x = f.sn.ox - Math.sign(f.x) * (f.mode === 'form' ? 1.7 : 1.0);
    f.x = clamp(f.x, -lim, lim);
    if (f.sn.ox !== f.x) f.facing = f.sn.ox > f.x ? 1 : -1;
  }

  function grabFrame(f, o) {
    const g = f.move.grab, rec = 20;
    f.vx = 0;
    f.phase = f.t <= g.hold ? 1 + f.t / (g.hold + 1) : Math.min(3, 2 + (f.t - g.hold) / rec);
    if (f.t === g.hold) f.throwNow = true;
    if (f.t >= g.hold + rec) neutral(f);
  }

  function integrate(f) {
    if (f.state === 'grabbed') { f.kx = 0; return; }
    const wasAir = airborne(f);
    if (wasAir) {
      const heavy = f.state === 'launch' ? 1 + 0.13 * f.juggle : 1;
      const dive = f.state === 'attack' && f.move.untilLand && f.t >= f.move.startup;
      if (!dive) f.vy -= G * heavy * DT;
      f.y += f.vy * DT;
    }
    f.x += (f.vx + f.kx) * DT;
    f.kx *= 0.86;
    if (Math.abs(f.kx) < 0.05) f.kx = 0;
    if (wasAir && f.y <= 0) land(f);
  }
  function land(f) {
    f.y = 0; f.vy = 0; f.airUsed = f.airDashed = f.moveSpent = false;
    if (f.state === 'launch') { f.vx = 0; setState(f, 'knockdown'); emit('land', { by: f.idx, x: f.x, y: 0, hard: true }); return; }
    emit('land', { by: f.idx, x: f.x, y: 0 });
    f.vx = 0;
    if (f.state === 'attack') {
      const m = f.move;
      if (m.untilLand) {
        f.t = m.startup + m.active; f.phase = 2; f.vx = (m.landSlide || 0) * f.facing;
        for (const q of m.landShots || []) f.landQ = (f.landQ || []).concat(q);
      } else if (m.air) neutral(f, 4);
      return;
    }
    if (f.state === 'jump') neutral(f, 3);
  }

  // ---- contact ------------------------------------------------------------------------------------------------------
  const facingAway = (f) => (f.facing > 0 ? LEFT : RIGHT);
  function canBlock(v, h, unblockable) {
    if (unblockable || airborne(v)) return false;
    const stance = v.state === 'block' || v.state === 'crouchblock', held = v.buf.held;
    if (!NEUTRAL.has(v.state) && !stance) return false;
    if (S.phase !== 'fight') return false;
    if (!(stance && v.stun > 0) && !(held & facingAway(v))) return false;
    const low = held & DOWN;
    return h.level === 'high' ? !low : h.level === 'low' ? !!low : true;
  }

  function strike(v, a, h, c) { // v victim, a attacker, h hit data, c context {proj, x, y, power, isSuper, dir, kind, mult}
    const m = v.move, x = c.x, y = c.y;
    if (v.state === 'attack' && m.counter && v.t >= m.counter.from && v.t < m.counter.to) {
      emit('block', { x, y, power: 2, on: v.idx, parry: true });
      if (c.proj) { bank(v, 12, 1); v.t = m.counter.to; return 'parry'; }
      startMove(v, m.follow); v.hitstop = 8; a.hitstop = 26; bank(v, 10, 1); a.contact = null; a.hitIdx = 99;
      return 'parry';
    }
    const dir = c.dir;
    if (canBlock(v, h, c.unblockable)) {
      const low = v.buf.held & DOWN;
      setState(v, low ? 'crouchblock' : 'block');
      v.stun = h.bs; v.hitstop = c.isSuper ? 5 : c.power > 1 ? 8 : 5; v.kx = dir * h.push * 1.1;
      const chip = c.power > 1 ? h.dmg * c.mult * inMult(v) * 0.1 : 0;
      v.hp = Math.max(c.isSuper ? 0 : Math.min(v.hp, 1), v.hp - chip);
      v.guard -= h.dmg * (c.isSuper ? 0.12 : 0.3) * (a.mode === 'form' && v.mode === 'human' ? 0.75 : 1); v.guardWait = 75;
      bank(v, h.dmg * 0.09, 1); bank(a, h.dmg * 0.06, 0);
      emit('block', { x, y, power: c.power, on: v.idx });
      if (v.hp <= 0) { v.dead = true; setState(v, 'launch'); v.stun = 0; v.vx = dir * 3; v.vy = 5; v.y = 0.001; v.juggle = 99; } else if (v.guard <= 0) {
        v.guard = 100; setState(v, 'hit'); v.stun = 52; v.flash = 1; v.hitstop = 14; emit('guardbreak', { x, y, on: v.idx });
      }
      return 'block';
    }
    const armored = !c.unblockable && (v.state === 'attack' && within(m.armor, v.t) && v.armorLeft > 0 && !c.isSuper);
    const shrug = v.mode === 'form' && v.front === 'surge' && c.power === 1 && !STUNNED.has(v.state) && v.guard > 0;
    const counter = v.state === 'attack' && v.t < m.startup + m.active;
    if (!STUNNED.has(v.state)) { v.cHits = 0; v.cDmg = 0; v.cT = 0; v.juggle = 0; v.bounced = false; }
    const n = v.cHits;
    let scale = SCALE[Math.min(n, SCALE.length - 1)];
    if (c.isSuper) scale = Math.max(scale, 0.5);
    let dmg = h.dmg * c.mult * inMult(v) * scale * (counter && !c.proj ? 1.12 : 1);
    if (!c.isSuper && v.cDmg > v.maxHp * 0.42) dmg *= 0.15;
    if (armored || shrug) dmg *= 0.8;
    v.hp = Math.max(training ? 1 : 0, v.hp - dmg);
    v.flash = 1; v.restT = 0;
    if (v.mode === 'form') v.formTime = Math.max(0, v.formTime - (dmg / v.maxHp) * 0.45);
    bank(a, dmg * 0.18 * (a.mode === 'form' ? 0.7 : 1), 0); bank(v, dmg * 0.15, 1);
    if (h.drain) { const got = Math.min(v.meter, h.drain); bank(v, got, 2); if (h.steal) bank(a, got, 0); }
    const stop = armored || shrug ? 5 : c.stop ?? (c.isSuper ? 7 : c.power > 1 ? 10 : 6);
    v.hitstop = Math.max(v.hitstop, stop);
    if (armored) v.armorLeft--;
    if (v.hp <= 0) v.dead = true;
    emit('hit', { by: a.idx, on: v.idx, x, y, power: v.dead ? 3 : c.power, kind: c.kind, counter, armor: armored || shrug, dmg });
    if ((armored || shrug) && !v.dead) { v.counterHit = 0; return 'hit'; }
    v.cHits++; v.cDmg += dmg;
    v.counterHit = counter ? 1 : 0;
    if (h.slow) v.slow = Math.max(v.slow, h.slow);
    if (h.jam) v.jam = Math.max(v.jam, h.jam);
    // Reactions. Forms are heavy: they fly less.
    const hv = v.mode === 'form' ? 0.8 : 1, wasLaunch = v.state === 'launch', wasAir = airborne(v), spent = v.cHits >= COMBO_MAX || v.cT > COMBO_FRAMES;
    if (h.launch || wasAir || wasLaunch || v.dead || spent) {
      const l = h.launch || (wasAir ? [Math.min(3.2, h.push * 0.6), 4.2] : [3, 5]);
      setState(v, 'launch'); v.stun = 0; v.kx = 0;
      v.vx = dir * l[0] * hv; v.vy = l[1] * hv * (wasLaunch ? 0.86 : 1); v.y = Math.max(v.y, 0.001);
      if (h.pull) v.vx = -dir * h.pull * 0.3;
      if (wasLaunch) v.juggle += c.isSuper ? 0.35 : 1;
      if (spent) v.juggle = 99;
      v.wallable = !!h.wall && !v.bounced;
    } else {
      const low = v.crouching; setState(v, low ? 'crouchhit' : 'hit');
      v.stun = Math.max(8, h.hs + (counter ? 4 : 0) - (c.isSuper ? 0 : Math.max(0, n - 3) * 2));
      v.kx = h.pull ? -dir * h.pull : dir * h.push * 1.1; v.vx = 0;
    }
    return 'hit';
  }

  const midpoint = (A, B) => ({ x: (Math.max(A[0], B[0]) + Math.min(A[1], B[1])) / 2, y: (Math.max(A[2], B[2]) + Math.min(A[3], B[3])) / 2 });
  function hitData(m, i) { return m.last && i === (m.multi || 1) - 1 ? { ...m, ...m.last } : m; }

  function gather() {
    const hits = [], grabs = [];
    for (const a of fighters) {
      const v = fighters[1 - a.idx], m = a.move;
      if (a.state !== 'attack' || a.hitstop > 0 || a.t < m.startup || a.t >= m.startup + m.active) continue;
      if (m.grab) {
        const gap = Math.abs(a.x - v.x) - widthOf(a) - widthOf(v), ahead = (v.x - a.x) * a.facing >= -0.1;
        if (a.hitIdx < 0 && ahead && gap <= m.grab.reach && throwable(v)) grabs.push([a, v, m]);
        continue;
      }
      if (!m.box) continue;
      const n = m.multi || 1, i = Math.min(n - 1, Math.floor(((a.t - m.startup) * n) / m.active));
      if (i <= a.hitIdx || invulnerable(v)) continue;
      const A = moveBox(a, m.box), B = hurtbox(v);
      if (!overlap(A, B)) continue;
      const pt = midpoint(A, B);
      hits.push({ a, v, i, h: hitData(m, i), c: { ...pt, power: m.power, isSuper: m.kind === 'super', kind: m.kind, mult: outMult(a), unblockable: m.unblockable, dir: v.x === a.x ? a.facing : v.x > a.x ? 1 : -1 } });
    }
    const shots = [];
    for (const p of S.projectiles) {
      const v = fighters[1 - p.owner];
      if (p.dead || !p.active || p.hits <= 0 || p.next > 0 || p.dmg <= 0 || invulnerable(v)) continue;
      if (v.state === 'attack' && within(v.move.absorb, v.t) && CLASHES.has(p.beh)) { shots.push({ p, v, absorb: true }); continue; }
      if (v.state === 'attack' && within(v.move.reflect, v.t) && CLASHES.has(p.beh) && overlap(projBox(p), hurtbox(v))) { shots.push({ p, v, reflect: true }); continue; }
      const A = projBox(p), B = hurtbox(v);
      if (!overlap(A, B) || (p.beh === 'pool' && v.y > 0)) continue;
      shots.push({ p, v, pt: midpoint(A, B) });
    }
    return { hits, grabs, shots };
  }

  function resolve({ hits, grabs, shots }) {
    for (const { a, v, i, h, c } of hits) {
      a.hitIdx = Math.max(a.hitIdx, i);
      const r = strike(v, a, h, c);
      if (r === 'parry') continue;
      a.contactNext = r;
      a.hitstopNext = r === 'block' ? (c.power > 1 ? 7 : 5) : c.isSuper ? 7 : c.power > 1 ? 10 : 6;
      if (Math.abs(v.x) >= STAGE - widthOf(v) - 0.05 && !airborne(a) && !h.pull && !a.move?.multi) a.pushNext = -c.dir * h.push * 1.05;
      if (h.bounce && r) a.bounceNext = h.bounce;
    }
    for (const s of shots) {
      const { p, v } = s, a = fighters[p.owner], q = p.q;
      if (p.dead) continue;
      if (s.absorb) {
        if (Math.abs(p.x - v.x) < 1.1 && Math.abs(p.y - v.y - 1) < 1.6) { p.dead = true; bank(v, 22, 1); emit('projHit', { kind: p.kind, x: p.x, y: p.y, absorb: true }); }
        else if (overlap(projBox(p), hurtbox(v))) { p.dead = true; bank(v, 22, 1); }
        continue;
      }
      if (s.reflect) { reflect(p, v.idx); continue; }
      p.hits--; p.next = q.every || 12;
      const h = { ...q, ...(q.last && p.hits === 0 ? q.last : {}), dmg: q.last && p.hits === 0 && q.last.dmg ? q.last.dmg : p.dmg };
      const dir = p.beh === 'drop' || p.beh === 'mine' || p.beh === 'pool' || p.beh === 'void' ? (v.x === a.x ? a.facing : v.x > a.x ? 1 : -1) : p.dir;
      const r = strike(v, a, h, { ...s.pt, proj: true, power: p.power, isSuper: p.isSuper, kind: 'proj', mult: p.mult, dir, stop: p.isSuper ? 5 : 8 });
      if (a.serial === p.serial && a.state === 'attack') a.contactNext = r === 'parry' ? null : r;
      emit('projHit', { kind: p.kind, x: s.pt.x, y: s.pt.y });
      if (r === 'parry' && p.beh !== 'beam') p.dead = true;
      if (p.hits <= 0 && !['beam', 'chain', 'void', 'spike', 'cloud'].includes(p.beh) && !(p.beh === 'mine')) p.dead = true;
      if (p.beh === 'chain') p.t = Math.max(p.t, p.life - 8);
    }
    // Apply attacker-side results last so trades do not depend on order.
    for (const a of fighters) {
      if (a.state === 'attack') {
        if (a.contactNext) a.contact = a.contactNext;
        if (a.hitstopNext) a.hitstop = Math.max(a.hitstop, a.hitstopNext);
        if (a.pushNext) a.kx = a.pushNext;
        if (a.bounceNext && a.contactNext) { a.vy = a.bounceNext; a.y = Math.max(a.y, 0.001); a.vx = -a.facing * 1.6; setState(a, 'jump'); a.t = 10; a.airUsed = false; a.moveSpent = false; }
      }
      a.contactNext = a.hitstopNext = a.pushNext = a.bounceNext = null;
    }
    // Throws lose to strikes; two at once cancel out.
    const ok = grabs.filter(([a, v]) => a.state === 'attack' && a.move.grab && !STUNNED.has(a.state) && throwable(v));
    if (ok.length === 2) techOut(ok[0][0], ok[0][1]);
    else if (ok.length) {
      const [a, v, m] = ok[0];
      a.hitIdx = 0; setState(a, 'grabbing'); a.move = m; a.phase = 1; a.vx = a.kx = 0;
      setState(v, 'grabbed'); v.stun = 0; v.vx = v.vy = v.kx = 0; v.throwable = m.grab.tech; v.facing = -a.facing;
      emit('grab', at(v, { by: a.idx }));
    }
  }
  function techOut(a, b) {
    const x = (a.x + b.x) / 2;
    for (const f of [a, b]) { f.buf.use(GRAB); f.y = 0; neutral(f, 10); f.kx = -f.facing * 9; f.throwInv = 20; }
    emit('tech', { x, y: 1.2 });
  }
  function reflect(p, to) {
    if (p.reflected) return;
    p.reflected = true; p.owner = to; p.vx = -p.vx * 1.15; p.dir = -p.dir; p.t = 0; p.next = 0; p.serial = -1; p.hits = Math.max(1, p.hits);
    if (p.beh === 'return' || p.beh === 'orbit') { p.beh = 'line'; p.life = 80; if (Math.abs(p.vx) < 3) p.vx = 8 * p.dir; }
    emit('projHit', { kind: p.kind, x: p.x, y: p.y, reflect: true });
  }

  function grabUpdate() {
    for (const a of fighters) {
      if (a.state !== 'grabbing') continue;
      const v = fighters[1 - a.idx], g = a.move.grab;
      if (v.state === 'grabbed') {
        if (g.tech && a.t <= 13 && v.buf.pressed(GRAB, 8)) { techOut(a, v); continue; }
        const gap = widthOf(a) + widthOf(v) * 0.6, lift = clamp(a.t / g.hold, 0, 1);
        const lim = STAGE - widthOf(v);
        v.x = clamp(a.x + a.facing * gap, -lim, lim); v.y = a.mode === 'form' ? 1.1 * lift : (a.move.kind === 'grab' ? 0.15 : 0.5) * lift; v.facing = -a.facing;
        if (Math.abs(a.x - v.x) < gap) a.x = v.x - a.facing * gap;
        if (a.throwNow) {
          strike(v, a, { ...g, hs: 20, push: 4 }, { x: v.x, y: v.y + 0.8, power: a.move.kind === 'grab' ? 2 : 3, isSuper: a.move.kind === 'super', kind: 'grab', mult: outMult(a), unblockable: true, dir: a.facing, stop: 12 });
          v.juggle = 99; a.hitstop = 12;
        }
      }
      a.throwNow = false;
    }
  }

  // ---- projectiles --------------------------------------------------------------------------------------------------
  function updateProjectiles() {
    for (const p of S.projectiles) {
      const own = fighters[p.owner], v = fighters[1 - p.owner], q = p.q;
      if (p.next > 0) p.next--;
      if (own.timeSlow > 0 && S.frame % 3 && p.beh !== 'beam' && p.beh !== 'chain') continue;
      if (own.hitstop > 0 && (p.beh === 'beam' || p.beh === 'chain') && !p.isSuper) continue;
      p.t++;
      p.active = p.t >= (q.delay || 1);
      switch (p.beh) {
        case 'line': break;
        case 'arc':
          p.vy -= q.g * DT;
          if (p.y + p.vy * DT <= p.r) {
            p.y = p.r; p.vy = 0;
            if (q.roll) p.beh = 'wave'; else { p.dead = true; emit('projHit', { kind: p.kind, x: p.x, y: 0 }); }
          }
          break;
        case 'wave': p.vy = 0; break;
        case 'bob': p.y = p.y0 + Math.sin(p.t * 0.11) * 0.45; break;
        case 'return':
          if (p.t > q.turn) {
            const d = own.x > p.x ? 1 : -1; p.vx = clamp(p.vx + d * 0.75, -9, 9); p.dir = p.vx < 0 ? -1 : 1;
            if (Math.abs(own.x - p.x) < 0.45) p.dead = true;
          }
          break;
        case 'orbit':
          if (STUNNED.has(own.state)) { p.dead = true; emit('projHit', { kind: p.kind, x: p.x, y: p.y, fizzle: true }); break; }
          if (p.t <= q.orbit) {
            const an = (q.ang || 0) + p.t * 0.13; p.x = own.x + p.dir * Math.cos(an) * q.rad; p.y = own.y + q.y + Math.sin(an) * q.rad * 0.35;
            if (p.t === q.orbit) {
              const dx = v.x - p.x, dy = v.y + heightOf(v) * (v.crouching ? 0.35 : 0.5) - p.y, n = Math.sqrt(dx * dx + dy * dy) || 1;
              p.vx = (dx / n) * q.vx; p.vy = (dy / n) * q.vx * 0.7; p.dir = dx < 0 ? -1 : 1; p.beh = 'line';
            }
          }
          break;
        case 'mine':
          if (p.t > (q.drift || 0)) p.vx = 0;
          if (q.prox && p.t > 16 && p.t < p.fuse - 9 && Math.abs(v.x - p.x) < q.blast * 0.8 + widthOf(v) && v.y < p.y + q.blast && !invulnerable(v)) { p.fuse = p.t + 9; p.life = p.fuse + q.life - q.fuse; } // crackles, then bursts
          p.active = p.t >= p.fuse;
          if (p.t === p.fuse) { p.r = q.blast; emit('projHit', { kind: p.kind, x: p.x, y: p.y, blast: true }); }
          break;
        case 'beam': case 'chain':
          p.x = own.x + own.facing * Math.abs(p.bx); p.y = own.y + q.y; p.dir = own.facing;
          if (p.beh === 'chain') p.len = p.maxLen * (p.t < p.life / 2 ? Math.min(1, p.t / 7) : Math.max(0.1, (p.life - p.t) / (p.life / 2)));
          if (own.serial !== p.serial || own.state !== 'attack') p.dead = true;
          break;
        case 'cloud': if (p.t > 40) p.vx = 0; break;
        case 'void':
          if (p.active && !invulnerable(v) && Math.abs(v.x - p.x) < q.pullR && Math.abs(v.x - p.x) > 0.08) {
            v.pulled = (v.pulled || 0) + (p.x > v.x ? 1 : -1) * q.pullV * DT * (v.mode === 'form' ? 0.7 : 1) * (v.state === 'launch' ? 1.4 : 1);
          }
          break;
        case 'drop': if (p.y <= p.r * 0.5 && !p.floor) { p.floor = p.t; p.vy = 0; emit('projHit', { kind: p.kind, x: p.x, y: 0 }); } if (p.floor && p.t > p.floor + 4) p.dead = true; break;
        default:
      }
      if (p.beh !== 'orbit' && p.beh !== 'beam' && p.beh !== 'chain') { p.x += p.vx * DT; if (p.beh !== 'bob') p.y += p.vy * DT; }
      if (p.beh === 'line' && p.y < p.r * 0.5 && p.vy < 0) { p.dead = true; emit('projHit', { kind: p.kind, x: p.x, y: 0 }); }
      if (p.t >= p.life || Math.abs(p.x) > STAGE + 1.2) p.dead = true;
    }
    // Clashes from a snapshot: each side loses what the other brought.
    const L = S.projectiles, dmg = new Map();
    for (const a of L) for (const b of L) {
      if (a.owner !== 0 || b.owner !== 1 || a.dead || b.dead) continue;
      for (const [c, d] of [[a, b], [b, a]]) {
        if (c.beh === 'cloud' && CLASHES.has(d.beh) && !d.reflected && !d.isSuper && overlap(projBox(c), projBox(d))) { d.turnTo = c.owner; }
      }
      const ca = CLASHES.has(a.beh) || a.beh === 'beam', cb = CLASHES.has(b.beh) || b.beh === 'beam';
      if (ca && cb && a.active && b.active && overlap(projBox(a), projBox(b))) {
        dmg.set(a, (dmg.get(a) || 0) + b.hp); dmg.set(b, (dmg.get(b) || 0) + a.hp);
        emit('projHit', { kind: a.kind, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, clash: true });
      }
    }
    for (const [p, n] of dmg) if (p.beh !== 'beam') { p.hp -= n; if (p.hp <= 0) p.dead = true; }
    for (const p of L) if (p.turnTo !== undefined) { if (!p.dead) reflect(p, p.turnTo); delete p.turnTo; }
    for (const f of fighters) f.hidden = L.some((p) => p.beh === 'cloud' && !p.dead && p.owner === f.idx && Math.abs(p.x - f.x) < p.r + 0.2);
  }

  // ---- bodies -------------------------------------------------------------------------------------------------------
  function bodies(prev) {
    const [a, b] = fighters;
    for (const f of fighters) if (f.pulled) { f.x += f.pulled; f.pulled = 0; }
    const walls = () => {
      for (const f of fighters) {
        const lim = STAGE - widthOf(f);
        if (Math.abs(f.x) >= lim) {
          if (f.state === 'launch' && f.wallable && !f.bounced && Math.abs(f.vx) > 1) {
            f.bounced = true; f.wallable = false; f.vx = -Math.sign(f.x) * 3; f.vy = 6.2; f.hitstop = Math.max(f.hitstop, 8);
            emit('wallbounce', { x: Math.sign(f.x) * STAGE, y: f.y + 1, on: f.idx });
          }
          f.x = clamp(f.x, -lim, lim);
        }
      }
    };
    const gone = (f) => f.state === 'grabbed' || f.state === 'grabbing' || f.state === 'knockdown' || f.state === 'ko' || (f.state === 'attack' && f.move.pass && f.t >= f.move.startup - 3 && f.t < f.move.startup + f.move.active) || (f.state === 'attack' && f.move.teleport && within(f.move.invuln, f.t));
    walls();
    if (!gone(a) && !gone(b)) {
      const top = (f) => f.y + Math.min(heightOf(f) * (f.crouching ? 0.45 : 0.62), 1.75);
      const need = widthOf(a) + widthOf(b), dx = b.x - a.x, over = need - Math.abs(dx);
      if (over > 0 && a.y < top(b) && b.y < top(a)) {
        const s = dx > 0 ? 1 : dx < 0 ? -1 : a.facing, step = airborne(a) || airborne(b) ? Math.min(over, 0.16) : Math.min(over, 0.3);
        a.x -= (s * step) / 2; b.x += (s * step) / 2;
        const ax = a.x, bx = b.x; walls();
        const ea = a.x - ax, eb = b.x - bx; // whatever the wall gave back, the other body takes
        if (ea) b.x += ea; if (eb) a.x += eb;
        walls();
      }
    }
    const gap = Math.abs(a.x - b.x) - MAX_GAP;
    if (gap > 0) { // the camera can only stretch so far: whoever walked away stops
      const s = b.x > a.x ? 1 : -1, ma = Math.max(0, -(a.x - prev[0]) * s), mb = Math.max(0, (b.x - prev[1]) * s), tot = ma + mb;
      if (tot > 0) { a.x += (s * gap * ma) / tot; b.x -= (s * gap * mb) / tot; }
    }
  }

  function snapshot(f, o) {
    const m = o.move, d = Math.abs(f.x - o.x);
    let threat = o.state === 'attack' && o.phase < 2 && (m.box || m.shots) && !m.counter && d < Math.min(m.range, 4.5) + widthOf(f) + 0.9;
    if (!threat) threat = S.projectiles.some((p) => p.owner === o.idx && !p.dead && (p.beh === 'mine' ? p.t > p.fuse - 14 : p.beh !== 'pool' && p.beh !== 'cloud') && Math.abs(p.x - f.x) < 1.3 + p.r + (p.len || 0));
    return { ox: o.x, threat };
  }

  // ---- the step -----------------------------------------------------------------------------------------------------
  function step(in1 = 0, in2 = 0) {
    events.length = 0;
    S.frame++;
    const [a, b] = fighters, ins = [in1, in2];
    for (const f of fighters) f.buf.push(ins[f.idx], S.superFreeze > 0 || f.hitstop > 0);
    if (S.frame === 1) emit('round', { n: 1, x: 0, y: 1.5 });
    if (S.superFreeze > 0) { S.superFreeze--; return S; }
    S.phaseT++;
    if (S.phase === 'matchEnd') { for (const f of fighters) f.t++; return S; }
    if (S.phase === 'intro' && S.phaseT >= INTRO) {
      S.phase = 'fight'; S.phaseT = 0; emit('fight', { x: 0, y: 1.5 });
      for (const f of fighters) { setState(f, 'idle'); f.buf.clear(); }
    }
    const prev = [a.x, b.x];
    a.sn = snapshot(a, b); b.sn = snapshot(b, a);
    spawned = [];
    update(a, b, a.sn); update(b, a, b.sn);
    for (const f of fighters) { // cross-effects, after both have moved
      const o = fighters[1 - f.idx];
      if (f.landQ) { if (f.state === 'attack') for (const q of f.landQ) spawn(f, o, q); f.landQ = null; }
      if (f.wantSlow) {
        const w = f.wantSlow; f.wantSlow = null;
        o.projSlow = w.dur; if (Math.abs(o.x - f.x) <= w.range && !invulnerable(o)) o.timeSlow = w.dur;
      }
    }
    for (const f of fighters) if (f.shove) {
      f.shove = false; const o = fighters[1 - f.idx], d = o.x === f.x ? f.facing : o.x > f.x ? 1 : -1;
      if (Math.abs(o.x - f.x) < 3 && !invulnerable(o) && !o.shove) {
        if (airborne(o)) { setState(o, 'launch'); o.vx = d * 6; o.vy = 4; o.juggle = 99; } else if (o.state !== 'ascend') { setState(o, 'hit'); o.stun = 22; o.kx = d * 15; }
        o.flash = 0.6;
      }
    }
    S.projectiles.push(...spawned); spawned = [];
    updateProjectiles();
    grabUpdate();
    bodies(prev);
    if (S.phase === 'fight') resolve(gather());
    payout();
    S.projectiles = S.projectiles.filter((p) => !p.dead);

    for (const f of fighters) { // combo bookkeeping: f.combo is what f has landed on the other
      const v = fighters[1 - f.idx];
      if (STUNNED.has(v.state)) { v.cT++; f.combo = v.cHits; f.comboDamage = Math.round(v.cDmg); if (v.state === 'knockdown') v.juggle = 99; } else { f.combo = 0; f.comboDamage = 0; if (v.hitstop <= 0 && !STUNNED.has(v.state)) { v.cHits = 0; v.cDmg = 0; v.cT = 0; } }
      if (training) {
        v.restT = STUNNED.has(v.state) ? 0 : v.restT + 1;
        if (v.restT > 50) { v.hp = Math.min(v.maxHp, v.hp + v.maxHp / 20); v.guard = 100; f.meter = Math.min(MAX_METER, f.meter + 10); }
      }
    }
    phases();
    return S;
  }

  function phases() {
    const [a, b] = fighters;
    if (S.phase === 'fight') {
      if (limit !== Infinity) S.timer = Math.max(0, S.timer - DT);
      const dead = [a.hp <= 0, b.hp <= 0];
      if (dead[0] || dead[1]) {
        S.winner = dead[0] && dead[1] ? 'draw' : dead[0] ? 1 : 0; S.phase = 'ko'; S.phaseT = 0;
        for (const f of fighters) if (dead[f.idx]) emit('ko', at(f, { on: f.idx }));
      } else if (S.timer <= 0) {
        const r = a.hp / a.maxHp - b.hp / b.maxHp; S.winner = Math.abs(r) < 1e-9 ? 'draw' : r > 0 ? 0 : 1; S.phase = 'ko'; S.phaseT = 60;
        emit('timeup', { x: 0, y: 1.5 });
      }
      return;
    }
    if (S.phase === 'ko' && S.phaseT >= KO_T) {
      S.phase = 'roundEnd'; S.phaseT = 0; if (S.winner !== 'draw') S.wins[S.winner]++;
      S.projectiles.length = 0;
      emit('roundEnd', { winner: S.winner, x: 0, y: 1.5 });
    }
    if (S.phase === 'roundEnd') {
      for (const f of fighters) if (S.phaseT < END_T && !airborne(f) && (NEUTRAL.has(f.state) || f.state === 'attack' || f.state.endsWith('block') || f.state === 'dash' || f.state === 'backdash')) { setState(f, f.idx === S.winner ? 'win' : 'lose'); f.vx = 0; }
      if (S.phaseT >= END_T) {
        const w = S.wins;
        if (w[0] >= need || w[1] >= need || S.round >= need * 2 + 1) {
          S.matchWinner = w[0] === w[1] ? 'draw' : w[0] > w[1] ? 0 : 1; S.phase = 'matchEnd'; S.phaseT = 0; emit('matchEnd', { winner: S.matchWinner, x: 0, y: 1.5 });
        } else { S.round++; startRound(); }
      }
    }
  }

  return { step, state: S, events };
}
