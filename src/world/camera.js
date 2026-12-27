// Fighting camera. Frames both fighters, reserves the top of the screen for the HUD, and handles cinematic beats.
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (t) => t * t * (3 - 2 * t);
const DUR = { ko: 2.6 };

export function createCamera(aspect = 16 / 9) {
  const camera = new THREE.PerspectiveCamera(30, aspect, 0.1, 400);
  const pos = new THREE.Vector3(0, 1.9, 9), look = new THREE.Vector3(0, 1.4, 0), tp = new THREE.Vector3(), tl = new THREE.Vector3();
  let mode = 'fight', data = null, modeT = 0, auto = false, trauma = 0, punch = 0, punchX = 0, lastX = 0, sway = 0, snap = true, height = [1.8, 1.8];
  let formT = 0, shakeK = 1, req = 'fight', reqData = null, tanV = 0.27, tanH = 0.48;

  function setAspect(a) { camera.aspect = a; }
  function lens() {
    const a = camera.aspect || 1.78, half = clamp(Math.atan(0.47 / a), 14 * Math.PI / 180, 29 * Math.PI / 180);
    tanV = Math.tan(half); tanH = tanV * a; const f = half * 360 / Math.PI;
    if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; } camera.updateProjectionMatrix();
  }
  // Fractions of the screen kept free below the floor line and above the heads.
  const tall = () => clamp((1.25 - camera.aspect) / 0.6, 0, 1);

  function fightPose(state) {
    const [a, b] = state?.fighters || [], p = tall();
    if (!a || !b) { tp.set(0, 1.9, 9); tl.set(0, 1.5, 0); return; }
    [a, b].forEach((f, i) => { height[i] = f.mode === 'form' ? 3.45 : 1.85; });
    const form = Math.max(height[0], height[1]) > 2.5, gap = Math.abs(a.x - b.x), mid = (a.x + b.x) / 2;
    const margin = lerp(form ? 2.1 : 1.45, form ? 1.35 : 0.85, p), halfW = Math.max(gap / 2 + margin, lerp(form ? 4.4 : 3.7, form ? 2.6 : 2, p));
    const top = Math.max(a.y * 0.92 + height[0], b.y * 0.92 + height[1]), fb = lerp(0.15, 0.36, p), ft = lerp(0.19, 0.16, p);
    const H = Math.max(halfW / tanH * 2 * tanV, top / (1 - fb - ft)), d = H / 2 / tanV;
    const cy = H * (0.5 - fb), x = clamp(mid, -5.6, 5.6);
    tl.set(x, cy, 0); tp.set(x, cy + d * 0.075, d);
  }
  function focusPose(f, h, tightness, ox, oy) { // frame a single subject of height h
    const d = Math.max(h * tightness / tanV, h * tightness * 0.8 / tanH) * 0.5;
    tl.set(f.x, f.y + h * 0.56, 0); tp.set(f.x + ox * d, Math.max(0.3, f.y + h * 0.56 + oy * d), d);
  }

  function setMode(m, d = null) {
    if (m === 'fight' && auto && mode === 'ascend') { req = m; reqData = d; return; } // let the transformation shot finish
     if (m === req && d === reqData) return; req = m; reqData = d; if (m !== mode) modeT = 0; mode = m; data = d; auto = false; if (m === 'select' && d?.snap) snap = true; }
  function autoMode(m, idx) { mode = m; data = { idx }; modeT = 0; auto = true; }
  const subject = (state) => state?.fighters?.[data?.idx ?? data?.by ?? data?.on ?? 0];

  function update(dt, state, events, time = 0) {
    dt = Math.min(dt, 0.1); lens(); modeT += dt;
    for (const e of events || []) {
      if (e.type === 'hit') { trauma += [0, 0.12, 0.28, 0.5][e.power] || 0.12; if (e.power >= 3 || e.counter) { punch = Math.max(punch, e.power >= 3 ? 0.13 : 0.08); punchX = e.x ?? lastX; } }
      else if (e.type === 'block') trauma += 0.05 * (e.power || 1);
      else if (e.type === 'guardbreak') { trauma += 0.4; punch = 0.1; } else if (e.type === 'wallbounce') trauma += 0.45;
      else if (e.type === 'super' && mode !== 'select') { autoMode('super', e.by); trauma += 0.15; } else if (e.type === 'ascend' && mode !== 'select') { autoMode('ascend', e.by); }
      else if (e.type === 'ko' && mode !== 'select') { autoMode('ko', e.on); trauma += 0.7; punch = 0.12; }
      else if (e.type === 'round' && (mode === 'ko')) { mode = 'fight'; auto = false; }
    }
    if (auto && (mode === 'super' ? modeT > 0.2 && !(state?.superFreeze > 0) : mode === 'ascend' ? formT > 0.55 || modeT > 2 || (modeT > 0.4 && subject(state)?.state !== 'ascend' && formT === 0) : modeT > (DUR[mode] ?? 1))) { mode = 'fight'; auto = false; }
    trauma = Math.min(trauma, 1);

    let kp = 5.5, kl = 7; const f = subject(state);
    if (mode === 'ascend' && f) { if (f.mode === 'form') formT += dt; else formT = 0; } else formT = 0;
    if (mode === 'select' && data) { // focus.w: half-width that must stay visible, for two-person shots on narrow screens
      if (data.focus) { const h = data.focus.h || 1.8, d = Math.max(h * 0.68 / tanV, (data.focus.w ?? h * 0.5) / tanH); tl.set(data.focus.x || 0, h * 0.5, 0); tp.set((data.focus.x || 0) + Math.sin(time * 0.3) * 0.12, h * 0.56, d); }
      else { tp.set(data.x ?? 0, data.y ?? 1.6, data.z ?? 6); tl.set(data.lookX ?? data.x ?? 0, data.lookY ?? 1.2, data.lookZ ?? 0); tp.x += Math.sin(time * 0.3) * 0.08; tp.y += Math.sin(time * 0.23) * 0.03; }
      kp = kl = 5;
    } else if (mode === 'super' && f) {
      const side = f.facing || 1, h = f.mode === 'form' ? 3.4 : 1.8; focusPose(f, h, 1.28 - 0.1 * Math.min(modeT, 1), side * 0.42, -0.1); tl.x += side * h * 0.18; kp = 13; kl = 15;
    } else if (mode === 'ascend' && f) {
      const u = ease(clamp(formT / 0.3, 0, 1)), h = lerp(1.8, 3.7, u); focusPose(f, h, lerp(1.3, 1.8, u), (f.facing || 1) * lerp(0.3, 0.12, u), lerp(-0.1, -0.06, u)); kp = 9; kl = 10;
      if (formT > 0 && formT <= dt * 1.5) trauma = Math.max(trauma, 0.75);
    } else if (mode === 'ko' && f) {
      const h = f.mode === 'form' ? 3.2 : 1.9, w = state.fighters[1 - f.idx] || f; fightPose(state); const u = 0.55; const cx = lerp((f.x + w.x) / 2, f.x, 0.35);
      tp.set(lerp(tp.x, cx, u) + Math.sin(modeT * 0.55) * 1.1, tp.y * 0.72, tp.z * 0.8); tl.set(lerp(tl.x, cx, u), Math.max(h * 0.42, tl.y * 0.8), 0); kp = 3.5; kl = 4;
    } else if (mode === 'intro') {
      fightPose(state); const u = ease(clamp(modeT / (data?.duration || 2.2), 0, 1)); tp.x += lerp(-3.2, 0, u); tp.y += lerp(2.6, 0, u); tp.z += lerp(5, 0, u); tl.y += lerp(1.5, 0, u); kp = 9; kl = 9; if (modeT < 0.05) snap = true;
    } else {
      fightPose(state); const out = tp.z > pos.z; kp = out ? 8 : 3.2; kl = 7.5;
    }
    // Parallax drift: the camera leans with sideways motion, and idles with a slow figure of eight.
    const vx = (tl.x - lastX) / Math.max(dt, 1e-3); lastX = tl.x; sway += (clamp(vx * 0.05, -0.35, 0.35) - sway) * Math.min(1, dt * 3);
    if (mode === 'fight') { tp.x += sway + Math.sin(time * 0.31) * 0.1; tp.y += Math.sin(time * 0.43) * 0.035; }
    if (snap) { pos.copy(tp); look.copy(tl); snap = false; }
    else { pos.x += (tp.x - pos.x) * (1 - Math.exp(-kl * dt)); pos.y += (tp.y - pos.y) * (1 - Math.exp(-kp * dt)); pos.z += (tp.z - pos.z) * (1 - Math.exp(-kp * dt));
      look.x += (tl.x - look.x) * (1 - Math.exp(-kl * dt)); look.y += (tl.y - look.y) * (1 - Math.exp(-(mode === 'fight' ? kp : kl) * dt)); look.z += (tl.z - look.z) * (1 - Math.exp(-kl * dt)); }

    punch *= Math.exp(-dt * 6.5); trauma = Math.max(0, trauma - dt * 1.7);
    const q = trauma * trauma * shakeK, s = time * 34, scale = 0.035 * pos.z;
    const nx = (Math.sin(s * 1.1) + Math.sin(s * 1.73 + 1)) * 0.5, ny = (Math.sin(s * 1.37 + 2) + Math.sin(s * 0.91 + 4)) * 0.5;
    camera.position.set(lerp(pos.x, punchX, punch * 0.6) + nx * q * scale, pos.y + ny * q * scale, pos.z * (1 - punch));
    camera.position.y = Math.max(0.28, camera.position.y);
    camera.up.set(0, 1, 0); camera.lookAt(lerp(look.x, punchX, punch * 0.6) + nx * q * scale * 0.6, look.y + ny * q * scale * 0.6, look.z);
    camera.rotateZ(Math.sin(s * 0.83 + 3) * q * 0.03); camera.updateMatrixWorld();
  }
  return { camera, update, setMode, setAspect, resize: setAspect, setShake: (k) => { shakeK = k; }, shake: (n = 0.3) => { trauma = Math.min(1, trauma + n); }, punch: (n = 0.1, x = lastX) => { punch = Math.max(punch, n); punchX = x; }, cut: () => { snap = true; }, get mode() { return mode; } };
}
