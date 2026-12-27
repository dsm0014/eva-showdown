// Fight HUD. update(state) runs every frame, so every write is guarded by a cached value.
import { byId } from '../data/cast.js';
import { h, svg, css, portrait, setPortrait, dropPortraits, clamp } from './dom.js';
import { STORM, arc, ticks, INK, PAPER, CORAL } from './art.js';

const ORD = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const HURT = /^(hit|crouchhit|launch|knockdown|grabbed|ko)$/;

export function createHud(layer, { onVisible = () => {}, sound = () => {} } = {}) {
  let el = null, S = null, st = null, opt = {}, dial, num, needle, sweep, ann, annSub, cap, train, annT = 0, first = false, last = 0, dialV = null, round = 1, ui = null;
  const cache = new WeakMap();
  // write-on-change helpers
  const put = (n, k, v) => { let c = cache.get(n); if (!c) cache.set(n, (c = {})); if (c[k] === v) return false; c[k] = v; return true; };
  const text = (n, v) => { if (put(n, 'text', v)) n.textContent = v; };
  const cls = (n, c, v) => { if (put(n, c, !!v)) n.classList.toggle(c, !!v); };
  const sx = (n, v) => { const q = Math.round(clamp(v) * 500) / 500; if (put(n, 'sx', q)) n.style.transform = `scaleX(${q})`; };

  function side(p, i, rounds) {
    const c = byId[p.id], k = c.skins[p.skin || 0] || c.skins[0], o = { p, c, chip: 1, hp: 1, held: 0, fx: null, combo: 0, comboT: 0, mode: 'human', gmax: 0 };
    o.port = portrait(p.id, p.skin || 0, 'hd-port'); o.chipEl = h('i.chip'); o.fill = h('i.fill'); o.guard = h('div.hd-guard', null, h('i')); o.name = h('b.hd-name', null, c.short); o.sub = h('span.hd-sub', null, (p.front || 'surge'));
    o.pips = Array.from({ length: rounds }, () => h('i.pip')); o.time = h('div.hd-time', null, h('i'), h('span', null, 'Storm'));
    o.segs = [0, 1, 2].map(() => h('i.seg', null, h('i'))); o.shout = h('b.hd-shout', null, svg(STORM), h('span', null, 'Ascend ready'));
    o.comboN = h('b'); o.comboD = h('span'); o.comboEl = h('div.hd-combo', null, o.comboN, h('em', null, 'hits'), o.comboD); o.calls = h('div.hd-calls');
    o.el = h(`div.hd-s.hd-${i}`, { style: { '--g': css(k.form.glow), '--b': css(k.form.body) } }, o.port,
      h('div.hd-main', null, h('div.hd-bar', null, o.chipEl, o.fill), o.guard, o.time, h('div.hd-row', null, o.name, o.sub, h('span.hd-pips', null, o.pips))),
      h('div.hd-meter', null, h('div.hd-segs', null, o.segs), o.shout), o.comboEl, o.calls);
    return o;
  }

  function show(p1, p2, o = {}) {
    hide(true); opt = o; first = false; dialV = null; round = 1; st = null; last = performance.now();
    S = [side(p1, 0, o.rounds ?? 2), side(p2, 1, o.rounds ?? 2)];
    num = h('b.dial-n'); dial = h('div.hd-dial', null, svg(`<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="${INK}"/><circle cx="60" cy="60" r="50" fill="${PAPER}"/><path d="${ticks(60, 60, 47, 41, -135, 135, 20, 5, 36)}" stroke="${INK}" stroke-width="2.5"/><path class="d-arc" d="${arc(60, 60, 53, -135, 135)}" pathLength="100" stroke="${CORAL}" stroke-width="6" fill="none" stroke-dasharray="100 200"/><path class="d-needle" d="M55.5 24L60 6L64.5 24z" fill="${CORAL}" stroke="${INK}" stroke-width="2"/></svg>`), num);
    needle = dial.querySelector('.d-needle'); sweep = dial.querySelector('.d-arc');
    annSub = h('span'); ann = h('div.hd-ann', null, h('b'), annSub); cap = h('div.hd-cap', null, h('b'), h('span'));
    train = o.training ? h('dl.hd-train', null, ['Last move', 'Startup', 'Active', 'Recovery', 'Best combo'].map((t) => h('div', null, h('dt', null, t), h('dd', null, '-')))) : null;
    if (train) train._v = [...train.querySelectorAll('dd')];
    el = h('div.hud', { 'aria-hidden': 'true' }, S[0].el, dial, S[1].el, ann, cap, train); layer.append(el);
    onVisible(true);
  }
  function hide(quiet) { if (el) { dropPortraits(el); el.remove(); el = null; S = null; } clearTimeout(annT); if (!quiet) onVisible(false); else return; }

  function update(state) {
    if (!el || !state) return; st = state; const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    round = state.round || round;
    // dial
    const inf = opt.training || state.timer == null || !isFinite(state.timer) || opt.time === 0 || (state.timer === 0 && (dialV == null || dialV === '-'));
    if (inf) { if (dialV !== '-') { dialV = '-'; text(num, '--'); needle.style.transform = 'rotate(0deg)'; } } else {
      const t = Math.max(0, Math.ceil(state.timer)); if (t !== dialV) { if (dialV == null || dialV === '-' || t > dial._max) dial._max = Math.max(t, 1); dialV = t; text(num, t); const u = t / dial._max; needle.style.transform = `rotate(${-135 + 270 * u}deg)`; sweep.style.strokeDasharray = `${u * 100} 200`; cls(dial, 'low', t <= 10); }
    }
    for (let i = 0; i < 2; i++) {
      const o = S[i], f = state.fighters[i], foe = state.fighters[1 - i], hp = clamp(f.hp / f.maxHp);
      if (hp !== o.hp) { if (hp < o.hp) o.held = 0.45; else o.chip = Math.max(hp, o.chip); o.hp = hp; if (o.p0 == null || hp === 1) o.chip = Math.max(o.chip, hp); o.p0 = 1; sx(o.fill, hp); cls(o.el, 'danger', hp > 0 && hp < 0.25); }
      if (o.chip > hp) { if (HURT.test(f.state) && f.state !== 'ko') o.held = Math.max(o.held, 0.25); else if ((o.held -= dt) <= 0) o.chip = Math.max(hp, o.chip - dt * 0.7); } else o.chip = hp;
      sx(o.chipEl, o.chip);
      // meter
      const m = f.meter || 0, form = f.mode === 'form';
      for (let q = 0; q < 3; q++) { const v = clamp(m / 100 - q); sx(o.segs[q].firstChild, v); cls(o.segs[q], 'full', v >= 1); }
      const can = !form && m >= 200 && state.phase === 'fight'; cls(o.shout, 'show', can);
      if (i === 0 && ui) { const k = (can ? 2 : 0) + (m >= 100 ? 1 : 0); if (put(el, 'tk', k)) ui(can, m >= 100); }
      // form
      if (f.mode !== o.mode) { o.mode = f.mode; text(o.name, form ? o.c.form.name : o.c.short); cls(o.el, 'form', form); setPortrait(o.port, o.p.id, o.p.skin || 0, form); }
      if (form) { sx(o.time.firstChild, f.formTime); cls(o.time, 'low', f.formTime < 0.25); }
      if (f.guard != null) { o.gmax = Math.max(f.maxGuard || 0, o.gmax, f.guard > 1 ? 100 : 1); cls(o.guard, 'show', true); sx(o.guard.firstChild, f.guard / o.gmax); cls(o.guard, 'low', f.guard / o.gmax < 0.3); }
      // rounds
      const w = state.wins?.[i] || 0; if (put(o.el, 'w', w)) o.pips.forEach((p, q) => p.classList.toggle('won', q < w));
      // combo: sim may count on the attacker or the victim, take whichever is running
      const n = Math.max(f.combo || 0, 0), d = f.comboDamage || 0; void foe;
      if (n >= 2) { if (n !== o.combo) { text(o.comboN, n); o.comboEl.classList.remove('hit'); void o.comboEl.offsetWidth; o.comboEl.classList.add('hit', 'show'); } text(o.comboD, `${Math.round(d)} damage`); o.comboT = 0.9; o.combo = n; } else if (o.combo) { if ((o.comboT -= dt) <= 0) { o.combo = 0; o.comboEl.classList.remove('show', 'hit'); } }
    }
    if (train) { const f = state.fighters[0], mv = f.move; if (mv && mv !== train._m) { text(train._v[0], mv.name || mv.id); text(train._v[1], mv.startup ?? '-'); text(train._v[2], mv.active ?? '-'); text(train._v[3], mv.recovery ?? '-'); } train._m = mv; const b = f.combo || 0; if (b > (train._b || 0)) { train._b = b; text(train._v[4], b); } }
  }

  function call(i, t, c = '') { if (!S) return; const n = h(`div.call${c ? '.' + c : ''}`, null, t); const box = S[i]?.calls; if (!box) return; box.append(n); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => n.remove(), 1300); }
  function announce(t, sub = '', c = '', ms = 1300) { if (!el || (ann.classList.contains('show') && ann.firstChild.textContent === t)) return; clearTimeout(annT); ann.className = 'hd-ann'; ann.firstChild.textContent = t; annSub.textContent = sub; void ann.offsetWidth; ann.className = `hd-ann show ${c}`; annT = setTimeout(() => { ann.className = 'hd-ann'; }, ms); }
  let capT = 0;
  function caption(i, t, sub) { if (!el) return; clearTimeout(capT); cap.firstChild.textContent = t; cap.lastChild.textContent = sub || ''; cap.className = `hd-cap cap-${i}`; cap.style.setProperty('--g', S[i].el.style.getPropertyValue('--g')); void cap.offsetWidth; cap.classList.add('show'); capT = setTimeout(() => cap.classList.remove('show'), 1700); }

  function event(e) {
    if (!el) return;
    switch (e.type) {
      case 'round': first = false; S.forEach((o) => { o.combo = 0; o.comboEl.classList.remove('show'); }); { const n = e.n ?? round, w = st?.wins || [0, 0], need = opt.rounds ?? 2; announce(need > 1 && w[0] === need - 1 && w[1] === need - 1 ? 'Final round' : `Round ${ORD[n] || n}`, '', 'an-round', 1400); } break;
      case 'fight': announce('Fight!', '', 'an-fight', 800); break;
      case 'hit': if (!first && e.by != null) { first = true; if (!opt.training) call(e.by, 'First strike', 'c-first'); } if (e.counter && e.by != null) call(e.by, 'Counter', 'c-counter'); break;
      case 'guardbreak': call(e.by ?? (e.on != null ? 1 - e.on : 0), 'Guard break', 'c-break'); break;
      case 'tech': call(e.by ?? e.on ?? 0, 'Tech', 'c-tech'); if (e.by == null && e.on == null) call(1, 'Tech', 'c-tech'); break;
      case 'ascend': { const c = S[e.by]?.c; if (c) caption(e.by, c.form.name, c.form.epithet); } break;
      case 'super': { const f = st?.fighters[e.by]; if (S[e.by]) caption(e.by, e.name || f?.move?.name || 'Final front', f?.mode === 'form' ? 'Final front' : S[e.by].c.short); } break;
      case 'ko': announce('Knocked flat', '', 'an-ko', 1700); break;
      case 'timeup': announce('Time up', '', 'an-ko', 1500); break;
      case 'roundEnd': case 'matchEnd': { const w = e.type === 'matchEnd' ? e.winner ?? st?.matchWinner : e.winner ?? st?.winner; if (w === 'draw') announce('Dead calm', 'Neither front moved', 'an-win', 1800); else if (w === 0 || w === 1) announce(`${S[w].c.short} wins`, st && st.fighters[w].hp >= st.fighters[w].maxHp ? 'Bone dry. Not a scratch' : '', 'an-win', 2000); } break;
    }
  }
  return { show, update, event, hide: () => hide(false), onReady(f) { ui = f; }, get visible() { return !!el; } };
}
