// Movesets: plain data. Every fighter has a human and a form set with the ids 5L 5LL 5H 6H 2L 2H jL jH S 6S 2S jS X G.
// Frames are 60 Hz. `startup` = frames before the first active frame. Boxes are [x0,x1,y0,y1] metres from the feet, x forward.
import { CAST, byId } from '../data/cast.js';

// hp, walk/back/dash m/s, jump m/s up, jx m/s across, w half width of body, dmg/reach multipliers.
export const STATS = {
  wick:    { hp: 1030, walk: 3.0, back: 2.4, dash: 7.0, jump: 8.8, jx: 3.2, dmg: 1.16, reach: 1.00 },
  marisol: { hp: 980,  walk: 3.9, back: 3.1, dash: 8.8, jump: 9.5, jx: 4.2, dmg: 1.16, reach: 0.95, airdash: true },
  imke:    { hp: 950,  walk: 2.6, back: 2.4, dash: 6.0, jump: 8.6, jx: 2.9, dmg: 0.88, reach: 1.08 },
  bastian: { hp: 1130, walk: 2.2, back: 1.8, dash: 5.6, jump: 8.2, jx: 2.6, dmg: 0.89, reach: 1.12 },
  sunniva: { hp: 1080, walk: 2.6, back: 2.0, dash: 6.4, jump: 8.4, jx: 2.8, dmg: 1.03, reach: 1.08 },
  static:  { hp: 940,  walk: 3.3, back: 2.9, dash: 7.6, jump: 9.1, jx: 3.6, dmg: 0.88, reach: 1.00 },
  osei:    { hp: 970,  walk: 2.7, back: 2.5, dash: 6.4, jump: 8.6, jx: 3.0, dmg: 1.21, reach: 1.16 },
  voss:    { hp: 1000, walk: 2.7, back: 2.4, dash: 6.4, jump: 8.6, jx: 3.0, dmg: 1.03, reach: 1.14 },
  lenka:   { hp: 970,  walk: 2.8, back: 2.7, dash: 6.6, jump: 8.8, jx: 3.0, dmg: 1.04, reach: 1.26 },
  ansel:   { hp: 960, walk: 2.8, back: 2.4, dash: 6.8, jump: 9.0, jx: 3.3, dmg: 0.86, reach: 1.02 },
};
export const FORM_STATS = { height: 3.2, crouch: 2.1, w: 0.62, walk: 0.88, dash: 1.0, jump: 0.98, jx: 1.0 };
export const RANK = { light: 1, heavy: 3, grab: 4, special: 5, super: 7 };

const INPUT = { '5L': 'L', '5LL': 'L, L', '5H': 'H', '6H': '→+H', '2L': '↓+L', '2H': '↓+H', jL: 'Air L', jH: 'Air H', S: 'S', '6S': '→+S', '2S': '↓+S', jS: 'Air S', X: 'S+H', G: 'GRAB' };
const A = (startup, active, recovery) => ({ startup, active, recovery });

// ---- normals -------------------------------------------------------------------------------------------------------
const NDESC = {
  '5L': 'Quick jab. Starts chains.', '5LL': 'Chain follow-up.', '5H': 'Heavy blow. Cancels into specials.', '6H': 'Slow overhead. Must be blocked standing.',
  '2L': 'Fast low. Must be blocked crouching.', '2H': 'Launcher. Press up on hit to follow.', jL: 'Quick air hit.', jH: 'Heavy air hit. Blocked standing.', G: 'Throw. Press GRAB to escape one.',
};
function humanNormals(h, n, over = {}) {
  const m = {
    '5L':  { kind: 'light', anim: 'jab',  ...A(5, 3, 8),   dmg: 30, hs: 15, bs: 11, push: 3.4, box: [0.1, 0.95, 0.5 * h, 0.86 * h] },
    '5LL': { kind: 'light', rank: 2, anim: 'cross', ...A(7, 3, 12), dmg: 36, hs: 18, bs: 12, push: 4.2, box: [0.1, 1.1, 0.42 * h, 0.86 * h], step: 2.2 },
    '5H':  { kind: 'heavy', anim: 'heavy', ...A(11, 4, 17), dmg: 72, hs: 24, bs: 16, push: 6.5, box: [0.1, 1.3, 0.3 * h, 0.88 * h], step: 3 },
    '6H':  { kind: 'heavy', anim: 'overhead', ...A(20, 4, 18), dmg: 80, hs: 26, bs: 17, push: 6, level: 'high', box: [0.1, 1.25, 0.2 * h, 1.1 * h], step: 3 },
    '2L':  { kind: 'light', anim: 'lowpoke', ...A(5, 3, 9), dmg: 26, hs: 14, bs: 10, push: 3.4, level: 'low', crouch: true, box: [0.1, 1.0, 0, 0.3 * h] },
    '2H':  { kind: 'heavy', anim: 'upper', ...A(9, 5, 23), dmg: 64, hs: 40, bs: 15, push: 4, launch: [1.3, 9.2], jumpCancel: true, box: [0.0, 0.95, 0.35 * h, 1.45 * h] },
    jL:    { kind: 'light', anim: 'airkick', ...A(5, 8, 8), dmg: 32, hs: 15, bs: 11, push: 3, level: 'high', air: true, box: [-0.1, 0.9, 0.0, 0.6 * h] },
    jH:    { kind: 'heavy', anim: 'airslam', ...A(8, 7, 14), dmg: 66, hs: 21, bs: 15, push: 4.5, level: 'high', air: true, launch: null, box: [-0.15, 1.05, -0.1 * h, 0.65 * h] },
    G:     { kind: 'grab', anim: 'grab', ...A(5, 3, 24), grab: { reach: 0.42, dmg: 105, hold: 28, tech: true, launch: [4.2, 5.5] } },
  };
  return dress(m, n, over);
}
function formNormals(n, over = {}) {
  const m = {
    '5L':  { kind: 'light', anim: 'jab', ...A(7, 3, 11), dmg: 44, hs: 18, bs: 13, push: 5, box: [0.2, 1.95, 1.18, 2.4] },
    '5LL': { kind: 'light', rank: 2, anim: 'cross', ...A(8, 4, 14), dmg: 50, hs: 21, bs: 14, push: 5.5, box: [0.2, 2.1, 0.6, 2.3], step: 3 },
    '5H':  { kind: 'heavy', anim: 'heavy', ...A(14, 5, 23), dmg: 100, hs: 28, bs: 18, push: 9, armor: [3, 18], box: [0.2, 2.5, 0.3, 2.4], step: 4, launch: [7.5, 4.2], wall: true },
    '6H':  { kind: 'heavy', anim: 'overhead', ...A(24, 5, 25), dmg: 112, hs: 30, bs: 20, push: 8, level: 'high', armor: [4, 28], box: [0.2, 2.4, 0, 3.1], step: 3, launch: [3, 4.5] },
    '2L':  { kind: 'light', anim: 'lowpoke', ...A(8, 3, 13), dmg: 40, hs: 17, bs: 12, push: 5, level: 'low', crouch: true, box: [0.2, 2.0, 0, 0.55] },
    '2H':  { kind: 'heavy', anim: 'upper', ...A(12, 5, 28), dmg: 88, hs: 42, bs: 17, push: 6, launch: [2, 9.6], jumpCancel: true, armor: [4, 16], box: [0, 1.8, 0.6, 4.2] },
    jL:    { kind: 'light', anim: 'airkick', ...A(7, 8, 10), dmg: 44, hs: 17, bs: 13, push: 4, level: 'high', air: true, box: [-0.2, 1.7, 0.1, 1.6] },
    jH:    { kind: 'heavy', anim: 'airslam', ...A(11, 7, 16), dmg: 88, hs: 24, bs: 17, push: 6, level: 'high', air: true, box: [-0.3, 1.9, -0.3, 1.6] },
    G:     { kind: 'grab', anim: 'grab', ...A(8, 3, 30), grab: { reach: 0.62, dmg: 145, hold: 34, tech: true, launch: [6, 6.5] } },
  };
  return dress(m, n, over);
}
function dress(m, names, over) {
  Object.keys(m).forEach((k, i) => { m[k].name = names[i]; m[k].desc = NDESC[k]; });
  for (const k in over) Object.assign(m[k], over[k]);
  return m;
}

// ---- specials: helpers ---------------------------------------------------------------------------------------------
// ai: [role, minDist, maxDist, weight]; roles: zone poke rush antiair setup trap counter grab dive guard
const sp = (name, anim, frames, ai, desc, rest) => ({ kind: 'special', name, anim, ...frames, ai, desc, ...rest });
const X = (name, anim, frames, ai, desc, rest) => ({ kind: 'super', name, anim, ...frames, ai, desc, freeze: 42, ...rest });
const FX = (name, frames, ai, desc, rest) => ({ kind: 'super', name, anim: 'super', ...frames, ai, desc: desc + ' Ends the form.', freeze: 64, final: true, armor: [0, frames.startup + 4], ...rest });
// projectile spec: at frame, kind, behaviour, position, then flight and hit data
const shot = (at, kind, beh, x, y, rest) => ({ at, kind, beh, x, y, ...rest });
const rush = (vx, at, until, vy) => ({ at, until, vx, ...(vy === undefined ? {} : { vy }) });

const KIT = {
  wick: (h) => ({
    human: { ...humanNormals(h, ['Rap', 'Rap Twice', 'Boathook', 'Bannister', 'Shin Scuff', 'Shutter Up', 'Boot', 'Lamp Swing', 'Coat Toss'], { '5H': { wall: true, launch: [7, 3.8], push: 7 } }),
      S: sp('Lantern Throw', 'charge', A(12, 3, 17), ['zone', 2.4, 7.5, 3], 'Throws a ball of lamplight. Hold S to charge it: bigger, faster, two hits.', { hold: { at: 9, max: 34 }, shots: [shot(12, 'lamp', 'line', 0.7, 1.15, { vx: 7, r: 0.24, life: 90, dmg: 58, hs: 22, bs: 15, push: 6 })] }),
      '6S': sp('Foghorn Shoulder', 'cross', A(12, 7, 18), ['rush', 1.2, 2.8, 2], 'Charging shoulder that ignores one hit and throws them at the wall.', { motion: [rush(6.8, 4, 18)], armor: [3, 14], box: [0, 0.85, 0.2, 1.5], dmg: 82, hs: 26, bs: 18, push: 7, launch: [7.5, 4], wall: true }),
      '2S': sp('Stair Climber', 'upper', A(6, 9, 28), ['antiair', 0, 1.4, 2], 'Rising uppercut. Untouchable at the start, wide open after.', { invuln: [0, 9], motion: [rush(1.8, 6, 7, 7.2)], box: [-0.1, 0.85, 0.5, 2.2], multi: 2, dmg: 42, hs: 26, bs: 15, push: 3, launch: [2.2, 7.2] }),
      jS: sp('Dropped Lamp', 'cast', A(9, 3, 16), ['zone', 1.2, 4, 2], 'Lobs the lamp down and forward.', { air: true, shots: [shot(9, 'lamp', 'arc', 0.5, 0.7, { vx: 4.6, vy: -1.5, g: 14, r: 0.24, life: 70, dmg: 54, hs: 22, bs: 15, push: 4 })] }),
      X: X('One Hundred and Ninety-Nine Steps', 'cast', A(9, 34, 26), ['zone', 0, 6.5, 3], 'Opens the lamp shutters all the way. Full-screen beam, five hits.', { shots: [shot(9, 'beam', 'beam', 0.6, 1.1, { len: 9, r: 0.42, life: 34, dmg: 46, hits: 5, every: 6, hs: 26, bs: 16, push: 2.6, last: { launch: [7, 5] } })] }),
    },
    form: { ...formNormals(['Rolled Cloud', 'Second Roll', 'Anvil Head', 'Falling Weather', 'Low Pressure', 'Updraft Fist', 'Rivet Kick', 'Anvil Drop', 'Lost in Cloud']),
      S: sp('Sweep of the Light', 'cast', A(20, 26, 22), ['zone', 1.8, 7, 3], 'Lantern beam at head height. Humans can duck it.', { shots: [shot(20, 'beam', 'beam', 0.7, 1.62, { len: 8, r: 0.3, life: 26, dmg: 40, hits: 3, every: 8, hs: 24, bs: 15, push: 4 })] }),
      '6S': sp('Stormfront', 'charge', A(17, 10, 24), ['rush', 1.6, 4.4, 2], 'The whole cloud comes at you. Armoured.', { motion: [rush(9, 8, 26)], armor: [3, 26], box: [0, 1.3, 0.2, 2.6], dmg: 115, hs: 30, bs: 20, push: 9, launch: [9, 4.5], wall: true }),
      '2S': sp('Ground Strike', 'slam', A(16, 5, 28), ['antiair', 0, 2.4, 2], 'Lightning climbs from the fist in a pillar.', { box: [-0.6, 1.6, 0, 4], dmg: 108, hs: 32, bs: 19, push: 6, launch: [2, 8.5] }),
      jS: sp('Cloudburst', 'airslam', A(8, 4, 24), ['dive', 0.5, 3, 2], 'Drops like rain. Gusts run out both ways on landing.', { air: true, untilLand: true, motion: [rush(2, 8, 60, -11)], box: [-0.8, 0.9, -0.3, 1.8], level: 'high', dmg: 92, hs: 26, bs: 18, push: 6, landShots: [shot(0, 'gust', 'wave', 0.6, 0.3, { vx: 6, r: 0.34, life: 26, dmg: 40, hs: 20, bs: 13, push: 5 }), shot(0, 'gust', 'wave', -0.6, 0.3, { vx: -6, r: 0.34, life: 26, dmg: 40, hs: 20, bs: 13, push: 5 })] }),
      X: FX('Cape Sorrow, All Bulbs', A(12, 46, 34), ['zone', 0, 8, 3], 'Every lamp on the coast at once.', { shots: [shot(12, 'beam', 'beam', 0.6, 1.35, { len: 12, r: 1.0, life: 46, dmg: 62, hits: 6, every: 7, hs: 28, bs: 18, push: 2.5, last: { launch: [8, 6] } })] }),
    } }),

  marisol: (h) => ({
    human: { ...humanNormals(h, ['Knock Knock', 'Nobody Home', 'Spinning Heel', 'Doorstep Axe', 'Ankle Tap', 'Letterbox', 'Knee', 'Sole Stamp', 'Sign Here'],
      { '5L': A(4, 3, 7), '5LL': { ...A(6, 3, 10), anim: 'kick' }, '5H': { ...A(10, 4, 15), anim: 'kick' }, '2L': A(4, 3, 8), jL: A(4, 9, 7) }),
      S: sp('Paper Kite', 'cast', A(11, 3, 14), ['zone', 1.8, 4.6, 2], 'Kite flies out and comes back on its string. It hits both ways.', { max: 1, shots: [shot(11, 'kite', 'return', 0.6, 1.0, { vx: 8, r: 0.24, life: 76, turn: 30, dmg: 34, hits: 2, every: 20, hs: 21, bs: 13, push: 3 })] }),
      '6S': sp('Express Delivery', 'kick', A(8, 16, 14), ['rush', 1.0, 3.2, 3], 'Four-hit dash of feet.', { motion: [rush(7, 5, 23)], multi: 4, box: [0, 0.85, 0.3, 1.4], dmg: 23, hs: 18, bs: 12, push: 1.8, last: { launch: [4.5, 5] } }),
      '2S': sp('Return to Sender', 'spin', A(5, 10, 21), ['antiair', 0, 1.3, 2], 'Backflip kick. Sends projectiles home.', { invuln: [0, 6], reflect: [2, 15], motion: [rush(-0.6, 5, 6, 6.2)], box: [-0.4, 0.9, 0.3, 2.3], dmg: 68, hs: 26, bs: 14, push: 4, launch: [2.4, 7.5] }),
      jS: sp('Stamp', 'airkick', A(6, 4, 9), ['dive', 0.8, 2.8, 4], 'Steep dive kick. Quick to recover if it lands low.', { air: true, untilLand: true, motion: [rush(6.2, 6, 60, -8.5)], box: [-0.05, 0.6, -0.1, 0.7], level: 'high', dmg: 52, hs: 22, bs: 14, push: 3.5 }),
      X: X('Nine Thousand Letters', 'kick', A(7, 40, 24), ['rush', 0, 3, 3], 'A whole sorting office of kicks.', { invuln: [0, 8], motion: [rush(8.5, 4, 26), rush(3, 26, 46)], multi: 8, box: [0, 1.05, 0.1, 1.7], dmg: 29, hs: 24, bs: 14, push: 1, last: { launch: [6.5, 6.5], dmg: 60 } }),
    },
    form: { ...formNormals(['Feather Cut', 'Feather Cut Back', 'Wing Scythe', 'Beak Drop', 'Talon Rake', 'Spiral Lift', 'Talons', 'Scythe Dive', 'Carried Off'], { '5L': A(5, 3, 10), '2L': A(6, 3, 11), '5H': A(12, 5, 20) }),
      S: sp('Kite Flock', 'cast', A(15, 5, 22), ['zone', 2.4, 6.5, 2], 'Three kites fan out: high, middle and low.', { max: 3, shots: [[0.6, 2.2], [0, 1.4], [-0.6, 0.6]].map(([vy, y]) => shot(15, 'kite', 'line', 0.8, y, { vx: 8.5, vy, r: 0.26, life: 60, dmg: 42, hs: 21, bs: 13, push: 4 })) }),
      '6S': sp('Priority Mail', 'spin', A(12, 14, 20), ['rush', 1.4, 5, 3], 'Shreds straight through and comes out the other side.', { motion: [rush(14, 9, 25)], pass: true, multi: 3, box: [-0.8, 1.2, 0.3, 2.2], dmg: 40, hs: 24, bs: 14, push: 2, last: { launch: [2, 7] } }),
      '2S': sp('Thermal', 'upper', A(9, 12, 24), ['antiair', 0, 1.9, 2], 'Rides a spiral of wind upward. Returns projectiles.', { invuln: [0, 8], reflect: [3, 21], motion: [rush(1.5, 9, 10, 8)], multi: 3, box: [-1.1, 1.2, 0, 3.4], dmg: 38, hs: 26, bs: 14, push: 2, last: { launch: [2.5, 8] } }),
      jS: sp('Kestrel Stoop', 'airkick', A(7, 4, 12), ['dive', 0.6, 4, 4], 'Falls on you from the sun.', { air: true, untilLand: true, motion: [rush(9.5, 7, 60, -11)], box: [-0.2, 1.0, -0.2, 1.4], level: 'high', dmg: 84, hs: 25, bs: 16, push: 5, launch: [4, 5] }),
      X: FX('The Eleventh Typhoon', A(10, 50, 34), ['rush', 0, 5, 3], 'All eleven at once, and she is steering.', { motion: [rush(11, 6, 24), rush(2.5, 24, 60)], multi: 9, box: [-1.2, 1.7, 0, 3.2], dmg: 40, hs: 30, bs: 17, push: 0.8, last: { launch: [8, 8], dmg: 90 } }),
    } }),

  imke: (h) => ({
    human: { ...humanNormals(h, ['Footnote', 'Addendum', 'Slide Rule', 'Peer Review', 'Dropped Pencil', 'Carry the One', 'Knee Reflex', 'Clipboard', 'Rejected']),
      S: sp('Satellite', 'castup', A(12, 3, 14), ['setup', 1.8, 8, 4], 'A tiny moon orbits you, then picks its moment. Two at once. Lost if you are hit.', { max: 2, shots: [shot(12, 'satellite', 'orbit', 0, 1.1, { orbit: 48, rad: 0.95, vx: 8.5, r: 0.2, life: 150, dmg: 46, hs: 22, bs: 14, push: 5 })] }),
      '6S': sp('Rolling Gear', 'cast', A(14, 3, 19), ['zone', 2, 7.5, 3], 'A cog rolls along the floor. Hits low.', { max: 1, shots: [shot(14, 'gear', 'wave', 0.6, 0.3, { vx: 5.4, r: 0.3, life: 95, dmg: 54, level: 'low', hs: 23, bs: 15, push: 5 })] }),
      '2S': sp('Escape Clause', 'sweep', A(8, 5, 21), ['antiair', 0, 1.7, 2], 'Swats the air overhead with the slide rule, then lets a gust shove everyone back.', { box: [-0.3, 1.25, 0.4, 2.4], dmg: 56, hs: 24, bs: 17, push: 12, launch: [5.5, 6], invuln: [0, 5] }),
      jS: sp('Rounding Down', 'cast', A(9, 3, 15), ['zone', 1.5, 4.5, 3], 'Drops a gear at an angle. It keeps rolling.', { air: true, max: 1, shots: [shot(9, 'gear', 'arc', 0.4, 0.5, { vx: 4, vy: -3, g: 10, roll: true, r: 0.27, life: 80, dmg: 48, hs: 22, bs: 14, push: 4 })] }),
      X: X('Seventy Percent Chance', 'castup', A(9, 30, 24), ['zone', 1, 7.5, 3], 'Five predictions. Most of them come true.', { shots: [0, 1, 2, 3, 4].map((i) => shot(9 + i * 6, i % 2 ? 'gear' : 'satellite', 'line', 0.6, 0.45 + i * 0.32, { vx: 9.5, r: 0.28, life: 70, dmg: 50, hs: 28, bs: 15, push: 2.2, ...(i === 4 ? { launch: [6, 6] } : {}) })) }),
    },
    form: { ...formNormals(['Pendulum', 'Counterweight', 'Cabinet Slam', 'Falling Barometer', 'Tripod Kick', 'Mercury Rising', 'Leg Two', 'Leg Three', 'Filed Away']),
      S: sp('Three-Body Problem', 'castup', A(16, 3, 18), ['setup', 2, 9, 4], 'All three globes swing out and strike one after another.', { max: 3, shots: [0, 1, 2].map((i) => shot(16, 'satellite', 'orbit', 0, 1.7, { orbit: 40 + i * 22, ang: i * 2.094, rad: 1.7, vx: 10, r: 0.32, life: 170, dmg: 48, hs: 23, bs: 15, push: 5 })) }),
      '6S': sp('Escapement', 'cast', A(19, 3, 24), ['zone', 2, 8, 3], 'A gear the size of a door. Grinds twice. Jump it.', { max: 1, shots: [shot(19, 'gear', 'wave', 1.0, 0.65, { vx: 6, r: 0.65, life: 100, dmg: 56, hits: 2, every: 9, hs: 25, bs: 16, push: 4.5 })] }),
      '2S': sp('Pressure Drop', 'spin', A(11, 8, 24), ['antiair', 0, 2.6, 2], 'The dial spins and everything nearby is told to leave.', { armor: [3, 14], box: [-2.1, 2.1, 0.2, 3.6], dmg: 86, hs: 28, bs: 20, push: 14, launch: [8, 6] }),
      jS: sp('Punch Card Rain', 'cast', A(12, 9, 16), ['zone', 1, 5, 2], 'Three cogs scattered downward.', { air: true, max: 3, shots: [2, 4, 6.5].map((vx, i) => shot(12 + i * 3, 'gear', 'arc', 0.6, 1.0, { vx, vy: -4, g: 8, r: 0.3, life: 80, dmg: 44, hs: 22, bs: 14, push: 4 })) }),
      X: FX('Certainty Engine', A(14, 56, 34), ['zone', 0, 9, 3], 'She already knew where you would be standing.', { shots: Array.from({ length: 8 }, (_, i) => shot(14 + i * 7, i % 2 ? 'gear' : 'satellite', 'drop', [0, -0.9, 0.9, 0.3, -0.5, 0.6, -0.2, 0][i], 6, { target: true, vy: -13, r: 0.55, life: 60, dmg: 54, hs: 34, bs: 17, push: 0.8, ...(i === 7 ? { launch: [6, 8], r: 1.0, dmg: 90 } : {}) })) }),
    } }),

  bastian: (h) => ({
    human: { ...humanNormals(h, ['Tap', 'Tap Harder', 'Haymaker', 'Pile Driver', 'Steel Toecap', 'Jack Lift', 'Belly', 'Whole Belly', 'Off My Site'],
      { '5L': A(6, 3, 9), '5H': { ...A(13, 4, 20), dmg: 88, armor: [5, 13], launch: [7.5, 3.8], wall: true }, '6H': { dmg: 94 }, G: { grab: { reach: 0.55, dmg: 125, hold: 30, tech: true, launch: [4.5, 6] } } }),
      S: sp('Spoil Heap', 'cast', A(17, 3, 21), ['zone', 2.2, 5.5, 2], 'Heaves a boulder in an arc. It breaks through one projectile.', { max: 1, shots: [shot(17, 'boulder', 'arc', 0.6, 1.8, { vx: 5.6, vy: 3.8, g: 13, hp: 2, r: 0.34, life: 100, dmg: 78, hs: 26, bs: 18, push: 6, launch: [3, 4] })] }),
      '6S': sp('Hook and Haul', 'grab', A(9, 5, 30), ['grab', 0, 1.75, 5], 'Steps in and grabs. Cannot be blocked or escaped. Jump!', { motion: [rush(6.5, 3, 11)], armor: [3, 9], grab: { reach: 0.55, dmg: 165, hold: 40, tech: false, launch: [5, 6.5] } }),
      '2S': sp('Mud Wave', 'slam', A(16, 4, 20), ['zone', 1.4, 5, 3], 'Slaps the floor. A low wave rolls out.', { max: 1, shots: [shot(16, 'mudwave', 'wave', 0.8, 0.28, { vx: 5, r: 0.32, life: 52, dmg: 58, level: 'low', hs: 25, bs: 16, push: 4, slow: 45 })] }),
      jS: sp('Site Inspection', 'airslam', A(8, 4, 20), ['dive', 0, 1.9, 3], 'All of him, downward.', { air: true, untilLand: true, armor: [0, 30], motion: [rush(1.5, 8, 60, -10)], box: [-0.5, 0.65, -0.2, 1.0], level: 'high', dmg: 84, hs: 25, bs: 18, push: 5, launch: [3, 4.5] }),
      X: X('Demolition Notice', 'grab', A(7, 6, 36), ['grab', 0, 2.0, 5], 'Unblockable spinning throw with a longer reach than you think.', { motion: [rush(8, 3, 10)], invuln: [0, 10], grab: { reach: 0.65, dmg: 285, hold: 56, tech: false, launch: [6, 7] } }),
    },
    form: { ...formNormals(['Clay Slap', 'Clay Backhand', 'Bucket Swing', 'Bucket Drop', 'Undermine', 'Hillclimb', 'Skirts', 'Topsoil', 'Backfill'], { '5H': { dmg: 112 }, G: { grab: { reach: 0.75, dmg: 160, hold: 36, tech: true, launch: [6, 6.5] } } }),
      S: sp('Rockfall', 'cast', A(20, 3, 25), ['zone', 2.4, 7, 2], 'Three boulders at three distances.', { max: 3, shots: [3.4, 5.6, 7.8].map((vx) => shot(20, 'boulder', 'arc', 0.6, 2.8, { vx, vy: 4.5, g: 14, hp: 2, r: 0.42, life: 100, dmg: 64, hs: 26, bs: 18, push: 5 })) }),
      '6S': sp('The Bucket', 'grab', A(14, 6, 34), ['grab', 0, 2.9, 5], 'Armoured scoop. Cannot be blocked. Jump!', { motion: [rush(8, 6, 18)], armor: [2, 20], grab: { reach: 0.7, dmg: 205, hold: 46, tech: false, launch: [7, 7.5] } }),
      '2S': sp('Hillside', 'slam', A(19, 4, 24), ['zone', 1.4, 7, 3], 'A knee-deep wave of mud that slows whoever it touches.', { max: 1, shots: [shot(19, 'mudwave', 'wave', 1.2, 0.5, { vx: 6, r: 0.55, life: 85, hp: 2, dmg: 86, level: 'low', hs: 27, bs: 18, push: 5, slow: 70 })] }),
      jS: sp('Subsidence', 'airslam', A(9, 4, 26), ['dive', 0, 2.8, 3], 'Lands. The ground reacts on both sides.', { air: true, untilLand: true, armor: [0, 60], motion: [rush(2, 9, 60, -12)], box: [-0.9, 1.0, -0.3, 1.8], level: 'high', dmg: 98, hs: 28, bs: 19, push: 6, launch: [3, 5], landShots: [1, -1].map((s) => shot(0, 'mudwave', 'wave', 0.8 * s, 0.35, { vx: 5.5 * s, r: 0.36, life: 34, dmg: 40, level: 'low', hs: 22, bs: 14, push: 4 })) }),
      X: FX('The Hill Comes Down', A(12, 10, 44), ['grab', 0, 3.4, 5], 'Unblockable. The hill picks you up, then falls on you.', { motion: [rush(10, 5, 18)], grab: { reach: 0.95, dmg: 420, hold: 74, tech: false, launch: [6, 8] } }),
    } }),

  sunniva: (h) => ({
    human: { ...humanNormals(h, ['Mirror Check', 'Lane Change', 'Chain Fist', 'Bonnet Slam', 'Spiked Boot', 'Tyre Iron', 'Bumper', 'Elbow Drop', 'Hitchhiker'],
      { '5L': A(6, 3, 8), '5H': { ...A(12, 4, 18), dmg: 82, launch: [7.5, 3.8], wall: true }, '2H': { dmg: 74 } }),
      S: sp('Tow Chain', 'cast', A(14, 16, 18), ['zone', 1.6, 3.9, 4], 'Chain lashes out and drags them to you.', { shots: [shot(14, 'chain', 'chain', 0.5, 1.15, { len: 3.4, r: 0.16, life: 18, dmg: 52, hs: 30, bs: 13, push: 0, pull: 15 })] }),
      '6S': sp('Black Ice', 'charge', A(16, 9, 22), ['rush', 1.2, 3.6, 3], 'Sliding shoulder charge. Hold S to rev the engine for more damage and a wall bounce.', { hold: { at: 7, max: 30 }, motion: [rush(9, 9, 26)], armor: [6, 20], box: [0, 0.85, 0.2, 1.6], dmg: 86, hs: 27, bs: 19, push: 7, launch: [8.5, 4], wall: true }),
      '2S': sp('Frost Heave', 'slam', A(15, 5, 21), ['antiair', 0.8, 2.6, 2], 'Ice spikes break through the road ahead. Chills on hit.', { shots: [shot(15, 'icicle', 'spike', 1.5, 0.6, { r: 0.55, life: 16, dmg: 74, hs: 28, bs: 17, push: 4, launch: [1, 7.4], slow: 60 })] }),
      jS: sp('Jackknife', 'airslam', A(8, 4, 17), ['dive', 0.4, 2.4, 2], 'Folds over in the air and comes down heels first.', { air: true, untilLand: true, motion: [rush(4, 8, 60, -9)], box: [-0.1, 0.75, -0.1, 0.9], level: 'high', dmg: 74, hs: 24, bs: 16, push: 5, launch: [4, 4] }),
      X: X('Eighteen Wheels', 'charge', A(10, 24, 30), ['rush', 0, 4.5, 3], 'The truck has been waiting for this.', { armor: [0, 14], motion: [rush(12, 7, 34)], multi: 3, box: [0, 1.2, 0, 1.9], dmg: 66, hs: 30, bs: 17, push: 9, last: { launch: [10, 6], wall: true, dmg: 100 } }),
    },
    form: { ...formNormals(['Hoof', 'Other Hoof', 'Antler Hook', 'Rearing Stamp', 'Snowplough', 'Antler Toss', 'Both Hooves', 'Snowload', 'Gored'], { '5H': { dmg: 110 } }),
      S: sp('Antler Volley', 'cast', A(17, 9, 22), ['zone', 2.2, 7.5, 2], 'Sheds three spears of ice. The first flies high.', { max: 3, shots: [1.7, 1.1, 0.5].map((y, i) => shot(17 + i * 4, 'icicle', 'line', 1.0, y, { vx: 9.5, r: 0.22, life: 60, dmg: 42, hs: 22, bs: 14, push: 4, slow: 30 })) }),
      '6S': sp('Road Closed', 'charge', A(20, 14, 28), ['rush', 1.6, 6, 3], 'Antlers down, full speed, no brakes. Armoured.', { motion: [rush(11, 10, 34)], armor: [4, 32], box: [0, 1.6, 0.2, 2.5], dmg: 128, hs: 30, bs: 21, push: 10, launch: [10, 5], wall: true }),
      '2S': sp('Chain Haul', 'cast', A(17, 20, 22), ['zone', 2, 6, 3], 'A longer, colder chain.', { shots: [shot(17, 'chain', 'chain', 0.8, 1.2, { len: 5.4, r: 0.26, life: 22, dmg: 62, hs: 34, bs: 15, push: 0, pull: 22 })] }),
      jS: sp('Avalanche', 'airslam', A(9, 4, 24), ['dive', 0, 3, 2], 'Comes down with everything above it.', { air: true, untilLand: true, motion: [rush(3, 9, 60, -11)], box: [-0.7, 1.1, -0.2, 1.8], level: 'high', dmg: 96, hs: 27, bs: 18, push: 6, launch: [4, 5], landShots: [shot(0, 'icicle', 'spike', 1.8, 0.7, { r: 0.6, life: 14, dmg: 44, hs: 24, bs: 15, push: 4, slow: 40 })] }),
      X: FX('Whiteout Conditions', A(14, 40, 40), ['rush', 0, 6.5, 3], 'The road, the sky and the truck become the same colour.', { motion: [rush(13, 8, 50)], multi: 5, box: [-0.6, 2.2, 0, 3], dmg: 62, hs: 32, bs: 18, push: 8, last: { launch: [11, 7], wall: true, dmg: 130 } }),
    } }),

  static: (h) => ({
    human: { ...humanNormals(h, ['Tune In', 'Tune Out', 'Cable Whip', 'Mic Drop', 'Trip Hazard', 'Antenna Up', 'Sneaker', 'Boombox', 'Dead Spot'], { '5L': A(5, 3, 7), '5H': { anim: 'sweep' } }),
      S: sp('Ball Lightning', 'cast', A(11, 3, 15), ['setup', 1.4, 5.5, 4], 'A slow crackling ball drifts out, waits, then bursts.', { max: 1, shots: [shot(11, 'ballLightning', 'mine', 0.7, 1.1, { vx: 3.2, drift: 46, prox: true, r: 0.26, fuse: 85, life: 98, blast: 0.85, dmg: 72, hs: 28, bs: 17, push: 3, launch: [2, 6.5] })] }),
      '6S': sp('Skip Ahead', 'teleport', A(9, 3, 17), ['rush', 1.4, 5, 2], 'Cuts to your ball lightning. With no ball out, cuts behind them.', { invuln: [2, 10], teleport: { at: 7, to: 'ball' }, box: [-0.4, 0.9, 0.3, 1.6], dmg: 48, hs: 22, bs: 13, push: 3 }),
      '2S': sp('Dead Air', 'castup', A(9, 7, 21), ['antiair', 0, 1.6, 2], 'A burst of interference. On hit their specials go off the air for two seconds.', { box: [-0.9, 1.1, 0.1, 2.4], dmg: 48, hs: 25, bs: 15, push: 6, jam: 120, launch: [3, 6] }),
      jS: sp('Feedback', 'cast', A(8, 6, 14), ['zone', 0.8, 3.6, 3], 'Two sparks thrown down at an angle. Pushes you back up a little.', { air: true, max: 2, motion: [rush(-1.2, 8, 9, 2.6)], shots: [0, 1].map((i) => shot(8 + i * 4, 'spark', 'line', 0.4, 0.5, { vx: 6 + i * 1.5, vy: -6, r: 0.18, life: 40, dmg: 30, hs: 20, bs: 12, push: 3 })) }),
      X: X('Forty Thousand Listeners', 'castup', A(9, 36, 22), ['zone', 0, 5, 3], 'Everyone phones in at once.', { shots: Array.from({ length: 6 }, (_, i) => shot(9 + i * 6, i === 5 ? 'ballLightning' : 'spark', 'drop', [0, -0.6, 0.5, -0.3, 0.3, 0][i], 4.5, { target: true, vy: -13, r: i === 5 ? 0.6 : 0.34, life: 40, dmg: i === 5 ? 80 : 32, hs: 30, bs: 15, push: 0.8, ...(i === 5 ? { launch: [3, 8] } : {}) })) }),
    },
    form: { ...formNormals(['Truss', 'Cross Brace', 'Guy Wire', 'Mast Fall', 'Cable Drag', 'Signal Boost', 'Strut', 'Collapse', 'Hung Up'], { '5L': { box: [0.2, 2.2, 1.18, 2.4] }, '5H': { anim: 'sweep', box: [0.2, 2.75, 0.3, 2.2] } }),
      S: sp('Plasma Head', 'cast', A(16, 3, 19), ['setup', 1.8, 7, 4], 'Throws its own head. It is coming back, probably.', { max: 1, shots: [shot(16, 'ballLightning', 'mine', 1.1, 1.3, { vx: 4.4, drift: 48, prox: true, r: 0.42, fuse: 90, life: 106, blast: 1.5, dmg: 108, hs: 30, bs: 19, push: 4, launch: [3, 7.5] })] }),
      '6S': sp('Channel Surf', 'teleport', A(13, 5, 20), ['rush', 1.8, 7, 3], 'Cuts to the ball, or behind them, swinging.', { invuln: [2, 12], teleport: { at: 9, to: 'ball' }, box: [-1.2, 1.7, 0.3, 2.5], dmg: 86, hs: 26, bs: 15, push: 4, launch: [3, 5.5] }),
      '2S': sp('Loudspeaker', 'castup', A(15, 6, 26), ['antiair', 0, 3.2, 2], 'A wall of sound from the chest. Jams specials for three seconds.', { shots: [shot(15, 'gust', 'line', 1.0, 1.5, { vx: 9, r: 0.85, life: 18, hp: 3, dmg: 82, hs: 27, bs: 19, push: 11, jam: 180, launch: [6, 4.5] })] }),
      jS: sp('Lightning Rod', 'airslam', A(10, 4, 22), ['dive', 0, 2.6, 2], 'Goes to ground. Sparks run along the floor.', { air: true, untilLand: true, motion: [rush(1.5, 10, 60, -12)], box: [-0.6, 0.9, -0.3, 2], level: 'high', dmg: 84, hs: 25, bs: 16, push: 5, landShots: [1, -1].map((s) => shot(0, 'spark', 'wave', 0.7 * s, 0.25, { vx: 8 * s, r: 0.22, life: 30, dmg: 36, hs: 21, bs: 13, push: 3 })) }),
      X: FX('Everyone Is Listening', A(14, 54, 32), ['zone', 0, 9, 3], 'Every frequency, full volume.', { shots: Array.from({ length: 9 }, (_, i) => shot(14 + i * 6, i % 3 === 2 ? 'ballLightning' : 'spark', 'drop', [0, 0.7, -0.6, 0.4, -0.9, 0.2, 0.9, -0.3, 0][i], 6, { target: true, vy: -15, r: i === 8 ? 1.0 : 0.5, life: 50, dmg: i === 8 ? 110 : 42, hs: 34, bs: 16, push: 0.6, ...(i === 8 ? { launch: [4, 8.5] } : {}) })) }),
    } }),

  osei: (h) => ({
    human: { ...humanNormals(h, ['Posture', 'Manners', 'Cane Swing', 'Knuckle Rap', 'Slipper Tap', 'Chin Up', 'Umbrella Foot', 'Cane Down', 'By the Ear'], { '5H': { anim: 'sweep', box: [0.1, 1.45, 0.3, 1.35] }, '2L': { box: [0.1, 1.1, 0, 0.45] } }),
      S: sp('Stand Up Straight', 'counter', A(4, 24, 20), ['counter', 0, 1.9, 4], 'Waits. Hit her with anything but a throw and you will be corrected.', { counter: { from: 3, to: 28 }, follow: { kind: 'special', name: 'Correction', anim: 'sweep', ...A(7, 5, 18), invuln: [0, 14], box: [-0.3, 1.9, 0, 2.6], dmg: 118, hs: 34, bs: 18, push: 5, launch: [4, 7.5], unblockable: true } }),
      '6S': sp('Cane Trip', 'sweep', A(11, 4, 18), ['poke', 1.0, 2.1, 4], 'Hooks an ankle from much too far away. Hits low, knocks down.', { step: 4, level: 'low', crouch: true, box: [0.1, 1.85, 0, 0.42], dmg: 66, hs: 26, bs: 14, push: 3, launch: [1.2, 4.6] }),
      '2S': sp('Fog Bank', 'castup', A(13, 3, 15), ['guard', 2.2, 8, 3], 'Rolls out a bank of fog that turns projectiles around and hides her.', { max: 1, shots: [shot(13, 'fog', 'cloud', 1.0, 0.9, { vx: 0.5, r: 0.9, life: 190, dmg: 26, hs: 19, bs: 12, push: 4, delay: 8 })] }),
      jS: sp('House Slipper', 'airkick', A(6, 5, 13), ['dive', 0, 1.8, 3], 'Stomps, and springs off whoever is underneath.', { air: true, untilLand: true, bounce: 7, motion: [rush(3.4, 6, 60, -8)], box: [-0.3, 0.5, -0.15, 0.6], level: 'high', dmg: 60, hs: 24, bs: 15, push: 3 }),
      X: X('My Stories Are On', 'spin', A(6, 32, 28), ['poke', 0, 2.2, 3], 'She would like this finished before the hour. Untouchable while it starts.', { invuln: [0, 18], motion: [rush(4.5, 4, 30)], multi: 6, box: [-0.4, 1.6, 0, 1.9], dmg: 35, hs: 25, bs: 15, push: 1.4, last: { launch: [6, 7], dmg: 78 } }),
    },
    form: { ...formNormals(['Peck', 'Peck Again', 'Wing Sheet', 'Stilt Drop', 'Reed Cut', 'Take Wing', 'Shin', 'Both Shins', 'Swallowed'], { '5L': { box: [0.2, 2.3, 1.18, 2.5] } }),
      S: sp('Still Heron', 'counter', A(5, 28, 22), ['counter', 0, 2.8, 4], 'Stands perfectly still. Strikes back at whatever moves first.', { counter: { from: 3, to: 33 }, follow: { kind: 'special', name: 'Strike', anim: 'lowpoke', ...A(7, 6, 20), invuln: [0, 15], box: [-0.5, 3.0, 0, 3.4], dmg: 160, hs: 36, bs: 18, push: 6, launch: [5, 8], unblockable: true } }),
      '6S': sp('Long Neck', 'lowpoke', A(15, 5, 23), ['poke', 1.4, 3.8, 4], 'The beak arrives long before the bird. Hits low.', { step: 5, level: 'low', box: [0.3, 3.4, 0, 0.9], dmg: 94, hs: 27, bs: 16, push: 5, launch: [2, 5] }),
      '2S': sp('Heron Mist', 'castup', A(15, 3, 18), ['guard', 1.6, 8, 3], 'A wall of mist that returns projectiles and clings to the slow.', { max: 1, shots: [shot(15, 'heronmist', 'cloud', 1.8, 1.4, { vx: 1.0, r: 1.35, life: 200, dmg: 32, hits: 2, every: 40, hs: 20, bs: 13, push: 4, slow: 60, delay: 8 })] }),
      jS: sp('Driftwood', 'airslam', A(9, 4, 21), ['dive', 0, 2.6, 2], 'Stilts first. Springs away on contact.', { air: true, untilLand: true, bounce: 6, motion: [rush(4, 9, 60, -10)], box: [-0.5, 0.8, -0.3, 1.5], level: 'high', dmg: 88, hs: 26, bs: 17, push: 5 }),
      X: FX('Before You Were Born', A(12, 48, 36), ['poke', 0, 4.2, 3], 'The fog closes. Something in it is very old and extremely annoyed.', { motion: [rush(6, 8, 30)], multi: 7, box: [-1.4, 3.0, 0, 3.4], dmg: 50, hs: 30, bs: 17, push: 1, last: { launch: [7, 9], dmg: 110 }, shots: [shot(12, 'heronmist', 'cloud', 1.6, 1.4, { r: 1.6, life: 60, dmg: 1, hits: 0, hs: 10, bs: 8, push: 0 })] }),
    } }),

  voss: (h) => ({
    human: { ...humanNormals(h, ['Pointer', 'As You Can See', 'Cold Front', 'High Pressure', 'Loafer', 'Rising Trend', 'Heel Click', 'Downward Trend', 'Handshake'], { '5H': { anim: 'sweep', box: [0.1, 1.5, 0.5, 1.5] } }),
      S: sp('Hour Stone', 'cast', A(12, 3, 16), ['trap', 1.6, 6, 4], 'Hangs a stone in the air. It goes off exactly on time.', { max: 2, shots: [shot(12, 'hourstone', 'mine', 2.3, 0.95, { r: 0.24, fuse: 78, life: 90, blast: 1.0, dmg: 70, hs: 28, bs: 18, push: 3, launch: [1.5, 6.5] })] }),
      '6S': sp('Sunny Spell', 'cross', A(13, 3, 19), ['zone', 1.8, 7, 3], 'Snaps the pointer and a bar of sun leaps from the tip.', { max: 1, shots: [shot(13, 'sunray', 'line', 0.9, 1.15, { vx: 10.5, r: 0.18, life: 55, dmg: 52, hs: 21, bs: 14, push: 5 })] }),
      '2S': sp('Slow News Day', 'castup', A(21, 4, 20), ['setup', 2.4, 5, 2], 'Slows nearby opponents and all their projectiles for a moment.', { slowField: { range: 4.6, dur: 72 } }),
      jS: sp('Sun Shower', 'cast', A(9, 5, 15), ['zone', 0.8, 3.6, 3], 'Two bright bars angled down.', { air: true, max: 2, shots: [0, 1].map((i) => shot(9 + i * 5, 'sunray', 'line', 0.4, 0.8, { vx: 5 + 3 * i, vy: -7, r: 0.18, life: 36, dmg: 30, hs: 20, bs: 12, push: 3 })) }),
      X: X('And Now, Your Forecast', 'castup', A(9, 32, 24), ['zone', 0, 6.5, 3], 'Bright, with a strong chance of hour-stones.', { shots: Array.from({ length: 6 }, (_, i) => shot(9 + i * 6, i === 5 ? 'hourstone' : 'sunray', 'drop', [0, 0.6, -0.5, 0.3, -0.3, 0][i], 4.5, { target: true, vy: -13, r: i === 5 ? 0.6 : 0.32, life: 40, dmg: i === 5 ? 82 : 32, hs: 30, bs: 15, push: 0.8, ...(i === 5 ? { launch: [3, 8] } : {}) })) }),
    },
    form: { ...formNormals(['Slab', 'Slab, Slab', 'The Long Hand', 'Twelve', 'Short Shadow', 'Sunrise', 'Quarter Past', 'Half Past', 'Held Over'], { '5H': { box: [0.2, 2.75, 0.3, 2.3] } }),
      S: sp("Twelve O'Clock", 'castup', A(17, 3, 20), ['trap', 1.6, 8, 4], 'Three stones, near to far, exploding in order.', { max: 3, shots: [0, 1, 2].map((i) => shot(17, 'hourstone', 'mine', 1.9 + i * 1.7, 1.0, { r: 0.32, fuse: 44 + i * 18, life: 56 + i * 18, blast: 1.05, dmg: 66, hs: 28, bs: 18, push: 3, launch: [1.5, 6.5] })) }),
      '6S': sp('Gnomon', 'cast', A(22, 22, 24), ['zone', 1.6, 8, 3], 'A blade of noon light at chest height. Humans can duck it.', { shots: [shot(22, 'beam', 'beam', 0.6, 1.6, { len: 8.5, r: 0.26, life: 22, dmg: 42, hits: 3, every: 7, hs: 24, bs: 15, push: 4 })] }),
      '2S': sp('Stopped Clock', 'castup', A(22, 4, 22), ['setup', 1.5, 6, 2], 'Time drags for everyone but him.', { slowField: { range: 6.5, dur: 100 } }),
      jS: sp('Four Hands', 'airslam', A(10, 4, 22), ['dive', 0, 2.6, 2], 'All four hands arrive at once.', { air: true, untilLand: true, motion: [rush(2.5, 10, 60, -11)], box: [-1.0, 1.2, -0.3, 1.8], level: 'high', dmg: 88, hs: 26, bs: 17, push: 5, launch: [3, 4.5] }),
      X: FX('Noon, Forever', A(14, 56, 34), ['zone', 0, 9, 3], 'The sun stops. It is directly above you.', { shots: Array.from({ length: 9 }, (_, i) => shot(14 + i * 6, i % 4 === 3 ? 'hourstone' : 'sunray', 'drop', [0, 0.8, -0.7, 0.4, -0.4, 0.9, -0.9, 0.2, 0][i], 6, { target: true, vy: -15, r: i === 8 ? 1.0 : 0.5, life: 50, dmg: i === 8 ? 112 : 42, hs: 34, bs: 16, push: 0.6, ...(i === 8 ? { launch: [4, 8.5] } : {}) })) }),
    } }),

  lenka: (h) => ({
    human: { ...humanNormals(h, ['Tick', 'Tick, Tick', 'Ruler', 'Ledger Drop', 'Margin Note', 'Carried Over', 'Heel', 'Hardback', 'Struck Off'], { '5L': { anim: 'lowpoke', ...A(6, 3, 9) }, '5H': { ...A(12, 4, 19), box: [0.2, 1.5, 0.6, 1.4] }, '2H': A(10, 5, 24) }),
      S: sp('Glass Needle', 'cast', A(10, 3, 17), ['poke', 1.7, 3.9, 4], 'A thin fast needle with a fixed range. Very hard to see coming.', { max: 1, shots: [shot(10, 'glass', 'line', 0.8, 1.25, { vx: 15, r: 0.12, life: 14, dmg: 44, hs: 20, bs: 13, push: 6 })] }),
      '6S': sp('Strike-Through', 'lowpoke', A(14, 4, 21), ['poke', 1.4, 2.6, 4], 'A single straight line, drawn through you.', { step: 5, box: [0.3, 2.25, 0.7, 1.35], dmg: 74, hs: 24, bs: 15, push: 8 }),
      '2S': sp('Stillwater', 'castup', A(13, 3, 16), ['trap', 1.4, 6, 3], 'A puddle with no ripples. Whoever steps in it wades.', { max: 2, shots: [shot(13, 'stillwater', 'pool', 1.9, 0.05, { r: 0.75, life: 260, dmg: 22, level: 'low', hs: 20, bs: 11, push: 1, slow: 80, delay: 10 })] }),
      jS: sp('Footnotes', 'cast', A(9, 5, 15), ['zone', 1, 3.8, 3], 'Two needles, angled down.', { air: true, max: 2, shots: [0, 1].map((i) => shot(9 + i * 4, 'glass', 'line', 0.4, 0.7, { vx: 8 + 3 * i, vy: -7.5, r: 0.13, life: 32, dmg: 30, hs: 20, bs: 12, push: 3 })) }),
      X: X('Full Audit', 'cast', A(8, 30, 24), ['zone', 0, 5.5, 3], 'Seven needles, itemised.', { shots: Array.from({ length: 7 }, (_, i) => shot(8 + i * 4, 'glass', 'line', 0.7, [1.2, 0.8, 1.3, 0.6, 1.1, 0.8, 1.0][i], { vx: 15, r: 0.2, life: 36, dmg: i === 6 ? 74 : 33, hs: 28, bs: 14, push: 1.4, ...(i === 6 ? { launch: [7, 5.5] } : {}) })) }),
    },
    form: { ...formNormals(['Index Finger', 'Middle Finger', 'Pane Swing', 'Chandelier', 'Hem', 'Rising Damp', 'Splinters', 'Pendant', 'Under Glass'], { '5L': { anim: 'lowpoke', box: [0.2, 2.5, 1.18, 2.1] }, '5H': { box: [0.2, 2.8, 0.4, 2.3] }, '2L': { box: [0.2, 2.3, 0, 0.5] } }),
      S: sp('Panes', 'cast', A(14, 7, 20), ['zone', 2, 7, 3], 'Three sheets of glass: high, low, high.', { max: 3, shots: [1.55, 0.5, 1.55].map((y, i) => shot(14 + i * 5, 'glass', 'line', 1.0, y, { vx: 12, r: 0.2, life: 36, dmg: 40, hs: 21, bs: 13, push: 4 })) }),
      '6S': sp('Long Division', 'lowpoke', A(16, 5, 24), ['poke', 1.8, 4.6, 4], 'One needle finger, four metres long.', { step: 3, box: [0.4, 4.1, 0.75, 1.5], dmg: 96, hs: 26, bs: 16, push: 9 }),
      '2S': sp('Dead Calm', 'castup', A(16, 3, 19), ['trap', 1.4, 8, 3], 'Two wide pools. Nothing moves quickly in either.', { max: 2, shots: [2.0, 4.4].map((x) => shot(16, 'stillwater', 'pool', x, 0.05, { r: 1.1, life: 280, dmg: 30, level: 'low', hs: 21, bs: 12, push: 1, slow: 100, delay: 12 })) }),
      jS: sp('Chandelier Falls', 'airslam', A(10, 4, 22), ['dive', 0, 2.8, 2], 'Drops, and throws splinters forward.', { air: true, untilLand: true, motion: [rush(2, 10, 60, -11)], box: [-0.8, 0.9, -0.3, 1.8], level: 'high', dmg: 84, hs: 25, bs: 16, push: 5, landShots: [shot(0, 'glass', 'line', 0.9, 0.5, { vx: 12, r: 0.18, life: 24, dmg: 38, hs: 20, bs: 13, push: 4 })] }),
      X: FX('Balanced', A(14, 48, 36), ['zone', 0, 8, 3], 'The wave behind her finally breaks.', { shots: Array.from({ length: 8 }, (_, i) => shot(14 + i * 6, 'glass', 'line', 1.0, [1.3, 0.8, 1.5, 0.5, 1.2, 0.7, 1.0, 1.0][i], { vx: 16, r: i === 7 ? 0.7 : 0.34, life: 44, dmg: i === 7 ? 110 : 46, hs: 32, bs: 16, push: 1, ...(i === 7 ? { launch: [8, 7] } : {}) })) }),
    } }),

  ansel: (h) => ({
    human: { ...humanNormals(h, ['Open Palm', 'Other Palm', 'Iron Hoop', 'Bell Toll', 'Bare Foot', 'Lifted', 'Drift', 'Hoop Drop', 'Embrace'], { '5H': { anim: 'spin', box: [-0.2, 1.3, 0.4, 1.6] } }),
      S: sp('Small Moon', 'cast', A(15, 3, 21), ['zone', 2, 7, 3], 'A slow moon that bobs as it goes and drinks a little meter.', { max: 1, shots: [shot(13, 'moon', 'bob', 0.6, 1.1, { vx: 4.2, r: 0.28, life: 120, hp: 2, dmg: 50, hs: 23, bs: 15, push: 4, drain: 16 })] }),
      '6S': sp('Kind Hands', 'cross', A(13, 5, 21), ['poke', 0.6, 1.9, 4], 'Takes you by the shoulders. Pulls you in and steals meter.', { step: 6, box: [0.1, 1.45, 0.4, 1.55], dmg: 58, hs: 28, bs: 14, push: 0, pull: 6, drain: 34, steal: true }),
      '2S': sp('Sit With Me', 'counter', A(14, 3, 18), ['guard', 1.6, 6, 3], 'Hold S to sit still and swallow projectiles for meter. Let go to open a hole that pulls people in.', { hold: { at: 8, max: 46 }, absorb: [2, 14], max: 1, shots: [shot(14, 'void', 'void', 2.0, 0.9, { r: 0.4, life: 70, pullR: 2.6, pullV: 1.7, dmg: 17, hits: 3, every: 16, hs: 22, bs: 12, push: 0, drain: 8 })] }),
      jS: sp('Shorebreak', 'airkick', A(8, 4, 18), ['dive', 0.8, 3, 3], 'He used to surf. Slides on when he lands.', { air: true, untilLand: true, motion: [rush(5.6, 7, 60, -7)], box: [-0.2, 0.8, -0.1, 0.7], level: 'high', dmg: 64, hs: 24, bs: 15, push: 4, landSlide: 6 }),
      X: X('Would You Like to Stop?', 'castup', A(10, 40, 24), ['zone', 0, 4.8, 3], 'Something with no edges sits down beside you. Drains meter.', { shots: [shot(10, 'void', 'void', 0, 0.9, { target: true, delay: 8, r: 0.85, life: 56, pullR: 3.5, pullV: 2.6, dmg: 32, hits: 6, every: 7, hs: 26, bs: 14, push: 0, drain: 10, last: { launch: [3, 7] } })] }),
    },
    form: { ...formNormals(['Long Sleeve', 'Longer Sleeve', 'Rim', 'Setting Sun', 'Hem of the Dark', 'Moonrise', 'Streamers', 'Moonfall', 'Held Politely'], { '5L': { box: [0.2, 2.15, 1.18, 2.4] } }),
      S: sp('Orbiting Vow', 'castup', A(16, 3, 19), ['setup', 1.8, 9, 3], 'Two moons circle, then keep their promise.', { max: 2, shots: [0, 1].map((i) => shot(16, 'moon', 'orbit', 0, 1.6, { orbit: 44 + i * 26, ang: i * Math.PI, rad: 1.8, vx: 9, r: 0.34, life: 170, hp: 2, dmg: 54, hs: 24, bs: 15, push: 4, drain: 18 })) }),
      '6S': sp('Nothing to Fear', 'grab', A(16, 5, 32), ['grab', 0, 2.8, 3], 'Two long arms. Cannot be blocked. Takes your meter. Jump!', { motion: [rush(6, 8, 18)], grab: { reach: 0.75, dmg: 145, hold: 44, tech: false, launch: [4, 6.5], drain: 60, steal: true } }),
      '2S': sp('Open Door', 'counter', A(17, 3, 22), ['guard', 1.6, 8, 3], 'A larger absence. Hold S to swallow projectiles first.', { hold: { at: 9, max: 40 }, absorb: [2, 17], max: 1, shots: [shot(17, 'void', 'void', 2.8, 1.1, { r: 0.75, life: 90, pullR: 4, pullV: 2.2, dmg: 24, hits: 4, every: 16, hs: 24, bs: 13, push: 0, drain: 10 })] }),
      jS: sp('Partial Eclipse', 'airslam', A(9, 4, 22), ['dive', 0, 2.8, 2], 'The ring falls over you, edge first.', { air: true, untilLand: true, motion: [rush(3, 9, 60, -11)], box: [-1.0, 1.1, -0.3, 2], level: 'high', dmg: 88, hs: 26, bs: 17, push: 5, drain: 15 }),
      X: FX('Totality', A(14, 54, 34), ['zone', 0, 8, 3], 'For a moment there is only a pleasant dark.', { shots: [shot(14, 'void', 'void', 0, 1.2, { target: true, delay: 10, r: 1.6, life: 64, pullR: 7, pullV: 4.2, dmg: 50, hits: 7, every: 7, hs: 30, bs: 16, push: 0, drain: 12, last: { launch: [4, 8.5] } })] }),
    } }),
};

const DEFAULTS = { startup: 5, active: 3, recovery: 10, dmg: 0, hs: 16, bs: 11, push: 3, level: 'mid' };
const POWER = { light: 1, heavy: 2, special: 2, super: 3, grab: 2 };

function finish(set, id, form) {
  const stat = STATS[id], out = {};
  for (const key in set) {
    const m = { ...DEFAULTS, ...set[key] };
    m.id = (form ? 'f' : '') + key;
    m.slot = key;
    m.input = INPUT[key];
    m.rank = m.rank || RANK[m.kind];
    m.power = POWER[m.kind];
    m.air = !!m.air;
    // Reach is a feature of the body for normals; specials state their exact box.
    if (m.box && (m.kind === 'light' || m.kind === 'heavy') && !form) m.box = [m.box[0], +(m.box[1] * stat.reach).toFixed(3), m.box[2], m.box[3]];
    if (m.follow) m.follow = { ...DEFAULTS, id: m.id + '+', slot: key + '+', input: '', desc: '', rank: 6, power: 2, air: false, ...m.follow };
    m.range = moveRange(m);
    out[m.id] = m;
  }
  return out;
}
/** Farthest centre-to-centre distance (before adding the target's half width) at which the move can touch. */
function moveRange(m) {
  let r = m.box ? m.box[1] : 0;
  if (m.grab) r = Math.max(r, m.grab.reach + 0.35);
  if (m.step) r += m.step * 0.06;
  for (const q of m.motion || []) if (q.vx > 0) r += q.vx * Math.max(0, Math.min(q.until, m.startup + m.active) - q.at) / 60;
  for (const s of m.shots || []) r = Math.max(r, s.target ? 9 : s.len ? s.x + s.len : s.x + (s.blast || s.r) + (s.vx || 0) * Math.min(s.drift || s.life, s.life) / 60);
  return +r.toFixed(3);
}

const cache = {};
/** Every move of a fighter: { human: {id: move}, form: {id: move} }. Shared objects: treat as read-only. */
export function getMoves(id) {
  if (!cache[id]) { const k = KIT[id](byId[id].build.height); cache[id] = { human: finish(k.human, id, false), form: finish(k.form, id, true) }; }
  return cache[id];
}
export const ANIMS = ['jab', 'cross', 'kick', 'heavy', 'overhead', 'sweep', 'upper', 'lowpoke', 'airkick', 'airslam', 'cast', 'castup', 'charge', 'spin', 'slam', 'counter', 'teleport', 'grab', 'super'];
export const PROJECTILES = ['lamp', 'kite', 'gear', 'boulder', 'icicle', 'spark', 'fog', 'sunray', 'glass', 'moon', 'gust', 'satellite', 'mudwave', 'chain', 'ballLightning', 'heronmist', 'hourstone', 'stillwater', 'void', 'beam'];
export const IDS = CAST.map((c) => c.id);
