/** Scenes for the page for US dental clinics and med spas: the same capsules, people and things as everywhere */
import type { RGB, SceneState, SiteLayout, StageName } from './kit';
import {
  BLUE, BLUE_DEEP, COUNT, LILAC, MIST, PLUM, PLUM_DEEP, PROPS, SILVER, hex, hideGroove, nobody, nothing, person, put, rnd, rod, thing,
} from './kit';
import { SMALL, ball } from './stories';

export type ClinicName = 'smile' | 'speed' | 'night' | 'desk' | 'tryit' | 'demos' | 'days';
type Scene = (o: Float32Array, w: number, h: number, t: number, st: SceneState, solved: boolean, layout: SiteLayout) => void;
const TAU = Math.PI * 2;
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Capsule colours: ours, and those of the two example clinics */
const TONES: RGB[][] = [
  [BLUE, LILAC, SILVER],
  [hex('#2BA79B'), hex('#BFE5DF'), hex('#F2FAF8')],
  [hex('#B4657C'), hex('#EBC7CF'), hex('#FBF1F2')],
];

/** A tooth with two rings of capsules around it, or a serum bottle in an opening flower */
const smile: Scene = (o, w, h, t, st, _, layout) => {
  const spa = layout === 1;
  const [c0, c1, c2] = TONES[st.tone ?? 0];
  const alone = !!st.tone;
  const narrow = w < 480;
  const floor = h * 0.47;
  const tall = Math.min(h * 0.8, w * 0.52);
  const size = Math.min(h * 0.62, w * (narrow ? 0.42 : 0.46));
  const cx = alone ? 0 : w * 0.02;
  const base = floor - h * 0.17 + Math.sin(t * 0.9) * h * 0.008;
  const cy = base - size * 0.52;
  const R = Math.min(size * 0.8, w * 0.4);
  for (let i = 0; i < COUNT; i++) {
    if (!spa) {
      const second = i >= 20;
      const a = ((i % 20) / 20) * TAU + t * (second ? -0.22 : 0.27);
      const lean = second ? -0.4 : 0.3;
      const at = (q: number) => {
        const [x, z] = [Math.cos(q) * R * (second ? 0.92 : 1.06), Math.sin(q) * R * (second ? 0.92 : 1.06)];
        return [cx + x * Math.cos(lean), cy + x * Math.sin(lean) + z * 0.27, z] as const;
      };
      rod(o, i, at(a - 0.085), at(a + 0.085), size * 0.031, second ? c1 : c0, { shadow: 0.25 });
    } else {
      // Three rows of petals open around the bottle
      const row = i < 10 ? 0 : i < 24 ? 1 : 2;
      const n = [10, 14, 16][row];
      const a = ((i - [0, 10, 24][row]) / n) * TAU + row * 0.3 + t * 0.07;
      const open = [0.34, 0.8, 1.22][row] + Math.sin(t * 0.8 - row * 0.7) * 0.05;
      const long = size * [0.4, 0.46, 0.5][row];
      const r0 = size * [0.27, 0.3, 0.33][row];
      const p = [cx + Math.cos(a) * r0, base + size * 0.015, Math.sin(a) * r0] as const;
      const q = [cx + Math.cos(a) * (r0 + Math.sin(open) * long), base - Math.cos(open) * long, Math.sin(a) * (r0 + Math.sin(open) * long)] as const;
      rod(o, i, p, q, size * 0.052, [c2, c1, c0][row], { shadow: 0.25 });
    }
  }
  const yaw = Math.sin(t * 0.45) * 0.7;
  thing(o, PROPS, 'tooth', cx, base, size, SILVER, { yaw, alpha: spa ? 0 : 1 });
  thing(o, PROPS + 1, 'serum', cx, base, size * 1.04, st.tone === 2 ? TONES[2][0] : PLUM, { yaw: yaw * 0.6, alpha: spa ? 1 : 0 });
  nothing(o, 2);
  if (alone) {
    person(o, 0, t, { who: spa ? 10 : 3, x: Math.min(w * 0.36, R + tall * 0.24), y: floor, z: 60, s: tall, look: -0.9, pose: 'talk', top: BLUE });
    nobody(o, 1);
  } else {
    person(o, 0, t, { who: spa ? 10 : 6, x: Math.max(-w * 0.4, tall * 0.19 - w / 2), y: floor, z: 70, s: tall, look: 0.8, pose: 'tablet', top: BLUE });
    person(o, 1, t, { who: spa ? 8 : 2, x: Math.min(w * 0.41, w / 2 - tall * 0.17), y: floor, z: 60, s: tall * 0.96, look: -0.8, pose: spa ? 'talk' : 'point', mood: 1, top: LILAC });
    nobody(o, 2);
  }
  hideGroove(o);
};

/** Width of the modelled phone against its height */
export const DEVICE = { wide: 0.476 };

/** The clinic's page on a phone: three seconds of nothing, or there at once (then the page itself lies on the glass) */
export const SPEED = { x: 0.2, tall: 0.94 };
const speed: Scene = (o, w, h, t, _st, solved) => {
  const P = h * SPEED.tall;
  const cx = SPEED.x * w;
  const [sw, sh] = [P * (DEVICE.wide - 0.05), P * 0.95];
  thing(o, PROPS, 'phone', cx, 0, P, PLUM_DEEP, { z: 0, grey: solved ? 0 : 0.5 });
  nothing(o, 1);
  const front = P * 0.035;
  for (let i = 0; i < COUNT; i++) {
    if (solved) {
      // Everything rushes past behind it, from west to east
      const u = (rnd(i, 6) + t * (0.16 + 0.2 * rnd(i, 7))) % 1;
      const deep = rnd(i, 8);
      const r = Math.min(w * 0.011, 6.5) * (1.1 - deep * 0.5);
      put(o, i, (u - 0.5) * w * 1.04, ((i + 0.5) / COUNT - 0.42) * h * 0.8, w * (0.03 + 0.05 * rnd(i, 9)), r, [BLUE, LILAC, SILVER, PLUM][i % 4], 0, { z: -90 - deep * 170, thick: 1, shadow: 0.2, alpha: clamp01(Math.min(u, 1 - u) * 7) });
      continue;
    }
    const b = SMALL[i];
    if (!b) {
      // What is left turns as the waiting circle while nothing loads
      const n = i - SMALL.length;
      const all = COUNT - SMALL.length;
      const a = (n / all) * TAU;
      const lit = (((n / all - t * 0.9) % 1) + 1) % 1;
      const r = P * 0.075;
      put(o, i, cx + Math.cos(a) * r, -P * 0.1 + Math.sin(a) * r, P * 0.012, P * 0.0075, LILAC, a, { z: front, thick: 0.8, shadow: 0, alpha: 0.25 + 0.75 * lit * lit });
      continue;
    }
    const round = b[2] === 0.1;
    const bw = round ? Math.min(b[2] * sw * 1.2, b[3] * sh) : b[2] * sw;
    const r = Math.min(bw, round ? bw : b[3] * sh) / 2;
    put(o, i, cx + (rnd(i) - 0.5) * (sw - bw), sh * (0.47 - Math.pow(rnd(i, 2), 1.5) * 0.24) - r, bw / 2 - r, r, b[4] === PLUM_DEEP ? SILVER : b[4], (rnd(i, 1) - 0.5) * 0.5, { z: front, thick: 0.45, shadow: 0, grey: 1 });
  }
  // Nobody waits: they walk off, and stay when the page is there
  const tall = Math.min(h * 0.86, w * 0.6);
  person(o, 0, t, { who: 5, x: solved ? cx - P * DEVICE.wide * 0.5 - tall * 0.27 : -w / 2 + tall * 0.18, y: h * 0.48, z: 60, s: tall, look: solved ? 0.8 : -1, pose: solved ? 'raise' : 'worry', mood: solved ? 1 : -1, top: BLUE });
  nobody(o, 1);
  hideGroove(o);
};

/** Nine in the evening: a call that nobody takes, or a slot in the calendar */
export const NIGHT = { x: 0.23, y: -0.3, col: 0.078, row: 0.082, pick: 16 };
const night: Scene = (o, w, h, t, _st, solved) => {
  const floor = h * 0.47;
  const tall = Math.min(h * 0.82, w * 0.5);
  const callerX = tall * 0.2 - w / 2;
  person(o, 0, t, { who: 8, x: callerX, y: floor, z: 60, s: tall, look: 0.8, pose: 'phone', mood: solved ? 0.9 : -0.7, top: PLUM });
  nobody(o, 1);
  const ringing = solved ? 0 : Math.max(0, Math.sin(t * 2.1)) * Math.sin(t * 60) * 0.05;
  const D = Math.min(w * 0.42, tall * 0.95);
  const dx = NIGHT.x * w;
  thing(o, PROPS, 'desk', dx, floor, D, PLUM, { z: 0, grey: solved ? 0 : 0.7 });
  thing(o, PROPS + 1, 'telephone', dx - D * 0.17, floor - D * 0.368, D * 0.2, PLUM, { z: 6, yaw: 0.35, roll: ringing });
  const C = Math.min(h * 0.32, w * 0.2);
  thing(o, PROPS + 2, 'clock', -w * 0.165, -h * 0.48 + C, C, solved ? BLUE : PLUM, { z: -40, yaw: 0.12, grey: solved ? 0 : 0.4 });
  nothing(o, 3);
  const [col, row] = [NIGHT.col * w, NIGHT.row * h];
  const r = Math.min(row * 0.36, col * 0.4);
  const from = [callerX + tall * 0.12, floor - tall * 0.88] as const;
  const pick = [dx + ((NIGHT.pick % 6) - 2.5) * col, NIGHT.y * h + (Math.floor(NIGHT.pick / 6) - 1.5) * row] as const;
  for (let i = 0; i < 24; i++) {
    const picked = solved && i === NIGHT.pick;
    put(o, i, dx + ((i % 6) - 2.5) * col, NIGHT.y * h + (Math.floor(i / 6) - 1.5) * row, picked ? r * 1.9 : Math.max(0, col * 0.42 - r), picked ? r * 1.4 : r, picked ? BLUE : MIST, 0, {
      z: picked ? 44 + Math.sin(t * 2) * 4 : 0, thick: 0.5, grey: solved ? 0 : 0.8, shadow: 0.4,
    });
  }
  for (let i = 24; i < COUNT; i++) {
    const u = ((i - 24) / 16 + t * 0.13) % 1;
    const edge = clamp01(Math.min(u, 1 - u) * 9);
    const size = Math.min(w * 0.0095, 6);
    if (solved) {
      const x = from[0] + (pick[0] - from[0]) * u;
      const y = from[1] + (pick[1] - from[1]) * u - Math.sin(Math.PI * u) * h * 0.09;
      put(o, i, x, y, size * 0.8, size * edge, BLUE, 0, { z: 50 + 20 * u, thick: 1, shadow: 0.3 });
    } else {
      // The call reaches the desk, finds nobody and drops
      const x = from[0] + (dx - D * 0.17 - from[0]) * Math.min(1, u * 1.5);
      const drop = Math.max(0, u - 0.62) / 0.38;
      const y = from[1] + (floor - D * 0.6 - from[1]) * Math.min(1, u * 1.5) - Math.sin(Math.PI * Math.min(1, u * 1.5)) * h * 0.05 + drop * drop * D * 0.55;
      put(o, i, x - drop * w * 0.05, y, size * 0.8, size * edge, LILAC, drop * 2, { z: 60, thick: 1, shadow: 0.3, grey: 0.7 });
    }
  }
  hideGroove(o);
};

/** The front desk: everything at once, or the assistant takes the calls and the team the patients */
export const DESK = { ball: [0.27, -0.27] };
const desk: Scene = (o, w, h, t, _st, solved) => {
  const floor = h * 0.47;
  const tall = Math.min(h * 0.72, w * 0.44);
  const D = tall * 1.12;
  const dx = w * 0.06;
  thing(o, PROPS, 'desk', dx, floor, D, PLUM, { z: 90, grey: solved ? 0 : 0.4 });
  const ringing = solved ? 0 : Math.sin(t * 55) * 0.05 * Math.max(0, Math.sin(t * 2.4));
  thing(o, PROPS + 1, 'telephone', dx - D * 0.24, floor - D * 0.368, D * 0.17, PLUM, { z: 86, yaw: 0.3, roll: ringing });
  nothing(o, 2);
  person(o, 0, t, { who: 10, x: dx, y: floor, z: 6, s: tall, look: solved ? -0.8 : 0, pose: solved ? 'talk' : 'worry', top: BLUE });
  person(o, 1, t, { who: 9, x: Math.max(dx - D * 0.82, tall * 0.18 - w / 2), y: floor, z: 40, s: tall * 1.04, look: 0.9, pose: solved ? 'listen' : 'stand', mood: solved ? 0.8 : -0.6, top: LILAC });
  nobody(o, 2);
  const [bx, by] = [DESK.ball[0] * w, DESK.ball[1] * h];
  const R = Math.min(h * 0.17, w * 0.13);
  if (solved) {
    ball(o, 0, 20, bx, by, R, t, (i) => (i % 3 ? BLUE : LILAC), 0.8);
    // Calls come in from the left, one after the other, and leave as rows of bookings
    for (let i = 20; i < COUNT; i++) {
      const n = i - 20;
      const u = (n / 20 + t * 0.07) % 1;
      const size = Math.min(w * 0.013, 8) * clamp01(Math.min(u, 1 - u) * 9);
      const x = -w * 0.48 + (bx - R - 6 + w * 0.48) * u;
      put(o, i, x, by - Math.sin(Math.PI * u) * h * 0.1, size * 0.9, size, n % 2 ? LILAC : BLUE, 0, { z: 30, thick: 1, shadow: 0.3 });
    }
  } else {
    for (let i = 0; i < COUNT; i++) {
      const [a, b] = [rnd(i, 3), rnd(i, 4)];
      const u = (a + t * (0.09 + 0.05 * b)) % 1;
      const size = Math.min(w * 0.017, 10) * clamp01(Math.min(u, 1 - u) * 8);
      put(o, i, dx + (b - 0.5) * w * 0.82, -h * 0.5 + u * h * 0.44, size * 1.3, size, i % 3 ? PLUM : LILAC, (a - 0.5) * 1.6 + Math.sin(t * 3 + i) * 0.2, { z: rnd(i, 5) * 90, thick: 1, shadow: 0.3, grey: 0.75 });
    }
  }
  hideGroove(o);
};

/** A phone to try, with a patient and somebody of the team; its screen is a real part of the page */
export const TRY = { tall: 0.98 };
const tryit: Scene = (o, w, h, t) => {
  const P = h * TRY.tall;
  thing(o, PROPS, 'phone', 0, 0, P, SILVER, { z: 0 });
  nothing(o, 1);
  const R = Math.min(P * 0.5, w * 0.47);
  for (let i = 0; i < COUNT; i++) {
    const a = (i / COUNT) * TAU + t * 0.06;
    const beat = Math.pow(Math.max(0, Math.sin(a * 2 - t * 1.4)), 6);
    const at = (r: number) => [Math.cos(a) * r, Math.sin(a) * r * 0.98, -70] as const;
    rod(o, i, at(R * 0.9), at(R * (1 + beat * 0.07)), R * 0.03, [BLUE, PLUM, LILAC, BLUE_DEEP][i % 4], { shadow: 0.5 });
  }
  const tall = Math.min(h * 0.72, w * 0.5);
  const side = Math.min(P * DEVICE.wide * 0.5 + tall * 0.24, w / 2 - tall * 0.16);
  person(o, 0, t, { who: 7, x: -side, y: h * 0.49, z: 70, s: tall, look: 0.7, pose: 'talk', top: BLUE });
  person(o, 1, t, { who: 3, x: side, y: h * 0.49, z: 70, s: tall * 1.02, look: -0.6, pose: 'tablet', top: BLUE });
  nobody(o, 2);
  hideGroove(o);
};

/** Two finished examples, each over a round stand with what the clinic is about */
export const DEMOS = { x: [-0.25, 0.25], tall: 0.76, y: -0.11 };
const demos: Scene = (o, w, h, t) => {
  const P = h * DEMOS.tall;
  const floor = h * 0.45;
  DEMOS.x.forEach((q, k) => {
    const x = q * w;
    thing(o, PROPS + k, 'phone', x, DEMOS.y * h, P, SILVER, { z: 0 });
    const R = Math.min(P * 0.36, w * 0.21);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU + t * 0.15 * (k ? -1 : 1);
      const at = (r: number) => [x + Math.cos(a) * r, floor, 40 + Math.sin(a) * r] as const;
      rod(o, k * 20 + i, at(R * 0.66), at(R), R * 0.07, k ? [LILAC, PLUM][i % 2] : [BLUE, SILVER][i % 2], { shadow: 0.4 });
    }
  });
  const s = h * 0.165;
  thing(o, PROPS + 2, 'tooth', DEMOS.x[0] * w, floor, s, SILVER, { z: 80, yaw: Math.sin(t * 0.6) * 0.6 });
  thing(o, PROPS + 3, 'serum', DEMOS.x[1] * w, floor, s * 1.05, hex('#B4657C'), { z: 80, yaw: Math.sin(t * 0.5 + 1) * 0.5 });
  nothing(o, 4);
  nobody(o, 0);
  hideGroove(o);
};

/** Fourteen stones; whoever starts at the first arrives at the finished site */
export const DAYS = { from: -0.45, to: 0.17, floor: 0.4, gate: 0.335, tall: 1.72 };
const days: Scene = (o, w, h, t, _st, solved) => {
  const floor = DAYS.floor * h;
  const step = ((DAYS.to - DAYS.from) * w) / 13;
  const r = Math.min(step * 0.2, 9);
  for (let i = 0; i < 14; i++) {
    const x = DAYS.from * w + i * step;
    rod(o, i, [x - step * 0.2, floor + r, 60], [x + step * 0.2, floor + r, 60], r, solved ? (i > 9 ? BLUE : LILAC) : PLUM, { shadow: 0.4, thick: 0.6, grey: solved ? 0 : 0.3 });
  }
  // The gate at the end, and the new site in it
  const gx = w * DAYS.gate;
  const G = Math.min(h * 0.4, w * 0.128);
  for (let i = 14; i < COUNT; i++) {
    const u = (i - 14) / 25;
    const a = Math.PI * (1 + u);
    const glow = solved ? Math.pow(Math.max(0, Math.sin(t * 1.6 - u * 5)), 8) : 0;
    const at = (k: number) => {
      const y = floor - G * 1.05 + Math.sin(a) * G * k;
      return [gx + Math.cos(a) * G * k, y, 0] as const;
    };
    rod(o, i, at(1.02), at(1.24 + glow * 0.07), G * 0.052, u < 0.5 ? LILAC : BLUE, { shadow: 0.5, grey: solved ? 0 : 0.85 });
  }
  thing(o, PROPS, 'tablet', gx, floor - G * 0.9, G * DAYS.tall, SILVER, { z: 0, grey: solved ? 0 : 0.9 });
  nothing(o, 1);
  const tall = Math.min(h * 0.62, w * 0.42);
  const goal = DAYS.to * w - step * 0.4;
  person(o, 0, t, { who: 0, x: solved ? goal : DAYS.from * w, y: floor, z: 60, s: tall, look: 0.7, pose: solved ? 'cheer' : 'stand', mood: solved ? 1 : 0.2, top: BLUE });
  nobody(o, 1);
  hideGroove(o);
};

export const clinic: Record<ClinicName, Scene> = { smile, speed, night, desk, tryit, demos, days };
export const isClinic = (n: StageName): n is ClinicName => n in clinic;
