// Procedural skinned-geometry kit. Everything is authored in bind space (metres, 1.75 m reference body, facing +z,
// character's left = +x) and accumulated into a few layers, so a whole fighter is a handful of draw calls.
import * as THREE from 'three';

const colCache = new Map();
const lin = (hex) => { let c = colCache.get(hex); if (!c) { c = new THREE.Color(hex); colCache.set(hex, c); } return c; };
export const mix = (a, b, t) => lin2hex(new THREE.Color(a).lerp(new THREE.Color(b), t));
const lin2hex = (c) => c.getHex();
const ch = (h, i) => h >> i & 255;
const smix = (a, b, t) => [16, 8, 0].reduce((o, i) => o | Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t) << i, 0);
export const shade = (hex, k) => k < 1 ? smix(hex, 0x0b0d1a, (1 - k) * 0.9) : smix(hex, 0xffffff, (k - 1) * 0.7);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const D = Math.PI / 180;

// piecewise-linear table lookup with smooth interpolation: rows [x, ...values], x ascending
export function table(rows) {
  const n = rows[0].length - 1;
  return (x) => {
    let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
    const p1 = rows[i], p2 = rows[i + 1], p0 = rows[i - 1] || p1, p3 = rows[i + 2] || p2;
    const h = p2[0] - p1[0], t = clamp((x - p1[0]) / h), out = [];
    for (let k = 1; k <= n; k++) {
      const m1 = (p2[k] - p0[k]) / ((p2[0] - p0[0]) || 1) * h, m2 = (p3[k] - p1[k]) / ((p3[0] - p1[0]) || 1) * h;
      const t2 = t * t, t3 = t2 * t;
      out.push((2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * m2);
    }
    return out;
  };
}
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const swapSide = (n) => n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('R') ? n.slice(0, -1) + 'L' : n;

export class Builder {
  constructor(bones) { this.bones = bones; this.layers = {}; this.cur = 'main'; }
  L(name = this.cur) { return this.layers[name] || (this.layers[name] = { p: [], n: [], c: [], si: [], sw: [], iw: [], idx: [] }); }
  on(layer, fn) { const o = this.cur; this.cur = layer; fn(); this.cur = o; }

  // positions: flat array, tris: index triples; w: bone name | [[name,w]..] | fn(x,y,z,meta); color: hex | fn
  add(pos, tris, o, meta) {
    const L = this.L(), base = L.p.length / 3, nv = pos.length / 3, nrm = new Float32Array(pos.length);
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i] * 3, b = tris[i + 1] * 3, c = tris[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { nrm[k] += nx; nrm[k + 1] += ny; nrm[k + 2] += nz; }
    }
    const list = this.bones;
    for (let i = 0; i < nv; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], m = meta ? meta[i] : null;
      let nx = nrm[i * 3], ny = nrm[i * 3 + 1], nz = nrm[i * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      if (o.normal) [nx, ny, nz] = o.normal(x, y, z, nx, ny, nz);
      L.p.push(x, y, z); L.n.push(nx, ny, nz);
      const c = lin(typeof o.color === 'function' ? o.color(x, y, z, m) : o.color); L.c.push(c.r, c.g, c.b);
      let w = typeof o.w === 'function' ? o.w(x, y, z, m) : o.w; if (typeof w === 'string') w = [[w, 1]];
      w = w.filter((e) => e[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4);
      let s = 0; for (const e of w) s += e[1];
      for (let k = 0; k < 4; k++) {
        const e = w[k]; if (e && list[e[0]] === undefined) throw new Error('no bone ' + e[0]);
        L.si.push(e ? list[e[0]].index : 0); L.sw.push(e ? e[1] / s : 0);
      }
      L.iw.push(o.ink === undefined ? 1 : o.ink);
    }
    for (const t of tris) L.idx.push(base + t);
  }

  // Tube through keys [x,y,z,a,b,n?]; a = half size sideways, b = half size along `front`, n = superellipse power.
  sweep(keys, o) {
    const { seg = 14, sub = 4, front = [0, 0, 1], cap = 'round', capS = cap, capE = cap, disp, th = 0.012, capLen = 1 } = o;
    const K = keys.map((k) => [k[0], k[1], k[2], k[3], k[4] ?? k[3], k[5] ?? 2]);
    const rings = [], n = K.length - 1;
    for (let i = 0; i < n; i++) for (let s = 0; s < sub; s++) rings.push(this.#key(K, i, s / sub));
    rings.push(K[n].slice());
    const N = rings.length;
    const F0 = typeof front === 'function' ? front : () => front;
    const fr = rings.map((r, i) => {
      const a = rings[Math.max(0, i - 1)], b = rings[Math.min(N - 1, i + 1)];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      const f = F0(i / (N - 1), r); let d = f[0] * tx + f[1] * ty + f[2] * tz;
      let fx = f[0] - tx * d, fy = f[1] - ty * d, fz = f[2] - tz * d; const m = Math.hypot(fx, fy, fz) || 1; fx /= m; fy /= m; fz /= m;
      return { c: r, T: [tx, ty, tz], F: [fx, fy, fz], S: [fy * tz - fz * ty, fz * tx - fx * tz, fx * ty - fy * tx], t: i / (N - 1) };
    });
    const out = [];
    const capRings = (f, dir, kind) => {
      const res = [], r = Math.min(f.c[3], f.c[4]) * capLen;
      const steps = kind === 'round' ? [[0.5, 0.87], [0.85, 0.52]] : [[0.12, 0.9]];
      for (const [h, s] of steps) { const off = (kind === 'round' ? r : Math.min(r, 0.03)) * h * dir;
        res.push({ ...f, c: [f.c[0] + f.T[0] * off, f.c[1] + f.T[1] * off, f.c[2] + f.T[2] * off, f.c[3] * s, f.c[4] * s, f.c[5]] }); }
      const off = (kind === 'round' ? r : Math.min(r, 0.03) * 0.12) * dir;
      res.pole = [f.c[0] + f.T[0] * off, f.c[1] + f.T[1] * off, f.c[2] + f.T[2] * off];
      return res;
    };
    const shell = (list, end) => { // fold the hem back inside
      const e = end ? N - 1 : 0, dir = end ? -1 : 1, res = [];
      for (let k = 0; k < 4; k++) { const f = fr[clamp(e + dir * k, 0, N - 1)]; const q = k === 0 ? 0.45 : 1;
        res.push({ ...f, c: [f.c[0], f.c[1], f.c[2], Math.max(0.003, f.c[3] - th * (k ? 1 : 0.9)), Math.max(0.003, f.c[4] - th * (k ? 1 : 0.9)), f.c[5]], inner: q }); }
      const l = fr[clamp(e + dir * 3, 0, N - 1)].c; res.pole = [l[0], l[1], l[2]]; return res;
    };
    const cs = capS === 'open' ? shell(fr, false) : capRings(fr[0], -1, capS);
    const ce = capE === 'open' ? shell(fr, true) : capRings(fr[N - 1], 1, capE);
    out.push(...cs.slice().reverse(), ...fr, ...ce);
    const pos = [], tris = [], meta = [];
    const push = (p, m) => { if (disp) p = disp(p, m) || p; pos.push(p[0], p[1], p[2]); meta.push(m); };
    for (const f of out) for (let j = 0; j < seg; j++) {
      const ph = j / seg * Math.PI * 2, c = Math.cos(ph), s = Math.sin(ph), e = 2 / f.c[5];
      const x = Math.sign(c) * Math.abs(c) ** e * f.c[3], y = Math.sign(s) * Math.abs(s) ** e * f.c[4];
      push([f.c[0] + f.S[0] * x + f.F[0] * y, f.c[1] + f.S[1] * x + f.F[1] * y, f.c[2] + f.S[2] * x + f.F[2] * y], { t: f.t, ph, inner: f.inner });
    }
    const R = out.length;
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < seg; j++) {
      const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; tris.push(a, b, c, b, d, c);
    }
    const p0 = R * seg; push(cs.pole, { t: 0, ph: 0 }); push(ce.pole, { t: 1, ph: 0 });
    for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; tris.push(p0, k, j, p0 + 1, (R - 1) * seg + j, (R - 1) * seg + k); }
    this.add(pos, tris, o, meta);
  }
  #key(K, i, t) {
    const p1 = K[i], p2 = K[i + 1], p0 = K[i - 1] || p1.map((v, k) => 2 * v - p2[k]), p3 = K[i + 2] || p2.map((v, k) => 2 * v - p1[k]);
    return p1.map((_, k) => { const v = cr(p0[k], p1[k], p2[k], p3[k], t); return k >= 3 ? Math.max(v, 0.001) : v; });
  }

  // Closed star-shaped surface: fn(dx,dy,dz, az, el) -> [x,y,z]
  blob(fn, o) {
    const { nu = 20, nv = 14 } = o, pos = [], tris = [], meta = [];
    const push = (az, el) => { const ce = Math.cos(el); const d = [Math.sin(az) * ce, Math.sin(el), Math.cos(az) * ce];
      const p = fn(d[0], d[1], d[2], az, el); pos.push(p[0], p[1], p[2]); meta.push({ az, el, d }); };
    for (let i = 1; i < nv; i++) for (let j = 0; j < nu; j++) push(j / nu * Math.PI * 2, Math.PI / 2 - i / nv * Math.PI);
    push(0, Math.PI / 2); push(0, -Math.PI / 2);
    const P = (nv - 1) * nu;
    for (let i = 0; i < nv - 2; i++) for (let j = 0; j < nu; j++) {
      const a = i * nu + j, b = i * nu + (j + 1) % nu; tris.push(a, a + nu, b, b, a + nu, b + nu);
    }
    for (let j = 0; j < nu; j++) { const k = (j + 1) % nu; tris.push(P, j, k, P + 1, (nv - 2) * nu + k, (nv - 2) * nu + j); }
    this.add(pos, tris, o, meta);
  }
  ball(c, r, o) {
    const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r], q = o.rot ? new THREE.Quaternion().setFromEuler(new THREE.Euler(...o.rot)) : null, v = new THREE.Vector3();
    this.blob((x, y, z) => { v.set(x * rx, y * ry, z * rz); if (q) v.applyQuaternion(q); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; }, { nu: 14, nv: 10, ...o });
  }

  // Solid thin panel from a parametric surface fn(u,v) -> [x,y,z], thickness th grown along +n (n = du x dv; flip to reverse).
  sheet(fn, o) {
    const { nu = 12, nv = 10, th = 0.012, flip = false, wrap = false } = o, U = nu + 1, V = nv + 1;
    const P = [], pos = [], meta = [], tris = [];
    for (let i = 0; i < V; i++) for (let j = 0; j < U; j++) P.push(fn(j / nu, i / nv));
    const at = (i, j) => P[clamp(i, 0, nv) * U + (wrap ? (j + nu) % nu : clamp(j, 0, nu))], nr = [];
    for (let i = 0; i < V; i++) for (let j = 0; j < U; j++) {
      const a = at(i, j - 1), b = at(i, j + 1), c = at(i - 1, j), d = at(i + 1, j);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
      nr.push(n.map((q) => q / l * (flip ? -1 : 1)));
    }
    for (const side of [1, 0]) for (let i = 0; i < V; i++) for (let j = 0; j < U; j++) {
      const k = i * U + j, p = P[k], n = nr[k], h = side ? th : 0;
      pos.push(p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h); meta.push({ u: j / nu, v: i / nv, side, th: p[3] });
    }
    const O = U * V, q = (a, b, c, d) => flip ? tris.push(a, c, b, b, c, d) : tris.push(a, b, c, b, d, c);
    for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) {
      const a = i * U + j, b = a + 1, c = a + U, d = c + 1; q(a, b, c, d); q(O + b, O + a, O + d, O + c);
    }
    for (let j = 0; j < nu; j++) { q(O + j, O + j + 1, j, j + 1); const k = nv * U + j; q(k, k + 1, O + k, O + k + 1); }
    if (!wrap) for (let i = 0; i < nv; i++) { const a = i * U, b = a + U; q(O + a, a, O + b, b); const c = a + nu, d = b + nu; q(c, O + c, d, O + d); }
    this.add(pos, tris, o, meta);
  }

  // Extruded rounded plate from 2D outline (list of [x,y]), placed by matrix (or pos/rot)
  plate(pts, depth, o) {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
    if (o.holes) for (const h of o.holes) s.holes.push(new THREE.Path(h.map((p) => new THREE.Vector2(p[0], p[1]))));
    const bev = o.bevel ?? Math.min(0.006, depth * 0.3);
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0005, depth - bev * 2), bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, -depth / 2 + bev); this.geo(g, o); g.dispose();
  }
  torus(c, R, r, o) { const g = new THREE.TorusGeometry(R, r, o.tr || 8, o.ts || 20, o.arc || Math.PI * 2); this.geo(g, { ...o, at: c }); g.dispose(); }
  // Weld any three geometry into the builder
  geo(g, o) {
    const m = o.matrix || new THREE.Matrix4().compose(new THREE.Vector3(...(o.at || [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot || [0, 0, 0]))), new THREE.Vector3(...(o.scale || [1, 1, 1])));
    const p = g.attributes.position, map = new Map(), pos = [], ids = [], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const k = `${Math.round(v.x * 2e4)},${Math.round(v.y * 2e4)},${Math.round(v.z * 2e4)}`;
      let id = map.get(k); if (id === undefined) { id = pos.length / 3; map.set(k, id); v.applyMatrix4(m); let q = [v.x, v.y, v.z]; if (o.disp) q = o.disp(q) || q; pos.push(...q); }
      ids.push(id);
    }
    const ix = g.index ? Array.from(g.index.array, (i) => ids[i]) : ids, tris = [];
    for (let i = 0; i < ix.length; i += 3) if (ix[i] !== ix[i + 1] && ix[i + 1] !== ix[i + 2] && ix[i] !== ix[i + 2]) tris.push(ix[i], ix[i + 1], ix[i + 2]);
    this.add(pos, tris, o);
  }

  // Run fn (authoring the left side), then duplicate everything it made onto the right.
  mirror(fn) {
    const names = Object.keys(this.bones), before = {}; for (const k in this.layers) before[k] = [this.layers[k].p.length / 3, this.layers[k].idx.length];
    fn();
    for (const k in this.layers) {
      const L = this.layers[k], [v0, i0] = before[k] || [0, 0], v1 = L.p.length / 3, i1 = L.idx.length, off = v1 - v0;
      for (let i = v0; i < v1; i++) {
        L.p.push(-L.p[i * 3], L.p[i * 3 + 1], L.p[i * 3 + 2]); L.n.push(-L.n[i * 3], L.n[i * 3 + 1], L.n[i * 3 + 2]);
        L.c.push(L.c[i * 3], L.c[i * 3 + 1], L.c[i * 3 + 2]); L.iw.push(L.iw[i]);
        for (let j = 0; j < 4; j++) { const b = L.si[i * 4 + j], nm = swapSide(names[b]); L.si.push(this.bones[nm] ? this.bones[nm].index : b); L.sw.push(L.sw[i * 4 + j]); }
      }
      for (let i = i0; i < i1; i += 3) L.idx.push(L.idx[i] + off, L.idx[i + 2] + off, L.idx[i + 1] + off);
    }
  }

  build(name) {
    const L = this.layers[name]; if (!L || !L.p.length) return null;
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(L.p, 3)); g.setAttribute('normal', f(L.n, 3)); g.setAttribute('color', f(L.c, 3));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(L.si, 4)); g.setAttribute('skinWeight', f(L.sw, 4));
    g.setAttribute('inkw', f(L.iw, 1));
    g.setIndex(L.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(L.idx, 1) : new THREE.Uint16BufferAttribute(L.idx, 1));
    return g;
  }
}
