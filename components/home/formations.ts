import { stories } from './stories';
import type { More, RGB, SceneState, SiteLayout, StageName } from './kit';
import {
  COUNT, GROOVE, CAST, PROPS, TOTAL, STRIDE, hex, BLUE, BLUE_DEEP, STEEL, SILVER, PLUM, PLUM_DEEP, LILAC, MIST, SKIN, HAIR, LAMP, NO_CUT, put, rnd, hideGroove, hide, rod, person, nobody, nothing,
} from './kit';

export { CAST, COUNT, GROOVE, STRIDE, TOTAL } from './kit';
export type { SceneState, SiteLayout, StageName } from './kit';

/* ------------------------------------------------------------------ V --- */

// The twelve shapes of the logo: end points and radius in the logo's own
// 188-unit square, how many of the forty share the shape, colour, and which
// edge of the V trims it.
const V_SHAPES: Array<{
  a: [number, number];
  b: [number, number];
  r: number;
  n: number;
  c: RGB;
  metal?: number;
  edge?: 'outer' | 'inner';
}> = [
  { a: [33.2, 35.6], b: [54, 36.6], r: 10.1, n: 4, c: BLUE },
  { a: [24, 56.8], b: [41, 56.8], r: 7, n: 2, c: BLUE, edge: 'outer' },
  { a: [33, 76], b: [47, 76], r: 7, n: 2, c: BLUE, edge: 'outer' },
  { a: [69, 72], b: [69.1, 72], r: 14, n: 4, c: BLUE, edge: 'inner' },
  { a: [44, 98], b: [80.6, 101], r: 10, n: 5, c: BLUE, edge: 'outer' },
  { a: [50, 131], b: [76.5, 131.5], r: 15.3, n: 5, c: BLUE_DEEP, edge: 'outer' },
  { a: [112.6, 126.6], b: [102, 146], r: 10.4, n: 4, c: BLUE_DEEP },
  { a: [133, 35.8], b: [103.6, 95.4], r: 9.8, n: 6, c: SILVER, metal: 1 },
  { a: [156.4, 34], b: [156.5, 34], r: 8.2, n: 2, c: SILVER },
  { a: [147.8, 52.5], b: [147.9, 52.5], r: 8.8, n: 2, c: BLUE_DEEP },
  { a: [137.6, 72.5], b: [137.7, 72.5], r: 8.8, n: 2, c: SILVER },
  { a: [127.8, 96], b: [127.9, 96], r: 8.8, n: 2, c: STEEL },
];

const EDGE = Math.atan2(0.417, -0.909); // outward normal of the V's left edge
const EDGE_OUTER = -4.7;
const EDGE_INNER = 43.4;

const vShape = (o: Float32Array, w: number, h: number, t: number) => {
  const s = Math.min(w / 146, h / 146);
  const cx = 93.5;
  const cy = 95;
  let i = 0;
  V_SHAPES.forEach((p, j) => {
    const dx = p.b[0] - p.a[0];
    const dy = p.b[1] - p.a[1];
    const len = Math.hypot(dx, dy);
    const mx = (p.a[0] + p.b[0]) / 2;
    const my = (p.a[1] + p.b[1]) / 2;
    const lift = Math.sin(t * 0.9 + j * 0.8) * 0.45;
    let cut = NO_CUT;
    let cutAngle = 0;
    if (p.edge === 'outer') {
      cutAngle = EDGE;
      cut = (EDGE_OUTER - (mx * Math.cos(EDGE) + my * Math.sin(EDGE))) * s;
    } else if (p.edge === 'inner') {
      cutAngle = EDGE + Math.PI;
      cut = (EDGE_INNER - (mx * Math.cos(cutAngle) + my * Math.sin(cutAngle))) * s;
    }
    for (let k = 0; k < p.n; k++) {
      put(
        o, i++,
        (mx - cx) * s, (my - cy + lift) * s,
        (len / 2) * s, p.r * s,
        p.c, Math.atan2(dy, dx),
        { z: Math.sin(t * 0.7 + j * 1.3) * 5, thick: p.r > 12 ? 0.46 : 0.62, shadow: k === 0 ? 1 : 0, metal: p.metal, cut, cutAngle }
      );
    }
  });
  // One team, standing next to what it builds
  const tall = Math.min(h * 0.3, w * 0.3);
  const floor = Math.min(h / 2, 74 * s);
  person(o, 0, t, { x: -58 * s, y: floor, z: 40, s: tall, look: 1, pose: 'point', top: BLUE, skin: 0 });
  person(o, 1, t, { x: 47 * s, y: floor, z: 50, s: tall * 0.94, look: -1, pose: 'tablet', top: SILVER, legs: PLUM_DEEP, skin: 2, long: true });
  person(o, 2, t, { x: 68 * s, y: floor, z: 30, s: tall, look: 0, pose: 'raise', top: LILAC, skin: 1 });
  nothing(o);
  const groove = (row: number, ax: number, ay: number, bx: number, by: number, r: number) =>
    put(
      o, row,
      ((ax + bx) / 2 - cx) * s, ((ay + by) / 2 - cy) * s,
      (Math.hypot(bx - ax, by - ay) / 2) * s, r * s,
      PLUM_DEEP, Math.atan2(by - ay, bx - ax),
      { z: -12 * s - (row - GROOVE) * 2, thick: 0.05, shadow: 0, alpha: 0.42 }
    );
  groove(GROOVE, 44, 43, 92, 146, 19);
  groove(GROOVE + 1, 143, 43, 94, 146, 19);
};

/* -------------------------------------------------------------- voice --- */

/** The booking slots, as fractions of the stage; shared with the label */
export const SLOTS = { x: 0.31, y: -0.33, col: 0.066, row: 0.095, pick: 9 };
const BARS = 22;

const voice = (o: Float32Array, w: number, h: number, t: number, st: SceneState, turn: number, solved: boolean) => {
  // The phone rings in bursts, and nobody answers
  const ring = !solved && t % 2.8 < 1.3 ? Math.sin(Math.PI * ((t % 2.8) / 1.3)) : 0;
  const floor = h * 0.49;
  const tall = Math.min(h * 0.82, w * 0.5);
  const callerX = -w / 2 + tall * 0.24;
  person(o, 0, t, { x: callerX, y: floor, s: tall, look: 1, pose: 'phone', top: BLUE_DEEP, skin: 0, grey: solved ? 0 : 0.8 });
  // The owner is with a customer, and can stay with them
  const small = Math.min(tall * 0.68, w * 0.36);
  person(o, 1, t, { x: w * 0.2, y: floor, s: small, look: 1, pose: 'talk', top: PLUM, skin: 1 });
  person(o, 2, t, { x: w * 0.2 + small * 0.62, y: floor, s: small * 0.96, look: -1, pose: 'stand', top: st.dark ? LILAC : MIST, legs: BLUE_DEEP, skin: 2, long: true });
  nothing(o);

  const left = callerX + tall * 0.24;
  const right = w * SLOTS.x - w * SLOTS.col * 3.4;
  const pitch = (right - left) / BARS;
  const r = Math.min(pitch * 0.34, 6);
  const caller = st.dark ? LILAC : PLUM;
  const seed = st.voiceSeed * 2.1;
  const c: RGB = [
    caller[0] + (BLUE[0] - caller[0]) * turn,
    caller[1] + (BLUE[1] - caller[1]) * turn,
    caller[2] + (BLUE[2] - caller[2]) * turn,
  ];
  for (let i = 0; i < BARS; i++) {
    const u = i / (BARS - 1);
    const window = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * u)), 0.6);
    const talk =
      0.5 +
      0.28 * Math.sin(i * (0.9 + seed * 0.05) + t * 4.1) +
      0.22 * Math.sin(i * 1.7 - t * 2.7 + seed) +
      0.14 * Math.sin(i * 0.4 + t * 1.3 + seed * 2);
    // Unanswered, the ringing dies out before it reaches anyone
    const amp = solved ? Math.max(0.05, talk) * window : 0.02 + ring * Math.max(0, 1 - u * 1.7) * 0.4 * (0.6 + 0.4 * Math.sin(t * 24 + i * 1.9));
    const y = h * (-0.17 + (SLOTS.y + 0.17) * u);
    put(o, i, left + (i + 0.5) * pitch, y, amp * h * 0.2, r, c, Math.PI / 2, {
      thick: 1, shadow: 0.6, grey: solved ? 0 : 0.9, z: solved ? 20 + Math.sin(u * 5 - t * 1.6) * 18 : 0,
    });
  }
  for (let i = BARS; i < COUNT; i++) {
    const n = i - BARS;
    const col = n % 6;
    const row = Math.floor(n / 6);
    const picked = solved && n === SLOTS.pick;
    const sr = Math.min(h * SLOTS.row * 0.4, w * SLOTS.col * 0.44);
    const x = w * (SLOTS.x + (col - 2.5) * SLOTS.col);
    const y = h * (SLOTS.y + (row - 1) * SLOTS.row);
    put(o, i, x, y, picked ? sr * 1.5 : Math.max(0, w * SLOTS.col * 0.43 - sr), picked ? sr * 1.35 : sr, picked ? BLUE : st.dark ? PLUM : MIST, 0, {
      z: picked ? 46 + Math.sin(t * 2) * 5 : 4, thick: 0.5, grey: solved ? 0 : 0.5, shadow: picked ? 1 : 0.6,
    });
  }
  hideGroove(o);
};

/* ---------------------------------------------------------------- web --- */

// Boxes inside the browser panel, as fractions: x, y, width, height (of panel height)
type Box = [number, number, number, number, RGB];

const companySite = (): Box[] => {
  const b: Box[] = [[0.045, 0.05, 0.05, 0.06, PLUM]];
  [0.42, 0.52, 0.62, 0.72].forEach((x) => b.push([x, 0.068, 0.07, 0.022, MIST]));
  b.push([0.85, 0.05, 0.11, 0.06, PLUM]);
  b.push([0.045, 0.2, 0.4, 0.075, PLUM_DEEP], [0.045, 0.3, 0.31, 0.075, PLUM_DEEP]);
  b.push([0.045, 0.415, 0.36, 0.025, MIST], [0.045, 0.46, 0.33, 0.025, MIST], [0.045, 0.505, 0.24, 0.025, MIST]);
  b.push([0.045, 0.57, 0.16, 0.075, BLUE], [0.22, 0.57, 0.13, 0.075, MIST]);
  [0.045, 0.365, 0.685].forEach((x, k) => {
    b.push([x, 0.73, 0.055, 0.075, k === 1 ? BLUE : PLUM]);
    b.push([x + 0.075, 0.74, 0.17, 0.03, PLUM_DEEP], [x + 0.075, 0.79, 0.19, 0.022, MIST]);
    b.push([x + 0.075, 0.83, 0.14, 0.022, MIST], [x, 0.91, 0.27, 0.016, MIST]);
  });
  b.push([0.53, 0.2, 0.425, 0.13, BLUE], [0.63, 0.35, 0.325, 0.13, PLUM], [0.53, 0.5, 0.3, 0.13, BLUE_DEEP]);
  b.push([0.53, 0.35, 0.055, 0.13, STEEL], [0.9, 0.5, 0.055, 0.13, LILAC]);
  b.push([0.045, 0.955, 0.12, 0.016, MIST], [0.2, 0.955, 0.12, 0.016, MIST], [0.8, 0.955, 0.155, 0.016, MIST]);
  return b;
};

const onlineStore = (): Box[] => {
  const b: Box[] = [[0.045, 0.05, 0.05, 0.06, PLUM], [0.2, 0.05, 0.5, 0.06, MIST], [0.76, 0.05, 0.05, 0.06, MIST], [0.85, 0.05, 0.11, 0.06, BLUE]];
  [0.045, 0.19, 0.335, 0.48].forEach((x, k) => b.push([x, 0.47, 0.125, 0.05, k ? MIST : PLUM_DEEP]));
  b.push([0.045, 0.15, 0.91, 0.28, BLUE], [0.1, 0.22, 0.3, 0.05, SILVER], [0.1, 0.3, 0.15, 0.06, PLUM]);
  for (let c = 0; c < 4; c++) {
    const x = 0.045 + c * 0.235;
    b.push([x, 0.56, 0.205, 0.215, [PLUM, BLUE, STEEL, BLUE_DEEP][c]]);
    b.push([x, 0.805, 0.15, 0.026, PLUM_DEEP], [x, 0.85, 0.11, 0.022, MIST]);
    b.push([x, 0.9, 0.1, 0.045, BLUE_DEEP], [x + 0.155, 0.885, 0.05, 0.06, PLUM]);
  }
  return b;
};

const webApp = (): Box[] => {
  const b: Box[] = [[0.045, 0.05, 0.05, 0.06, PLUM]];
  [0.17, 0.25, 0.33, 0.41, 0.49].forEach((y, k) => b.push([0.045, y, 0.14, 0.045, k === 0 ? PLUM : MIST]));
  b.push([0.25, 0.055, 0.28, 0.05, MIST], [0.9, 0.05, 0.05, 0.06, BLUE]);
  [0.25, 0.495, 0.74].forEach((x, k) => b.push([x, 0.16, 0.215, 0.12, [PLUM, BLUE, STEEL][k]]));
  [0.4, 0.55, 0.35, 0.7, 0.6, 0.85, 0.72, 1, 0.9, 0.78].forEach((v, k) =>
    b.push([0.262 + k * 0.071, 0.66 - v * 0.31, 0.035, v * 0.31, k === 7 ? PLUM : BLUE])
  );
  for (let r = 0; r < 4; r++) {
    const y = 0.735 + r * 0.06;
    b.push([0.25, y, 0.03, 0.036, PLUM], [0.3, y + 0.005, 0.27, 0.026, MIST], [0.62, y + 0.005, 0.14, 0.026, MIST]);
    b.push([0.86, y, 0.095, 0.036, r === 1 ? BLUE : MIST]);
  }
  b.push([0.045, 0.9, 0.14, 0.026, PLUM_DEEP], [0.045, 0.94, 0.1, 0.02, MIST]);
  return b;
};

const byArea = (list: Box[]) => list.slice(0, COUNT).sort((a, b) => b[2] * b[3] - a[2] * a[3]);
const LAYOUTS = [companySite(), onlineStore(), webApp()].map(byArea);

/** The browser panel fills the stage below its address bar. */
export const PANEL_BAR = 40;

const web = (o: Float32Array, w: number, h: number, t: number, layout: SiteLayout, solved: boolean) => {
  const list = LAYOUTS[layout];
  const top = -h / 2 + PANEL_BAR;
  const ph = h - PANEL_BAR;
  const tall = Math.min(h * 0.56, w * 0.44);
  person(o, 0, t, {
    x: w / 2 - tall * 0.27, y: h / 2 + 22, z: 70, s: tall, look: -1, pose: solved ? 'point' : 'worry',
    top: PLUM, legs: PLUM_DEEP, skin: 2, long: true,
  });
  nobody(o, 1);
  nothing(o);
  for (let i = 0; i < COUNT; i++) {
    const b = list[i];
    if (!b) {
      put(o, i, 0, 0, 0, 0, MIST, 0, { shadow: 0, alpha: 0 });
      continue;
    }
    // Narrow boxes are round marks, whatever the shape of the panel
    const round = b[2] >= 0.04 && b[2] < 0.056 && b[3] >= 0.04 && b[3] < 0.14;
    const bw = round ? Math.min(b[2] * w * 1.25, b[3] * ph) : b[2] * w;
    const bh = round ? bw : b[3] * ph;
    const upright = bh > bw;
    const r = Math.min(bw, bh) / 2;
    const half = Math.abs(bw - bh) / 2;
    if (solved)
      put(
        o, i,
        (b[0] - 0.5) * w + (round ? b[2] * w : bw) / 2, top + (b[1] + b[3] / 2) * ph,
        half, r, b[4], upright ? Math.PI / 2 : 0,
        { z: layout === 1 && b[0] === 0.1 ? 40 : 6, thick: 0.45, shadow: r > 7 ? 0.55 : 0 }
      );
    else {
      // Everything has slid to the bottom of the page
      const lean = (rnd(i) - 0.5) * 1.5;
      put(
        o, i,
        (rnd(i, 1) - 0.5) * (w * 0.84 - half), h / 2 - 16 - r - Math.pow(rnd(i, 2), 1.6) * h * 0.34,
        half, r, b[4], lean, { z: 6 + rnd(i, 3) * 30, thick: 0.45, shadow: r > 7 ? 0.55 : 0, grey: 1 }
      );
    }
  }
  hideGroove(o);
};

/* --------------------------------------------------------------- flow --- */

/** Shared with the labels, as fractions of the stage */
export const FLOW = {
  in: [-0.38, -0.127, 0.127, 0.38],
  out: [-0.38, -0.17, 0.39],
  meY: 0.1,
  x: 0.345,
  boxW: 0.29,
};

const bez = (a: number, b: number, k: number) => a + (b - a) * (k * k * (3 - 2 * k));

const flow = (o: Float32Array, w: number, h: number, t: number, st: SceneState, solved: boolean) => {
  const r = Math.min(h * 0.055, 27);
  const box = FLOW.boxW * w;
  const half = box / 2 - r;
  const deep = st.dark ? PLUM : PLUM_DEEP;
  const grey = solved ? 0 : 1;
  FLOW.in.forEach((y, k) => put(o, k, -FLOW.x * w, y * h, half, r, deep, 0, { z: 8, grey: grey * 0.6 }));
  const hub = solved ? 1 : 0.82;
  put(o, 4, 0, 0, h * 0.17 * hub, Math.min(w * 0.105, h * 0.13) * hub, BLUE, Math.PI / 2, { thick: 0.42, grey, z: solved ? 10 : -10 });
  FLOW.out.forEach((y, k) => put(o, 5 + k, FLOW.x * w, y * h, half, r, PLUM, 0, { z: 8, grey }));
  const tall = Math.min(h * 0.42, box * 1.5);
  person(o, 0, t, {
    x: FLOW.x * w, y: (FLOW.out[2] - 0.075) * h, z: 16, s: tall, look: -1, pose: solved ? 'raise' : 'worry',
    top: st.dark ? LILAC : BLUE_DEEP, skin: 1,
  });
  nobody(o, 1);
  nothing(o);
  const dot = Math.max(3, r * 0.27);
  for (let i = 8; i < COUNT; i++) {
    const inbound = i < 24;
    const c = inbound ? LILAC : BLUE;
    if (!solved) {
      // Every lead waits next to the place it came from
      const lane = (i - 8) % 4;
      const n = Math.floor((i - 8) / 4);
      put(
        o, i,
        (-FLOW.x + FLOW.boxW / 2) * w + dot * 2.4 + (n % 4) * dot * 2.7,
        FLOW.in[lane] * h + (n < 4 ? -1 : 1) * dot * 1.25 + Math.sin(t * 2.2 + i) * 0.8,
        dot * 0.4, dot, LILAC, rnd(i) - 0.5, { shadow: 0.5, z: 10, thick: 1, grey: 0.35 }
      );
      continue;
    }
    const lane = inbound ? (i - 8) % 4 : (i - 24) % 3;
    const slot = inbound ? Math.floor((i - 8) / 4) / 4 : Math.floor((i - 24) / 3) / 6;
    const k = (slot + t * 0.16 + lane * 0.071) % 1;
    const goal = !inbound && lane === 2 ? FLOW.meY : inbound ? FLOW.in[lane] : FLOW.out[lane];
    const x0 = inbound ? (-FLOW.x + FLOW.boxW / 2) * w : w * 0.1;
    const x1 = inbound ? -w * 0.1 : (FLOW.x - FLOW.boxW / 2) * w;
    const y0 = goal * h * (inbound ? 1 : 0.42);
    const y1 = goal * h * (inbound ? 0.42 : 1);
    const edge = Math.min(1, Math.min(k, 1 - k) * 7);
    put(o, i, x0 + (x1 - x0) * k, bez(y0, y1, k), dot * 0.9, dot * edge, c, 0, {
      shadow: 0.4, z: 4 + Math.sin(Math.PI * k) * 34, thick: 1,
    });
  }
  hideGroove(o);
};

/* ------------------------------------------------------------ modules --- */

/** Fractions of the stage height, shared with the labels */
export const MODULES = { sceneH: 0.34, opTop: 0.42, ipTop: 0.755, rowH: 0.0815 };

const modules = (o: Float32Array, w: number, h: number, t: number, solved: boolean) => {
  const cols = 7;
  const pitch = w / cols;
  const r = Math.min(h * MODULES.rowH * 0.38, pitch * 0.3);
  // Doctor, patient and bed, on a floor above the modules
  const floor = (MODULES.sceneH - 0.5) * h;
  const tall = Math.min(h * 0.325, w * 0.46);
  person(o, 0, t, { x: w * 0.06, y: floor, z: 60, s: tall, look: -1, pose: 'tablet', top: SILVER, legs: BLUE_DEEP, skin: 2, long: true });
  person(o, 1, t, { x: w * 0.36, y: floor, z: 30, s: tall * 0.98, look: -1, pose: solved ? 'raise' : 'worry', top: LILAC, legs: PLUM, skin: 1 });
  const bx = -w * 0.25;
  const by = floor - tall * 0.3;
  const half = Math.min(tall * 0.52, w * 0.2);
  const k = CAST + 16;
  const lie = Math.sin(t * 1.6) * 1.2;
  const calm: More = { matte: 1, grey: solved ? 0 : 0.5 };
  put(o, k, bx - half * 0.82, by - tall * 0.16, 0, tall * 0.1, SKIN[0], 0, { ...calm, z: 30, thick: 1 });
  put(o, k + 1, bx - half * 0.88, by - tall * 0.17, 0, tall * 0.103, HAIR, 0, { ...calm, z: 22, thick: 1 });
  rod(o, k + 2, [bx - half * 0.5, by - tall * 0.13 - lie, 30], [bx - half * 0.1, by - tall * 0.12 - lie, 30], tall * 0.105, BLUE, calm);
  rod(o, k + 3, [bx - half * 0.05, by - tall * 0.1, 40], [bx + half * 0.85, by - tall * 0.09, 40], tall * 0.075, BLUE, calm);
  rod(o, k + 4, [bx - half * 0.45, by - tall * 0.1, 62], [bx - half * 0.05, by - tall * 0.05, 66], tall * 0.036, BLUE, calm);
  hide(o, k + 5, PROPS);
  rod(o, PROPS, [bx - half, by, 24], [bx + half, by, 24], tall * 0.075, SILVER, { thick: 1.6 });
  put(o, PROPS + 1, bx - half * 0.86, by - tall * 0.075, tall * 0.07, tall * 0.045, MIST, 0, { z: 40 });
  rod(o, PROPS + 2, [bx - half * 0.9, by, 40], [bx - half * 0.9, floor, 40], tall * 0.026, STEEL);
  rod(o, PROPS + 3, [bx + half * 0.9, by, 40], [bx + half * 0.9, floor, 40], tall * 0.026, STEEL);
  nothing(o, 4);
  for (let i = 0; i < COUNT; i++) {
    const op = i < 21;
    const n = op ? i : i - 21;
    const col = n % cols;
    const row = Math.floor(n / cols);
    const c = op ? BLUE : SILVER;
    if (solved) {
      const y = ((op ? MODULES.opTop : MODULES.ipTop) + MODULES.rowH * (row + 0.5) - 0.5) * h;
      const beat = Math.pow(Math.max(0, Math.sin(t * 1.7 - (col + row * 0.7) * 0.5)), 12);
      put(o, i, (col - 3) * pitch, y, pitch * 0.42 - r, r * (1 + beat * 0.08), c, 0, { z: 4 + beat * 22, thick: 0.7 });
    } else
      put(
        o, i,
        (rnd(i, 4) - 0.5) * w * 0.9, (MODULES.sceneH + 0.08 + rnd(i, 5) * 0.56 - 0.5) * h + Math.sin(t * 0.9 + i) * 3,
        pitch * 0.42 - r, r, c, (rnd(i, 6) - 0.5) * 3, { z: rnd(i, 7) * 60, tilt: (rnd(i, 8) - 0.5) * 1.6, thick: 0.7, grey: 0.85 }
      );
  }
  hideGroove(o);
};

/* ---------------------------------------------------------------- can --- */

// The first ten bits of a real CAN 2.0A frame: the start bit, then the top nine
// bits of identifier 0x2A5. 1 is recessive: both wires rest at the same level.
// 0 is dominant: CAN high goes up and CAN low goes down.
export const FRAME = [0, 0, 1, 0, 1, 0, 1, 0, 0, 1];
/** Fractions of the stage height, shared with the labels */
export const CAN = { sceneH: 0.44, mid: 0.72, swing: 0.155 };

/** A small car seen from the side; its lamps and wheels run once the signal is clean */
const car = (o: Float32Array, x: number, floor: number, len: number, t: number, on: boolean) => {
  const r = len * 0.105;
  const wheel = len * 0.092;
  const y = floor - wheel - r * 0.75 + (on ? Math.sin(t * 9) * 0.5 : 0);
  const half = len / 2 - r;
  const m: More = { grey: on ? 0 : 0.8 };
  put(o, PROPS, x, y, half, r, PLUM, 0, { ...m, z: 26, thick: 1 });
  put(o, PROPS + 1, x, y, half, r, PLUM, 0, { ...m, z: -26, thick: 1 });
  put(o, PROPS + 2, x - len * 0.05, y - r * 1.25, len * 0.17, r * 1.02, PLUM, 0, { ...m, z: 0, thick: 1.5 });
  put(o, PROPS + 3, x - len * 0.13, y - r * 1.32, len * 0.035, r * 0.56, SILVER, 0, { ...m, z: r * 1.25, thick: 0.4, shadow: 0 });
  put(o, PROPS + 4, x + len * 0.05, y - r * 1.32, len * 0.035, r * 0.56, SILVER, 0, { ...m, z: r * 1.25, thick: 0.4, shadow: 0 });
  [-0.29, 0.29].forEach((q, k) => {
    put(o, PROPS + 5 + k * 3, x + q * len, floor - wheel, 0, wheel, HAIR, 0, { z: 26 + r, thick: 0.4, matte: 1 });
    // Spokes show that the wheel turns
    put(o, PROPS + 6 + k * 3, x + q * len, floor - wheel, wheel * 0.36, wheel * 0.17, SILVER, on ? t * 3 : 0.4, { ...m, z: 26 + r + wheel * 0.34, thick: 0.5, shadow: 0 });
    put(o, PROPS + 7 + k * 3, x + q * len, floor - wheel, 0, wheel, HAIR, 0, { z: -26 - r, thick: 0.4, matte: 1 });
  });
  put(o, PROPS + 11, x + len * 0.455, y - r * 0.15, r * 0.22, r * 0.36, on ? LAMP : STEEL, Math.PI / 2, { ...m, z: 26 + r * 0.85, thick: 1, shadow: 0 });
  put(o, PROPS + 12, x - len * 0.47, y - r * 0.2, r * 0.2, r * 0.2, on ? hex('#E8506A') : STEEL, Math.PI / 2, { ...m, z: 26 + r * 0.55, thick: 1, shadow: 0 });
  nothing(o, 13);
};

const can = (o: Float32Array, w: number, h: number, t: number, st: SceneState, solved: boolean) => {
  const bits = FRAME.length;
  const pitch = w / bits;
  const r = Math.min(pitch * 0.13, 8.5);
  const swing = h * CAN.swing;
  const rest = r * 1.6;
  const mid = (CAN.mid - 0.5) * h;
  const floor = (CAN.sceneH - 0.5) * h;
  const tall = Math.min(h * 0.44, w * 0.42);
  car(o, -w * 0.17, floor, Math.min(w * 0.6, h * 0.95), t, solved);
  person(o, 0, t, { x: Math.min(w * 0.29, w / 2 - tall * 0.67), y: floor, z: 40, s: tall, look: -1, pose: 'tablet', top: BLUE, skin: 1 });
  person(o, 1, t, { x: Math.min(w * 0.43, w / 2 - tall * 0.25), y: floor, z: 20, s: tall * 0.95, look: -1, pose: solved ? 'raise' : 'worry', top: LILAC, legs: BLUE_DEEP, skin: 2, long: true });
  nobody(o, 2);
  for (let i = 0; i < COUNT; i++) {
    const wire = i < 20 ? -1 : 1;
    const colour = wire < 0 ? BLUE_DEEP : st.dark ? LILAC : PLUM;
    if (!solved) {
      const x = ((i + 0.5) / COUNT - 0.5) * w;
      const n = Math.sin(t * (5 + rnd(i) * 7) + i * 2.4) * Math.sin(t * 2.3 + i * 0.7);
      put(o, i, x, mid + n * swing * 0.75, (0.15 + rnd(i, 9) * 0.6) * swing, r * 0.7, colour, Math.PI / 2 + (rnd(i, 2) - 0.5) * 0.9, {
        thick: 1, shadow: 0.4, grey: 0.75,
      });
      continue;
    }
    const j = i % bits;
    const upright = Math.floor(i / bits) % 2 === 1;
    const level = FRAME[j] === 0 ? swing : rest;
    const next = j === bits - 1 ? level : FRAME[j + 1] === 0 ? swing : rest;
    const x = (j + 0.5 - bits / 2) * pitch;
    const pulse = Math.pow(Math.max(0, Math.sin(t * 1.5 - j * 0.5)), 10) * 14;
    if (upright)
      put(o, i, x + pitch / 2, mid + (wire * (level + next)) / 2, Math.abs(next - level) / 2, r, colour, Math.PI / 2, {
        thick: 1, shadow: 0.5, alpha: level === next ? 0 : 1, z: pulse,
      });
    else {
      // The two ends of the picture are pulled in by the radius, so nothing sticks out
      const first = j === 0 ? r : 0;
      const last = j === bits - 1 ? r : 0;
      put(o, i, x + (first - last) / 2, mid + wire * level, pitch / 2 - (first + last) / 2, r, colour, 0, { thick: 1, shadow: 0.5, z: pulse });
    }
  }
  hideGroove(o);
};

/* ------------------------------------------------------------ scatter --- */

/** Where the capsules come from before they build the V. */
export const scatter = (o: Float32Array, w: number, h: number) => {
  vShape(o, w, h, 0);
  for (let i = 0; i < COUNT; i++) {
    const k = i * STRIDE;
    const a = i * 2.399963;
    const d = (0.35 + 0.6 * ((i * 0.618) % 1)) * Math.max(w, h);
    o[k] = Math.cos(a) * d;
    o[k + 1] = Math.sin(a) * d * 0.8;
    o[k + 2] = 200 + rnd(i) * 420;
    o[k + 3] *= 0.8;
    o[k + 6] += (rnd(i, 1) - 0.5) * 5;
    o[k + 7] = (rnd(i, 2) - 0.5) * 6;
    o[k + 8] = NO_CUT;
    o[k + 10] = 0;
    o[k + 11] = 0;
  }
  for (let i = GROOVE; i < TOTAL; i++) {
    o[i * STRIDE + 10] = 0;
    o[i * STRIDE + 11] = 0;
    if (i >= CAST) o[i * STRIDE + 1] += 60;
  }
};

export const write = (
  name: StageName,
  o: Float32Array,
  w: number,
  h: number,
  t: number,
  st: SceneState,
  turn: number,
  layout: SiteLayout,
  solved: boolean
) => {
  if (name === 'v' || name === 'close') vShape(o, w, h, t);
  else if (name === 'voice') voice(o, w, h, t, st, turn, solved);
  else if (name === 'web') web(o, w, h, t, layout, solved);
  else if (name === 'flow') flow(o, w, h, t, st, solved);
  else if (name === 'modules') modules(o, w, h, t, solved);
  else if (name === 'can') can(o, w, h, t, st, solved);
  else stories[name](o, w, h, t, st, solved);
};
