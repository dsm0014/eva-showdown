// UI entry point. Every screen is a promise; the top of the stack receives ui.input(). See docs/ARCHITECTURE.md.
import { CAST, STAGES, FRONTS, byId } from '../data/cast.js';
import { h, add, svg, clamp, reduced, wait, css, portrait, dropPortraits, setPortraitMap, notation, Nav, arrow } from './dom.js';
import { createChart, front, frontRule, FRONT_ICON, STORM, logo, stageArt, padArt } from './art.js';
import { createSelect } from './select.js';
import { createHud } from './hud.js';
import { createTouch } from './touch.js';

export function createUI(root, { onSound = () => {} } = {}) {
  const sound = (n) => { try { onSound(n); } catch { /* audio must never break a menu */ } };
  root.classList.add('bz');
  // Portraits re-render at any time, so layers are fixed: hud < touch < screens < wipe.
  const hudLayer = h('div.lay.lay-hud'), touchLayer = h('div.lay.lay-touch'), scrLayer = h('div.lay.lay-scr'), wipe = h('div.wipe', { 'aria-hidden': 'true' }, h('i'), h('b')), live = h('div.sr', { 'aria-live': 'polite' });
  root.append(hudLayer, touchLayer, scrLayer, wipe, live);
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('dragstart', (e) => e.preventDefault());

  const stack = [];
  const touch = createTouch(touchLayer);
  const hud = createHud(hudLayer, { onVisible: (v) => touch.setFight(v), sound });
  hud.onReady((a, b) => touch.ready(a, b));
  const sync = () => { touch.setBlocked(stack.length > 0); hudLayer.classList.toggle('behind', stack.length > 0); };

  // ---------- screen plumbing ----------
  function open(cls, label, setup) {
    return new Promise((resolve) => {
      const el = h(`section.scr.${cls}`, { role: 'dialog', 'aria-label': label }), clean = [];
      const s = { el, add: (...kids) => add(el, kids), born: performance.now(), done: false, nav: null, input: null, view: { x: 0, y: 0 },
        onClose(f) { clean.push(f); },
        chart(o) { const c = createChart(el, o); clean.push(() => c.stop()); return c; },
        useNav(opts = {}) { s.nav = new Nav(el, sound); Object.assign(s.nav, opts); return s.nav; },
        close(v, snd) {
          if (s.done) return; s.done = true; if (snd) sound(snd);
          stack.splice(stack.indexOf(s), 1); sync(); clean.forEach((f) => f());
          el.classList.add('out'); el.inert = true;
          setTimeout(() => { dropPortraits(el); el.remove(); }, reduced() ? 0 : 260);
          resolve(v);
        } };
      scrLayer.append(el); stack.push(s); sync(); setup(s);
      if (s.nav && !s.nav.cur) s.nav.focus(el.querySelector('[data-default]') || s.nav.items()[0]);
    });
  }
  function input(btn, player = 0) {
    const s = stack[stack.length - 1]; if (!s || (wipeOn && !s.el.classList.contains('vs'))) return;
    if (btn === 'ok' && performance.now() - s.born < 140) return; // same press must not fall through two screens
    if (s.input?.(btn, player)) return;
    if (!s.nav) return;
    if (btn === 'ok') s.nav.cur?.click(); else if (btn === 'back') s.back?.(); else if (btn !== 'alt') { if (!s.nav.cur?._adjust?.(btn)) s.nav.move(btn); }
  }
  const btn = (text, fn, o = {}) => h(`button.btn${o.cls ? '.' + o.cls : ''}`, { type: 'button', 'data-nav': true, 'data-default': o.def, 'aria-label': o.label, onclick: fn }, o.icon && svg(o.icon, 'bi'), h('span', null, text));
  const backBtn = (s) => h('button.btn.back', { type: 'button', 'data-nav': true, onclick: () => s.back() }, svg(arrow(180), 'bi'), h('span', null, 'Back'));
  const head = (title, sub) => h('header.head', null, h('h1.mis', null, title), sub && h('p', null, sub), svg(frontRule(10), 'hr'));
  const tall = (W, H) => W / H < 0.85;
  const sideRegion = (at, slant = 0.1) => (W, H) => (tall(W, H) ? { side: 'bottom', at: 0.4, slant: 0.06 } : { side: 'left', at, slant });

  // ---------- title and menu ----------
  const title = () => open('title', 'Barometer Zero', (s) => {
    s.view = { x: 0.2, y: -0.2 };
    s.chart({ region: sideRegion(0.56, 0.16), seed: 3, cells: [[0.52, 0.1, 1, 0.24], [0.44, 0.84, -1.2, 0.22], [0.8, 0.25, -0.9, 0.2], [0.05, 0.9, 0.5, 0.2], [0.9, 0.9, 0.8, 0.22]] });
    const go = () => s.close(true, 'start');
    s.add(h('div.t-lock', null, svg(logo(), 't-logo'), h('p.t-tag', null, 'Wear the storm.')),
      h('button.t-go', { type: 'button', onclick: go }, h('span', null, matchMedia('(pointer: coarse)').matches ? 'Tap to begin' : 'Press any key')));
    s.el.addEventListener('click', go); s.input = () => { go(); return true; };
    const key = (e) => { if (!e.repeat && !/^(Tab|Shift|Control|Alt|Meta|F\d+)/.test(e.key)) go(); };
    addEventListener('keydown', key); s.onClose(() => removeEventListener('keydown', key));
  });

  const BULLETIN = ['Low Harbor: dry, smelling of eel', 'Cape Sorrow: lamp lit, nobody asked why', 'The Cut: mud, then more mud', 'Trench Road: chains on, keep left', 'Radio Free Floor: probably rain, probably not', 'Studio Nine: noon', 'The Standing Sea: still standing'];
  const menu = (info = {}) => open('menu', 'Main menu', (s) => {
    s.view = { x: 0.2, y: -0.2 };
    s.chart({ region: sideRegion(0.44), quiet: true, seed: 5, cells: [[0.42, 0.1, -0.9, 0.2], [0.32, 0.86, 1, 0.24], [0.8, 0.3, -1, 0.22], [0.75, 0.95, 0.8, 0.2]] });
    const prog = info.total && info.story > 0 && info.story < info.total ? `Continue from chapter ${info.story + 1} of ${info.total}` : 'The last forecast, and the people who will not have it';
    const items = [['story', 'Story', prog], ['arcade', 'Arcade', 'Climb the ladder, one storm at a time'], ['versus', 'Versus', 'Two players, one shoreline'], ['training', 'Training', 'Fair weather. Nobody keeps score'], ['howto', 'How to play', 'Keys, pads, and how to wear a storm'], ['options', 'Options', 'Volume, difficulty, rounds, touch']];
    s.add(h('div.m-logo', null, svg(logo())),
      h('nav.m-list', null, items.map(([id, t, d], i) => h('button.m-item', { type: 'button', 'data-nav': true, style: { '--i': i }, onclick: () => s.close(id, 'ok') }, h('b', null, t), h('small', null, d)))),
      h('div.ticker', { 'aria-hidden': 'true' }, h('div', null, [0, 1].map(() => h('span', null, BULLETIN.map((b) => h('i', null, b)))))));
    s.useNav();
  });

  // ---------- stage select ----------
  const stageSelect = ({ onPreview } = {}) => open('stages', 'Choose a stage', (s) => {
    s.chart({ region: { side: 'full' }, seed: 8, cells: [[0.9, 0.12, 1, 0.2], [0.06, 0.55, -1.1, 0.2], [0.6, 0.95, 0.6, 0.2]] });
    const big = h('div.sg-pic'), name = h('h2.mis'), sub = h('p');
    const list = [...STAGES, { id: 'random', name: 'ANYWHERE', sub: 'Wherever the wind puts you' }];
    const pick = (x) => s.close(x.id === 'random' ? STAGES[(Math.random() * STAGES.length) | 0].id : x.id, 'ok');
    s.back = () => s.close(null, 'back');
    s.add(h('div.sg-big', null, big, h('div.sg-cap', null, name, sub)), backBtn(s),
      h('div.sg-row', null, list.map((x, i) => h('button.sg-card', { type: 'button', 'data-nav': true, 'data-default': i === 0, 'aria-label': `${x.name}. ${x.sub}`, onclick: () => { if (s.key === false) { s.key = true; return s.nav.focus(el[i], true); } pick(x); } }, svg(stageArt(x.id)), h('span', null, x.name)))));
    const el = [...s.el.querySelectorAll('.sg-card')]; let shown = null;
    // Touch: first tap previews, second tap picks. Focus may land before click, so note what was showing at pointerdown.
    el.forEach((c, i) => c.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') s.key = shown === list[i]; }));
    s.input = () => { s.key = true; return false; };
    s.useNav({ wrapX: true, onFocus: (c) => { const x = list[el.indexOf(c)]; if (!x || x === shown) return; shown = x; big.replaceChildren(svg(stageArt(x.id))); name.textContent = x.name; sub.textContent = x.sub; onPreview?.(x.id); } });
  });

  // ---------- versus splash ----------
  let lastPicks = [];
  const versus = (p1, p2, stageName) => { lastPicks = [p1, p2]; return open('vs', 'Versus', (s) => {
    const side = (p, i) => { const c = byId[p.id], k = c.skins[p.skin || 0] || c.skins[0]; return h(`div.vs-s.vs-${i}`, { style: { '--c': css(k.form.body), '--g': css(k.form.glow), '--a': css(k.form.accent) } }, svg(STORM, 'vs-storm'), portrait(p.id, p.skin, 'vs-port'),
      h('div.vs-t', null, h('h2', null, c.short), h('p', null, svg(FRONT_ICON[p.front] || FRONT_ICON.surge, 'fi'), h('span', null, c.form.name)), h('q', null, c.quotes.intro))); };
    s.add(side(p1, 0), side(p2, 1), h('canvas.vs-line', { 'aria-hidden': 'true' }), h('div.vs-cap', null, h('b', null, 'Live from'), h('span', null, stageName || '')));
    const cv = s.el.querySelector('.vs-line'), draw = () => {
      const W = root.clientWidth, H = root.clientHeight, d = Math.min(devicePixelRatio || 1, 1.5), g = cv.getContext('2d'); cv.width = W * d; cv.height = H * d; g.scale(d, d);
      const p = [], t = tall(W, H); for (let i = 0; i <= 50; i++) { const u = (i - 1) / 48; p.push(t ? [u * W, H * (0.54 - 0.08 * u)] : [W * (0.56 - 0.12 * u), u * H]); }
      front(g, p, clamp(Math.min(W, H) / 640, 0.6, 1.9), 1); };
    draw(); const ro = new ResizeObserver(draw); ro.observe(s.el); s.onClose(() => ro.disconnect());
    const t = setTimeout(() => s.close(), 2500); s.onClose(() => clearTimeout(t));
    s.el.addEventListener('click', () => s.close()); s.input = (b) => { if (b === 'ok' || b === 'back') s.close(); return true; };
  }); };

  // ---------- story ----------
  const chapter = ({ n, title: t, text, total }) => open('chap', `Chapter ${n}`, (s) => {
    s.chart({ region: (W, H) => (tall(W, H) ? { side: 'bottom', at: 0.34, slant: 0.05 } : { side: 'bottom', at: 0.44, slant: -0.08 }), seed: n * 3 + 1, cells: [[0.88, 0.62, -1.2, 0.2], [0.62, 0.95, 0.8, 0.2], [0.5, 0.2, 0.7, 0.2]] });
    const go = () => s.close(true, 'ok');
    s.add(h('article.ch-card', null, h('p.ch-n', null, `Chapter ${n}`, total && h('small', null, ` of ${total}`)), h('h1.mis', null, t), h('p.ch-x', null, text), btn('Begin', go, { cls: 'pri' })));
    s.useNav(); s.back = go;
  });

  const dialogue = (lines, { title: t } = {}) => open('dlg', t || 'Dialogue', (s) => {
    if (!lines?.length) return s.close('done');
    let i = -1, timer = 0, full = '', n = 0;
    const stand = [h('div.dl-p.dl-l'), h('div.dl-p.dl-r')], who = h('b.dl-who'), role = h('span.dl-role'), txt = h('p.dl-txt'), ghost = h('p.dl-txt.gh', { 'aria-hidden': 'true' }), next = svg(arrow(90), 'dl-next');
    const bar = h('div.dl-bar', null, h('div.dl-tab', null, who, role), h('div.dl-body', null, ghost, txt), next);
    const skip = h('button.btn.dl-skip', { type: 'button', onclick: (e) => { e.stopPropagation(); s.close('skip', 'back'); } }, h('span', null, 'Skip scene'));
    s.add(t && h('div.dl-bug', null, t), skip, ...stand, bar);
    const cur = [null, null];
    const stop = () => { clearInterval(timer); timer = 0; txt.textContent = full; s.el.classList.add('ready'); };
    const step = () => {
      if (++i >= lines.length) return s.close('done');
      const l = lines[i], c = byId[l.who], k = l.side === 'R' ? 1 : 0;
      s.el.classList.remove('ready'); s.el.classList.toggle('narr', !c); bar.dataset.k = k;
      who.textContent = c ? c.short : ''; role.textContent = c ? c.role : '';
      if (c && cur[k] !== l.who + l.skin) { cur[k] = l.who + l.skin; dropPortraits(stand[k]); stand[k].replaceChildren(portrait(l.who, l.skin || 0)); }
      stand.forEach((p, q) => { p.classList.toggle('act', !!c && q === k); });
      bar.classList.remove('pop'); void bar.offsetWidth; bar.classList.add('pop');
      full = String(l.text ?? ''); ghost.textContent = full; txt.textContent = ''; n = 0; live.textContent = (c ? c.short + ': ' : '') + full;
      if (reduced()) return stop();
      clearInterval(timer); timer = setInterval(() => { n += 1; txt.textContent = full.slice(0, n); if (n % 3 === 1) sound('type'); if (n >= full.length) stop(); }, 24);
    };
    const adv = () => { if (timer) stop(); else { sound('move'); step(); } };
    s.el.addEventListener('click', adv); s.onClose(() => { clearInterval(timer); live.textContent = ''; });
    s.input = (b) => { if (b === 'ok') adv(); else if (b === 'back') s.close('skip', 'back'); return true; };
    step();
  });

  const ending = ({ id, text, skin = 0, title: t }) => open('end', 'Ending', (s) => {
    const c = byId[id] || CAST[0]; s.view = { x: 0.24, y: -0.2 };
    s.chart({ region: sideRegion(0.55), seed: 12, cells: [[0.08, 0.9, -1, 0.22], [0.45, 0.08, 1, 0.22], [0.85, 0.5, 0.8, 0.2]] });
    s.add(h('article.en-card', null, h('div.en-top', null, portrait(id, skin, 'en-port'), h('div', null, h('h1.mis', null, t || c.short), h('p', null, c.role))), h('p.en-x', null, text), btn('Roll credits', () => s.close(true, 'ok'), { cls: 'pri' })));
    s.useNav(); s.back = () => s.close(true, 'ok');
  });

  const credits = () => open('cred', 'Credits', (s) => {
    s.chart({ region: { side: 'full' }, dark: true, seed: 20, cells: [[0.15, 0.3, 1, 0.24], [0.85, 0.7, -1.2, 0.24], [0.85, 0.1, 0.6, 0.2]] });
    const end = () => s.close(true, 'back');
    const roll = h('div.cr-roll', null, svg(logo('inv'), 'cr-logo'), h('p.cr-lead', null, 'Eleven years ago the ocean stood up and left.', h('br'), 'Thank you for keeping the light on.'),
      h('h2', null, 'The forecast'), CAST.map((c) => h('div.cr-row', null, h('span', null, c.role), h('b', null, c.name))),
      h('h2', null, 'The storms'), CAST.map((c) => h('div.cr-row', null, h('span', null, c.form.epithet), h('b', null, c.form.name))),
      h('h2', null, 'The map'), STAGES.map((x) => h('div.cr-row', null, h('span', null, x.sub), h('b', null, x.name))),
      h('h2', null, 'Set in'), h('p', null, 'League Gothic, by The League Gothic Project Authors', h('br'), 'Familjen Grotesk, by The Familjen Grotesk Project Authors', h('br'), 'Both under the SIL Open Font License'),
      h('h2', null, 'Built on'), h('p', null, 'three.js, MIT License'), h('p.cr-end', null, 'Goodnight. We have no idea about tomorrow.'));
    s.add(h('div.cr-win', null, roll), h('button.btn.dl-skip', { type: 'button', onclick: end }, h('span', null, 'Skip credits')));
    s.input = (b) => { if (b === 'ok' || b === 'back') end(); return true; };
    if (reduced()) { s.el.classList.add('still'); return; }
    let y = 0, last = performance.now(), raf; const win = s.el.querySelector('.cr-win');
    const f = (now) => { y += ((now - last) / 1000) * (win.clientHeight / 13); last = now; roll.style.transform = `translateY(${-y}px)`; if (y > roll.offsetHeight + win.clientHeight * 0.75) return end(); raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f); s.onClose(() => cancelAnimationFrame(raf));
  });

  // ---------- results ----------
  const STAT = { damage: 'Damage dealt', combo: 'Longest combo', maxCombo: 'Longest combo', ascends: 'Ascensions', time: 'Time' };
  function statRows(stats) {
    if (!stats) return [];
    if (Array.isArray(stats) && stats[0] && typeof stats[0] === 'object' && !('label' in stats[0])) return Object.keys(stats[0]).map((k) => [STAT[k] || k, stats[0][k], stats[1]?.[k]]);
    if (Array.isArray(stats)) return stats.map((r) => [r.label, r.p1 ?? r.value, r.p2]);
    return Object.entries(stats).map(([k, v]) => (Array.isArray(v) ? [STAT[k] || k, v[0], v[1]] : [STAT[k] || k, v]));
  }
  const result = ({ mode, winner, stats, picks = lastPicks, progress }) => open('res', 'Results', (s) => {
    const draw = winner !== 0 && winner !== 1, solo = mode !== 'versus', won = winner === 0, last = progress && progress[0] >= progress[1];
    s.view = { x: 0.24, y: -0.1 };
    s.chart({ region: sideRegion(0.54, -0.1), seed: 15, cells: [[0.4, 0.08, 1, 0.2], [0.05, 0.9, -0.9, 0.2], [0.85, 0.7, -0.9, 0.2]] });
    const p = draw ? null : picks[winner], c = p && byId[p.id], word = draw ? 'Dead calm' : solo ? (won ? 'Clearing up' : 'Washed out') : `${c?.short || 'Player ' + (winner + 1)} wins`;
    const go = (v) => () => s.close(v, v === 'menu' ? 'back' : 'ok');
    const acts = solo ? (won ? [[last ? 'See the ending' : 'Next forecast', 'continue']] : [['Try again', 'rematch']]) : [['Rematch', 'rematch']];
    if (mode !== 'story') acts.push(['Change fighter', 'select']); acts.push(['Main menu', 'menu']);
    s.add(h('article.re-card', null, h('div.re-top', null, p && portrait(p.id, p.skin, 're-port'), h('div', null, solo && !draw && h('p.re-k', null, won ? 'You win' : 'You lose'), h('h1.mis', null, word), c && h('q', null, c.quotes.win), draw && h('p', null, 'Neither front moved.'))),
      progress && h('div.re-prog', { role: 'img', 'aria-label': `Match ${progress[0]} of ${progress[1]}` }, Array.from({ length: progress[1] }, (_, i) => h(`i${i < progress[0] - (won ? 0 : 1) ? '.y' : i === progress[0] - 1 ? '.n' : ''}`))),
      h('div.re-stats', null, h('div.re-r.re-h', null, h('b', null, byId[picks[0]?.id]?.short || 'P1'), h('span'), h('b', null, byId[picks[1]?.id]?.short || 'P2')),
        statRows(stats).map(([l, a, b]) => { const m = Math.max(+a || 0, +b || 0, 1); return b == null ? h('div.re-r.one', null, h('span', null, l), h('b', null, a ?? '')) : h('div.re-r', null, h('b', null, a), h('div', null, h('span', null, l), h('i.ba', { style: { '--v': (+a || 0) / m } }), h('i.bb', { style: { '--v': (+b || 0) / m } })), h('b', null, b)); })),
      h('div.re-acts', null, acts.map(([t, v], i) => btn(t, go(v), { cls: i ? '' : 'pri' })))));
    s.useNav(); s.back = () => {};
  });

  // ---------- pause and move list ----------
  function moveSets(moves) {
    if (!moves) return [];
    return (Array.isArray(moves) && !moves[0]?.name ? moves : [moves]).map((m, i) => ({ id: m.id, name: byId[m.id]?.short || (i ? 'Player 2' : 'Player 1'), form: m.form, human: m.human || (Array.isArray(m) ? m : null) })).filter((m) => m.human || m.form);
  }
  const pause = ({ moves, settings, onChange } = {}) => open('pau', 'Paused', (s) => {
    s.chart({ region: (W, H) => (tall(W, H) ? { side: 'full' } : { side: 'left', at: 0.34, slant: 0.08 }), live: false, seed: 6, cells: [[0.04, 0.9, 1, 0.2], [0.3, 0.05, -1, 0.18]] });
    const sets = moveSets(moves); let who = 0, tab = 'human';
    const rows = h('div.mv-rows'), tabs = h('div.mv-tabs');
    const list = sets.length > 0 && h('div.mv', null, tabs, rows);
    const paintList = () => {
      const m = sets[who]; if (!m[tab]) tab = m.human ? 'human' : 'form';
      const t = (label, on, fn, cls = '') => h(`button.mv-tab${cls}${on ? '.sel' : ''}`, { type: 'button', 'data-nav': true, 'aria-pressed': String(on), onclick: () => { fn(); sound('move'); paintList(); s.nav.focus(tabs.querySelectorAll('.mv-tab')[idx.get(label)]); } }, label);
      const idx = new Map(); const names = [...(sets.length > 1 ? sets.map((x, i) => [sets[0].name === sets[1].name ? `${x.name} P${i + 1}` : x.name, i === who, () => { who = i; }, '.who']) : []), ['Human', tab === 'human', () => { tab = 'human'; }], [byId[m.id]?.form.name || 'Storm form', tab === 'form', () => { tab = 'form'; }]];
      names.forEach((x, i) => idx.set(x[0], i)); tabs.replaceChildren(...names.map((x) => t(...x)));
      const l = Object.values(m[tab] || {}).filter((x) => x && x.name);
      rows.replaceChildren(...l.map((x) => h('div.mv-row', { 'data-nav': true, tabindex: '-1' }, notation(x.input), h('div', null, h('b', null, x.name), x.desc && h('span', null, x.desc))))); rows.scrollTop = 0;
    };
    const toList = () => { s.el.classList.add('listing'); s.nav.focus(tabs.querySelector('.sel') || tabs.firstChild, true); };
    s.back = () => { if (s.el.classList.contains('listing')) { s.el.classList.remove('listing'); s.nav.focus(s.el.querySelector('.pa-moves') || s.nav.items()[0], true); } else s.close('resume', 'back'); };
    s.add(h('div.pa-side', null, h('h1.mis', null, 'Paused'), h('div.pa-acts', null, btn('Resume', () => s.close('resume', 'ok'), { cls: 'pri', def: true }), list && btn('Move list', toList, { cls: 'pa-moves' }), settings && btn('Options', () => options(settings, onChange).then(() => s.nav.focus(s.nav.cur))), btn('Restart', () => s.close('restart', 'ok')), btn('Quit to menu', () => s.close('quit', 'back')))));
    if (list) { s.add(list, h('button.btn.back.mv-back', { type: 'button', 'data-nav': true, onclick: () => s.back() }, svg(arrow(180), 'bi'), h('span', null, 'Back'))); }
    s.useNav(); if (list) paintList();
    s.nav.focus(s.el.querySelector('[data-default]'));
  });

  // ---------- options ----------
  const LEVELS = ['Drizzle', 'Breeze', 'Showers', 'Squall', 'Gale', 'Storm', 'Typhoon', 'Act of God'];
  const options = (settings = {}, onChange = () => {}) => open('opt', 'Options', (s) => {
    s.chart({ region: { side: 'full' }, live: false, seed: 9, cells: [[0.94, 0.15, 1, 0.2], [0.05, 0.75, -1.2, 0.22], [0.95, 0.95, -0.7, 0.2]] });
    const v = { master: 0.8, music: 0.6, sfx: 0.8, difficulty: 3, rounds: 2, time: 99, shake: true, touch: 'auto', ...settings };
    const set = (k, x) => { if (v[k] === x) return; v[k] = x; if (k === 'touch') touch.setMode(x); sound('move'); onChange({ ...v }, k); };
    const slider = (k, label) => {
      const val = h('output'), bar = h('div.op-sl', null, h('i'));
      const row = h('div.op-row', { role: 'slider', tabindex: '0', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'data-nav': true }, h('span', null, label), bar, val);
      const paint = () => { const p = Math.round(v[k] * 100); bar.style.setProperty('--v', v[k]); val.textContent = p; row.setAttribute('aria-valuenow', p); };
      const at = (e) => { const r = bar.getBoundingClientRect(); set(k, Math.round(clamp((e.clientX - r.left) / r.width) * 20) / 20); paint(); };
      bar.addEventListener('pointerdown', (e) => { bar.setPointerCapture(e.pointerId); at(e); }); bar.addEventListener('pointermove', (e) => { if (bar.hasPointerCapture(e.pointerId)) at(e); });
      row._adjust = (b) => { if (b !== 'left' && b !== 'right') return false; set(k, Math.round(clamp(v[k] + (b === 'left' ? -0.05 : 0.05)) * 20) / 20); paint(); return true; };
      paint(); return row;
    };
    const stepper = (k, label, opts, { get = () => v[k], put = (x) => set(k, x) } = {}) => {
      const val = h('b'); const ix = () => Math.max(0, opts.findIndex(([x]) => x === get()));
      const go = (d) => { const n = ix() + d; put(opts[d === 0 ? (ix() + 1) % opts.length : clamp(n, 0, opts.length - 1)][0]); paint(); };
      const a = (d, t) => h('button.op-ar', { type: 'button', tabindex: '-1', 'aria-label': `${label}: ${t}`, onclick: (e) => { e.stopPropagation(); go(d); } }, svg(arrow(d < 0 ? 180 : 0)));
      const l = a(-1, 'previous'), r = a(1, 'next'), pips = opts.length > 3 && h('span.op-pips', null, opts.map(() => h('i')));
      const row = h('div.op-row', { role: 'group', tabindex: '0', 'aria-label': label, 'data-nav': true, onclick: () => go(0) }, h('span', null, label), h('div.op-st', null, l, h('div', null, val, pips), r));
      const paint = () => { const i = ix(); val.textContent = opts[i][1]; l.disabled = i === 0; r.disabled = i === opts.length - 1; if (pips) [...pips.children].forEach((p, q) => p.classList.toggle('y', q <= i)); };
      row._adjust = (b) => { if (b !== 'left' && b !== 'right') return false; go(b === 'left' ? -1 : 1); return true; };
      row._paint = paint; paint(); return row;
    };
    const fs = stepper('fullscreen', 'Fullscreen', [[false, 'Off'], [true, 'On']], { get: () => !!document.fullscreenElement, put: (x) => { sound('move'); (x ? document.documentElement.requestFullscreen?.() : document.exitFullscreen?.())?.catch?.(() => {}); } });
    const fsc = () => fs._paint(); document.addEventListener('fullscreenchange', fsc); s.onClose(() => document.removeEventListener('fullscreenchange', fsc));
    s.back = () => s.close(v, 'back');
    s.add(head('Options'), h('div.op-grid', null,
      h('section', null, h('h2', null, 'Sound'), slider('master', 'Master'), slider('music', 'Music'), slider('sfx', 'Effects'), h('h2', null, 'Screen'), stepper('shake', 'Screen shake', [[false, 'Off'], [true, 'On']]), document.documentElement.requestFullscreen && fs),
      h('section', null, h('h2', null, 'Fight'), stepper('difficulty', 'Difficulty', LEVELS.map((l, i) => [i, l])), stepper('rounds', 'Rounds to win', [[1, '1'], [2, '2'], [3, '3']]), stepper('time', 'Round timer', [[30, '30 s'], [60, '60 s'], [99, '99 s'], [0, 'No limit']]), h('h2', null, 'Touch'), stepper('touch', 'On-screen controls', [['auto', 'Auto'], ['on', 'Always'], ['off', 'Never']]))), backBtn(s));
    s.useNav(); s.nav.focus(s.el.querySelector('.op-row'));
  });

  // ---------- how to play ----------
  const howto = () => open('how', 'How to play', (s) => {
    s.chart({ region: { side: 'full' }, live: false, seed: 11, cells: [[0.95, 0.9, 1, 0.2], [0.03, 0.5, -1, 0.18], [0.7, 0.02, -0.6, 0.18]] });
    const K = (t, c = '') => h(`kbd${c}`, null, t in A ? svg(arrow(A[t])) : t), A = { up: 270, left: 180, down: 90, right: 0 };
    const keys = (name, cls, mv, map) => h(`div.hw-kb.${cls}`, null, h('h2', null, name), h('div.hw-mv', null, h('div.hw-x', null, K(mv[0]), K(mv[1]), K(mv[2]), K(mv[3])), h('p', null, 'Move, jump, crouch')), h('dl', null, map.map(([k, t, c]) => h('div', null, h('dt', null, K(k, '.b-' + c)), h('dd', null, t)))));
    const act = (a) => [[a[0], 'Light', 'l'], [a[1], 'Heavy', 'h'], [a[2], 'Special', 's'], [a[3], 'Grab', 'g'], [a[4], 'Ascend', 't']];
    const tip = (input, t, d) => h('div.hw-tip', null, notation(input), h('div', null, h('b', null, t), h('span', null, d)));
    const pages = [
      ['Keyboard', () => [h('div.hw-two', null, keys('Player 1', 'p1', ['W', 'A', 'S', 'D'], act(['F', 'G', 'H', 'R', 'T'])), keys('Player 2', 'p2', ['up', 'left', 'down', 'right'], act(['K', 'L', ';', 'I', 'O']))), h('p.hw-note', null, 'In menus: arrows or WASD to move, Enter or F to choose, Esc to go back or pause.')]],
      ['Gamepad', () => [svg(padArt(), 'hw-pad'), h('p.hw-note', null, 'In menus: A chooses, B goes back. Two pads make two players.')]],
      ['Fighting', () => [h('div.hw-tips', null, tip('←', 'Block', 'Hold away from your opponent. Hold down-back to stop low hits.'), tip('→ →', 'Dash', 'Double tap toward or away.'), tip('L > H > S', 'Chain', 'Each hit cancels into the next heavier one.'), tip('↓ + H', 'Launch', 'Pops them up. Jump after them and keep hitting.'), tip('S', 'Specials', 'Four of them: neutral, forward, down and in the air.'), tip('G', 'Grab', 'Beats blocking. Press it back to break free.'))]],
      ['Storms', () => [h('div.hw-storm', null, h('div.hw-meter', null, h('i'), h('i'), h('i')), h('p', null, 'Hitting, blocking and being hit all fill the meter. Two segments let you ', h('b', null, 'ascend'), ' into your storm. When the storm runs out you are human again.')), h('div.hw-fr', null, Object.values(FRONTS).map((f) => h(`div.fr.fr-${f.id}`, null, svg(FRONT_ICON[f.id]), h('b', null, f.name), h('span', null, f.blurb)))), h('div.hw-tips.two', null, tip('T', 'Ascend', 'Costs two segments.'), tip('S + H', 'Super', 'Costs one. In storm form it is your Final Front.'))]],
    ];
    const body = h('div.hw-body'), tabs = h('div.mv-tabs', null, pages.map(([t], i) => h('button.mv-tab', { type: 'button', 'data-nav': true, 'data-nohover': true, onclick: () => show(i) }, t))); let at = -1;
    const show = (i) => { i = (i + pages.length) % pages.length; if (i === at) return; if (at >= 0) sound('move'); at = i; [...tabs.children].forEach((b, q) => { b.classList.toggle('sel', q === i); b.setAttribute('aria-pressed', q === i); }); body.replaceChildren(...pages[i][1]()); body.scrollTop = 0; };
    s.back = () => s.close(undefined, 'back');
    s.add(head('How to play'), tabs, body, backBtn(s)); show(0);
    s.input = (b) => { if (b === 'left' || b === 'right') { show(at + (b === 'left' ? -1 : 1)); s.nav.focus(tabs.children[at]); return true; } if (b === 'alt') { show(at + 1); return true; } if ((b === 'up' || b === 'down') && body.scrollHeight > body.clientHeight + 4) { body.scrollBy({ top: b === 'up' ? -120 : 120 }); return true; } return false; };
    s.useNav();
  });

  // ---------- small extras ----------
  // Generic question: ui.choose({ title, text, options: [{ id, label }] }) -> id | null
  const choose = ({ title: t, text, options: o }) => open('ask', t, (s) => {
    s.back = () => s.close(null, 'back');
    s.add(h('div.ask-card', null, h('h1.mis', null, t), text && h('p', null, text), h('div.re-acts', null, o.map((x, i) => btn(x.label, () => s.close(x.id, 'ok'), { cls: i ? '' : 'pri' })))));
    s.useNav();
  });

  // ---------- wipe ----------
  let wipeOn = false, wipeT = 0, wipeRes = null;
  function fade(to) {
    const cover = !(to === 0 || to === false || to === 'in' || to === 'clear' || to == null);
    clearTimeout(wipeT); wipeRes?.();
    if (cover === wipeOn) return Promise.resolve();
    wipeOn = cover; wipe.className = 'wipe ' + (cover ? 'cover' : 'reveal');
    return new Promise((r) => { const done = () => { wipeRes = null; if (!wipeOn) wipe.className = 'wipe'; r(); }; wipeRes = done; wipeT = setTimeout(done, reduced() ? 180 : 430); });
  }

  const select = createSelect({ open, sound, touchLike: () => matchMedia('(pointer: coarse)').matches });
  const ui = {
    title, menu, select: (o) => select(o).then((r) => { if (r) lastPicks = r; return r; }), stageSelect, versus, dialogue, chapter, ending, credits, result, pause, options, howto, choose, fade, input, hud, touch,
    setPortraits: setPortraitMap,
    // Where the 3D subject should sit on the current screen, as an offset from centre in screen fractions (x right, y down).
    get viewOffset() { const s = stack[stack.length - 1]; if (!s) return { x: 0, y: 0 }; const v = typeof s.view === 'function' ? s.view() : s.view; return tall(root.clientWidth, root.clientHeight) ? { x: 0, y: v.y } : { x: v.x, y: v.wide || 0 }; },
    get screen() { return stack[stack.length - 1]?.el.classList[1] || null; },
  };
  ui.ready = Promise.all([document.fonts?.load('40px "BZ Display"'), document.fonts?.load('16px "BZ Text"'), wait(0)]).catch(() => {});
  return ui;
}
