/** Solids, meshes and the packed file format; shared by the bake-*.mjs scripts */
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

export const { hypot, max, min, abs, sin, cos, PI, sqrt } = Math;
export const len = (x, y, z) => hypot(x, y, z);

// Solids -----------------------------------------------------------------
export const ball = (cx, cy, cz, r) => (x, y, z) => len(x - cx, y - cy, z - cz) - r;
export const egg = (cx, cy, cz, a, b, c) => (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = len(x / a, y / b, z / c);
  const k1 = len(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
/** Tapered capsule */
export const limb = (p, q, r0, r1) => {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const h = max(0, min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / l2));
    return len(x - p[0] - d[0] * h, y - p[1] - d[1] * h, z - p[2] - d[2] * h) - (r0 + (r1 - r0) * h);
  };
};
export const slab = (cx, cy, cz, a, b, c, r) => (x, y, z) => {
  const qx = abs(x - cx) - a + r, qy = abs(y - cy) - b + r, qz = abs(z - cz) - c + r;
  return len(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
/** Ring around the y axis, tipped forward by `tip` */
export const ring = (cy, cz, R, r, tip = 0, squash = 1) => (x, y, z) => {
  y -= cy; z -= cz;
  const c = cos(tip), s = sin(tip);
  const yy = y * c + z * s, zz = (-y * s + z * c) / squash;
  return hypot(hypot(x, zz) - R, yy) - r;
};
export const mix2 = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
export const join = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = mix2(d, f[i](x, y, z), k); return d; };
export const keep = (k, a, b) => (x, y, z) => -mix2(-a(x, y, z), -b(x, y, z), k);
export const without = (k, a, b) => (x, y, z) => -mix2(-a(x, y, z), b(x, y, z), k);
export const flip = (f) => (x, y, z) => f(-x, y, z);
export const above = (h) => (x, y) => h - y;

// Mesh -------------------------------------------------------------------

export const grad = (f, x, y, z, e = 0.0012) => {
  const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
  const l = hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};

export const FINE = +(process.env.FINE || 1.3);
export const solid = (f, box, cell, mat, bone, shade = f, inside) => {
  cell *= FINE;
  shade ??= f;
  const [x0, y0, z0, x1, y1, z1] = box;
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1;
  const v = new Float32Array(nx * ny * nz);
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f(x0 + i * cell, y0 + j * cell, z0 + k * cell);
  const vert = new Int32Array(nx * ny * nz).fill(-1);
  const out = [], index = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0;
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, u = e & 1, w = (e >> 1) & 1;
      const a = ax === 0 ? [0, u, w] : ax === 1 ? [u, 0, w] : [u, w, 0];
      const b = [...a]; b[ax] = 1;
      const da = v[id(i + a[0], j + a[1], k + a[2])], db = v[id(i + b[0], j + b[1], k + b[2])];
      if (da < 0 === db < 0) continue;
      const t = da / (da - db); n++;
      sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t;
    }
    if (!n) continue;
    let x = x0 + (i + sx / n) * cell, y = y0 + (j + sy / n) * cell, z = z0 + (k + sz / n) * cell;
    for (let q = 0; q < 2; q++) {
      const g = grad(f, x, y, z), d = max(-cell * 0.6, min(cell * 0.6, f(x, y, z) / max(0.4, g[3])));
      x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    }
    const g = grad(f, x, y, z, 0.002);
    // How much of the surroundings each point can see
    let ao = 0, w = 1, tot = 0;
    for (const h of [0.008, 0.018, 0.034, 0.055]) { ao += w * max(0, min(1, shade(x + g[0] * h, y + g[1] * h, z + g[2] * h) / h)); tot += w; w *= 0.75; }
    vert[id(i, j, k)] = out.length;
    out.push([x, y, z, g[0], g[1], g[2], ao / tot, mat, bone]);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[id(i, j, k)] < 0;
    const quad = (a, b, c, d) => { if ([a, b, c, d].some((q) => q < 0)) return; index.push(a, b, c, a, c, d); };
    if (s !== v[id(i + 1, j, k)] < 0) quad(vert[id(i, j - 1, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i, j - 1, k)]);
    if (s !== v[id(i, j + 1, k)] < 0) quad(vert[id(i - 1, j, k - 1)], vert[id(i, j, k - 1)], vert[id(i, j, k)], vert[id(i - 1, j, k)]);
    if (s !== v[id(i, j, k + 1)] < 0) quad(vert[id(i - 1, j - 1, k)], vert[id(i, j - 1, k)], vert[id(i, j, k)], vert[id(i - 1, j, k)]);
  }
  if (!inside) return { out, index };
  const gone = out.map((p) => inside(p[0], p[1], p[2]) < -0.007);
  const map = [], out2 = [], index2 = [];
  for (let i = 0; i < index.length; i += 3) {
    if (gone[index[i]] && gone[index[i + 1]] && gone[index[i + 2]]) continue;
    for (let q = 0; q < 3; q++) { const n = index[i + q]; if (map[n] === undefined) { map[n] = out2.length; out2.push(out[n]); } index2.push(map[n]); }
  }
  return { out: out2, index: index2 };
};

/** A thin tube along points: spectacles, drawstrings, stethoscope */
export const tube = (pts, r, mat, bone, closed = false, sides = 7) => {
  const out = [], index = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : max(0, i - 1)], b = pts[closed ? (i + 1) % n : min(n - 1, i + 1)];
    const t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hypot(...t) || 1; t.forEach((_, q) => (t[q] /= l));
    const h = abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
    const u = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]], ul = hypot(...u); u.forEach((_, q) => (u[q] /= ul));
    const w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    for (let s = 0; s < sides; s++) {
      const c = cos((s / sides) * 2 * PI), d = sin((s / sides) * 2 * PI), N = [0, 1, 2].map((q) => u[q] * c + w[q] * d);
      out.push([pts[i][0] + N[0] * r, pts[i][1] + N[1] * r, pts[i][2] + N[2] * r, ...N, 1, mat, bone]);
    }
  }
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + ((s + 1) % sides), c = ((i + 1) % n) * sides + s, d = ((i + 1) % n) * sides + ((s + 1) % sides);
    index.push(a, b, c, b, d, c);
  }
  return { out, index };
};
export const curve = (pts, n = 18) => {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * (pts.length - 1), k = min(pts.length - 2, Math.floor(u)), t = u - k;
    const P = [pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(pts.length - 1, k + 2)]];
    o.push([0, 1, 2].map((q) => 0.5 * (2 * P[1][q] + (P[2][q] - P[0][q]) * t + (2 * P[0][q] - 5 * P[1][q] + 4 * P[2][q] - P[3][q]) * t * t + (3 * P[1][q] - P[0][q] - 3 * P[2][q] + P[3][q]) * t ** 3)));
  }
  return o;
};
export const merge = (...m) => {
  const out = [], index = [];
  for (const p of m) { const b = out.length; out.push(...p.out); for (const i of p.index) index.push(i + b); }
  return { out, index };
};

/** Every kind of number together, stored as the step from the one before, so it zips small */
export const pack = (parts, file) => {
  const list = [], pts = [], idx = [];
  for (const [name, m] of Object.entries(parts)) {
    list.push([name, pts.length, m.out.length, idx.length, m.index.length]);
    const base = pts.length;
    for (const p of m.out) pts.push(p);
    for (const i of m.index) idx.push(i + base);
    console.log(name.padEnd(11), m.out.length, 'points');
  }
  const Q = 5000;
  const steps16 = (arr) => { const b = Buffer.alloc(arr.length * 2); let was = 0; arr.forEach((n, i) => { const d = (n - was) & 0xffff; was = n; b[i] = d & 255; b[i + arr.length] = d >> 8; }); return b; };
  const steps8 = (arr) => { const b = Buffer.alloc(arr.length); let was = 0; arr.forEach((n, i) => { b[i] = (n - was) & 255; was = n; }); return b; };
  const steps32 = (arr) => { const b = Buffer.alloc(arr.length * 3); let was = 0; arr.forEach((n, i) => { const d = n - was; const z = d < 0 ? -d * 2 - 1 : d * 2; was = n; b[i] = z & 255; b[i + arr.length] = (z >> 8) & 255; b[i + arr.length * 2] = z >> 16; }); return b; };
  const planes = [
    ...[0, 1, 2].map((q) => steps16(pts.map((p) => Math.round(p[q] * Q)))),
    ...[3, 4, 5].map((q) => steps8(pts.map((p) => Math.round(p[q] * 42) * 3))),
    steps8(pts.map((p) => Math.round(p[6] * 31) * 8)), steps8(pts.map((p) => p[7])), steps8(pts.map((p) => p[8])),
    steps32(idx),
  ];
  let head = Buffer.from(JSON.stringify({ q: Q, points: pts.length, indices: idx.length, parts: list }));
  const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  const all = Buffer.concat([size, head, ...planes]);
  const zip = gzipSync(all, { level: 9 });
  writeFileSync(new URL(`../public/models/${file}`, import.meta.url), zip);
  console.log('total', pts.length, 'points', idx.length / 3, 'triangles;', (zip.length / 1024).toFixed(0), 'KB');
};
