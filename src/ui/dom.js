// Tiny DOM toolkit. All dynamic text goes through text nodes; `html` is only ever given static, authored markup.
import { byId } from '../data/cast.js';

export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'html') el.innerHTML = v;
    else if (k === 'style') for (const s in v) el.style.setProperty(s, v[s]);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  add(el, kids);
  return el;
}
export function add(el, kids) { for (const k of kids) { if (k == null || k === false) continue; if (Array.isArray(k)) add(el, k); else el.append(k.nodeType ? k : String(k)); } }
export const svg = (html, cls = '') => h(`span${cls ? '.' + cls : ''}`, { html, 'aria-hidden': 'true' });
export const css = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// Dark or light ink for text on a palette colour.
export const inkOn = (n) => (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114 > 140 ? '#0b0d1a' : '#f4ead2');

// ---------- input notation ----------
const DIR = { '→': 0, '↘': 45, '↓': 90, '↙': 135, '←': 180, '↖': 225, '↑': 270, '↗': 315 };
const BTN = { L: 'l', H: 'h', S: 's', G: 'g', T: 't', A: 't', X: 'x', ASCEND: 't', GRAB: 'g', LIGHT: 'l', HEAVY: 'h', SPECIAL: 's' };
export const arrow = (deg) => `<svg viewBox="0 0 20 20" style="transform:rotate(${deg}deg)"><path d="M3 8h7V3.5L18 10l-8 6.5V12H3z" fill="currentColor"/></svg>`;
export function notation(str) {
  const out = h('span.nota', { role: 'img', 'aria-label': String(str) });
  for (const m of String(str ?? '').matchAll(/[→↘↓↙←↖↑↗]|\b(?:ASCEND|GRAB|LIGHT|HEAVY|SPECIAL|[LHSGTAX])\b|[+>,]|[^\s→↘↓↙←↖↑↗+>,]+/g)) {
    const t = m[0];
    if (t in DIR) out.append(svg(arrow(DIR[t]), 'nk.dir'));
    else if (t in BTN) out.append(h(`span.nk.b-${BTN[t]}`, null, t));
    else out.append(h('span.nw', null, t));
  }
  return out;
}

// ---------- portraits: live-updating, with a printed fallback ----------
let portraits = {};
const live = new Set();
export function portrait(id, skin = 0, cls = '', form = false) {
  const el = h(`div.port${cls ? '.' + cls : ''}`, null, h('div.port-fb', null, h('b')), h('img', { alt: '', draggable: 'false' }));
  el._p = { id, skin, form }; live.add(el); paint(el);
  return el;
}
export function setPortrait(el, id, skin = 0, form = false) {
  const p = el._p; if (p.id === id && p.skin === skin && p.form === form) return;
  el._p = { id, skin, form }; paint(el);
}
function paint(el) {
  const { id, skin, form } = el._p, c = byId[id], fb = el.firstChild, img = el.lastChild;
  const s = c?.skins[skin] || c?.skins[0], pal = form ? s?.form : s?.human;
  const bg = !c ? 0x0b0d1a : form ? pal.body : pal.top;
  el.style.setProperty('--pbg', css(bg)); el.style.setProperty('--pfg', inkOn(bg));
  el.style.setProperty('--pa', css(!c ? 0xffc93c : form ? pal.glow : pal.accent));
  fb.firstChild.textContent = c ? (form ? c.form.name : c.short)[0] : '?';
  const m = portraits[id], src = form ? (Array.isArray(m?.form) ? m.form[skin] || m.form[0] : m?.form) : m?.[skin] || (el.dataset.any ? m?.[0] : null);
  if (src) { if (img.getAttribute('src') !== src) img.src = src; el.classList.add('has'); } else { img.removeAttribute('src'); el.classList.remove('has'); }
}
export function setPortraitMap(map) {
  portraits = map || {};
  for (const el of live) if (el._gone) live.delete(el); else paint(el);
}
export function dropPortraits(root) { for (const el of live) if (root.contains(el)) live.delete(el); }

// ---------- spatial menu navigation ----------
export class Nav {
  constructor(root, sound) { this.root = root; this.sound = sound; this.cur = null;
    root.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return; const t = e.target.closest('[data-nav]'); if (t && t !== this.cur && !t.hasAttribute('data-nohover')) this.focus(t, true, false); });
    root.addEventListener('focusin', (e) => { const t = e.target.closest('[data-nav]'); if (t && t !== this.cur) this.focus(t, false); });
  }
  items() { return [...this.root.querySelectorAll('[data-nav]')].filter((e) => e.offsetParent !== null && !e.disabled); }
  focus(el, sound = false, scroll = true) {
    if (!el) return;
    this.cur?.classList.remove('on'); this.cur = el; el.classList.add('on');
    el.focus({ preventScroll: true });
    if (scroll) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (sound) this.sound('move');
    this.onFocus?.(el);
  }
  move(dir) {
    const all = this.items(); if (!all.length) return;
    if (!this.cur || !all.includes(this.cur)) return this.focus(all[0], true);
    const a = this.cur.getBoundingClientRect(), hz = dir === 'left' || dir === 'right', sg = dir === 'left' || dir === 'up' ? -1 : 1;
    const mid = (r) => (hz ? [(r.left + r.right) / 2, r.top, r.bottom] : [(r.top + r.bottom) / 2, r.left, r.right]);
    const [am, a0, a1] = mid(a); let best = null, bs = 1e9, wrap = null, ws = 1e9;
    for (const el of all) {
      if (el === this.cur) continue;
      const [bm, b0, b1] = mid(el.getBoundingClientRect()), d = (bm - am) * sg, gap = Math.max(0, b0 - a1, a0 - b1), off = Math.abs((b0 + b1 - a0 - a1) / 2);
      if (d > 4) { const s = d + gap * 3 + off * 0.15; if (s < bs) { bs = s; best = el; } }
      else if (d < -4 && gap === 0) { const s = d + off * 0.15; if (s < ws) { ws = s; wrap = el; } }
    }
    const t = best || (!hz || this.wrapX ? wrap : null);
    if (t) this.focus(t, true);
  }
}
