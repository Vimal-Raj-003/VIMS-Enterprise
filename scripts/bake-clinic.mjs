/**
 * Models the things on the page for US dental clinics and med spas and writes public/models/clinic.bin.
 *   node scripts/bake-clinic.mjs
 * Everything is 1 unit tall (the desk: 1 unit wide), stands on y = 0 and faces +z.
 */
import { ball, egg, limb, slab, join, keep, without, merge, solid, pack, hypot, max, min, abs, cos, sin, PI } from './solids.mjs';

const M = { enamel: 0, glass: 1, metal: 2, rubber: 3, label: 4, body: 5, top: 6, light: 7, screen: 8, dark: 9 };
const box = (r, y0, y1, d = r) => [-r, y0, -d, r, y1, d];
/** A rounded profile turned around the y axis */
const turned = (R, y0, y1, r) => (x, y, z) => {
  const a = hypot(x, z) - R + r, b = abs(y - (y0 + y1) / 2) - (y1 - y0) / 2 + r;
  return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r;
};
/** The same, lying on its back: a disc that faces the visitor */
const disc = (cx, cy, cz, R, half, r) => (x, y, z) => turned(R, -half, half, r)(x - cx, z - cz, y - cy);

// A molar: four cusps around a hollow, a waist, three roots
const crown = join(0.13,
  egg(0, 0.665, 0, 0.335, 0.235, 0.285),
  ...[[-0.165, 0.845, 0.115, 0.15], [0.17, 0.85, 0.11, 0.145], [-0.16, 0.83, -0.12, 0.14], [0.165, 0.835, -0.12, 0.14]].map(([x, y, z, r]) => egg(x, y, z, r, r * 0.98, r)));
const roots = join(0.1,
  limb([-0.15, 0.5, 0.04], [-0.2, 0.2, 0.03], 0.15, 0.1), limb([-0.2, 0.2, 0.03], [-0.165, 0.055, 0.0], 0.1, 0.052),
  limb([0.15, 0.5, 0.04], [0.2, 0.2, 0.03], 0.15, 0.1), limb([0.2, 0.2, 0.03], [0.165, 0.055, 0.0], 0.1, 0.052),
  limb([0, 0.5, -0.1], [0, 0.12, -0.16], 0.14, 0.06));
const whole = join(0.12, crown, roots);
const hollow = without(0.09, whole, egg(0, 1.0, 0, 0.13, 0.11, 0.1));
const groove = without(0.07, hollow, limb([0, 0.98, 0.27], [0, 0.74, 0.335], 0.028, 0.004));
const tooth = solid(groove, [-0.42, -0.03, -0.38, 0.42, 1.06, 0.38], 0.0145, M.enamel, 0);

// Serum bottle with a dropper
const flask = join(0.07, turned(0.25, 0, 0.56, 0.07), turned(0.105, 0.5, 0.66, 0.02));
const sleeve = (x, y, z) => max(abs(hypot(x, z) - 0.2515) - 0.004, abs(y - 0.27) - 0.12, 0.05 - z);
const collar = (x, y, z) => turned(0.128, 0.635, 0.765, 0.022)(x, y, z) + 0.0022 * cos(Math.atan2(z, x) * 30) * max(0, 1 - abs(y - 0.7) / 0.05);
const bulb = join(0.03, turned(0.082, 0.75, 0.93, 0.05), ball(0, 0.915, 0, 0.078));
const serum = merge(
  solid(flask, box(0.3, -0.03, 0.72), 0.0125, M.glass, 0),
  solid(sleeve, box(0.27, 0.12, 0.42), 0.0085, M.label, 0),
  solid(collar, box(0.16, 0.6, 0.8), 0.0085, M.metal, 0),
  solid(bulb, box(0.12, 0.72, 1.02), 0.0095, M.rubber, 0));

const drop = solid(join(0.12, ball(0, 0.32, 0, 0.3), limb([0, 0.45, 0], [0, 0.96, 0], 0.2, 0.012)), box(0.36, -0.03, 1.02), 0.024, M.glass, 0);

// Reception desk, curved towards the visitor
const bend = (f) => (x, y, z) => f(x, y, z + 0.42 * x * x);
const desk = merge(
  solid(bend(slab(0, 0.165, 0, 0.455, 0.165, 0.07, 0.045)), [-0.5, -0.02, -0.24, 0.5, 0.36, 0.12], 0.0135, M.body, 0),
  solid(bend(slab(0, 0.349, 0, 0.5, 0.021, 0.105, 0.02)), [-0.53, 0.31, -0.28, 0.53, 0.39, 0.15], 0.0095, M.top, 0),
  solid(bend(slab(0, 0.075, 0.068, 0.4, 0.011, 0.009, 0.008)), [-0.43, 0.05, -0.06, 0.43, 0.1, 0.1], 0.0075, M.light, 0),
  solid(slab(0.23, 0.505, -0.03, 0.105, 0.072, 0.009, 0.009), [0.1, 0.41, -0.06, 0.36, 0.6, 0.0], 0.0085, M.dark, 0),
  solid(join(0.01, slab(0.23, 0.405, -0.035, 0.012, 0.04, 0.008, 0.006), slab(0.23, 0.375, -0.03, 0.045, 0.007, 0.03, 0.006)), [0.16, 0.355, -0.08, 0.3, 0.46, 0.02], 0.007, M.top, 0));

// Desk telephone: the base, and the receiver on top of it
const handset = join(0.09, limb([-0.36, 0.7, 0], [0.36, 0.7, 0], 0.085, 0.085), slab(-0.4, 0.62, 0, 0.13, 0.12, 0.13, 0.08), slab(0.4, 0.62, 0, 0.13, 0.12, 0.13, 0.08));
const base = keep(0.06, slab(0, 0.22, 0, 0.46, 0.24, 0.32, 0.1), (x, y, z) => (y + z * 0.45 - 0.44) / 1.1);
const keys = [-0.13, 0, 0.13].flatMap((x) => [0.2, 0.06, -0.08].map((z) => { const y = 0.44 - z * 0.45; return egg(x, y, z, 0.045, 0.03, 0.045); }));
const telephone = merge(
  solid(base, [-0.5, -0.04, -0.36, 0.5, 0.62, 0.36], 0.03, M.top, 0),
  solid(join(0.004, ...keys), [-0.2, 0.28, -0.15, 0.2, 0.54, 0.28], 0.018, M.dark, 0),
  solid(handset, [-0.56, 0.44, -0.2, 0.56, 0.82, 0.2], 0.027, M.rubber, 0));

// A wall clock at nine
const hand = (a, l, r) => limb([0, 0.5, 0.075], [sin(a) * l, 0.5 + cos(a) * l, 0.075], r, r * 0.7);
const ticks = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 2 * PI, k = i % 3 ? 0.36 : 0.345; return limb([sin(a) * k, 0.5 + cos(a) * k, 0.052], [sin(a) * 0.385, 0.5 + cos(a) * 0.385, 0.052], i % 3 ? 0.008 : 0.015, i % 3 ? 0.008 : 0.015); });
const clock = merge(
  solid(without(0.02, disc(0, 0.5, 0, 0.5, 0.075, 0.05), disc(0, 0.5, 0.09, 0.425, 0.05, 0.02)), [-0.54, -0.04, -0.12, 0.54, 1.04, 0.12], 0.018, M.body, 0),
  solid(disc(0, 0.5, 0.02, 0.43, 0.03, 0.01), [-0.47, 0.03, -0.05, 0.47, 0.97, 0.09], 0.02, M.label, 0),
  solid(join(0.002, ...ticks), [-0.42, 0.08, 0.02, 0.42, 0.92, 0.09], 0.0095, M.dark, 0),
  solid(join(0.01, hand(-PI / 2, 0.21, 0.025), hand(0, 0.32, 0.019), ball(0, 0.5, 0.075, 0.036)), [-0.27, 0.43, 0.03, 0.08, 0.87, 0.13], 0.0095, M.dark, 0));

pack({ tooth, serum, drop, desk, telephone, clock }, 'clinic.bin');
