/**
 * Models the people of the site and writes public/models/people.bin.
 *   node scripts/bake-people.mjs
 *
 * Every part is described as a solid (a distance function) and turned into a
 * smooth mesh. One person is 1 unit tall, feet at y = 0, facing +z. Parts of the
 * limbs start at their joint and hang down (-y); see components/home/people.ts
 * for the skeleton that carries them.
 */
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const { hypot, max, min, abs, sin, cos, PI, sqrt } = Math;
const len = (x, y, z) => hypot(x, y, z);

// Solids -----------------------------------------------------------------
const ball = (cx, cy, cz, r) => (x, y, z) => len(x - cx, y - cy, z - cz) - r;
const egg = (cx, cy, cz, a, b, c) => (x, y, z) => {
  x -= cx; y -= cy; z -= cz;
  const k0 = len(x / a, y / b, z / c);
  const k1 = len(x / (a * a), y / (b * b), z / (c * c));
  return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1;
};
/** Tapered capsule */
const limb = (p, q, r0, r1) => {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const l2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const h = max(0, min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / l2));
    return len(x - p[0] - d[0] * h, y - p[1] - d[1] * h, z - p[2] - d[2] * h) - (r0 + (r1 - r0) * h);
  };
};
const slab = (cx, cy, cz, a, b, c, r) => (x, y, z) => {
  const qx = abs(x - cx) - a + r, qy = abs(y - cy) - b + r, qz = abs(z - cz) - c + r;
  return len(max(qx, 0), max(qy, 0), max(qz, 0)) + min(max(qx, qy, qz), 0) - r;
};
/** Ring around the y axis, tipped forward by `tip` */
const ring = (cy, cz, R, r, tip = 0, squash = 1) => (x, y, z) => {
  y -= cy; z -= cz;
  const c = cos(tip), s = sin(tip);
  const yy = y * c + z * s, zz = (-y * s + z * c) / squash;
  return hypot(hypot(x, zz) - R, yy) - r;
};
const mix2 = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const join = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = mix2(d, f[i](x, y, z), k); return d; };
const keep = (k, a, b) => (x, y, z) => -mix2(-a(x, y, z), -b(x, y, z), k);
const without = (k, a, b) => (x, y, z) => -mix2(-a(x, y, z), b(x, y, z), k);
const flip = (f) => (x, y, z) => f(-x, y, z);
const above = (h) => (x, y) => h - y;

// Mesh -------------------------------------------------------------------
const MAT = { skin: 0, hair: 1, top: 2, legs: 3, shoe: 4, white: 5, accent: 6, screen: 7, frame: 8, sleeve: 9 };
const BONE = { pelvis: 0, chest: 1, head: 2, uaA: 3, faA: 4, haA: 5, uaB: 6, faB: 7, haB: 8, thA: 9, shA: 10, ftA: 11, thB: 12, shB: 13, ftB: 14, prop: 15 };

const grad = (f, x, y, z, e = 0.0012) => {
  const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
  const l = hypot(...g) || 1;
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)];
};

const FINE = +(process.env.FINE || 1.45);
const solid = (f, box, cell, mat, bone, shade = f, inside) => {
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
const tube = (pts, r, mat, bone, closed = false, sides = 7) => {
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
const curve = (pts, n = 18) => {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * (pts.length - 1), k = min(pts.length - 2, Math.floor(u)), t = u - k;
    const P = [pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(pts.length - 1, k + 2)]];
    o.push([0, 1, 2].map((q) => 0.5 * (2 * P[1][q] + (P[2][q] - P[0][q]) * t + (2 * P[0][q] - 5 * P[1][q] + 4 * P[2][q] - P[3][q]) * t * t + (3 * P[1][q] - P[0][q] - 3 * P[2][q] + P[3][q]) * t ** 3)));
  }
  return o;
};
const merge = (...m) => {
  const out = [], index = [];
  for (const p of m) { const b = out.length; out.push(...p.out); for (const i of p.index) index.push(i + b); }
  return { out, index };
};
/** Front of a solid at x, y */
const front = (f, x, y) => { let z = 0.2; for (let i = 0; i < 60; i++) z -= f(x, y, z) * 0.8; return z; };

// Head -------------------------------------------------------------------
const CY = 0.862;
const skull = join(0.05, egg(0, CY, 0, 0.112, 0.121, 0.111), egg(0, 0.812, 0.018, 0.08, 0.068, 0.084));
const ear = (s) => without(0.008, egg(s * 0.112, 0.852, -0.004, 0.014, 0.026, 0.02), egg(s * 0.13, 0.852, 0.006, 0.012, 0.016, 0.011));
const face = join(0.014, skull, egg(0, 0.836, 0.112, 0.0145, 0.016, 0.017), ear(1), ear(-1));
const HEAD = [-0.15, 0.71, -0.15, 0.15, 1.01, 0.16];
const neck = limb([0, 0.64, -0.006], [0, 0.78, -0.004], 0.044, 0.039);

const H = MAT.hair, hd = BONE.head;
const cap = (grow, brow, back = 0.8, wide = 0.1) =>
  keep(0.012,
    without(0.014, egg(0, CY + 0.006, -0.007, 0.114 + grow, 0.122 + grow, 0.114 + grow), egg(0, brow - 0.11, 0.125, wide, 0.11, 0.115)),
    above(back));
const sides = (y) => (x, yy, z) => max(y - yy, z + 0.0) ; // only behind the ears
const locks = (list) => list.map(([p, q, a, b]) => limb(p, q, a, b));

// Close at the sides with free ears, full on top
const shortHair = join(0.013, without(0.01, without(0.012, cap(0.0065, 0.938, 0.835, 0.12), join(0.02, egg(0.118, 0.85, 0.006, 0.03, 0.036, 0.03), egg(-0.118, 0.85, 0.006, 0.03, 0.036, 0.03))), slab(0, 0.8, 0.09, 0.2, 0.085, 0.085, 0.02)),
  ...locks([
    [[-0.052, 0.962, 0.062], [0.012, 0.99, 0.075], 0.022, 0.024], [[0.0, 0.985, 0.072], [0.076, 0.956, 0.07], 0.026, 0.017],
    [[-0.05, 0.975, 0.03], [0.055, 0.992, 0.03], 0.024, 0.026], [[0.03, 0.985, 0.03], [0.09, 0.945, 0.032], 0.025, 0.015],
    [[-0.045, 0.975, -0.015], [0.07, 0.978, -0.02], 0.026, 0.024], [[-0.055, 0.965, 0.045], [-0.092, 0.938, 0.034], 0.019, 0.014],
    [[-0.05, 0.96, -0.06], [0.06, 0.955, -0.065], 0.026, 0.026],
  ]));
const curls = [];
for (let i = 0; i < 150; i++) {
  const v = 1 - (2 * (i + 0.5)) / 150, a = i * 2.399963, q = sqrt(1 - v * v);
  const p = [cos(a) * q, v, sin(a) * q];
  const line = p[2] > 0 ? 0.52 - 0.1 * abs(p[0]) : p[2] > -0.35 ? 0.12 : -0.42;
  if (p[1] > line) curls.push(ball(p[0] * 0.113, CY + 0.004 + p[1] * 0.124, p[2] * 0.113 - 0.004, 0.0225 + 0.006 * sin(i * 5.1)));
}
const curlyHair = join(0.006, cap(0.007, 0.94, 0.83, 0.1), ...curls);
const strand = (s, x, y, z, X, Y, Z, a, b) => [[s * x, y, z], [s * X, Y, Z], a, b];
const parted = [];
for (const s of [1, -1]) parted.push(
  strand(s, 0.008, 0.982, 0.05, 0.062, 0.955, 0.082, 0.02, 0.02), strand(s, 0.062, 0.955, 0.082, 0.108, 0.888, 0.052, 0.02, 0.02),
  strand(s, 0.01, 0.99, 0.01, 0.085, 0.955, 0.02, 0.022, 0.022), strand(s, 0.01, 0.985, -0.04, 0.085, 0.94, -0.045, 0.024, 0.024));
const longHair = join(0.014, cap(0.011, 0.94, 0.78, 0.1), egg(0, 0.79, -0.068, 0.118, 0.15, 0.055), ...locks(parted), ...locks([1, -1].flatMap((s) => [
  strand(s, 0.108, 0.9, 0.045, 0.124, 0.79, 0.028, 0.02, 0.021), strand(s, 0.124, 0.79, 0.028, 0.108, 0.655, 0.05, 0.021, 0.013),
  strand(s, 0.118, 0.88, -0.01, 0.13, 0.75, -0.02, 0.024, 0.024), strand(s, 0.13, 0.75, -0.02, 0.112, 0.64, -0.005, 0.024, 0.013),
])));
const pulled = join(0.012, cap(0.007, 0.94, 0.8, 0.1), ...locks(parted.map(([p, q, a, b]) => [p, q, a * 0.82, b * 0.82])), egg(0, 0.86, -0.07, 0.1, 0.1, 0.055));
const plait = [];
const path = curve([[0.02, 0.8, -0.115], [0.075, 0.745, -0.085], [0.118, 0.7, -0.005], [0.112, 0.65, 0.07], [0.092, 0.58, 0.1], [0.082, 0.51, 0.1]], 13);
path.forEach((p, i) => {
  const r = 0.0275 - i * 0.0009, o = i % 2 ? 0.009 : -0.009;
  plait.push(egg(p[0] + o, p[1], p[2] + o * 0.5, r, r * 0.95, r));
});
const braidHair = join(0.006, pulled, ...plait);
const braidEnd = limb([0.081, 0.5, 0.1], [0.079, 0.465, 0.098], 0.012, 0.004);
const bunHair = join(0.01, pulled, egg(0, 1.0, -0.052, 0.05, 0.043, 0.048), egg(0, 0.968, -0.045, 0.04, 0.03, 0.04));
const seniorHair = join(0.012, cap(0.009, 0.965, 0.835, 0.108), ...locks([
  [[-0.06, 0.962, 0.0], [0.05, 0.984, 0.012], 0.02, 0.02], [[-0.055, 0.96, -0.05], [0.06, 0.965, -0.045], 0.024, 0.024],
  [[-0.112, 0.9, 0.012], [-0.112, 0.86, 0.022], 0.012, 0.008], [[0.112, 0.9, 0.012], [0.112, 0.86, 0.022], 0.012, 0.008],
]));
const moustache = join(0.006, ...[1, -1].map((s) => limb([s * 0.006, 0.816, front(skull, 0.006, 0.816) + 0.002], [s * 0.034, 0.808, front(skull, 0.034, 0.808) + 0.001], 0.0095, 0.004)));
const hairBox = [-0.17, 0.61, -0.18, 0.17, 1.07, 0.16];
const headShade = (f) => (x, y, z) => min(f(x, y, z), face(x, y, z) + 0.012);

const rim = (s) => Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * 2 * PI; const x = s * 0.0455 + cos(a) * 0.034, y = 0.861 + sin(a) * 0.031; return [x, y, 0.122 - abs(x) * 0.13]; });
const glasses = merge(tube(rim(1), 0.0042, MAT.frame, hd, true), tube(rim(-1), 0.0042, MAT.frame, hd, true),
  tube(curve([[-0.0125, 0.866, 0.12], [0, 0.871, 0.126], [0.0125, 0.866, 0.12]], 6), 0.004, MAT.frame, hd),
  ...[1, -1].map((s) => tube(curve([[s * 0.079, 0.866, 0.112], [s * 0.112, 0.868, 0.06], [s * 0.121, 0.866, 0.0]], 8), 0.0038, MAT.frame, hd)));

// Clothes ----------------------------------------------------------------
const trunk = join(0.045, egg(0, 0.598, 0, 0.104, 0.1, 0.072), egg(0, 0.485, 0.004, 0.09, 0.1, 0.07), limb([-0.072, 0.66, -0.004], [0.072, 0.66, -0.004], 0.042, 0.042));
const bare = (x, y, z) => min(neck(x, y, z), face(x, y, z));
const seen = (f) => (x, y, z) => min(f(x, y, z), bare(x, y, z), trunk(x, y, z) + 0.004);
const hollow = without(0.01, trunk, egg(0, 0.725, 0.012, 0.05, 0.05, 0.05));
const shirt = keep(0.012, hollow, above(0.418));
const TB = [-0.17, 0.27, -0.14, 0.17, 0.76, 0.15];
const ch = BONE.chest;
const flap = (s) => {
  const c = cos(0.62), q = sin(0.62);
  return (x, y, z) => { const X = s * x - 0.026, Y = y - 0.694, Z = z - 0.05; const a = X * c - Y * q, b = X * q + Y * c, k = 0.55, B = b * cos(k) - Z * sin(k), C = b * sin(k) + Z * cos(k); return slab(0, 0, 0, 0.015, 0.027, 0.0065, 0.006)(a, B, C); };
};
const collar = join(0.006, ring(0.708, -0.004, 0.047, 0.0095, 0.3), flap(1), flap(-1));
const buttons = [0.632, 0.588, 0.544, 0.5, 0.456].map((y) => solid(ball(0, y, front(shirt, 0, y), 0.0056), [-0.012, y - 0.012, front(shirt, 0, y) - 0.012, 0.012, y + 0.012, front(shirt, 0, y) + 0.012], 0.0035, MAT.white, ch));
const pocket = keep(0.004, (x, y, z) => shirt(x, y, z) - 0.004, slab(0.045, 0.598, 0.06, 0.02, 0.022, 0.05, 0.004));

const hoodie = join(0.02, keep(0.014, (x, y, z) => hollow(x, y, z) - 0.006, above(0.412)), ring(0.692, -0.02, 0.056, 0.021, 0.42), egg(0, 0.665, -0.082, 0.062, 0.05, 0.028));
const pouch = keep(0.006, (x, y, z) => hollow(x, y, z) - 0.0125, slab(0, 0.485, 0.06, 0.056, 0.034, 0.06, 0.012));
const band = keep(0.006, (x, y, z) => trunk(x, y, z) - 0.009, slab(0, 0.422, 0, 0.2, 0.014, 0.2, 0.006));
const strings = [1, -1].map((s) => tube(curve([[s * 0.024, 0.672, 0.066], [s * 0.028, 0.64, 0.083], [s * 0.026, 0.6, 0.087]], 8), 0.0042, MAT.white, ch));

const skirt = (r) => (x, y, z) => { const t = max(0, min(1, (0.52 - y) / 0.22)); return (hypot(x, z / 0.78) - (r + 0.022 * t)) * 0.8; };
const kurta = keep(0.01, without(0.008, join(0.03, trunk, egg(0, 0.43, 0, 0.106, 0.09, 0.083), keep(0.02, keep(0.02, skirt(0.092), above(0.29)), (x, y) => y - 0.52)), join(0.01, egg(0, 0.725, 0.012, 0.05, 0.05, 0.05), limb([0, 0.7, 0.08], [0, 0.63, 0.09], 0.018, 0.004))), above(0.292));
const hem = keep(0.006, (x, y, z) => kurta(x, y, z) - 0.005, slab(0, 0.305, 0, 0.2, 0.013, 0.2, 0.005));
const drape = join(0.01, ring(0.69, -0.006, 0.062, 0.0165, 0.34),
  limb([-0.05, 0.672, 0.05], [-0.068, 0.6, 0.074], 0.018, 0.017), limb([-0.068, 0.6, 0.074], [-0.066, 0.42, 0.086], 0.017, 0.015), limb([0.05, 0.672, 0.05], [0.066, 0.6, 0.074], 0.018, 0.017), limb([0.066, 0.6, 0.074], [0.064, 0.47, 0.086], 0.017, 0.014));

const gownBody = join(0.03, (x, y, z) => trunk(x, y, z) - 0.011, keep(0.02, keep(0.02, skirt(0.1), above(0.275)), (x, y) => y - 0.52));
const gown = without(0.008, keep(0.008, gownBody, above(0.28)), join(0.01, (x, y, z) => max(abs(x) - 0.012 - max(0, y - 0.52) * 0.24, -z), egg(0, 0.735, 0.0, 0.056, 0.055, 0.056)));
const lapel = (s) => keep(0.004, (x, y, z) => gownBody(x, y, z) - 0.0065, (x, y, z) => { const u = s * x, m = 0.016 + max(0, y - 0.53) * 0.25; return max(m - u, u - m - 0.024 + max(0, 0.6 - y) * 0.3, 0.53 - y, y - 0.69, -z); });
const steth = merge(
  tube(curve([[-0.052, 0.55, 0.103], [-0.058, 0.62, 0.095], [-0.05, 0.688, 0.052], [0, 0.712, -0.056], [0.05, 0.688, 0.052], [0.058, 0.62, 0.095], [0.05, 0.53, 0.103]], 34), 0.0055, MAT.accent, ch),
  solid(egg(0.05, 0.517, 0.104, 0.017, 0.017, 0.009), [0.025, 0.49, 0.085, 0.075, 0.545, 0.122], 0.0055, MAT.frame, ch));

// Limbs, each from its joint downwards -----------------------------------
const pair = (fn) => merge(fn('A', -1), fn('B', 1));
const cuffRing = (y, R, r) => ring(y, 0, R, r);
const LB = (y0, r) => [-r, y0, -r, r, r, r];
const armsLong = pair((k) => merge(
  solid(limb([0, 0, 0], [0, -0.15, 0], 0.043, 0.035), LB(-0.2, 0.056), 0.009, MAT.sleeve, BONE['ua' + k]),
  solid(join(0.006, limb([0, 0, 0], [0, -0.112, 0], 0.035, 0.029), cuffRing(-0.118, 0.0225, 0.0105)), LB(-0.155, 0.048), 0.008, MAT.sleeve, BONE['fa' + k]),
  solid(limb([0, -0.1, 0], [0, -0.15, 0], 0.021, 0.019), LB(-0.18, 0.035), 0.009, MAT.skin, BONE['fa' + k])));
const armsRolled = pair((k) => merge(
  solid(limb([0, 0, 0], [0, -0.15, 0], 0.043, 0.036), LB(-0.2, 0.056), 0.009, MAT.sleeve, BONE['ua' + k]),
  solid(join(0.006, limb([0, 0, 0], [0, -0.016, 0], 0.036, 0.034), cuffRing(-0.03, 0.028, 0.0105)), LB(-0.062, 0.05), 0.008, MAT.sleeve, BONE['fa' + k]),
  solid(limb([0, -0.01, 0], [0, -0.148, 0], 0.028, 0.02), LB(-0.18, 0.04), 0.009, MAT.skin, BONE['fa' + k])));
const handOf = (s) => join(0.009, egg(0, -0.026, 0, 0.0145, 0.028, 0.0235),
  ...[-0.0155, -0.0052, 0.0052, 0.0155].map((z, i) => limb([0, -0.042, z], [-s * 0.007, -0.071 - [0, 0.005, 0.006, 0.002][i], z * 0.9], 0.0074, 0.0062)),
  limb([0, -0.018, 0.016], [-s * 0.004, -0.044, 0.035], 0.0088, 0.0068));
const hands = pair((k, s) => solid(handOf(s), [-0.03, -0.095, -0.036, 0.03, 0.015, 0.052], 0.0052, MAT.skin, BONE['ha' + k]));
const hips = keep(0.02, join(0.04, egg(0, 0.43, 0, 0.088, 0.062, 0.066), ball(-0.046, 0.405, 0, 0.055), ball(0.046, 0.405, 0, 0.055)), (x, y) => y - 0.452);
const legs = merge(
  solid(hips, [-0.12, 0.32, -0.09, 0.12, 0.49, 0.09], 0.01, MAT.legs, BONE.pelvis),
  pair((k) => merge(
    solid(limb([0, 0, 0], [0, -0.185, 0], 0.054, 0.043), LB(-0.25, 0.07), 0.0105, MAT.legs, BONE['th' + k]),
    solid(join(0.008, keep(0.012, limb([0, 0, 0], [0, -0.17, 0], 0.043, 0.036), above(-0.146)), cuffRing(-0.143, 0.0305, 0.0085)), LB(-0.18, 0.06), 0.0075, MAT.legs, BONE['sh' + k]),
    solid(limb([0, -0.12, -0.002], [0, -0.17, -0.002], 0.021, 0.022), LB(-0.2, 0.035), 0.01, MAT.skin, BONE['sh' + k]),
    solid(keep(0.006, join(0.02, limb([0, -0.012, -0.012], [0, -0.024, 0.045], 0.03, 0.025), egg(0, 0.0, -0.01, 0.029, 0.026, 0.032)), above(-0.035)), [-0.05, -0.05, -0.06, 0.05, 0.045, 0.09], 0.0085, MAT.shoe, BONE['ft' + k]),
    solid((x, y, z) => { const t = max(0, min(1, (z + 0.018) / 0.066)); return max(hypot(x, z + 0.018 - t * 0.066) - 0.0325 + t * 0.003, abs(y + 0.037) - 0.0075) ; }, [-0.05, -0.055, -0.065, 0.05, -0.02, 0.095], 0.0075, MAT.white, BONE['ft' + k]))));

const P = BONE.prop;
const phone = merge(solid(slab(0, 0, 0, 0.027, 0.055, 0.0065, 0.006), [-0.04, -0.07, -0.016, 0.04, 0.07, 0.016], 0.0055, MAT.frame, P), solid(slab(0, 0, 0.0055, 0.0235, 0.05, 0.003, 0.0025), [-0.034, -0.06, -0.004, 0.034, 0.06, 0.016], 0.0055, MAT.screen, P));
const tablet = merge(solid(slab(0, 0, 0, 0.078, 0.056, 0.0065, 0.006), [-0.09, -0.07, -0.016, 0.09, 0.07, 0.016], 0.0075, MAT.white, P), solid(slab(0, 0, 0.0055, 0.071, 0.049, 0.003, 0.0025), [-0.085, -0.062, -0.004, 0.085, 0.062, 0.016], 0.0075, MAT.screen, P),
  solid(egg(0, 0, -0.0065, 0.011, 0.011, 0.003), [-0.02, -0.02, -0.016, 0.02, 0.02, 0.004], 0.005, MAT.accent, P));

// Out --------------------------------------------------------------------
const neckMesh = solid(neck, [-0.06, 0.6, -0.06, 0.06, 0.83, 0.06], 0.0095, MAT.skin, ch, (x, y, z) => min(neck(x, y, z), face(x, y, z), trunk(x, y, z)));
const hair = (f, box = hairBox, cell = 0.0078) => solid(f, box, cell, H, hd, headShade(f), face);
const T = MAT.top;
const parts = {
  head: solid(face, HEAD, 0.0085, MAT.skin, hd, face),
  hair0: hair(shortHair), hair1: hair(curlyHair), hair2: hair(longHair),
  hair3: merge(hair(braidHair, [-0.17, 0.46, -0.18, 0.17, 1.04, 0.16]), solid(braidEnd, [0.05, 0.44, 0.07, 0.11, 0.52, 0.13], 0.006, MAT.accent, hd)),
  hair4: hair(bunHair), hair5: merge(hair(seniorHair), solid(moustache, [-0.05, 0.79, 0.07, 0.05, 0.835, 0.14], 0.0045, H, hd)),
  glasses, steth, hands, legs, armsLong, armsRolled, phone, tablet,
  body0: merge(neckMesh, solid(shirt, TB, 0.0098, T, ch, seen(shirt)), solid(collar, [-0.09, 0.62, -0.09, 0.09, 0.76, 0.12], 0.0042, MAT.white, ch, seen(collar)), solid(pocket, TB, 0.0085, T, ch, undefined, trunk), ...buttons),
  body1: merge(neckMesh, solid(hoodie, TB, 0.0098, T, ch, seen(hoodie)), solid(pouch, TB, 0.009, T, ch, (x, y, z) => min(pouch(x, y, z), hoodie(x, y, z) + 0.002), trunk), solid(band, TB, 0.0085, T, ch, undefined, trunk), ...strings),
  body2: merge(neckMesh, solid(kurta, TB, 0.0098, T, ch, seen(kurta)), solid(hem, [-0.15, 0.27, -0.12, 0.15, 0.34, 0.12], 0.0055, MAT.accent, ch, undefined, trunk), solid(drape, TB, 0.0078, MAT.accent, ch, seen(drape))),
  body3: merge(neckMesh, solid(shirt, TB, 0.0098, T, ch, (x, y, z) => min(shirt(x, y, z), gown(x, y, z) + 0.002), gown), solid(gown, TB, 0.0085, MAT.white, ch, seen(gown), trunk), solid(lapel(1), TB, 0.0075, MAT.white, ch, undefined, trunk), solid(lapel(-1), TB, 0.0075, MAT.white, ch, undefined, trunk)),
};
// Pack: every kind of number together, stored as the step from the one before, so it zips small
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
writeFileSync(new URL('../public/models/people.bin', import.meta.url), zip);
console.log('total', pts.length, 'points', idx.length / 3, 'triangles;', (zip.length / 1024).toFixed(0), 'KB');
