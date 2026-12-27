import test from 'node:test';
import assert from 'node:assert/strict';
import { IDS } from '../src/sim/moves.js';
import { aiMatch } from '../src/sim/drive.js';

const sane = (fight) => { for (const f of fight.state.fighters) if (!Number.isFinite(f.x + f.y + f.vx + f.vy + f.hp + f.meter + f.phase + f.formTime)) throw new Error('NaN on ' + f.id + ' ' + f.state); };

test('all 100 pairings finish cleanly; fighters are balanced at equal level', () => {
  const win = {}, n = {}, SEEDS = 4; IDS.forEach((i) => (win[i] = n[i] = 0)); let rounds = 0, frames = 0, ascends = 0;
  for (const a of IDS) for (const b of IDS) for (let s = 0; s < SEEDS; s++) {
    const f = aiMatch({ id: a, front: s & 1 ? 'eye' : 'surge' }, { id: b, front: s & 2 ? 'eye' : 'surge' }, { level: 5, seed: 11 + s * 53, onStep(x) { sane(x); if (x.state.phase === 'fight') frames++; for (const e of x.events) { if (e.type === 'round') rounds++; if (e.type === 'ascend') ascends++; } } });
    assert.equal(f.state.phase, 'matchEnd', a + ' v ' + b);
    if (a === b) continue;
    n[a]++; n[b]++; const w = f.state.matchWinner; if (w === 'draw') { win[a] += 0.5; win[b] += 0.5; } else win[w ? b : a]++;
  }
  const table = IDS.map((i) => `${i} ${Math.round((100 * win[i]) / n[i])}%`).join('  ');
  console.log(table, '| round', (frames / 60 / rounds).toFixed(0) + ' s, ascends per round', (ascends / rounds).toFixed(1));
  for (const i of IDS) assert.ok(win[i] / n[i] >= 0.3 && win[i] / n[i] <= 0.7, table);
  assert.ok(frames / 60 / rounds > 30 && frames / 60 / rounds < 65);
  assert.ok(ascends / rounds > 0.5);
});

test('level matters: 7 beats 0, 5 beats 2', () => {
  const rate = (hi, lo) => { let w = 0, n = 0; IDS.forEach((a, i) => { for (let s = 0; s < 4; s++) { const b = IDS[(i + 1 + s * 2) % 10], flip = s & 1, f = aiMatch({ id: flip ? b : a, front: 'surge' }, { id: flip ? a : b, front: 'eye' }, { level: flip ? [lo, hi] : [hi, lo], seed: 3 + s * 17 + i }); n++; if (f.state.matchWinner === (flip ? 1 : 0)) w++; } }); return w / n; };
  assert.ok(rate(7, 0) > 0.93); assert.ok(rate(5, 2) > 0.7);
});

test('the AI is deterministic', () => {
  const run = () => { const f = aiMatch({ id: 'osei', front: 'eye' }, { id: 'static', front: 'surge' }, { level: 6, seed: 77 }); return [f.state.frame, f.state.matchWinner, ...f.state.fighters.map((x) => x.hp)].join(); };
  assert.equal(run(), run());
});
