// Printed weather chart artwork: live isobar charts, front symbols, dials, the logo, stage vignettes. All original, all procedural.
import { h, clamp, reduced } from './dom.js';
export const INK = '#0b0d1a', PAPER = '#f4ead2', CORAL = '#ff5b45', TEAL = '#17a398', YELLOW = '#ffc93c';

// ---------- live isobar chart ----------
// region: { side: 'left'|'bottom'|'top'|'full'|'none', at: 0..1, slant } or (w,h) => region. Paper fills the region, its edge is a stationary front.
export function createChart(host, { region = { side: 'full' }, cells, seed = 1, live = true, over = 0.22, dark = false, quiet = false } = {}) {
  const cv = h('canvas.chart', { 'aria-hidden': 'true' }); host.prepend(cv);
  const g = cv.getContext('2d'); let W = 0, H = 0, k = 1, dead = false, raf = 0, last = 0, t0 = seed * 10;
  const base = cells || [[0.12, 0.2, 1, 0.26], [0.8, 0.75, -1.15, 0.24], [0.55, 0.1, -0.5, 0.2], [0.3, 0.95, 0.7, 0.22], [0.95, 0.15, 0.8, 0.2]];
  function size() {
    const r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5);
    W = Math.max(1, host.clientWidth || r.width); H = Math.max(1, host.clientHeight || r.height); k = clamp(Math.min(W, H) / 900, 0.5, 1.6);
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(t0);
  }
  function edge(rg, t) { // polyline of the front, paper on its left (side left) / below (side bottom)
    const p = [], n = 64, sl = rg.slant ?? 0.1;
    for (let i = 0; i <= n; i++) {
      const u = i / n, wob = Math.sin(u * 5.2 + seed + t * 0.25) * 0.02 + Math.sin(u * 9.7 - t * 0.18 + seed * 2) * 0.009;
      if (rg.side === 'left') p.push([W * (rg.at + wob - sl * (u - 0.5)), -20 + u * (H + 40)]);
      else p.push([-20 + (1 - u) * (W + 40), H * (rg.at + (rg.side === 'top' ? -1 : 1) * wob - sl * (u - 0.5))]);
    }
    return p;
  }
  function shape(p, rg, dx, dy) {
    g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + dx, y + dy));
    if (rg.side === 'left') { g.lineTo(-40, H + 40); g.lineTo(-40, -40); } else if (rg.side === 'top') { g.lineTo(-40, -60); g.lineTo(W + 40, -60); } else { g.lineTo(-40, H + 60); g.lineTo(W + 40, H + 60); }
    g.closePath();
  }
  function isobars(t, ink, alpha, off) {
    const c = clamp(Math.min(W, H) / 60, 9, 18), nx = Math.ceil(W / c) + 1, ny = Math.ceil(H / c) + 1, asp = W / H, sc = Math.min(1.5, Math.max(1, asp) / 1.5);
    const hs = base.map(([x, y, a, s], i) => [(x + Math.sin(t * 0.09 + i * 2 + seed) * 0.025) * asp, y + Math.cos(t * 0.07 + i * 1.7 + seed) * 0.03, a, 1 / (2 * (s * (sc + 0.25)) ** 2)]);
    const f = new Float32Array(nx * ny);
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
      const x = (i * c) / H, y = (j * c) / H; let v = (x / asp - y) * 0.35;
      for (const m of hs) { const dx = x - m[0], dy = y - m[1]; v += m[2] * Math.exp(-(dx * dx + dy * dy) * m[3]); }
      f[q] = v;
    }
    const path = new Path2D(), bold = new Path2D(), step = 0.115;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const q = j * nx + i, a = f[q], b = f[q + 1], d = f[q + nx], e = f[q + nx + 1], lo = Math.min(a, b, d, e), hi = Math.max(a, b, d, e);
      for (let L = Math.ceil(lo / step); L * step < hi; L++) {
        const l = L * step, p = L % 4 === 0 ? bold : path, pt = [];
        if ((a < l) !== (b < l)) pt.push(i + (l - a) / (b - a), j);
        if ((b < l) !== (e < l)) pt.push(i + 1, j + (l - b) / (e - b));
        if ((d < l) !== (e < l)) pt.push(i + (l - d) / (e - d), j + 1);
        if ((a < l) !== (d < l)) pt.push(i, j + (l - a) / (d - a));
        for (let z = 0; z + 3 < pt.length; z += 4) { p.moveTo(pt[z] * c, pt[z + 1] * c); p.lineTo(pt[z + 2] * c, pt[z + 3] * c); }
      }
    }
    g.save(); g.lineCap = 'round';
    if (off) { // halftone tint round the lows, then coral ink out of register
      const s = Math.max(7, 9 * k), dots = new Path2D();
      for (let y = 0, r = 0; y < H; y += s * 0.87, r++) for (let x = r % 2 ? s / 2 : 0; x < W; x += s) {
        const v = f[Math.min(ny - 1, Math.round(y / c)) * nx + Math.min(nx - 1, Math.round(x / c))];
        if (v < -0.28) { const rad = Math.min(0.46, (-v - 0.28) * 0.55) * s; if (rad > 0.6) { dots.moveTo(x + rad, y); dots.arc(x, y, rad, 0, 6.3); } }
      }
      g.globalAlpha = 0.5; g.fillStyle = off[1]; g.fill(dots);
      g.globalAlpha = 0.75; g.strokeStyle = off[0]; g.lineWidth = 1.6 * k + 0.6; g.translate(3 * k, 2 * k); g.stroke(bold); g.translate(-3 * k, -2 * k);
    }
    g.globalAlpha = alpha; g.strokeStyle = ink; g.lineWidth = 0.8 * k + 0.3; g.stroke(path); g.lineWidth = 1.7 * k + 0.5; g.stroke(bold);
    if (off && !(quiet && W / H < 0.85)) { g.globalAlpha = 0.95; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const m of hs) { if (Math.abs(m[2]) < 0.6) continue; g.font = `${74 * k + 14}px "BZ Display"`; g.fillStyle = m[2] > 0 ? TEAL : CORAL; g.fillText(m[2] > 0 ? 'H' : 'L', m[0] * H, m[1] * H); g.font = `600 ${13 * k + 3}px "BZ Text"`; g.fillStyle = ink; g.globalAlpha = 0.6; g.fillText(Math.round(1013 + m[2] * 24), m[0] * H, m[1] * H + 50 * k + 12); g.globalAlpha = 0.95; } }
    g.restore();
  }
  function draw(t) {
    g.clearRect(0, 0, W, H);
    const rg = { at: 0.5, ...(typeof region === 'function' ? region(W, H) : region) }, paper = dark ? INK : PAPER, ink = dark ? PAPER : INK;
    const inks = dark ? ['#1f6f73', '#23263f'] : ['#f7a08a', '#f3b59c'];
    if (rg.side === 'none') return isobars(t, PAPER, over);
    if (rg.side === 'full') { g.fillStyle = paper; g.fillRect(0, 0, W, H); return isobars(t, ink, dark ? 0.35 : 0.3, inks); }
    if (over) isobars(t, PAPER, over);
    const p = edge(rg, t);
    const sx = rg.side === 'left' ? 9 * k : 0, sy = rg.side === 'left' ? 0 : rg.side === 'top' ? 9 * k : -9 * k;
    shape(p, rg, sx, sy); g.fillStyle = CORAL; g.fill();
    g.save(); shape(p, rg, 0, 0); g.fillStyle = paper; g.fill(); g.clip(); isobars(t, ink, 0.3, inks); g.restore();
    front(g, p, k, rg.side === 'top' ? 1 : -1);
  }
  function loop(n) { if (dead) return; raf = requestAnimationFrame(loop); if (n - last < 95 || document.hidden) return; last = n; t0 += 0.1; draw(t0); }
  const ro = new ResizeObserver(size); ro.observe(host); size();
  document.fonts?.load('40px "BZ Display"').then(() => !dead && draw(t0));
  if (live && !reduced()) raf = requestAnimationFrame(loop);
  return { stop() { cancelAnimationFrame(raf); dead = true; ro.disconnect(); } };
}

// Stationary front along a polyline: triangles one side, semicircles the other.
export function front(g, p, k, flip = 1, a = CORAL, b = TEAL, gap = 62) {
  g.save(); g.lineJoin = 'round'; g.lineWidth = 5 * k + 1; g.strokeStyle = INK;
  let acc = gap * k * 0.6, n = 0; const r = 15 * k + 3;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    while (acc <= L) {
      const x = x0 + ux * acc, y = y0 + uy * acc, tri = n++ % 2 === 0, s = (tri ? 1 : -1) * flip, nx = -uy * s, ny = ux * s;
      g.beginPath();
      if (tri) { g.moveTo(x - ux * r, y - uy * r); g.lineTo(x + nx * r * 1.5, y + ny * r * 1.5); g.lineTo(x + ux * r, y + uy * r); } else { const an = Math.atan2(uy, ux); g.arc(x, y, r, an, an + Math.PI, s < 0); }
      g.closePath(); g.fillStyle = tri ? a : b; g.lineWidth = 2.5 * k + 1; g.stroke(); g.fill(); acc += gap * k + 14;
    }
    acc -= L;
  }
  g.lineWidth = 5 * k + 1; g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); g.restore();
}

// ---------- svg bits ----------
const pol = (cx, cy, r, d) => { const a = ((d - 90) * Math.PI) / 180; return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`; };
export const arc = (cx, cy, r, a, b) => `M${pol(cx, cy, r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pol(cx, cy, r, b)}`;
export function ticks(cx, cy, r1, r2, a, b, n, big = 5, r3 = r2 - 6) { let d = ''; for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; d += `M${pol(cx, cy, r1, t)}L${pol(cx, cy, i % big ? r2 : r3, t)}`; } return d; }
// A straight run of front symbols, for rules and underlines.
export function frontRule(n = 8, a = CORAL, b = TEAL, ink = INK) {
  let s = ''; const w = n * 60;
  for (let i = 0; i < n; i++) { const x = i * 60 + 30; s += i % 2 ? `<path d="M${x - 15} 20a15 15 0 0 0 30 0z" fill="${b}"/>` : `<path d="M${x - 15} 20L${x} 1L${x + 15} 20z" fill="${a}"/>`; }
  return `<svg class="frule" viewBox="0 0 ${w} 38" preserveAspectRatio="xMinYMid meet">${s}<path d="M0 20H${w}" stroke="${ink}" stroke-width="5"/></svg>`;
}
export const FRONT_ICON = {
  surge: `<svg viewBox="0 0 64 40"><path d="M4 30L16 8l12 22zM36 30L48 8l12 22z" fill="${CORAL}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M0 31h64" stroke="${INK}" stroke-width="5"/></svg>`,
  eye: `<svg viewBox="0 0 64 40"><path d="M4 30a12 12 0 0 1 24 0zM36 30a12 12 0 0 1 24 0z" fill="${TEAL}" stroke="${INK}" stroke-width="3"/><path d="M0 31h64" stroke="${INK}" stroke-width="5"/></svg>`,
};
export const STORM = `<svg viewBox="0 0 40 40"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M20 20c0-3 5-3 5 1s-6 7-10 3-2-13 5-13 13 6 12 12"/><path d="M20 20c0 3-5 3-5-1M8 17c-2 9 4 17 13 17"/></g></svg>`;

export function logo(cls = '') {
  const x = 20, w = 760; // BAROMETER over ZERO; the O of ZERO is a barometer reading nothing at all
  const words = `<text x="${x}" y="176" font-size="206" textLength="${w}" lengthAdjust="spacingAndGlyphs">BAROMETER</text><text x="${x}" y="533" font-size="420" textLength="446" lengthAdjust="spacingAndGlyphs">ZER</text>`;
  const cx = 628, cy = 370;
  const ring = `<circle cx="${cx}" cy="${cy}" r="131" fill="none" stroke="currentColor" stroke-width="44"/>`;
  return `<svg class="logo ${cls}" viewBox="0 0 800 640" role="img" aria-label="Barometer Zero">
  <g font-family="BZ Display" style="font-stretch:75%"><g class="lg-c" fill="${CORAL}" color="${CORAL}" transform="translate(-9 7)">${words}${ring}</g><g class="lg-t" fill="${TEAL}" color="${TEAL}" transform="translate(9 -5)">${words}${ring}</g></g>
  <circle cx="${cx}" cy="${cy}" r="112" fill="#fff6df"/>
  <g font-family="BZ Display" fill="${INK}" color="${INK}">${words}${ring}</g>
  <path d="${ticks(cx, cy, 104, 92, -135, 135, 30, 5, 82)}" stroke="${INK}" stroke-width="4"/>
  <path d="${arc(cx, cy, 70, -135, -45)}" stroke="${CORAL}" stroke-width="12" fill="none"/><path d="${arc(cx, cy, 70, 45, 135)}" stroke="${TEAL}" stroke-width="12" fill="none"/>
  <g class="lg-needle" style="transform-origin:${cx}px ${cy}px"><path d="M${cx - 9} ${cy + 34}L${cx} ${cy - 96}L${cx + 9} ${cy + 34}z" fill="${INK}"/><circle cx="${cx}" cy="${cy}" r="17" fill="${CORAL}" stroke="${INK}" stroke-width="7"/></g>
  <path d="M14 590C160 556 300 622 470 588S700 570 786 588" fill="none" stroke="${INK}" stroke-width="9"/>
  ${[[60, 581, -9], [160, 580, 5], [262, 592, 7], [366, 598, -2], [470, 588, -11], [574, 575, -4], [680, 577, 4]].map(([px, py, r], i) => `<g transform="translate(${px} ${py}) rotate(${r})">${i % 2 ? `<path d="M-23 2a23 23 0 0 0 46 0z" fill="${TEAL}" stroke="${INK}" stroke-width="5"/>` : `<path d="M-23 -2L0 -36L23 -2z" fill="${CORAL}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`}</g>`).join('')}
  </svg>`;
}

// ---------- stage vignettes: flat print illustrations ----------
const V = {
  harbor: ['#f0803c', `<path d="M0 0h320v40Q160 66 0 34z" fill="#d95f38"/><circle cx="222" cy="86" r="34" fill="#ffd98a"/><path d="M0 92l30-8 26 6 40-10 34 10 40-6 50 8 44-10 56 8v30H0z" fill="#b5492f"/><path d="M0 112h320v68H0z" fill="#17616a"/><g stroke="#0b0d1a" stroke-width="2" stroke-linejoin="round"><path d="M4 86l10 40h112l22-46-34 6z" fill="#7a2f24"/><path d="M9 104h129" stroke="#f4ead2" stroke-width="3"/><path d="M40 86V58h44v28" fill="#f4ead2"/><path d="M36 58h52l-5-9H41z" fill="#ff5b45"/><path d="M48 66h11v9H48zM66 66h11v9H66z" fill="#17616a"/><path d="M62 49V12M62 22l34 36M62 22L26 58" fill="none"/><path d="M186 100l16 30h96l18-36-30 6z" fill="#23384a"/><path d="M191 110h117" stroke="#ff5b45" stroke-width="3"/><path d="M226 100V74h36v26" fill="#f4ead2"/><path d="M232 80h9v8h-9zM247 80h9v8h-9z" fill="#ffc93c"/><path d="M270 100V60h12v40z" fill="#ff5b45"/><path d="M258 34l18 8-10 20-16-14z" fill="#f4ead2"/><path d="M258 34l8 28M276 42l-26 6M266 62q8 10 2 18t6 14" fill="none"/></g><path d="M62 14Q150 66 236 50T320 24" stroke="#0b0d1a" stroke-width="1.6" fill="none"/><g fill="#ffc93c" stroke="#0b0d1a" stroke-width="1.6"><circle cx="92" cy="34" r="5"/><circle cx="122" cy="46" r="5"/><circle cx="154" cy="54" r="5"/><circle cx="188" cy="57" r="5"/><circle cx="296" cy="36" r="5"/></g><path d="M0 148q40-8 80 0t80 0 80 0 80 0v32H0z" fill="#0f474f"/><g stroke="#0b0d1a" stroke-width="2" stroke-linejoin="round"><path d="M144 166v14M208 166v14M226 162v18M306 162v18" /><path d="M136 166l8-18h64l8 18z" fill="#ff5b45"/><path d="M160 148h14l-2 18h-16zM188 148h12l5 18h-14z" fill="#f4ead2"/><path d="M218 162l10-20h76l10 20z" fill="#ffc93c"/><path d="M246 142h16l-2 20h-18zM278 142h14l6 20h-18z" fill="#f4ead2"/></g>`],
  lighthouse: ['#26395c', `<path d="M196 58L-20 0v84z" fill="#ffe7a0" opacity=".85"/><path d="M212 58l130-30v66z" fill="#ffe7a0" opacity=".5"/><path d="M0 150q50-34 96-8 40-28 92 0v38H0z" fill="#3d5a80"/><path d="M138 180q14-52 50-56h132v56z" fill="#0f1b2e"/><path d="M190 126l6-56h24l6 56z" fill="#f4ead2"/><path d="M193 104h30l1.5-14h-30z" fill="#ff5b45"/><path d="M193 46h30v24h-30z" fill="#ffc93c"/><path d="M188 47l20-18 20 18zM188 68h40v5h-40z" fill="#0b0d1a"/><g stroke="#9fb6d8" stroke-width="2"><path d="M30 20l-10 26M80 60l-10 26M130 16l-10 26M260 30l-10 26M300 80l-10 26M44 104l-8 20M286 6l-6 16"/></g>`],
  dredge: ['#f0b740', `<path d="M0 74h110l20 24h190v82H0z" fill="#c07a2c"/><path d="M0 104h84l24 28h212v48H0z" fill="#8f5420"/><path d="M0 140h60l30 24h230v16H0z" fill="#4f2d18"/><path d="M196 124L268 60l22 12v60" stroke="#0b0d1a" stroke-width="9" fill="none"/><circle cx="188" cy="92" r="42" fill="none" stroke="#0b0d1a" stroke-width="9"/><circle cx="188" cy="92" r="9" fill="#ff5b45"/><path d="M188 50v84M146 92h84M158 62l60 60M218 62l-60 60" stroke="#0b0d1a" stroke-width="4"/><g fill="#ff5b45" stroke="#0b0d1a" stroke-width="3"><path d="M178 38h20v14h-20zM178 132h20v14h-20zM132 82h14v20h-14zM230 82h14v20h-14z"/></g><path d="M262 118h52v24h-52z" fill="#0b0d1a"/><path d="M34 74V22M24 22h20" stroke="#0b0d1a" stroke-width="4"/><path d="M22 14h24v10H22z" fill="#fff6df"/>`],
  iceroad: ['#122244', `<path d="M0 40q60-34 120-6t120-10 80 0v26q-50-14-90 6t-110 0-120 10z" fill="#3fd6a5" opacity=".8"/><path d="M0 72q80-20 150 0t170-10v14q-90-6-160 10T0 88z" fill="#7a8cff" opacity=".55"/><path d="M0 180V96l40-34 30 50 22-34 30 64v38zM320 180V84l-36-30-26 52-20-24-24 60v38z" fill="#8fc7e8"/><path d="M40 62l8 80-48 10V96zM284 54l-6 92 42 8V84z" fill="#dff3fb"/><path d="M0 146h320v34H0z" fill="#dff3fb"/><path d="M126 152V96h58v-14h26v70z" fill="#ff5b45"/><path d="M184 88h22v22h-22z" fill="#ffe7a0"/><path d="M126 96h52v44h-52z" fill="#f4ead2"/><circle cx="142" cy="153" r="9" fill="#0b0d1a"/><circle cx="166" cy="153" r="9" fill="#0b0d1a"/><circle cx="198" cy="153" r="9" fill="#0b0d1a"/><path d="M212 130l70-14v40z" fill="#fff6c8" opacity=".85"/>`],
  rooftop: ['#4b2f7d', `<circle cx="70" cy="46" r="22" fill="#b8ffe2"/><path d="M0 110h30V84h36v30h26V70h30v44h40V92h30v22h40V76h32v38h56v66H0z" fill="#2b1b52"/><g fill="#ffc93c"><path d="M40 94h6v6h-6zM52 104h6v6h-6zM100 82h6v6h-6zM112 96h6v6h-6zM172 100h6v6h-6zM242 88h6v6h-6zM254 102h6v6h-6z"/></g><path d="M0 142h320v38H0z" fill="#0b0d1a"/><path d="M196 142l20-116 20 116M202 108h28M206 82h20M210 58h12M202 108l24-26M230 108l-22-26" stroke="#5ff0c0" stroke-width="4" fill="none"/><circle cx="216" cy="24" r="6" fill="#ff5b45"/><path d="M196 14q-10 10 0 22M236 14q10 10 0 22M184 6q-18 18 0 38M248 6q18 18 0 38" stroke="#ff5b45" stroke-width="3" fill="none"/><path d="M34 142v-30q0-10 12-10h74q12 0 12 10v30z" fill="#f4ead2"/><path d="M34 122h98v8H34z" fill="#ff5b45"/><path d="M48 108h26v14H48z" fill="#5ff0c0"/><path d="M274 142v-40M262 102h24M264 112h20" stroke="#f4ead2" stroke-width="3"/>`],
  studio: ['#f9d9b0', `<path d="M36 22h248v104H36z" fill="#fff6df" stroke="#0b0d1a" stroke-width="5"/><g fill="none" stroke="#17a398" stroke-width="3"><path d="M50 108q50-60 110-32t116-30M50 88q46-52 104-28t120-28M80 122q50-40 100-26t96-18"/></g><circle cx="222" cy="62" r="25" fill="#ffc93c" stroke="#0b0d1a" stroke-width="4"/><path d="M222 37V0" stroke="#0b0d1a" stroke-width="2"/><path d="M0 134h320v46H0z" fill="#ff5b45"/><path d="M0 152h320v28H0z" fill="#d9432f"/><path d="M124 6h72v22h-72z" fill="#0b0d1a"/><path d="M130 12h60v10h-60z" fill="#ff5b45"/><path d="M48 180l16-46 16 46M64 134v-18" stroke="#0b0d1a" stroke-width="5" fill="none"/><path d="M40 92h44v26H40zM84 98l16-8v30l-16-8z" fill="#0b0d1a"/><path d="M254 180v-40h48v40z" fill="#17a398" stroke="#0b0d1a" stroke-width="4"/>`],
  standingsea: ['#8fd8c8', `<path d="M0 0h320v128H0z" fill="#0f4f6e"/><path d="M0 0h320v44H0z" fill="#1b7f8c"/><path d="M0 22q20-14 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V0H0z" fill="#c9f2e4"/><path d="M92 82q34-26 82-10 16 6 28-6 0 14-8 18 6 6 6 16-12-10-28-6-46 14-80-12z" fill="#0a2f48"/><g fill="#ffe7a0"><path d="M232 108h5v5h-5zM244 98h5v5h-5zM258 110h5v5h-5zM270 102h5v5h-5zM40 108h5v5h-5zM54 114h5v5h-5zM282 114h5v5h-5z"/></g><path d="M0 128h320v52H0z" fill="#e5cf9d"/><path d="M0 128h320v8H0z" fill="#f4ead2"/><path d="M30 150h90M160 162h120M60 170h60" stroke="#8fd8c8" stroke-width="4"/><path d="M206 146v-16M206 128a4 4 0 1 1 .1 0" stroke="#0b0d1a" stroke-width="5"/>`],
};
export function stageArt(id) { const [bg, body] = V[id] || ['#17a398', '<circle cx="160" cy="90" r="50" fill="#f4ead2"/><text x="160" y="122" text-anchor="middle" font-family="BZ Display" font-size="90">?</text>']; return `<svg class="sart" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><path fill="${bg}" d="M0 0h320v180H0z"/>${body}</svg>`; }

export function padArt() { // original generic controller diagram
  const b = (x, y, c, t, ink = INK) => `<circle cx="${x}" cy="${y}" r="20" fill="${c}" stroke="${INK}" stroke-width="4"/><text x="${x}" y="${y + 9}" text-anchor="middle" font-size="26" fill="${ink}">${t}</text>`;
  return `<svg class="padart" viewBox="0 0 560 330" font-family="BZ Display" role="img" aria-label="Gamepad: stick or d-pad moves, A jumps, X light, Y heavy, B special, LB grab, RT ascend, Start pauses">
  <path d="M112 62h96v26h-96zM352 62h96v26h-96z" fill="${INK}"/><path d="M372 30q38-14 66 8v26h-66z" fill="${CORAL}" stroke="${INK}" stroke-width="4"/>
  <path d="M136 82h288c70 0 104 92 112 176 4 48-52 58-78 20l-40-52H142l-40 52c-26 38-82 28-78-20C32 174 66 82 136 82z" fill="#fff6df" stroke="${INK}" stroke-width="7"/>
  <circle cx="146" cy="142" r="36" fill="${INK}"/><circle cx="146" cy="142" r="21" fill="${PAPER}"/>
  <path d="M206 180h20v20h20v20h-20v20h-20v-20h-20v-20h20z" fill="${INK}"/>
  ${b(414, 108, CORAL, 'Y')}${b(376, 146, YELLOW, 'X')}${b(452, 146, TEAL, 'B')}${b(414, 184, '#fff', 'A')}
  <path d="M300 128h28v14h-28z" fill="${INK}"/>
  <g font-family="BZ Text" font-weight="700" font-size="17" fill="${INK}"><g stroke="${INK}" stroke-width="2.5" fill="none"><path d="M112 74H92M438 46h22M314 128V44"/></g>
  <text x="86" y="80" text-anchor="end">LB Grab</text><text x="466" y="52">RT Ascend</text><text x="314" y="36" text-anchor="middle">Start: pause</text>
  <text x="280" y="284" text-anchor="middle">Stick or d-pad moves. A jumps too.</text><text x="280" y="310" text-anchor="middle">X light   Y heavy   B special</text></g></svg>`;
}
