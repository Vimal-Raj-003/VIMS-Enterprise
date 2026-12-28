/**
 * Simple figures made of eight pills, for browsers that cannot draw the real
 * people of crew.ts. Arms and legs are worked out here, so they stay joined.
 */
import { CAST, PEOPLE, SPAN, STRIDE } from './kit';

type Vec = [number, number, number];
/** Three rows of a rotation with a move */
type Mat = number[];

const EYE = 1400;
const BONES = 16;
export const SKELETON = BONES * 12;

const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a) || 1e-6;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mul = (a: Mat, b: Mat): Mat => {
  const o: Mat = new Array(12);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 4; c++)
      o[r * 4 + c] = a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0);
  return o;
};
const apply = (m: Mat, p: Vec): Vec => [
  m[0] * p[0] + m[1] * p[1] + m[2] * p[2] + m[3],
  m[4] * p[0] + m[5] * p[1] + m[6] * p[2] + m[7],
  m[8] * p[0] + m[9] * p[1] + m[10] * p[2] + m[11],
];
const turnY = (a: number): Mat => [Math.cos(a), 0, Math.sin(a), 0, 0, 1, 0, 0, -Math.sin(a), 0, Math.cos(a), 0];
const turnX = (a: number): Mat => [1, 0, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0];
const turnZ = (a: number): Mat => [Math.cos(a), -Math.sin(a), 0, 0, Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0];
const about = (p: Vec, r: Mat): Mat => {
  const q = apply(r, p);
  return [r[0], r[1], r[2], p[0] - q[0], r[4], r[5], r[6], p[1] - q[1], r[8], r[9], r[10], p[2] - q[2]];
};
/** A part that hangs from `at` along `dir`, its front turned to `ref` */
const hang = (at: Vec, dir: Vec, ref: Vec): Mat => {
  const y: Vec = [-dir[0], -dir[1], -dir[2]];
  let x = cross(y, ref);
  if (Math.hypot(...x) < 1e-3) x = cross(y, [0.3, 0.2, 0.9]);
  x = unit(x);
  const z = cross(x, y);
  return [x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2]];
};

const UPPER = 0.15;
const LOWER = 0.148;
const REACH = LOWER + 0.042; // elbow to the middle of the hand
const HIP: Vec = [0.05, 0.395, 0];

/**
 * Works out every bone of one person from the numbers in its rows and also
 * writes eight simple pills with the same outline, used for the shadow.
 */
export const pose = (rows: Float32Array, slot: number, out: Float32Array, pills: Float32Array, grown: number) => {
  const k = (CAST + slot * SPAN) * STRIDE;
  const g = k + STRIDE;
  const [X, Y, Z] = [rows[k], rows[k + 1], rows[k + 2]];
  const s = rows[k + 3] * grown;
  const lying = rows[g + STRIDE + 3] > 0.5;
  // On the back, head to the left, turned a little towards the visitor
  const root: Mat = lying ? [0, -1, 0, 0, 0.66, 0, 0.75, 0, -0.75, 0, 0.66, 0] : turnY(rows[k + 4]);
  const bones: Mat[] = new Array(BONES);
  const chest = about([0, 0.44, 0], mul(turnZ(rows[k + 5]), turnX(rows[k + 16])));
  chest[7] += rows[k + 17];
  bones[0] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  bones[1] = chest;
  bones[2] = mul(chest, about([0, 0.755, -0.005], mul(turnY(rows[k + 14]), mul(turnX(rows[k + 13]), turnZ(rows[k + 15])))));
  const joints: Vec[] = [];
  for (const side of [0, 1]) {
    const sg = side ? 1 : -1;
    const S = apply(chest, [sg * 0.104, 0.66, -0.002]);
    let T: Vec = [rows[g + 6 + side * 3], rows[g + 7 + side * 3], rows[g + 8 + side * 3]];
    const way = sub(T, S);
    const far = Math.max(0.07, Math.min(UPPER + REACH - 0.004, Math.hypot(...way)));
    const u = unit(way);
    T = [S[0] + u[0] * far, S[1] + u[1] * far, S[2] + u[2] * far];
    // Elbows point out, down and back
    const pole: Vec = lying ? [sg, -0.6, -0.15] : [sg * 0.75, -0.55, -0.55];
    const side_ = dot(pole, u);
    const n = unit([pole[0] - u[0] * side_, pole[1] - u[1] * side_, pole[2] - u[2] * side_]);
    const along = (UPPER * UPPER - REACH * REACH + far * far) / (2 * far);
    const off = Math.sqrt(Math.max(0, UPPER * UPPER - along * along));
    const E: Vec = [S[0] + u[0] * along + n[0] * off, S[1] + u[1] * along + n[1] * off, S[2] + u[2] * along + n[2] * off];
    const d1 = unit(sub(E, S));
    const d2 = unit(sub(T, E));
    const W: Vec = [E[0] + d2[0] * LOWER, E[1] + d2[1] * LOWER, E[2] + d2[2] * LOWER];
    const b = side ? 6 : 3;
    // The thumb points forward, up when the arm reaches out, and to the head when the hand is raised
    const lift = Math.max(0, Math.min(1, (d2[1] - 0.1) * 1.6));
    const fwd = Math.max(0, Math.min(1, (Math.hypot(d2[0], d2[2]) - 0.35) * 2)) * (1 - lift);
    const ref = unit([-sg * lift, fwd, 1 - Math.max(fwd * 0.8, lift)]);
    bones[b] = hang(S, d1, [0, 0, 1]);
    bones[b + 1] = hang(E, d2, [0, 0, 1]);
    bones[b + 2] = hang(W, d2, ref);
    joints.push(S, E, T);
  }
  for (const side of [0, 1]) {
    const sg = side ? 1 : -1;
    const a = rows[g + 15 + side * 2];
    const bend = rows[g + 16 + side * 2];
    const hip: Vec = [sg * HIP[0], HIP[1], HIP[2]];
    const th = mul([1, 0, 0, hip[0], 0, 1, 0, hip[1], 0, 0, 1, hip[2]], mul(turnZ(sg * 0.045), turnX(-a)));
    const sh = mul(th, mul([1, 0, 0, 0, 0, 1, 0, -0.185, 0, 0, 1, 0], turnX(bend)));
    const ft = mul(sh, mul([1, 0, 0, 0, 0, 1, 0, -0.165, 0, 0, 1, 0], mul(turnX((a - bend) * 0.75), turnY(sg * 0.24))));
    const b = side ? 12 : 9;
    bones[b] = th;
    bones[b + 1] = sh;
    bones[b + 2] = ft;
    joints.push(hip, apply(ft, [0, 0, 0]));
  }
  // What they hold
  const prop = Math.round(rows[g + STRIDE + 1]);
  const [ha, hb] = [joints[2], joints[5]];
  if (prop === 2) {
    const mid: Vec = [(ha[0] + hb[0]) / 2, (ha[1] + hb[1]) / 2 + 0.02, (ha[2] + hb[2]) / 2 + 0.014];
    bones[15] = mul([1, 0, 0, mid[0], 0, 1, 0, mid[1], 0, 0, 1, mid[2]], mul(turnX(0.62), turnY(Math.PI)));
  } else {
    const sg = rows[g + STRIDE + 2] < 0 ? -1 : 1;
    const h = sg < 0 ? ha : hb;
    bones[15] = mul([1, 0, 0, h[0] - sg * 0.012, 0, 1, 0, h[1] + 0.02, 0, 0, 1, h[2] + 0.008], mul(turnZ(sg * -0.14), mul(turnX(0.3), turnY(-sg * 1.35))));
  }
  for (let b = 0; b < BONES; b++) {
    const m = mul(root, bones[b]);
    for (let q = 0; q < 12; q++) out[b * 12 + q] = m[q];
  }

  const seen = (p: Vec): Vec => {
    const q = apply(root, p);
    const f = EYE / (EYE - Z);
    return [X + q[0] * s * f, Y - q[1] * s * f, Z + q[2] * s];
  };
  const pill = (i: number, p: Vec, q: Vec, r: number, c: number) => {
    const a = seen(p);
    const b = seen(q);
    const n = (slot * SPAN + i) * STRIDE;
    pills.fill(0, n, n + STRIDE);
    pills[n] = (a[0] + b[0]) / 2;
    pills[n + 1] = (a[1] + b[1]) / 2;
    pills[n + 2] = Math.max(0, Z);
    pills[n + 3] = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    pills[n + 4] = s > 1 ? r * s : 0;
    pills[n + 5] = 1;
    pills[n + 6] = Math.atan2(b[1] - a[1], b[0] - a[0]);
    pills[n + 8] = 1e4;
    pills[n + 10] = 0.16 * rows[k + 10];
    pills[n + 11] = rows[k + 11];
    for (let q_ = 0; q_ < 3; q_++) pills[n + 12 + q_] = c < 0 ? PEOPLE[0].skin[q_] : rows[g + c + q_];
  };
  const headAt = apply(bones[2], [0, 0.862, 0]);
  pill(0, headAt, headAt, 0.122, -1);
  pill(1, apply(chest, [0, 0.6, 0]), [0, 0.47, 0], 0.1, 0);
  pill(2, joints[0], joints[1], 0.04, 0);
  pill(3, joints[1], joints[2], 0.032, 0);
  pill(4, joints[3], joints[4], 0.04, 0);
  pill(5, joints[4], joints[5], 0.032, 0);
  pill(6, joints[6], joints[7], 0.045, 3);
  pill(7, joints[8], joints[9], 0.045, 3);
};
