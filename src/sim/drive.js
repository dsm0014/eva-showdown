// Headless helpers for tests and tools.
import { createFight } from './fight.js';
import { createAI } from './ai.js';
export { mirror } from './input.js';

/** Run a whole match between two brains ({think(fight, idx)}) or functions (fight, idx) => bitmask. */
export function runMatch(cfg, brain1, brain2, { maxFrames = 60 * 60 * 12, onStep } = {}) {
  const fight = createFight(cfg);
  const ask = (b, i) => (typeof b === 'function' ? b(fight, i) : b.think(fight, i));
  let n = 0;
  while (fight.state.phase !== 'matchEnd' && n++ < maxFrames) { const i1 = ask(brain1, 0), i2 = ask(brain2, 1); fight.step(i1, i2); if (onStep) onStep(fight); }
  return fight;
}
export function aiMatch(p1, p2, { level = [5, 5], seed = 1, ...rest } = {}) {
  const lv = Array.isArray(level) ? level : [level, level];
  return runMatch({ p1, p2, seed }, createAI({ level: lv[0], seed: seed * 2 + 1 }), createAI({ level: lv[1], seed: seed * 2 + 2 }), rest);
}
/** Step until the round is live. */
export function toFight(fight) { while (fight.state.phase !== 'fight') fight.step(0, 0); return fight; }
