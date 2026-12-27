// Hand-drawn face decals. One small atlas per fighter: six expressions, drawn once, swapped by UV offset.
import * as THREE from 'three';
export const EXPR = { neutral: 0, blink: 1, attack: 2, hurt: 3, win: 4, ko: 5 };
const C = 384, INK = '#0b0d1a';
const css = (h, a = 1) => `rgba(${h >> 16 & 255},${h >> 8 & 255},${h & 255},${a})`;

// f: { iris, brow, eyeW, eyeH, tilt, lid, lash, browW, browH, browTilt, mouth, lip, blush, frost, age, stubble, paint, gapX, eyeY }
export function drawFace(f) {
  const cv = document.createElement('canvas'); cv.width = C * 3; cv.height = C * 2;
  const g = cv.getContext('2d'); g.lineCap = g.lineJoin = 'round';
  const q = { iris: 0x553311, brow: 0x221111, eyeW: 48, eyeH: 40, tilt: 0.06, lid: 0.12, lash: 1, browW: 13, browTilt: 0.1, browY: 0, mouth: 'smirk', mouthW: 34, gapX: 82, eyeY: 188, mouthY: 294, skin: 0xffccaa, lip: null, ...f }; q.eyeW *= 1.12; q.eyeH *= 1.18; q.mouthW *= 1.12;
  for (const k in EXPR) { const i = EXPR[k]; g.save(); g.beginPath(); g.rect((i % 3) * C, (i / 3 | 0) * C, C, C); g.clip(); g.translate((i % 3) * C, (i / 3 | 0) * C); cell(g, q, k); g.restore(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(1 / 3, 1 / 2); return t;
}

function cell(g, q, ex) {
  const sh = (a) => css(mul(q.skin, 0.62), a);
  if (q.blush) for (const s of [-1, 1]) { g.fillStyle = css(q.blush, 0.5); g.beginPath(); g.ellipse(192 + s * 112, 246, 34, 19, s * -0.15, 0, 7); g.fill();
    g.strokeStyle = css(mul(q.blush, 0.8), 0.8); g.lineWidth = 4; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(192 + s * 112 + k * 14 + 5, 238); g.lineTo(192 + s * 112 + k * 14 - 5, 254); g.stroke(); } }
  if (q.age) { g.strokeStyle = sh(0.9); g.lineWidth = 5;
    for (const s of [-1, 1]) { line(g, 192 + s * 44, 250, 192 + s * 62, 272, 192 + s * 58, 296);
      if (q.age > 1) { line(g, 192 + s * 60, 226, 192 + s * 84, 238, 192 + s * 112, 226); line(g, 192 + s * 136, 186, 192 + s * 146, 182, 192 + s * 154, 172); line(g, 192 + s * 136, 200, 192 + s * 146, 204, 192 + s * 154, 206); } }
    if (q.age > 1) { line(g, 140, 84, 192, 74, 244, 84); line(g, 152, 104, 192, 96, 232, 104); } }
  if (q.bags) { g.strokeStyle = sh(0.85); g.lineWidth = 5; for (const s of [-1, 1]) line(g, 192 + s * (q.gapX - 34), q.eyeY + q.eyeH * 0.9 + 6, 192 + s * q.gapX, q.eyeY + q.eyeH * 0.9 + 18, 192 + s * (q.gapX + 36), q.eyeY + q.eyeH * 0.9 + 4); }
  if (q.freckles) { g.fillStyle = sh(0.75); for (const s of [-1, 1]) for (const [x, y] of [[62, 238], [80, 246], [98, 236], [72, 256], [92, 258]]) { g.beginPath(); g.arc(192 + s * x, y, 4, 0, 7); g.fill(); } }
  if (q.plaster) { g.save(); g.translate(192 - 104, 256); g.rotate(-0.35); g.fillStyle = css(q.plaster); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.roundRect(-32, -13, 64, 26, 10); g.fill(); g.stroke(); g.restore(); }

  for (const s of [-1, 1]) eye(g, q, ex, s);
  { g.strokeStyle = sh(0.95); g.lineWidth = 6; const w = q.noseW || 15; line(g, 192 - w, 250, 192 - 2, 262, 192 + w, 251); }
  mouth(g, q, ex);
  if (q.beauty) { g.fillStyle = INK; g.beginPath(); g.arc(192 + 66, 262, 5.5, 0, 7); g.fill(); }
}
const mul = (h, k) => ((h >> 16 & 255) * k << 16) | ((h >> 8 & 255) * k << 8) | (h & 255) * k;
function line(g, x0, y0, x1, y1, x2, y2) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x1, y1, x2, y2); g.stroke(); }

function eye(g, q, ex, s) {
  const x = 192 + s * q.gapX, y = q.eyeY, W = q.eyeW, wide = ex === 'attack' ? 1.08 : 1;
  let H = q.eyeH * wide, lid = q.lid;
  if (ex === 'attack') lid += 0.16;
  g.save(); g.translate(x, y); g.scale(s, 1); // authored for the eye whose outer corner points +x
  // brow
  const raise = ex === 'hurt' ? -12 : ex === 'win' ? -14 : ex === 'attack' ? 12 : ex === 'ko' ? -10 : 0;
  const bt = ex === 'attack' ? 0.42 : ex === 'hurt' ? -0.42 : ex === 'ko' ? -0.4 : ex === 'win' ? -0.05 : q.browTilt;
  g.save(); g.translate(2, -q.eyeH - 27 + raise + q.browY); g.rotate(-bt); g.fillStyle = css(q.brow); g.beginPath();
  const bw = W * (q.browL || 1.1), th = q.browW; g.moveTo(-bw * 0.82, th * 0.55); g.quadraticCurveTo(-bw * 0.8, -th * 0.6, -bw * 0.45, -th * 0.75); g.quadraticCurveTo(bw * 0.35, -th * 1.7, bw * 1.02, th * 0.35); g.quadraticCurveTo(bw * 0.3, -th * 0.2, -bw * 0.82, th * 0.55);
  g.fill(); g.restore();
  if (ex === 'blink' || ex === 'ko' || ex === 'win' && !q.openWin || ex === 'hurt') {
    g.strokeStyle = INK; g.lineWidth = 11; g.beginPath();
    if (ex === 'win') { g.moveTo(-W * 0.85, 8); g.quadraticCurveTo(0, -H * 1.05, W * 0.9, 6); }
    else if (ex === 'hurt') { g.lineWidth = 12; g.moveTo(W * 0.85, -H * 0.55); g.lineTo(-W * 0.6, 2); g.lineTo(W * 0.85, H * 0.5); }
    else { g.moveTo(-W * 0.85, 4); g.quadraticCurveTo(0, H * 0.6, W * 0.95, 0); }
    g.stroke();
    if (q.lash > 1 && ex !== 'hurt') { g.lineWidth = 7; g.beginPath(); g.moveTo(W * 0.85, 4); g.lineTo(W * 1.18, -6); g.stroke(); }
    g.restore(); return;
  }
  g.rotate(-q.tilt);
  const shape = () => { g.beginPath(); g.moveTo(-W * 0.95, H * 0.22); g.bezierCurveTo(-W * 0.7, -H * 0.85, W * 0.45, -H * 1.35, W * 0.98, -H * 0.12); g.bezierCurveTo(W * 0.85, H * 0.8, -W * 0.45, H * 1.05, -W * 0.95, H * 0.22); };
  g.save(); shape(); g.clip();
  g.fillStyle = '#fffdf6'; g.fillRect(-90, -90, 180, 180);
  const R = H * (q.irisR || 0.8) * (ex === 'attack' ? 0.86 : 1), ix = s * 9; // both irises drift toward the opponent (texture is flipped with facing)
  g.fillStyle = css(mul(q.iris, 0.62)); ell(g, ix, 0, R * 0.86, R); g.fillStyle = css(q.iris); ell(g, ix, R * 0.24, R * 0.7, R * 0.68);
  g.fillStyle = INK; ell(g, ix, 0, R * 0.4, R * 0.47); g.lineWidth = 5; g.strokeStyle = INK; g.beginPath(); g.ellipse(ix, 0, R * 0.86, R, 0, 0, 7); g.stroke();
  g.fillStyle = 'rgba(11,13,26,.2)'; g.fillRect(-90, -90, 180, 90 - H * 0.5); // lid shadow
  if (lid > 0) { g.fillStyle = css(mul(q.skin, 0.84)); g.save(); g.rotate(ex === 'attack' ? 0.2 : 0); g.fillRect(-100, -100, 200, 100 - H + H * 1.5 * lid); g.fillStyle = INK; g.fillRect(-100, -H + H * 1.5 * lid - 1, 200, 8); g.restore(); }
  g.fillStyle = '#fff'; ell(g, ix - s * R * 0.34, -R * 0.3, R * 0.27, R * 0.3); ell(g, ix + s * R * 0.32, R * 0.42, R * 0.13, R * 0.13);
  g.restore();
  // upper lash line, tapering
  g.fillStyle = INK; g.beginPath(); g.moveTo(-W * 1.0, H * 0.26); g.bezierCurveTo(-W * 0.72, -H * 0.9, W * 0.45, -H * 1.42, W * 1.02, -H * 0.1);
  g.lineTo(W * (q.lash > 1 ? 1.32 : 1.08), -H * (q.lash > 1 ? 0.42 : 0.02)); g.bezierCurveTo(W * 0.5, -H * 1.85 - 2, -W * 0.78, -H * 1.22, -W * 1.0, H * 0.26); g.fill();
  if (q.lash > 2) { g.lineWidth = 7; g.strokeStyle = INK; g.beginPath(); g.moveTo(W * 0.7, -H * 0.8); g.lineTo(W * 1.08, -H * 1.15); g.stroke(); }
  g.lineWidth = 4; g.strokeStyle = 'rgba(11,13,26,.75)'; g.beginPath(); g.moveTo(W * 0.9, H * 0.15); g.bezierCurveTo(W * 0.7, H * 0.82, -W * 0.1, H * 0.95, -W * 0.45, H * 0.68); g.stroke();
  g.restore();
}
const ell = (g, x, y, a, b) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };

function mouth(g, q, ex) {
  const x = 192, y = q.mouthY, W = q.mouthW; g.strokeStyle = INK; g.lineWidth = 9;
  const open = (w, h, teeth, up = 0.25) => {
    const m = new Path2D(); m.moveTo(x - w, y - h * up); m.quadraticCurveTo(x, y - h * up * (up > 0 ? 0.2 : -2), x + w, y - h * up); m.bezierCurveTo(x + w * 0.9, y + h, x - w * 0.9, y + h, x - w, y - h * up); m.closePath();
    g.fillStyle = '#5a1420'; g.fill(m); g.save(); g.clip(m); if (teeth) { g.fillStyle = '#fffdf6'; g.fillRect(x - w, y - h, w * 2, h * (0.92 + teeth * 0.3)); } g.fillStyle = '#e0626a'; ell(g, x, y + h * 0.78, w * 0.55, h * 0.4); g.restore(); g.lineWidth = 8; g.stroke(m);
  };
  if (q.mouth === 'none') return;
  if (ex === 'attack') return q.calm ? (g.beginPath(), g.moveTo(x - W * 0.7, y + 3), g.quadraticCurveTo(x, y - 7, x + W * 0.7, y + 3), g.stroke()) : open(W * 1.15, 44, 0.5);
  if (ex === 'hurt') { g.beginPath(); g.roundRect(x - W, y - 15, W * 2, 32, 13); g.fillStyle = '#fffdf6'; g.fill(); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(x - W, y); g.lineTo(x + W, y); for (let k = -1; k < 2; k++) { g.moveTo(x + k * W * 0.5, y - 14); g.lineTo(x + k * W * 0.5, y + 16); } g.stroke(); return; }
  if (ex === 'ko') { g.fillStyle = '#5a1420'; g.beginPath(); g.ellipse(x, y + 4, W * 0.5, 19, 0, 0, 7); g.fill(); g.stroke(); return; }
  if (ex === 'win' && !q.calm) return open(W * 1.25, 46, 0.4);
  if (q.lip && q.mouth !== 'dazzle') { g.fillStyle = css(q.lip); g.beginPath(); g.moveTo(x - W * 0.9, y); g.quadraticCurveTo(x - W * 0.3, y - 17, x, y - 9); g.quadraticCurveTo(x + W * 0.3, y - 17, x + W * 0.9, y); g.quadraticCurveTo(x, y + 25, x - W * 0.9, y); g.fill(); }
  g.beginPath();
  switch (q.mouth) {
    case 'dazzle': g.moveTo(x - W * 1.5, y - 20); g.quadraticCurveTo(x, y - 6, x + W * 1.5, y - 20); g.quadraticCurveTo(x + W * 0.8, y + 25, x, y + 25); g.quadraticCurveTo(x - W * 0.8, y + 25, x - W * 1.5, y - 20); g.closePath(); g.fillStyle = '#fffdf6'; g.fill(); g.stroke(); g.lineWidth = 3; g.strokeStyle = 'rgba(11,13,26,.35)'; g.beginPath(); for (let k = -2; k < 3; k++) { g.moveTo(x + k * W * 0.42, y - 12); g.lineTo(x + k * W * 0.4, y + 16 - k * k * 3); } g.moveTo(x - W * 1.1, y + 2); g.quadraticCurveTo(x, y + 10, x + W * 1.1, y + 2); g.stroke(); g.lineWidth = 6; g.strokeStyle = INK; for (const s of [-1, 1]) line(g, x + s * (W * 1.5 + 2), y - 30, x + s * (W * 1.5 + 9), y - 20, x + s * (W * 1.5 + 3), y - 10); return;
    case 'grin': g.moveTo(x - W * 1.2, y - 12); g.quadraticCurveTo(x, y + 26, x + W * 1.25, y - 18); g.quadraticCurveTo(x, y + 6, x - W * 1.2, y - 12); g.fillStyle = '#fffdf6'; g.fill(); break;
    case 'smirk': g.moveTo(x - W * 0.9, y + 3); g.quadraticCurveTo(x + W * 0.2, y + 12, x + W, y - 9); break;
    case 'flat': g.moveTo(x - W * 0.8, y); g.lineTo(x + W * 0.8, y); break;
    case 'frown': g.moveTo(x - W * 0.8, y + 6); g.quadraticCurveTo(x, y - 8, x + W * 0.8, y + 6); break;
    case 'gentle': g.moveTo(x - W * 0.8, y - 3); g.quadraticCurveTo(x, y + 14, x + W * 0.8, y - 3); break;
    case 'unsure': g.moveTo(x - W * 0.8, y + 4); g.quadraticCurveTo(x - W * 0.3, y - 7, x, y + 1); g.quadraticCurveTo(x + W * 0.4, y + 9, x + W * 0.85, y - 3); break;
  }
  g.stroke(); g.lineWidth = 4; g.strokeStyle = 'rgba(11,13,26,.4)'; g.beginPath(); g.moveTo(x - 14, y + 26); g.lineTo(x + 14, y + 26); g.stroke();
}
