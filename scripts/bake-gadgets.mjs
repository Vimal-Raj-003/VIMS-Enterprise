/**
 * Models the things people hold or lie on and writes public/models/gadgets.bin.
 *   node scripts/bake-gadgets.mjs
 * Phone and tablet are 1 unit tall around their middle and face +z; the bed is 1 unit long, head to the left, on y = 0.
 */
import { slab, limb, join, merge, solid, pack, max, min, sin, cos, PI } from './solids.mjs';

const M = { metal: 2, label: 4, body: 5, top: 6, screen: 8, dark: 9, rubber: 3, cloth: 18 };
/** A flat plate with round corners and softly rounded edges: rings of the same outline from the middle of the front to the middle of the back */
const plate = (X, Y, Z, a, b, half, corner, soft, mat) => {
  const out = [], index = [], turn = 11;
  const outline = (inset) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: turn }, (_, i) => {
    const w = ((q + i / (turn - 1)) * PI) / 2, r = max(0, corner - inset);
    const [ex, ey] = [max(0, a - max(corner, inset)), max(0, b - max(corner, inset))];
    return [sx * ex + cos(w) * r, sy * ey + sin(w) * r, cos(w), sin(w)];
  }));
  const rings = [[min(a, b), half, 0, 1], [soft, half, 0, 1]];
  for (let i = 1; i <= 5; i++) { const w = (i / 5) * (PI / 2); rings.push([soft * (1 - sin(w)), half - soft * (1 - cos(w)), sin(w), cos(w)]); }
  rings.push(...rings.slice().reverse().map(([i, z, o, n]) => [i, -z, o, -n]));
  for (const [inset, z, o, n] of rings) for (const [x, y, c, s] of outline(inset)) out.push([X + x, Y + y, Z + z, c * o, s * o, n, 1, mat, 0]);
  const N = 4 * turn;
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) { const p = r * N + i, q = r * N + ((i + 1) % N); index.push(p, p + N, q, q, p + N, q + N); }
  return { out, index };
};
const device = (w, thick, corner, rim) => merge(
  plate(0, 0, 0, w, 0.5, thick, corner, thick * 0.7, M.body),
  plate(0, 0, thick, w - rim * 0.35, 0.5 - rim * 0.35, 0.003, corner - rim * 0.35, 0.002, M.dark),
  plate(0, 0, thick + 0.003, w - rim, 0.5 - rim, 0.002, corner - rim, 0.001, M.screen));
const lens = (x, y, z, r) => plate(x, y, z, r, r, 0.007, r, 0.004, M.dark);
const phone = merge(device(0.238, 0.025, 0.078, 0.022), plate(-0.12, 0.385, -0.027, 0.085, 0.085, 0.009, 0.034, 0.006, M.top), lens(-0.155, 0.42, -0.038, 0.027), lens(-0.085, 0.35, -0.038, 0.027));
const tablet = device(0.36, 0.013, 0.05, 0.03);

const posts = [-0.42, 0.42].flatMap((x) => [-0.15, 0.15].map((z) => limb([x, 0.17, z], [x, 0.055, z], 0.013, 0.013)));
const rail = (z) => join(0.004, limb([-0.18, 0.375, z], [0.17, 0.375, z], 0.009, 0.009), limb([-0.18, 0.375, z], [-0.21, 0.22, z], 0.008, 0.008), limb([0.17, 0.375, z], [0.2, 0.22, z], 0.008, 0.008),
  ...[-0.09, 0, 0.08].map((x) => limb([x, 0.37, z], [x, 0.22, z], 0.006, 0.006)));
const bed = merge(
  solid(slab(0, 0.265, 0, 0.485, 0.04, 0.2, 0.035), [-0.52, 0.2, -0.24, 0.52, 0.33, 0.24], 0.013, M.label, 0),
  solid(slab(0, 0.2, 0, 0.49, 0.022, 0.205, 0.015), [-0.52, 0.15, -0.24, 0.52, 0.24, 0.24], 0.012, M.top, 0),
  solid(join(0.03, slab(-0.38, 0.325, 0, 0.082, 0.03, 0.15, 0.028), slab(-0.4, 0.34, 0, 0.05, 0.03, 0.12, 0.028)), [-0.5, 0.27, -0.18, -0.26, 0.4, 0.18], 0.012, M.top, 0),
  solid(slab(-0.505, 0.32, 0, 0.013, 0.13, 0.2, 0.012), [-0.54, 0.16, -0.23, -0.47, 0.48, 0.23], 0.0115, M.body, 0),
  solid(slab(0.505, 0.27, 0, 0.013, 0.095, 0.2, 0.012), [0.47, 0.14, -0.23, 0.54, 0.4, 0.23], 0.0115, M.body, 0),
  solid(join(0.004, rail(-0.212), ...posts, limb([-0.42, 0.075, -0.15], [0.42, 0.075, -0.15], 0.01, 0.01), limb([-0.42, 0.075, 0.15], [0.42, 0.075, 0.15], 0.01, 0.01)), [-0.46, 0.03, -0.24, 0.46, 0.41, 0.18], 0.0085, M.metal, 0),
  solid(join(0.002, ...[-0.42, 0.42].flatMap((x) => [-0.15, 0.15].map((z) => limb([x, 0.036, z - 0.008], [x, 0.036, z + 0.008], 0.036, 0.036)))), [-0.48, -0.02, -0.21, 0.48, 0.09, 0.21], 0.0095, M.rubber, 0));

// A blanket over somebody's legs: it follows them, falls over the edge of the bed and has folds
const folds = (x, y, z) => 0.0035 * sin(x * 46 + z * 21) * sin(z * 34 - x * 9) + 0.003 * sin(x * 88 - z * 30);
const cover = (x, y, z) => {
  const over = join(0.1, slab(0.2, 0.318, 0, 0.27, 0.014, 0.206, 0.013), limb([-0.06, 0.352, 0], [0.12, 0.35, 0], 0.088, 0.082), limb([0.12, 0.35, 0.03], [0.4, 0.35, 0.035], 0.078, 0.064), limb([0.12, 0.35, -0.03], [0.4, 0.35, -0.035], 0.078, 0.064), limb([0.405, 0.4, 0.045], [0.405, 0.4, -0.045], 0.07, 0.07));
  return Math.min(over(x, y, z), slab(0.2, 0.258, 0.214 + 0.004 * sin(x * 40) * max(0, 0.32 - y) * 8, 0.268, 0.066, 0.013, 0.012)(x, y, z)) + folds(x, y, z) * (z > 0.19 ? 0.15 : 1);
};
const blanket = solid(cover, [-0.13, 0.17, -0.25, 0.52, 0.52, 0.25], 0.0105, M.cloth, 0);

pack({ phone, tablet, bed, blanket }, 'gadgets.bin');
