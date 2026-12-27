import * as THREE from 'three';
import { CAST, STAGES, byId } from './data/cast.js';
import { STORY, EPILOGUE } from './data/story.js';
import { createInput } from './core/input.js';
import { save, persist } from './core/save.js';
import { createFight } from './sim/fight.js';
import { createAI } from './sim/ai.js';
import { getMoves } from './sim/moves.js';
import { createHuman } from './actors/human.js';
import { createForm } from './actors/form.js';
import { createStage } from './world/stages.js';
import { createFx } from './world/fx.js';
import { createCamera } from './world/camera.js';
import { createUI } from './ui/ui.js';
import { createAudio } from './audio/audio.js';

const params = new URLSearchParams(location.search);
const STEP = 1 / 60;
const settings = save.settings;
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene();
const rig = createCamera(innerWidth / innerHeight);
const audio = createAudio();
const applyVolumes = () => { audio.setVolumes({ master: settings.master, music: settings.music, sfx: settings.sfx }); rig.setShake(settings.shake ? 1 : 0); };
applyVolumes();
const ui = createUI(document.getElementById('ui'), { onSound: (n, ...a) => audio.ui(n, ...a) });

let maxDpr = Math.min(devicePixelRatio || 1, 2), dpr = maxDpr;
function resize() {
  renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
  rig.camera.aspect = innerWidth / innerHeight; rig.camera.updateProjectionMatrix();
  rig.resize?.(innerWidth / innerHeight);
}
addEventListener('resize', resize); resize();

// ---------- stage ----------
let stage = null, stageId = null;
function setStage(id) {
  if (stageId === id) return;
  stage?.dispose(); stage = createStage(scene, id); stageId = id;
}

// ---------- actors ----------
const hex = (c) => new THREE.Color(c);
function makeFighter(pick) {
  const human = createHuman(pick.id, pick.skin), form = createForm(pick.id, pick.skin, pick.front);
  const pal = byId[pick.id].skins[pick.skin].form;
  form.root.visible = false; scene.add(human.root, form.root);
  return { pick, human, form, colors: { glow: hex(pal.glow), accent: hex(pal.accent) },
    get active() { return form.root.visible ? form : human; },
    dispose() { scene.remove(human.root, form.root); human.dispose(); form.dispose(); } };
}
function poseFighter(ft, f, dt, time) {
  const isForm = f.mode === 'form';
  ft.form.root.visible = isForm; ft.human.root.visible = !isForm;
  const a = ft.active;
  const jitter = f.hitstop > 0 && /hit|launch|block/i.test(f.state) ? Math.sin(time * 90) * 0.035 : 0;
  a.root.position.set(f.x + jitter, f.y, f.z || 0);
  a.update(f, dt, time);
  a.setFlash(Math.min(1, f.flash || 0));
}

// ---------- match runtime ----------
let match = null;
class Match {
  constructor(p1, p2, opt) {
    this.opt = opt; this.picks = [p1, p2];
    this.fighters = [makeFighter(p1), makeFighter(p2)];
    this.fx = createFx(scene); this.paused = false; this.acc = 0; this.slow = 0; this.over = null; this.formMusic = false;
    this.stats = [{ damage: 0, combo: 0, ascends: 0 }, { damage: 0, combo: 0, ascends: 0 }];
    this.done = new Promise((r) => { this.finish = r; });
    this.reset();
  }
  reset() {
    const { opt } = this, seed = (Math.random() * 1e9) | 0;
    this.fight = createFight({ p1: { id: this.picks[0].id, front: this.picks[0].front }, p2: { id: this.picks[1].id, front: this.picks[1].front },
      rounds: opt.rounds ?? settings.rounds, time: opt.training ? 0 : settings.time, seed, training: !!opt.training });
    this.ai = [opt.ai1 != null ? createAI({ level: opt.ai1, seed: seed + 1 }) : null, opt.ai2 != null ? createAI({ level: opt.ai2, seed: seed + 2 }) : null];
    this.over = null; this.acc = 0; this.slow = 0; this.fx.clear?.();
    ui.hud.show(this.picks[0], this.picks[1], { training: !!opt.training, rounds: opt.rounds ?? settings.rounds });
    rig.setMode('intro');
  }
  onEvents(events) {
    for (const e of events) {
      this.fx.handle(e, this.fight, this.fighters.map((f) => f.active));
      audio.event(e); ui.hud.event(e);
      // The camera reads these events itself in rig.update(); here only bookkeeping.
      if (e.type === 'hit') this.stats[e.by].combo = Math.max(this.stats[e.by].combo, this.fight.state.fighters[e.by].combo || 0);
      else if (e.type === 'ko') this.slow = 1.5;
      else if (e.type === 'ascend') this.stats[e.by].ascends++;
      else if (e.type === 'round') rig.setMode('intro', { n: e.n });
      else if (e.type === 'fight') rig.setMode('fight');
      else if (e.type === 'matchEnd') this.over = 2.2;
    }
  }
  update(dt, time) {
    const all = [];
    if (!this.paused) {
      if (this.slow > 0) this.slow -= dt;
      this.acc = Math.min(this.acc + dt * (this.slow > 0 ? 0.3 : 1), 0.1);
      while (this.acc >= STEP) {
        this.acc -= STEP;
        let [a, b] = input.masks(); a |= ui.touch.bitmask();
        if (this.ai[0]) a = this.ai[0].think(this.fight, 0);
        if (this.ai[1]) b = this.ai[1].think(this.fight, 1); else if (this.opt.training) b = 0;
        this.fight.step(a, b);
        const ev = this.fight.events.slice(); if (ev.length) { all.push(...ev); this.onEvents(ev); }
      }
      const s = this.fight.state;
      const anyForm = s.fighters.some((f) => f.mode === 'form') && s.phase === 'fight';
      if (anyForm !== this.formMusic) { this.formMusic = anyForm; audio.music(anyForm ? 'ascend' : this.opt.stage); }
      audio.intensity(1 - Math.min(...s.fighters.map((f) => f.hp / f.maxHp)));
      if (this.over != null && (this.over -= dt) <= 0) { this.over = null; input.setFighting(false); this.finish(s.matchWinner); }
    }
    const s = this.fight.state, adt = this.paused ? 0 : dt * (this.slow > 0 ? 0.3 : 1);
    s.fighters.forEach((f, i) => poseFighter(this.fighters[i], f, adt, time));
    this.fx.update(adt, time, s, this.fighters.map((f) => f.colors));
    ui.hud.update(s);
    rig.update(dt, s, all, time);
  }
  dispose() { this.fighters.forEach((f) => f.dispose()); this.fx.dispose(); ui.hud.hide(); }
}

// ---------- idle scenes (menus, select, dialogue) ----------
const idle = { slots: [null, null], cam: null };
const cache = new Map();
const titleShot = () => rig.setMode('select', { focus: { x: 0, h: 2.2 } });
const idleState = (facing, state = 'idle') => ({ state, t: 0, move: null, phase: 0, facing, x: 0, y: 0, vx: 0, vy: 0, mode: 'human', hitstop: 0, flash: 0, formTime: 1, front: 'surge', crouching: false });
function clearIdle() {
  for (const s of cache.values()) s.dispose();
  cache.clear(); idle.slots = [null, null];
}
function showIdle(i, pick, x, facing, mode = 'human') {
  if (!pick) { if (idle.slots[i]) hide(idle.slots[i].ft); idle.slots[i] = null; return; }
  const key = `${i}:${pick.id}:${pick.skin}:${pick.front}`;
  const old = idle.slots[i];
  if (old && old.key !== key) hide(old.ft);
  let ft = cache.get(key);
  if (!ft) { ft = makeFighter(pick); cache.set(key, ft); } else { cache.delete(key); cache.set(key, ft); }
  if (cache.size > 8) for (const [k, v] of cache) if (cache.size > 8 && !idle.slots.some((s) => s?.key === k) && k !== key) { v.dispose(); cache.delete(k); }
  const st = idleState(facing); st.x = x; st.mode = mode; st.front = pick.front;
  idle.slots[i] = { key, ft, st };
}
const hide = (ft) => { ft.human.root.visible = ft.form.root.visible = false; };

// ---------- main loop ----------
let last = performance.now(), slowFrames = 0;
// Slide the picture so the fighter sits in the part of the screen the menu panels leave free.
const off = { x: 0, y: 0 };
function applyViewOffset(dt) {
  const t = ui.viewOffset || off, k = 1 - Math.exp(-dt * 9), c = rig.camera, w = innerWidth, h = innerHeight;
  off.x += ((t.x || 0) - off.x) * k; off.y += ((t.y || 0) - off.y) * k;
  if (Math.abs(off.x) + Math.abs(off.y) > 0.002) c.setViewOffset(w, h, -off.x * w, -off.y * h, w, h);
  else if (c.view?.enabled) c.clearViewOffset();
}
const input = createInput({
  onMenu: (b, p) => ui.input(b, p), onPause: () => pause(), onAny: () => audio.unlock(),
});
addEventListener('pointerdown', () => audio.unlock());
ui.touch.onPause = () => pause();
ui.touch.setMode?.(settings.touch);
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); last = performance.now(); });
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000; last = now; const dt = Math.min(raw, 0.1), time = now / 1000;
  input.poll(now);
  if (match) match.update(dt, time);
  else {
    for (const s of idle.slots) if (s) { s.st.t++; poseFighter(s.ft, s.st, dt, time); }
    rig.update(dt, null, [], time);
  }
  applyViewOffset(dt);
  stage?.update(dt, time, rig.camera);
  renderer.render(scene, rig.camera);
  // Adaptive resolution: step down when consistently slow, never oscillate up during a match.
  if (raw > 1 / 42) slowFrames++; else slowFrames = Math.max(0, slowFrames - 0.5);
  if (slowFrames > 50 && dpr > 0.75) { dpr = Math.max(0.75, dpr * 0.82); slowFrames = 0; resize(); }
}

function changeSettings(next) { Object.assign(settings, next); applyVolumes(); persist(); }

// ---------- pause ----------
let pausing = false;
async function pause() {
  if (!match || match.paused || pausing || match.over != null) return;
  pausing = true; match.paused = true; input.setFighting(false);
  const m = match, picks = m.picks;
  const r = await ui.pause({ moves: picks.map((p) => ({ id: p.id, ...getMoves(p.id) })), settings: { ...settings }, onChange: changeSettings });
  pausing = false; input.clear();
  if (r === 'quit') { m.finish('quit'); return; }
  if (r === 'restart') { m.stats = [{ damage: 0, combo: 0, ascends: 0 }, { damage: 0, combo: 0, ascends: 0 }]; m.reset(); }
  m.paused = false; input.setFighting(true);
}

// ---------- flow helpers ----------
const rand = (a) => a[(Math.random() * a.length) | 0];
const tick = () => new Promise((r) => setTimeout(r, 30));
// Runs one match and leaves it on screen (frozen in its win pose) until endMatch().
async function runMatch(p1, p2, opt) {
  await ui.fade(1);
  clearIdle(); match?.dispose(); match = null; setStage(opt.stage);
  const splash = opt.splash === false ? null : ui.versus(p1, p2, STAGES.find((s) => s.id === opt.stage).name);
  await tick();
  match = new Match(p1, p2, opt); match.paused = true;
  renderer.compile(scene, rig.camera);
  // Show both rigs once behind the splash so their shaders and buffers are warm.
  match.fighters.forEach((f) => { f.form.root.visible = f.human.root.visible = true; }); renderer.render(scene, rig.camera);
  audio.music(opt.stage);
  await splash; await ui.fade(0);
  input.setTwoPlayers(!!opt.twoPlayers); input.clear(); input.setFighting(true); match.paused = false;
  const w = await match.done;
  input.setFighting(false); input.setTwoPlayers(false);
  const s = match.fight.state;
  match.stats[0].damage = Math.round(s.fighters[1].maxHp - s.fighters[1].hp); match.stats[1].damage = Math.round(s.fighters[0].maxHp - s.fighters[0].hp);
  return w;
}
function endMatch() { match?.dispose(); match = null; }
const alt = (pick, other) => (pick.id === other.id && pick.skin === other.skin ? { ...pick, skin: (pick.skin + 1) % 4 } : pick);
const randomPick = (id) => ({ id: id || rand(CAST).id, skin: 0, front: rand(['surge', 'eye']) });

async function selectFighters(mode, players, cpu = false) {
  endMatch(); setStage('harbor'); audio.music('select'); input.setTwoPlayers(players === 2 && !cpu);
  const wide = () => innerWidth / innerHeight > 1;
  // Storm forms are nearly twice as tall and wide, so pull back and spread out while one is on show.
  const frameSelect = () => {
    const big = idle.slots.some((s) => s?.st.mode === 'form'), two = players === 2, gap = (big ? 1.5 : 0.72) * (wide() ? 1 : 0.8);
    if (two) idle.slots.forEach((s, i) => { if (s) s.st.x = i ? gap : -gap; });
    rig.setMode('select', { focus: { x: 0, h: big ? 3.7 : 1.9, w: two ? gap + (big ? 1 : 0.4) : undefined } });
  };
  frameSelect();
  const pend = [null, null];
  const picks = await ui.select({ mode, players, cpu, onPreview: (i, p) => {
    clearTimeout(pend[i]);
    pend[i] = setTimeout(() => { showIdle(i, p, 0, i ? -1 : 1, p?.mode || 'human'); frameSelect(); }, 90);
  } });
  pend.forEach(clearTimeout); input.setTwoPlayers(false);
  return picks;
}

// ---------- modes ----------
async function versus() {
  const who = await ui.choose({ title: 'Versus', text: 'Who is on the other side of the front?', options: [{ id: 'cpu', label: 'The computer' }, { id: 'human', label: 'Two players, one keyboard or pads' }] });
  if (!who) return;
  const cpu = who === 'cpu';
  for (;;) {
    let picks = await selectFighters('versus', 2, cpu); if (!picks) return;
    const st = await ui.stageSelect(); if (!st) continue;
    picks = [picks[0], alt(picks[1], picks[0])];
    for (;;) {
      const w = await runMatch(picks[0], picks[1], { stage: st, twoPlayers: !cpu, ai2: cpu ? settings.difficulty : null });
      if (w === 'quit') return endMatch();
      const r = await ui.result({ mode: 'versus', winner: w, stats: match.stats, picks });
      if (r === 'menu') return endMatch();
      if (r !== 'rematch') break;
    }
  }
}
async function training() {
  const picks = await selectFighters('training', 1); if (!picks) return;
  const foe = alt({ ...randomPick(byId[picks[0].id].rival) }, picks[0]);
  await runMatch(picks[0], foe, { stage: 'dredge', training: true, splash: false }); endMatch();
}
async function arcade() {
  const picks = await selectFighters('arcade', 1); if (!picks) return;
  const me = picks[0], c = byId[me.id];
  const pool = CAST.filter((x) => x.id !== me.id && x.id !== c.rival && x.id !== 'voss').map((x) => x.id).sort(() => Math.random() - 0.5).slice(0, 5);
  const ladder = [...pool, c.rival, 'voss'].filter((id, i, a) => a.indexOf(id) === i);
  if (me.id === 'voss') ladder.push('wick'); else if (c.rival === 'voss') ladder.splice(5, 0, rand(CAST.filter((x) => x.id !== me.id && !ladder.includes(x.id))).id);
  for (let i = 0; i < ladder.length; i++) {
    const id = ladder[i], final = i === ladder.length - 1;
    const foe = alt({ ...randomPick(id), skin: (Math.random() * 4) | 0 }, me);
    const level = Math.max(0, Math.min(7, Math.round(settings.difficulty - 2 + (i / (ladder.length - 1)) * 3)));
    const w = await runMatch(me, foe, { stage: final ? 'standingsea' : byId[id].stage, ai2: level });
    if (w === 'quit') return endMatch();
    const r = await ui.result({ mode: 'arcade', winner: w, stats: match.stats, picks: [me, foe], progress: [i + 1, ladder.length] });
    if (r === 'menu') return endMatch();
    if (r === 'select') return arcade();
    if (w !== 0) i--; // rematch / continue after a loss
  }
  await ui.fade(1); endMatch(); setStage(c.stage); showIdle(0, me, 0, 1); rig.setMode('select', { focus: { x: 0, h: 1.8 } }); audio.music('ending'); await ui.fade(0);
  if (!save.cleared.includes(me.id)) { save.cleared.push(me.id); persist(); }
  await ui.ending({ id: me.id, skin: me.skin, text: c.ending }); await ui.credits();
}
async function story() {
  let n = Math.min(save.story, STORY.length);
  if (n >= STORY.length) n = 0;
  for (; n < STORY.length; n++) {
    const ch = STORY[n], me = { id: ch.player, skin: 0, front: ch.front }, foe = { id: ch.foe, skin: 0, front: ch.foeFront };
    await ui.fade(1); endMatch(); clearIdle(); setStage(ch.stage); audio.music('story');
    showIdle(0, me, -1.3, 1); showIdle(1, foe, 1.3, -1); rig.setMode('select', { focus: { x: 0, h: 2.0, w: 1.9 } }); await ui.fade(0);
    await ui.chapter({ n: n + 1, total: STORY.length, title: ch.title, text: ch.text });
    const lines = (l) => l.map(([who, side, text]) => ({ who, side, text, skin: 0 }));
    await ui.dialogue(lines(ch.before), { title: ch.title });
    for (;;) {
      const w = await runMatch(me, foe, { stage: ch.stage, ai2: Math.max(0, Math.min(7, ch.level + settings.difficulty - 3)) });
      if (w === 'quit') return endMatch();
      if (w === 0) break;
      const r = await ui.result({ mode: 'story', winner: w, stats: match.stats, picks: [me, foe] });
      if (r === 'menu' || r === 'select') return endMatch();
    }
    ui.hud.hide(); audio.music('story');
    await ui.dialogue(lines(ch.after), { title: ch.title });
    save.story = n + 1; persist();
  }
  await ui.fade(1); endMatch(); clearIdle(); setStage('lighthouse'); showIdle(0, { id: 'wick', skin: 0, front: 'eye' }, 0, 1); audio.music('ending'); await ui.fade(0);
  await ui.ending({ ...EPILOGUE, skin: 0 }); await ui.credits();
  save.story = 0; persist();
}
async function options() {
  await ui.options({ ...settings }, changeSettings);
}

// ---------- portraits: shipped as files, re-rendered from the real models by tools/portraits.cjs ----------
function loadPortraits() {
  const url = (id, n) => `assets/portraits/${id}-${n}.webp`, map = {};
  for (const c of CAST) { map[c.id] = [0, 1, 2, 3].map((n) => url(c.id, n)); map[c.id].form = [0, 1, 2, 3].map((n) => url(c.id, `form${n}`)); }
  ui.setPortraits(map);
}
async function renderPortraits() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(320, 320, false); r.toneMapping = THREE.NoToneMapping;
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x8890b0, 1.7));
  const key = new THREE.DirectionalLight(0xfff2dd, 2.4); key.position.set(2, 3, 4); sc.add(key);
  const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 50), map = {};
  const shoot = (a, h, dist, st) => {
    sc.add(a.root); for (let i = 0; i < 12; i++) a.update(st, 1 / 30, 1 + i / 30);
    a.root.updateMatrixWorld(true); const head = a.anchor('head');
    cam.position.set(head.x + dist * 0.12, head.y + h, head.z + dist); cam.lookAt(head.x, head.y - h, head.z); r.render(sc, cam);
    const url = r.domElement.toDataURL('image/webp', 0.86); sc.remove(a.root); a.dispose(); return url;
  };
  for (let skin = 0; skin < 4; skin++) {
    for (const c of CAST) {
      try {
        (map[c.id] ||= {})[skin] = shoot(createHuman(c.id, skin), 0.07, 2.1, idleState(1));
        map[c.id][`form${skin}`] = shoot(createForm(c.id, skin, 'eye'), 0.35, 6.2, { ...idleState(1), mode: 'form' });
      } catch (e) { console.error('portrait', c.id, skin, e); }
    }
  }
  r.dispose(); r.forceContextLoss(); return map;
}

async function main() {
  setStage('standingsea'); showIdle(0, { id: 'wick', skin: 0, front: 'surge' }, 0, 1);
  titleShot();
  requestAnimationFrame(frame);
  loadPortraits();
  audio.music('title');
  if (params.has('demo')) { // ?demo=wick,voss&stage=harbor : CPU against CPU, for testing and attract footage
    const [a, b] = params.get('demo').split(','); const lv = Number(params.get('level') || 5);
    for (;;) { await runMatch({ ...randomPick(a), skin: Number(params.get('skin') || 0) }, alt(randomPick(b), { id: a, skin: 0 }), { stage: params.get('stage') || rand(STAGES).id, ai1: lv, ai2: lv, splash: false }); }
  }
  await ui.title();
  for (;;) {
    if (stageId !== 'standingsea' || !idle.slots[0]) { await ui.fade(1); clearIdle(); setStage('standingsea'); showIdle(0, { ...randomPick(), front: 'surge' }, 0, 1); await ui.fade(0); }
    showIdle(1, null); titleShot(); audio.music('title');
    const mode = await ui.menu({ story: save.story, total: STORY.length });
    try { await ({ story, arcade, versus, training, options, howto: () => ui.howto() })[mode]?.(); }
    catch (e) { console.error(e); endMatch(); }
    input.setFighting(false); input.setTwoPlayers(false);
  }
}
window.__game = { renderPortraits, get match() { return match; }, renderer, scene, rig, ui, save };
main();
