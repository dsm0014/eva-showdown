// createAudio(): the game-facing facade. Every method is safe before unlock() and when WebAudio does not exist.
import { Engine } from './engine.js';
import { Sfx } from './sfx.js';
import { prewarm } from './bank.js';

const TICK = 25, AHEAD = 0.16;
const clamp = (v) => Math.min(1, Math.max(0, v));

export function createAudio() {
  const G = globalThis, AC = G.AudioContext || G.webkitAudioContext, doc = G.document;
  const vol = { master: 1, music: 1, sfx: 1 };
  let ctx = null, eng = null, fx = null, track = null, level = 0.5, timer = 0, last = 0, ahead = AHEAD;
  if (AC && doc) prewarm();

  const hidden = () => !!(doc && doc.hidden);
  const quiet = (p) => p?.catch?.(() => {});
  const live = () => !!fx && ctx.state === 'running';
  const guard = (fn) => { try { fn(); } catch (e) { console.warn('[audio]', e); } }; // sound must never take the game down
  const tick = () => {
    const now = performance.now(), gap = (now - last) / 1000; last = now;
    ahead = Math.max(AHEAD, Math.min(1.5, gap * 1.8), ahead * 0.98); // look further ahead while the main thread is janky
    if (ctx.state === 'running') guard(() => eng.tick(ahead));
  };
  const run = (on) => {
    if (!ctx) return;
    if (on) { if (ctx.state !== 'running') quiet(ctx.resume()); last = performance.now(); if (!timer) timer = setInterval(tick, TICK); }
    else { clearInterval(timer); timer = 0; if (ctx.state === 'running') quiet(ctx.suspend()); }
  };
  const apply = () => {
    if (!eng) return; const t = ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, 0.02);
    set(eng.master, vol.master ** 1.5); set(eng.musicVol, vol.music ** 1.5); set(eng.sfxVol, vol.sfx ** 1.5); // roughly even steps in loudness
  };
  if (doc && AC) { doc.addEventListener('visibilitychange', () => run(!hidden())); G.addEventListener?.('pageshow', () => run(!hidden())); }

  return {
    /** Call from any user gesture; repeat calls are cheap and revive an interrupted context. */
    unlock() {
      if (!AC) return;
      if (!ctx) {
        try { ctx = new AC({ latencyHint: 'interactive' }); eng = new Engine(ctx, { intensity: level }); fx = new Sfx(eng); }
        catch (e) { console.warn('[audio] unavailable', e); ctx = eng = fx = null; return; }
        apply(); guard(() => eng.music(track));
      }
      if (!hidden()) run(true);
    },
    /** Each 0..1; omitted keys keep their value. */
    setVolumes(v) { for (const k in vol) if (v && Number.isFinite(v[k])) vol[k] = clamp(v[k]); apply(); },
    /** Idempotent, so it may be called every frame. 'ascend' over a stage remembers the stage's bar; going back resumes there. */
    music(name) { name = name || null; if (name === track) return; track = name; if (eng) guard(() => eng.music(track)); },
    event(e) { if (e && live()) guard(() => fx.event(e)); },
    ui(name, pitch) { if (live()) guard(() => fx.ui(name, pitch)); },
    /** 0 strips to the core parts, 0.5 is the normal mix, 1 adds the top layer. */
    intensity(v) { if (!Number.isFinite(v)) return; v = clamp(v); if (Math.abs(v - level) < 0.01) return; level = v; if (eng) eng.intensity(v); },
    get volumes() { return { ...vol }; },
    get state() { return ctx ? ctx.state : AC ? 'locked' : 'unavailable'; },
    get debug() { return { eng, fx }; },
  };
}
