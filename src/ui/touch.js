// On-screen controls: floating 8-way stick on the left, buttons on the right. Any number of fingers; thumbs may slide between buttons.
import { h, svg } from './dom.js';
import { STORM } from './art.js';
const LEFT = 1, RIGHT = 2, UP = 4, DOWN = 8;
const BTNS = [['l', 'L', 16, 'Light'], ['h', 'H', 32, 'Heavy'], ['s', 'S', 64, 'Special'], ['g', 'G', 256, 'Grab'], ['x', 'S+H', 96, 'Super'], ['t', 'Ascend', 128, 'Ascend']];

export function createTouch(layer) {
  let mode = 'auto', fight = false, blocked = false, dir = 0, stick = null, shown = false, touched = false;
  const fingers = new Map(); // pointerId -> bit
  const nub = h('i.st-nub'), ring = h('div.st-ring', null, h('i.st-a'), h('i.st-b'), h('i.st-c'), h('i.st-d'), nub), zone = h('div.st-zone', null, ring);
  const btns = BTNS.map(([k, t, bit, label]) => { const el = h(`div.tb.tb-${k}`, { role: 'button', 'aria-label': label }, k === 't' ? [svg(STORM), h('b', null, t)] : h('b', null, t)); el._bit = bit; return el; });
  const pad = h('div.tb-zone', null, btns);
  const pause = h('button.tb-pause', { type: 'button', tabindex: '-1', 'aria-label': 'Pause' }, h('i'), h('i'));
  const el = h('div.touch', null, zone, pad, pause); layer.append(el);

  const api = {
    onPause: null,
    bitmask() { let m = dir; for (const b of fingers.values()) m |= b; return shown ? m : 0; },
    setFight(v) { fight = v; sync(); }, setBlocked(v) { blocked = v; sync(); },
    setMode(m) { mode = m === true ? 'on' : m === false ? 'off' : m || 'auto'; sync(); },
    // hud tells us what is affordable, so buttons can light up
    ready(asc, sup) { btns[5].classList.toggle('lit', asc); btns[4].classList.toggle('lit', sup); },
    get visible() { return shown; },
  };
  const coarse = matchMedia('(pointer: coarse)'); coarse.addEventListener?.('change', sync);
  addEventListener('touchstart', () => { if (!touched) { touched = true; sync(); } }, { passive: true });
  function sync() {
    const v = fight && !blocked && (mode === 'on' || (mode !== 'off' && (coarse.matches || touched)));
    if (v === shown) return; shown = v; el.classList.toggle('show', v); layer.parentNode?.classList.toggle('has-touch', v); if (!v) clear();
  }
  function clear() { dir = 0; stick = null; fingers.clear(); ring.classList.remove('on'); ring.style.transform = nub.style.transform = ''; paint(); }
  const paint = () => { for (const b of btns) { let on = false; for (const f of fingers.values()) if (f === b._bit) on = true; b.classList.toggle('dn', on); } };

  // ---------- stick ----------
  let ox = 0, oy = 0, R = 50;
  zone.addEventListener('pointerdown', (e) => {
    if (stick !== null) return; e.preventDefault(); stick = e.pointerId; zone.setPointerCapture(stick);
    ring.style.transform = ''; const r = ring.getBoundingClientRect(), z = zone.getBoundingClientRect(); R = r.width / 2;
    const cx = r.left + R, cy = r.top + R; // re-centre under the thumb, kept inside the zone
    ox = Math.max(z.left + R * 0.8, Math.min(z.right - R * 0.8, e.clientX)); oy = Math.max(z.top + R * 0.8, Math.min(z.bottom - R * 0.8, e.clientY));
    ring.style.transform = `translate(${ox - cx}px,${oy - cy}px)`; ring.classList.add('on'); aim(e);
  });
  function aim(e) {
    let x = e.clientX - ox, y = e.clientY - oy; const d = Math.hypot(x, y); let m = 0;
    if (d > R * 0.26) { const o = Math.round(Math.atan2(y, x) / (Math.PI / 4)) & 7; m = [RIGHT, RIGHT | DOWN, DOWN, DOWN | LEFT, LEFT, LEFT | UP, UP, UP | RIGHT][o]; }
    dir = m; const c = Math.min(1, (R * 0.62) / (d || 1)); nub.style.transform = `translate(${x * c}px,${y * c}px)`;
  }
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === stick) aim(e); });
  const up = (e) => { if (e.pointerId !== stick) return; stick = null; dir = 0; ring.classList.remove('on'); ring.style.transform = nub.style.transform = ''; };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(t, up);

  // ---------- buttons ----------
  const hit = (e) => { let best = 0, bd = 1e9; for (const b of btns) { const r = b.getBoundingClientRect(), d = Math.hypot(e.clientX - (r.left + r.right) / 2, e.clientY - (r.top + r.bottom) / 2) - r.width / 2; if (d < 16 && d < bd) { bd = d; best = b._bit; } } return best; };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); fingers.set(e.pointerId, hit(e)); paint(); if (fingers.get(e.pointerId)) navigator.vibrate?.(8); });
  pad.addEventListener('pointermove', (e) => { if (!fingers.has(e.pointerId)) return; const b = hit(e); if (b && b !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, b); paint(); } });
  const off = (e) => { if (fingers.delete(e.pointerId)) paint(); };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, off);
  pause.addEventListener('click', () => api.onPause?.());
  addEventListener('blur', clear); document.addEventListener('visibilitychange', clear);
  return api;
}
