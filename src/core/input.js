// Keyboard + gamepad -> fight bitmasks (held) and menu presses (edge, with repeat for directions).
const B = { LEFT: 1, RIGHT: 2, UP: 4, DOWN: 8, LIGHT: 16, HEAVY: 32, SPECIAL: 64, ASCEND: 128, GRAB: 256 };
const P1 = { KeyA: B.LEFT, KeyD: B.RIGHT, KeyW: B.UP, KeyS: B.DOWN, KeyF: B.LIGHT, KeyG: B.HEAVY, KeyH: B.SPECIAL, KeyT: B.ASCEND, KeyR: B.GRAB };
const P2 = { ArrowLeft: B.LEFT, ArrowRight: B.RIGHT, ArrowUp: B.UP, ArrowDown: B.DOWN, KeyK: B.LIGHT, KeyL: B.HEAVY, Semicolon: B.SPECIAL, KeyO: B.ASCEND, KeyI: B.GRAB };
const MENU = { KeyW: ['up', 0], KeyS: ['down', 0], KeyA: ['left', 0], KeyD: ['right', 0], KeyF: ['ok', 0], KeyG: ['back', 0], KeyH: ['alt', 0],
  ArrowUp: ['up', 1], ArrowDown: ['down', 1], ArrowLeft: ['left', 1], ArrowRight: ['right', 1], KeyK: ['ok', 1], KeyL: ['back', 1], Semicolon: ['alt', 1],
  Enter: ['ok', 0], NumpadEnter: ['ok', 1], Escape: ['back', 0], Space: ['ok', 0] };
export function createInput({ onMenu, onPause, onAny }) {
  const held = new Set(); let twoPlayers = false, fighting = false;
  const pads = new Map();
  const typing = (e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || '');
  addEventListener('keydown', (e) => {
    onAny?.();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (typing(e) && !/^(Escape|Arrow(Up|Down)|Enter)$/.test(e.code)) return;
    const known = P1[e.code] || P2[e.code] || MENU[e.code];
    if (known) e.preventDefault();
    if (!e.repeat) held.add(e.code);
    if (fighting) { if (!e.repeat && (e.code === 'Escape' || e.code === 'Enter')) onPause(); return; }
    const m = MENU[e.code];
    if (m && !(e.repeat && /ok|back|alt/.test(m[0]))) onMenu(m[0], twoPlayers ? m[1] : 0);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  function padMask(gp) {
    const b = (i) => gp.buttons[i]?.pressed, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; let m = 0;
    if (b(14) || ax < -0.45) m |= B.LEFT; if (b(15) || ax > 0.45) m |= B.RIGHT;
    if (b(12) || ay < -0.6 || b(0)) m |= B.UP; if (b(13) || ay > 0.5) m |= B.DOWN;
    if (b(2)) m |= B.LIGHT; if (b(3)) m |= B.HEAVY; if (b(1)) m |= B.SPECIAL; if (b(4) || b(5)) m |= B.GRAB; if (b(7) || b(6)) m |= B.ASCEND;
    return m;
  }
  return {
    B,
    setTwoPlayers(v) { twoPlayers = v; }, setFighting(v) { fighting = v; },
    // Called once per rendered frame: turns gamepads into menu presses.
    poll(now) {
      const list = [...(navigator.getGamepads?.() || [])].filter((g) => g?.connected); let n = 0;
      for (const gp of list) {
        const player = twoPlayers ? Math.min(n, 1) : 0; n++;
        const st = pads.get(gp.index) || { prev: {}, next: {} }; pads.set(gp.index, st);
        st.mask = padMask(gp);
        const b = (i) => !!gp.buttons[i]?.pressed;
        const cur = { up: b(12) || gp.axes[1] < -0.6, down: !!(st.mask & B.DOWN), left: !!(st.mask & B.LEFT), right: !!(st.mask & B.RIGHT), ok: b(0), back: b(1), alt: b(3), start: b(9) };
        for (const k in cur) {
          const fresh = cur[k] && !st.prev[k], dir = /up|down|left|right/.test(k);
          if (fresh) st.next[k] = now + 380;
          const rep = dir && cur[k] && now > st.next[k];
          if (rep) st.next[k] = now + 110;
          if (!(fresh || rep)) continue;
          onAny?.();
          if (k === 'start') { if (fighting) onPause(); else onMenu('ok', player); } else if (!fighting) onMenu(k, player);
        }
        st.prev = cur;
      }
      this.padMasks = list.map((g) => pads.get(g.index).mask);
    },
    padMasks: [],
    // One player may use either key set and any pad. With two, pad 1 is P1 if two pads are present, else P2.
    masks() {
      let a = 0, b = 0; for (const c of held) { a |= P1[c] || 0; b |= P2[c] || 0; }
      const p = this.padMasks;
      if (!twoPlayers) return [p.reduce((x, y) => x | y, a | b), 0];
      if (p.length >= 2) { a |= p[0]; b |= p[1]; } else if (p.length) b |= p[0];
      return [a, b];
    },
    clear() { held.clear(); },
  };
}
