// Character select: 1 or 2 cursors at once. Steps per player: fighter > skin > front > ready. The 3D fighters show through the middle.
import { CAST, FRONTS } from '../data/cast.js';
import { h, svg, css, inkOn, portrait, setPortrait, arrow, wait, reduced } from './dom.js';
import { FRONT_ICON, STORM } from './art.js';

const RANDOM = CAST.length, GEAR = { none: '', scarf: 'with scarf', cape: 'with cape', visor: 'with visor', widehat: 'with wide hat' };
const fronts = Object.values(FRONTS);

export function createSelect({ open, sound }) {
  return ({ mode = 'versus', players = 1, cpu = false, onPreview = () => {} } = {}) => open('sel', 'Choose your fighter', (s) => {
    const two = players === 2, P = [], split = cpu; let mouse = 0, finished = false;
    s.view = { x: 0, y: -0.22, wide: -0.1 };
    s.el.classList.add(two ? 'two' : 'one');
    s.chart({ region: (W, H) => ({ side: 'bottom', at: W / H < 0.85 ? 0.47 : H < 500 ? 0.8 : 0.76, slant: 0.03 }), seed: two ? 4 : 2, over: 0.28, cells: [[0.1, 0.1, 1, 0.2], [0.9, 0.2, -1, 0.2], [0.35, 0.95, -0.7, 0.2], [0.75, 0.95, 0.6, 0.2]] });

    // ---------- grid ----------
    const tiles = [...CAST, null].map((c, i) => {
      const t = h(`button.tile${c ? '' : '.rnd'}`, { type: 'button', tabindex: '-1', 'aria-label': c ? `${c.name}, ${c.role}, ${c.style}` : 'Random fighter', onclick: () => tap(i) },
        c ? portrait(c.id, 0) : h('div.rnd-q', null, '?'), h('span.tile-n', null, c ? c.short : 'Random'), h('i.cur.c0', null, 'P1'), two && h('i.cur.c1', null, cpu ? 'CPU' : 'P2'));
      return t;
    });
    const grid = h('div.sel-grid', { role: 'group', 'aria-label': 'Fighters' }, tiles);

    // ---------- player card ----------
    function player(idx) {
      const p = { idx, cursor: idx && two ? 1 : 0, skin: 0, front: 0, step: 0, busy: false };
      const tag = h('button.pc-tag', { type: 'button', tabindex: '-1', onclick: () => { mouse = idx; active(); } }, idx ? (cpu ? 'CPU' : 'Player 2') : two ? 'Player 1' : { arcade: 'Arcade', training: 'Training' }[mode] || 'Player 1');
      const name = h('h2.pc-name'), role = h('p.pc-role'), style = h('span.pc-style'), form = h('b'), epi = h('span'), skinName = h('b.pc-sn'), gear = h('span'), blurb = h('p.pc-blurb');
      const sw = [0, 1, 2, 3].map((i) => h('button.sw', { type: 'button', tabindex: '-1', onclick: () => { mouse = idx; if (p.step > 2 || p.cursor === RANDOM) return; if (p.step === 0) p.step = 1; setSkin(p, i); } }, h('i'), h('i'), h('i')));
      const fr = fronts.map((f, i) => h(`button.fr.fr-${f.id}`, { type: 'button', tabindex: '-1', onclick: () => { mouse = idx; if (p.step > 2 || p.cursor === RANDOM) return; p.step = 2; setFront(p, i); } }, svg(FRONT_ICON[f.id]), h('b', null, f.name), h('span', null, f.blurb)));
      const go = h('button.btn.pri.pc-go', { type: 'button', tabindex: '-1', onclick: () => { mouse = idx; p.step === 3 ? back(p) : ok(p); } }, h('span'));
      p.el = h(`div.pc.pc-${idx}`, null, tag, h('div.pc-in', null,
        h('div.pc-id', null, name, h('p.pc-line', null, role, style), h('p.pc-form', null, svg(STORM), form, epi), blurb),
        h('div.pc-skin', null, h('div.pc-sws', null, sw), h('p', null, skinName, gear)), h('div.pc-fr', null, fr), go), h('div.pc-stamp', { 'aria-hidden': 'true' }, 'Ready'));
      p.el.addEventListener('pointerdown', () => { if (!cpu) { mouse = idx; active(); } });
      p.paint = () => {
        const c = CAST[p.cursor], other = P[1 - idx];
        p.el.dataset.step = p.step; p.el.classList.toggle('rand', !c);
        name.textContent = c ? c.short : 'RANDOM'; role.textContent = c ? c.role : 'Any of the ten'; style.textContent = c ? c.style : 'Anything';
        form.textContent = c ? c.form.name : 'UNFORECAST'; epi.textContent = c ? c.form.epithet : 'Your guess is as good as ours';
        const k = c?.skins[p.skin]; p.el.style.setProperty('--sk', css(k ? k.form.body : 0x0b0d1a)); p.el.style.setProperty('--skf', k ? inkOn(k.form.body) : '#f4ead2');
        blurb.textContent = fronts[p.front].blurb; skinName.textContent = k ? k.name : 'Lucky dip'; gear.textContent = k ? GEAR[k.gear] || '' : '';
        sw.forEach((b, i) => { const q = c?.skins[i], t = !!q && taken(p, i); b.disabled = !q || t; b.setAttribute('aria-label', q ? `Skin ${q.name}${t ? ', taken' : ''}` : 'Skin'); b.classList.toggle('sel', i === p.skin && !!q); b.classList.toggle('tk', t); [q?.human.top, q?.human.accent, q?.form.glow].forEach((x, j) => { b.children[j].style.background = x == null ? '#8a8676' : css(x); }); });
        fr.forEach((b, i) => { b.classList.toggle('sel', i === p.front); b.disabled = !c; b.setAttribute('aria-pressed', i === p.front); });
        go.firstChild.textContent = !c ? 'Roll the dice' : ['Choose ' + c.short, 'Wear this', 'Set front', other && other.step < 3 ? 'Change' : 'Ready'][p.step];
      };
      return p;
    }
    const taken = (p, i) => { const o = P[1 - p.idx]; return !!o && o.step > 1 && o.cursor === p.cursor && o.skin === i; };
    P.push(player(0)); if (two) P.push(player(1));
    s.add(h('div.sel-top', null, h('h1', null, 'Choose your weather'), h('button.btn.back', { type: 'button', tabindex: '-1', onclick: () => leave() }, svg(arrow(180), 'bi'), h('span', null, 'Back'))), P.map((p) => p.el), grid);

    // ---------- actions ----------
    const send = (p) => { const c = CAST[p.cursor]; if (c) onPreview(p.idx, { id: c.id, skin: p.skin, front: fronts[p.front].id, mode: p.step >= 2 ? 'form' : 'human' }); };
    const cursors = () => tiles.forEach((t, i) => { P.forEach((p) => t.classList.toggle('at' + p.idx, p.cursor === i)); });
    const refresh = (p) => { P.forEach((q) => q.paint()); cursors(); active(); if (p) send(p); };
    const active = () => { if (split && P[0].step === 3 && mouse === 0) mouse = 1; P.forEach((p) => p.el.classList.toggle('act', p.idx === mouse)); };
    function freeSkin(p) { for (let i = 0; i < 4 && taken(p, p.skin); i++) p.skin = (p.skin + 1) % 4; }
    function setCursor(p, i, snd = true) {
      if (p.cursor === i && p.step === 0) return; if (snd) sound('move');
      p.cursor = i; p.skin = 0; p.step = 0; p.el.classList.remove('flip'); void p.el.offsetWidth; p.el.classList.add('flip'); refresh(p);
    }
    function setSkin(p, i) { if (taken(p, i)) return; sound('move'); p.skin = i; refresh(p); }
    function setFront(p, i) { sound('move'); p.front = i; refresh(p); }
    async function roll(p) {
      p.busy = true; p.el.classList.add('rolling'); const n = reduced() ? 1 : 9; let i = 0;
      for (let k = 0; k < n; k++) { let j; do j = (Math.random() * CAST.length) | 0; while (j === i && n > 1); i = j; p.cursor = i; cursors(); p.paint(); sound('move'); await wait(45 + k * 9); }
      p.busy = false; p.el.classList.remove('rolling'); if (s.done) return;
      p.skin = (Math.random() * 4) | 0; freeSkin(p); p.front = (Math.random() * 2) | 0; p.step = 2; sound('ok'); refresh(p);
    }
    function ok(p) {
      if (p.busy || p.step === 3 || finished) return;
      if (p.cursor === RANDOM) return void roll(p);
      p.step++; if (p.step === 1) freeSkin(p); if (p.step === 2 && taken(p, p.skin)) freeSkin(p);
      sound('ok'); refresh(p);
      if (p.step === 3 && two && !split) { if (P[1 - p.idx].step < 3) { mouse = 1 - p.idx; active(); } }
      if (P.every((q) => q.step === 3)) {
        finished = true; s.el.classList.add('done'); sound('start');
        setTimeout(() => s.close(P.map((q) => ({ id: CAST[q.cursor].id, skin: q.skin, front: fronts[q.front].id }))), 650);
      } else if (split && p.step === 3) { mouse = 1; active(); }
    }
    function back(p) { if (p.busy || finished) return; if (p.step > 0) { p.step--; sound('back'); refresh(p); return; } if (split && p.idx === 1) { mouse = 0; P[0].step = 2; sound('back'); refresh(P[0]); return; } if (p.idx === 0 || !two) leave(); }
    function leave() { if (!finished) s.close(null, 'back'); }
    function tap(i) { const p = P[mouse]; if (p.busy || finished || p.step === 3) return; if (p.cursor === i && p.step === 0) ok(p); else setCursor(p, i); }
    function gridMove(i, dir) {
      const n = tiles.length; if (dir === 'left') return (i + n - 1) % n; if (dir === 'right') return (i + 1) % n;
      const r = tiles.map((t) => [t.offsetLeft + t.offsetWidth / 2, t.offsetTop]), ys = [...new Set(r.map((x) => x[1]))]; if (ys.length < 2) return i;
      const y = ys[(ys.indexOf(r[i][1]) + (dir === 'up' ? ys.length - 1 : 1)) % ys.length]; let b = i, bd = 1e9;
      r.forEach((x, j) => { const d = Math.abs(x[0] - r[i][0]); if (x[1] === y && d < bd) { bd = d; b = j; } }); return b;
    }
    s.input = (b, who) => {
      const p = split ? P[mouse] : two ? P[who] || P[0] : P[0]; if (p.busy || finished) return true;
      if (b === 'ok') ok(p); else if (b === 'back') back(p);
      else if (p.step === 0) { if (b === 'alt') { if (p.cursor !== RANDOM) setSkin(p, (p.skin + 1) % 4); } else setCursor(p, gridMove(p.cursor, b)); }
      else if (p.step === 1) { const d = b === 'left' || b === 'up' ? -1 : 1; let i = p.skin; do i = (i + d + 4) % 4; while (taken(p, i) && i !== p.skin); setSkin(p, i); }
      else if (p.step === 2) setFront(p, 1 - p.front);
      return true;
    };
    refresh(); P.forEach(send);
  });
}
