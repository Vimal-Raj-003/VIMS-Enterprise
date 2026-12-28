/** Scenes for the service pages, made of the same capsules as the home page. */
import type { RGB, SceneState, StageName } from './kit';
import {
  BLUE, BLUE_DEEP, COUNT, LAMP, LILAC, MIST, PLUM, PLUM_DEEP, PROPS, SILVER, STEEL, TOTAL,
  hide, hideGroove, nobody, nothing, person, put, rod,
} from './kit';

type Scene = (o: Float32Array, w: number, h: number, t: number, st: SceneState, solved: boolean) => void;

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Jill-Jill: a ball of capsules that breathes and speaks */
const ball = (
  o: Float32Array, fromRow: number, n: number, x: number, y: number, R: number, t: number, colour: (i: number) => RGB, loud = 1
) => {
  for (let i = 0; i < n; i++) {
    const v = 1 - (2 * (i + 0.5)) / n;
    const a = i * 2.399963 + t * 0.35;
    const q = Math.sqrt(1 - v * v);
    const d = [Math.cos(a) * q, v, Math.sin(a) * q] as const;
    const talk = 1 + loud * 0.16 * Math.sin(t * 5 + i * 1.7) * Math.sin(t * 1.9 + i);
    const at = (k: number) => [x + d[0] * R * k, y + d[1] * R * k, 30 + d[2] * R * k] as const;
    rod(o, fromRow + i, at(0.62), at(0.92 * talk), R * (1.15 / Math.sqrt(n)), colour(i), { shadow: 0.35 });
  }
};

/* Voice AI ------------------------------------------------------------- */

const orb: Scene = (o, w, h, t, st) => {
  const R = Math.min(h * 0.33, w * 0.24);
  ball(o, 0, COUNT, w * 0.18, -h * 0.02, R, t, (i) => [BLUE, st.dark ? LILAC : PLUM, BLUE_DEEP][i % 3], 1.2);
  const tall = Math.min(h * 0.72, w * 0.42);
  person(o, 0, t, { x: -w * 0.34, y: h * 0.46, s: tall, look: 1, pose: 'phone', top: LILAC, legs: PLUM, skin: 0, long: true });
  nobody(o, 1);
  nothing(o);
  hideGroove(o);
};

const handover: Scene = (o, w, h, t, st) => {
  const tall = Math.min(h * 0.66, w * 0.38);
  ball(o, 0, 24, -w * 0.33, -h * 0.06, Math.min(h * 0.23, w * 0.17), t, (i) => (i % 3 ? BLUE : PLUM), 0.7);
  // The transcript, line by line
  for (let i = 24; i < COUNT; i++) {
    const n = i - 24;
    const mine = Math.floor(n / 2) % 2 === 0;
    const len = w * (0.055 + ((n * 7) % 5) * 0.012);
    const r = Math.min(h * 0.021, 11);
    const show = clamp01(((t * 0.35) % 1.6) * 16 - n);
    put(o, i, (mine ? -0.04 : 0.02) * w - w * 0.02, (-0.36 + n * 0.046) * h, len * show, r * (0.4 + 0.6 * show), mine ? (st.dark ? LILAC : PLUM) : BLUE, 0, {
      z: 14, shadow: 0.5, alpha: 0.25 + 0.75 * show,
    });
  }
  person(o, 0, t, { x: w * 0.34, y: h * 0.47, s: tall, look: -1, pose: 'tablet', top: PLUM, skin: 1 });
  nobody(o, 1);
  nothing(o);
  hideGroove(o);
};

/* Websites -------------------------------------------------------------- */

/** Middle of the phone as a share of the stage width; shared with the panel */
export const PHONE = { x: -0.14 };
type Box = [number, number, number, number, RGB];
const SMALL: Box[] = [
  [0.08, 0.05, 0.1, 0.05, PLUM], [0.8, 0.055, 0.12, 0.014, PLUM_DEEP], [0.8, 0.08, 0.12, 0.014, PLUM_DEEP],
  [0.08, 0.14, 0.76, 0.045, PLUM_DEEP], [0.08, 0.2, 0.56, 0.045, PLUM_DEEP],
  [0.08, 0.268, 0.8, 0.014, MIST], [0.08, 0.292, 0.7, 0.014, MIST],
  [0.08, 0.33, 0.44, 0.055, BLUE],
  [0.08, 0.42, 0.84, 0.095, BLUE_DEEP], [0.2, 0.53, 0.72, 0.075, PLUM], [0.08, 0.62, 0.6, 0.075, BLUE],
  ...[0.73, 0.8, 0.87].flatMap((y, k): Box[] => [
    [0.08, y, 0.1, 0.05, k === 1 ? BLUE : PLUM], [0.24, y + 0.004, 0.5, 0.018, PLUM_DEEP], [0.24, y + 0.03, 0.62, 0.012, MIST],
  ]),
  [0.3, 0.95, 0.4, 0.012, PLUM_DEEP],
];

const phone: Scene = (o, w, h, t) => {
  const ph = Math.min(640, w * 1.2);
  const pw = Math.min(320, w * 0.6);
  const cx = PHONE.x * w;
  
  for (let i = 0; i < COUNT; i++) {
    const b = SMALL[i];
    if (!b) {
      put(o, i, cx, 0, 0, 0, MIST, 0, { alpha: 0, shadow: 0 });
      continue;
    }
    const round = b[2] === 0.1;
    const bw = round ? Math.min(b[2] * pw * 1.2, b[3] * ph) : b[2] * pw;
    const bh = round ? bw : b[3] * ph;
    const r = Math.min(bw, bh) / 2;
    put(o, i, cx + (b[0] - 0.5) * pw + bw / 2, (b[1] + b[3] / 2 - 0.5) * ph, bw / 2 - r, r, b[4], 0, {
      z: 8 + (r > 10 ? Math.sin(t * 1.3 + i) * 5 : 0), thick: 0.45, shadow: r > 6 ? 0.55 : 0,
    });
  }
  person(o, 0, t, { x: cx + pw / 2 + Math.min(h * 0.62, w * 0.42) * 0.36, y: h / 2 + 10, z: 60, s: Math.min(h * 0.62, w * 0.42), look: -1, pose: 'point', top: BLUE_DEEP, skin: 0 });
  nobody(o, 1);
  nothing(o);
  hideGroove(o);
};

const gauge: Scene = (o, w, h, t, st) => {
  const R = Math.min(w * 0.42, h * 0.66);
  const cy = h * 0.3;
  const reach = 0.93 + Math.sin(t * 1.1) * 0.025;
  for (let i = 0; i < COUNT; i++) {
    const u = i / (COUNT - 1);
    const a = Math.PI * (1 + u);
    const lit = u <= reach;
    const p = [Math.cos(a), Math.sin(a)];
    rod(o, i, [p[0] * R * 0.8, cy + p[1] * R * 0.8, 10], [p[0] * R * (lit ? 0.99 : 0.93), cy + p[1] * R * (lit ? 0.99 : 0.93), 10], R * 0.026, lit ? (u < 0.5 ? LILAC : BLUE) : st.dark ? PLUM : MIST);
  }
  person(o, 0, t, { x: 0, y: cy + R * 0.1, z: 60, s: R * 0.62, look: 1, pose: 'raise', top: PLUM, skin: 2, long: true });
  nobody(o, 1);
  const a = Math.PI * (1 + reach);
  rod(o, PROPS, [Math.cos(a) * R * 0.42, cy + Math.sin(a) * R * 0.42, 6], [Math.cos(a) * R * 0.7, cy + Math.sin(a) * R * 0.7, 6], R * 0.022, st.dark ? SILVER : PLUM_DEEP);
  nothing(o, 1);
  hideGroove(o);
};

/* Automation ------------------------------------------------------------ */

export const GATES = [-0.27, 0.0, 0.27];
const belt: Scene = (o, w, h, t) => {
  const y = h * 0.24;
  const top = -h * 0.2;
  // Rollers
  for (let i = 0; i < 16; i++) {
    const r = Math.min(h * 0.028, w * 0.022);
    rod(o, i, [(i / 15 - 0.5) * w * 0.98, y + r, -34], [(i / 15 - 0.5) * w * 0.98, y + r, 54], r, i % 2 ? PLUM_DEEP : PLUM, { shadow: 0.6 });
  }
  // Three gates
  GATES.forEach((g, k) => {
    const x = g * w;
    const c = [LILAC, BLUE, PLUM][k];
    const wide = w * 0.075;
    const r = Math.min(h * 0.03, w * 0.022);
    rod(o, 16 + k * 3, [x - wide, y, -30], [x - wide, top, -30], r, c);
    rod(o, 17 + k * 3, [x + wide, y, -30], [x + wide, top, -30], r, c);
    rod(o, 18 + k * 3, [x - wide, top, -30], [x + wide, top, -30], r * 1.5, c);
  });
  // Work moving through them, taking the colour of the last gate it passed
  for (let i = 25; i < COUNT; i++) {
    const n = i - 25;
    const lane = n % 2;
    const u = (n / 15 + t * 0.045) % 1;
    const x = (u - 0.5) * w * 1.02;
    const c = x < GATES[0] * w ? STEEL : x < GATES[1] * w ? LILAC : x < GATES[2] * w ? BLUE : PLUM;
    const r = Math.min(h * 0.038, w * 0.026);
    const edge = clamp01(Math.min(u, 1 - u) * 14);
    put(o, i, x, y - r * 1.05 - Math.abs(Math.sin(t * 3 + n)) * 2, r * 0.7, r * edge, c, 0, { z: lane ? 34 : -4, thick: 0.9 });
  }
  person(o, 0, t, { x: GATES[2] * w + w * 0.15, y: h * 0.47, z: 90, s: Math.min(h * 0.56, w * 0.38), look: -1, pose: 'raise', top: BLUE_DEEP, skin: 1 });
  nobody(o, 1);
  nothing(o);
  hideGroove(o);
};

/* MediCore -------------------------------------------------------------- */

export const STOPS = [-0.36, -0.12, 0.12, 0.36];
const journey: Scene = (o, w, h, t) => {
  const tall = Math.min(h * 0.46, w * 0.28);
  // On narrow screens people are smaller, so they stand closer to their labels
  const floor = Math.min(h * 0.3, -h * 0.17 + tall);
  const u = (t * 0.06) % 1;
  const px = (u - 0.5) * w * 1.04;
  const fade = clamp01(Math.min(u, 1 - u) * 16);
  for (let i = 0; i < 24; i++) {
    const x = (i / 23 - 0.5) * w * 0.98;
    const done = x < px;
    put(o, i, x, floor + h * 0.085, w * 0.008, Math.min(w * 0.011, 8), done ? BLUE : PLUM, 0, { z: 60, thick: 0.6, shadow: 0.5 });
  }
  STOPS.forEach((s, k) => {
    const x = s * w;
    const lit = Math.abs(px - x) < w * 0.09;
    const wide = w * 0.075;
    const y = floor - tall * 0.34;
    rod(o, 24 + k * 4, [x - wide, y, -10], [x + wide, y, -10], tall * 0.07, lit ? BLUE : SILVER, { thick: 1.6 });
    rod(o, 25 + k * 4, [x - wide * 0.8, y, -10], [x - wide * 0.8, floor, -10], tall * 0.032, STEEL);
    rod(o, 26 + k * 4, [x + wide * 0.8, y, -10], [x + wide * 0.8, floor, -10], tall * 0.032, STEEL);
    put(o, 27 + k * 4, x + wide * 0.45, y - tall * 0.13, tall * 0.035, tall * 0.05, lit ? LAMP : LILAC, Math.PI / 2, { z: 0, thick: 0.5 });
  });
  person(o, 0, t, { x: px, y: floor + h * 0.06, z: 80, s: tall * fade, look: 1, pose: 'stand', top: LILAC, legs: PLUM, skin: 0, walk: t * 5 });
  person(o, 1, t, { x: STOPS[1] * w - w * 0.02, y: floor, z: -40, s: tall, look: 0, pose: 'tablet', top: SILVER, legs: BLUE_DEEP, skin: 2, long: true });
  person(o, 2, t, { x: STOPS[3] * w - w * 0.02, y: floor, z: -40, s: tall, look: 0, pose: 'talk', top: BLUE, skin: 1 });
  nothing(o);
  hideGroove(o);
};

export const USERS = [-0.33, 0, 0.33];
const apps: Scene = (o, w, h, t) => {
  const tall = Math.min(h * 0.5, w * 0.34);
  const floor = h * 0.4;
  const by = -h * 0.3;
  ball(o, 0, 16, 0, by, Math.min(h * 0.17, w * 0.14), t, (i) => (i % 2 ? BLUE : SILVER), 0.3);
  for (let i = 16; i < COUNT; i++) {
    const lane = (i - 16) % 3;
    const n = Math.floor((i - 16) / 3);
    const k = (n / 8 + t * 0.13) % 1;
    const back = n % 2 === 0 ? k : 1 - k;
    const x1 = USERS[lane] * w;
    const y1 = floor - tall * 0.55;
    const r = Math.min(w * 0.012, 7) * clamp01(Math.min(k, 1 - k) * 8);
    put(o, i, x1 * back, by + (y1 - by) * back * back, r * 0.6, r, [BLUE, LILAC, LAMP][lane], 0, { z: 40 + Math.sin(Math.PI * back) * 50, thick: 1, shadow: 0.4 });
  }
  person(o, 0, t, { x: USERS[0] * w, y: floor, s: tall, look: 1, pose: 'tablet', top: SILVER, legs: BLUE_DEEP, skin: 2, long: true });
  person(o, 1, t, { x: 0, y: floor, z: 50, s: tall, look: 1, pose: 'tablet', top: BLUE, legs: BLUE_DEEP, skin: 1 });
  person(o, 2, t, { x: USERS[2] * w, y: floor, s: tall, look: -1, pose: 'phone', top: LILAC, legs: PLUM, skin: 0 });
  nothing(o);
  hideGroove(o);
};

/* Academy --------------------------------------------------------------- */

export const BLOCKS = { x: [-0.36, -0.06, 0.24], y: -0.33, w: 0.22 };
const loop: Scene = (o, w, h, t, st, solved) => {
  const r = Math.min(h * 0.06, 28);
  const grey = solved ? 0 : 0.7;
  BLOCKS.x.forEach((x, k) =>
    put(o, k, x * w, BLOCKS.y * h, (BLOCKS.w * w) / 2 - r, r, [PLUM, BLUE, st.dark ? PLUM : PLUM_DEEP][k], 0, { z: 8, grey })
  );
  // The signal goes round: forward through the blocks, back underneath
  for (let i = 3; i < 12; i++) {
    const u = ((i - 3) / 9 + t * 0.09) % 1;
    const x0 = (BLOCKS.x[0] - 0.02) * w;
    const x1 = (BLOCKS.x[2] + 0.02) * w;
    const front = u < 0.5;
    const k = front ? u * 2 : (1 - u) * 2;
    const y = BLOCKS.y * h + (front ? 0 : Math.min(1, Math.min(k, 1 - k) * 8) * r * 2.3);
    put(o, i, x0 + (x1 - x0) * k, y, 3, Math.min(6, r * 0.24), LILAC, 0, { z: 0, thick: 1, shadow: 0.3, grey });
  }
  // Step response of a second-order system: badly tuned it keeps swinging, tuned it settles
  const damp = solved ? 0.62 : 0.07;
  const wn = 9;
  const wd = wn * Math.sqrt(1 - damp * damp);
  const y0 = h * 0.42;
  const target = h * 0.13;
  const val = (u: number) => 1 - Math.exp(-damp * wn * u * 3) * (Math.cos(wd * u * 3) + (damp / Math.sqrt(1 - damp * damp)) * Math.sin(wd * u * 3));
  const wide = w * 0.72;
  const at = (u: number) => [-w / 2 + wide * u, y0 + (target - y0) * val(u), 12] as const;
  for (let i = 12; i < COUNT; i++) {
    const u = (i - 12) / 28;
    rod(o, i, at(u), at(u + 1 / 28), Math.min(h * 0.014, 7), st.dark ? BLUE : BLUE_DEEP, { grey: grey * 0.6 });
  }
  person(o, 0, t, { x: w * 0.38, y: h * 0.47, z: 40, s: Math.min(h * 0.58, w * 0.36), look: -1, pose: solved ? 'point' : 'worry', top: BLUE, skin: 1 });
  nobody(o, 1);
  rod(o, PROPS, [-w / 2, target, -8], [-w / 2 + wide, target, -8], 2.5, LILAC, { shadow: 0.2 });
  nothing(o, 1);
  hideGroove(o);
};

/* Contact --------------------------------------------------------------- */

export const MEET = { y: -0.27, col: 0.082, row: 0.082, pick: 15 };
const meet: Scene = (o, w, h, t) => {
  const tall = Math.min(h * 0.6, w * 0.4);
  person(o, 0, t, { x: -w * 0.2, y: h * 0.48, z: 40, s: tall, look: 1, pose: 'talk', top: BLUE, skin: 0 });
  person(o, 1, t, { x: w * 0.2, y: h * 0.48, z: 40, s: tall * 0.96, look: -1, pose: 'raise', top: LILAC, legs: PLUM_DEEP, skin: 2, long: true });
  hide(o, 58, TOTAL);
  const col = MEET.col * w;
  const row = MEET.row * h;
  const r = Math.min(row * 0.38, col * 0.42);
  for (let i = 0; i < COUNT; i++) {
    const n = i % 28;
    const picked = n === MEET.pick;
    put(o, i, ((n % 7) - 3) * col * 1.35, MEET.y * h + (Math.floor(n / 7) - 1.5) * row, picked ? r * 1.7 : Math.max(0, col * 0.56 - r), picked ? r * 1.3 : r, picked ? BLUE : MIST, 0, {
      z: picked ? 46 + Math.sin(t * 2) * 5 : 0, thick: 0.5, shadow: i < 28 ? (picked ? 1 : 0.5) : 0,
    });
  }
  hideGroove(o);
};

/* Pricing --------------------------------------------------------------- */

/** Five plans as five towers: 2 + 5 + 8 + 11 + 14 = 40 capsules */
export const PLANS = { x: [-0.24, -0.075, 0.09, 0.255, 0.42], n: [2, 5, 8, 11, 14], step: 0.056, floor: 0.45 };
const plans: Scene = (o, w, h, t) => {
  const r = h * 0.0265;
  const floor = PLANS.floor * h;
  let i = 0;
  PLANS.n.forEach((count, k) => {
    for (let j = 0; j < count; j++, i++) {
      const y = floor - (j + 0.5) * PLANS.step * h;
      const sway = Math.sin(t * 1.1 - j * 0.32 + k) * j;
      put(o, i, PLANS.x[k] * w + sway * w * 0.0005, y, Math.max(0, w * 0.062 - r), r, [LILAC, BLUE, PLUM, BLUE_DEEP, SILVER][k], sway * 0.002, {
        z: Math.cos(t * 0.8 + j * 0.4 + k) * 3, thick: 1.5, shadow: 0.7,
      });
    }
  });
  person(o, 0, t, { x: -w * 0.405, y: floor + h * 0.02, z: 50, s: Math.min(h * 0.62, w * 0.36), look: 1, pose: 'point', top: BLUE, skin: 0 });
  nobody(o, 1);
  nothing(o);
  hideGroove(o);
};

export const stories: Record<Exclude<StageName, 'v' | 'voice' | 'web' | 'flow' | 'modules' | 'can' | 'close'>, Scene> = {
  orb, handover, phone, gauge, belt, journey, apps, loop, meet, plans,
};
