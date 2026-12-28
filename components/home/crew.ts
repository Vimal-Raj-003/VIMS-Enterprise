/**
 * The people of the site: real proportions, faces and clothes from the
 * Microsoft Rocketbox library, moved by recorded human movement (see
 * scripts/rocketbox.py and public/models/LICENSES.txt).
 * A scene only says where somebody stands and what they do (see kit.ts).
 */
import { CAST_V, SHADOW_F } from './light';
import { ACTS, CAST, CREW, PEOPLE, SPAN, STRIDE } from './kit';

export const EYE = 1400;
export const JOINTS = 54;
const AT = { pelvis: 0, chest: 3, neck: 4, head: 5, eyeR: 6, eyeL: 7, armL: 9, foreL: 10, handL: 11, armR: 28, foreR: 29, handR: 30, thighL: 46, calfL: 47, footL: 48, toeL: 49, thighR: 50, calfR: 51, footR: 52, toeR: 53 };

/* ---- files ---- */

interface Body {
  points: number;
  indices: number;
  /** Indices before the hair, which can be seen through */
  solid: number;
  loose: boolean;
  rest: Float32Array;
  parent: number[];
  faces: number[];
  tall: number;
  data: ArrayBuffer;
  index: Uint16Array;
  pics: ImageBitmap[];
}
interface Move { frames: number; rate: number; stride: number; turn: Float32Array; hip: Float32Array }
export type Moves = Map<string, Move>;

/** Unpacks one of our files: a JSON head, then the numbers */
export const unpack = async (url: string): Promise<{ head: Record<string, unknown>; all: Uint8Array; at: number } | null> => {
  const res = await fetch(url);
  if (!res.ok) return null;
  const raw = new Uint8Array(await res.arrayBuffer());
  // Some servers unpack the file on the way
  const zipped = raw[0] === 0x1f && raw[1] === 0x8b;
  const all = zipped
    ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : raw;
  const size = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
  return { head: JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + size))), all, at: 4 + size };
};

const BYTES = 44;
const bodies = new Map<string, Promise<Body | null>>();
const loadBody = (name: string, small: boolean) => {
  const known = bodies.get(name);
  if (known) return known;
  const job = (async (): Promise<Body | null> => {
    try {
      const base = `/models/people/${name}`;
      const pic = async (what: string) => {
        const res = await fetch(`${base}-${what}${small ? '-s' : ''}.webp`);
        return createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      };
      const [file, colours, shape] = await Promise.all([unpack(`${base}.bin`), pic('c'), pic('n')]);
      if (!file) return null;
      const head = file.head as unknown as Omit<Body, 'rest' | 'data' | 'index' | 'pics'> & { rest: number[][] };
      const { all } = file;
      const { points: N, indices: M } = head;
      const data = new ArrayBuffer(N * BYTES);
      const i16 = new Int16Array(data);
      const u8 = new Uint8Array(data);
      let p = file.at;
      /** Numbers of two bytes: the low bytes of all columns, then the high ones */
      const wide = (put: (i: number, col: number, v: number) => void, count: number, cols: number) => {
        for (let c = 0; c < cols; c++)
          for (let i = 0, was = 0, q = p + c * count; i < count; i++, q++) put(i, c, (was = (was + all[q] + (all[q + count * cols] << 8)) & 0xffff));
        p += count * cols * 2;
      };
      wide((i, c, v) => (i16[(i * BYTES) / 2 + c] = v), N, 3);
      wide((i, c, v) => (i16[(i * BYTES) / 2 + 3 + c] = v), N, 2);
      // normal, material, light, joints, weights, six expressions
      for (const at of [10, 11, 12, 13, 40, 14, 15, 16, 17, 18, 19, 20, 21, ...Array.from({ length: 18 }, (_, q) => 22 + q)]) {
        for (let i = 0, was = 0; i < N; i++) u8[i * BYTES + at] = was = (was + all[p + i]) & 255;
        p += N;
      }
      const index = new Uint16Array(M);
      wide((i, _, v) => (index[i] = v), M, 1);
      const pics = [colours, shape];
      if (head.loose) pics.push(await pic('h'));
      return { ...head, rest: new Float32Array(head.rest.flat()), data, index, pics };
    } catch {
      return null;
    }
  })();
  bodies.set(name, job);
  return job;
};

let moves: Promise<Moves | null> | null = null;
const loadMoves = () => {
  moves ??= (async () => {
    try {
      const file = await unpack('/models/moves.bin');
      if (!file) return null;
      const out: Moves = new Map();
      for (const [name, h] of Object.entries(file.head as Record<string, { frames: number; rate: number; stride: number; at: number }>)) {
        let p = file.at + h.at;
        const read = (cols: number, scale: number) => {
          const o = new Float32Array(h.frames * cols);
          const n = h.frames;
          const total = n * cols;
          for (let c = 0; c < cols; c++)
            for (let i = 0, was = 0; i < n; i++) {
              const at = p + c * n + i;
              was = (was + file.all[at] + (file.all[at + total] << 8)) & 0xffff;
              o[i * cols + c] = (was > 32767 ? was - 65536 : was) / scale;
            }
          p += total * 2;
          return o;
        };
        out.set(name, { frames: h.frames, rate: h.rate, stride: h.stride, turn: read(JOINTS * 4, 32000), hip: read(3, 16000) });
      }
      return out;
    } catch {
      return null;
    }
  })();
  return moves;
};

/* ---- movement ---- */

/** Which recording shows an act; code = act * 2 + 1 if it is done towards the left */
const clipOf = (code: number, woman: boolean) => {
  const act = ACTS[code >> 1];
  const g = woman ? '-f' : '-m';
  switch (act) {
    case 'phone': return 'phone';
    case 'worry': return `worry${g}`;
    case 'point': return code & 1 ? 'right-m' : 'left-m';
    case 'raise': return `wave${g}`;
    case 'cheer': return `cheer${g}`;
    case 'tablet': return 'read-m';
    case 'talk': return `talk${g}`;
    case 'listen': return 'listen-f';
    default: return `idle${g}`;
  }
};
/** Pointing is held at the moment the arm is stretched out, with the small movements around it */
const HOLD: Record<string, number> = { 'left-m': 3.05, 'right-m': 2.65 };
export const holds = (code: number) => (ACTS[code >> 1] === 'phone' ? 1 : ACTS[code >> 1] === 'tablet' ? 2 : 0);

const buffer = () => ({ turn: new Float32Array(JOINTS * 4), hip: new Float32Array(3) });
const [now_, was_, walk_] = [buffer(), buffer(), buffer()];

/** A moment of a recording; four pictures are joined by a curve, so slow movements have no corners */
const sample = (m: Move, at: number, out: { turn: Float32Array; hip: Float32Array }) => {
  const f = ((at % m.frames) + m.frames) % m.frames;
  const i = Math.floor(f);
  const u = f - i;
  const F = [(i + m.frames - 1) % m.frames, i, (i + 1) % m.frames, (i + 2) % m.frames];
  const w = [
    ((-u + 2) * u - 1) * u * 0.5, ((3 * u - 5) * u * u + 2) * 0.5, ((-3 * u + 4) * u + 1) * u * 0.5, (u - 1) * u * u * 0.5,
  ];
  const { turn } = m;
  for (let j = 0; j < JOINTS; j++) {
    const b = F[1] * JOINTS * 4 + j * 4;
    let x = 0, y = 0, z = 0, r = 0;
    for (let k = 0; k < 4; k++) {
      const a = F[k] * JOINTS * 4 + j * 4;
      const s = turn[a] * turn[b] + turn[a + 1] * turn[b + 1] + turn[a + 2] * turn[b + 2] + turn[a + 3] * turn[b + 3] < 0 ? -w[k] : w[k];
      x += turn[a] * s; y += turn[a + 1] * s; z += turn[a + 2] * s; r += turn[a + 3] * s;
    }
    const l = 1 / Math.hypot(x, y, z, r);
    out.turn[j * 4] = x * l; out.turn[j * 4 + 1] = y * l; out.turn[j * 4 + 2] = z * l; out.turn[j * 4 + 3] = r * l;
  }
  for (let c = 0; c < 3; c++) out.hip[c] = w.reduce((s, v, k) => s + v * m.hip[F[k] * 3 + c], 0);
};
type Pose = ReturnType<typeof buffer>;
const mix = (a: Pose, b: Pose, m: number, share: (j: number) => number = () => 1) => {
  for (let j = 0; j < JOINTS; j++) {
    const k = m * share(j);
    if (k <= 0) continue;
    const q = j * 4;
    const [A, B] = [a.turn, b.turn];
    const s = A[q] * B[q] + A[q + 1] * B[q + 1] + A[q + 2] * B[q + 2] + A[q + 3] * B[q + 3] < 0 ? -k : k;
    let l = 0;
    for (let c = 0; c < 4; c++) { A[q + c] = A[q + c] * (1 - k) + B[q + c] * s; l += A[q + c] ** 2; }
    l = 1 / Math.sqrt(l);
    for (let c = 0; c < 4; c++) A[q + c] *= l;
  }
  for (let c = 0; c < 3; c++) a.hip[c] += (b.hip[c] - a.hip[c]) * m;
};

type Q4 = [number, number, number, number];
type V3 = [number, number, number];
const times = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number): Q4 => {
  const [x, y, z, w] = [a[i], a[i + 1], a[i + 2], a[i + 3]];
  const [X, Y, Z, W] = [b[j], b[j + 1], b[j + 2], b[j + 3]];
  return [w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z];
};
const spin = (q: ArrayLike<number>, i: number, v: ArrayLike<number>, sign = 1): V3 => {
  const [x, y, z, w] = [q[i] * sign, q[i + 1] * sign, q[i + 2] * sign, q[i + 3]];
  const tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
const around = (x: number, y: number, z: number): Q4 => {
  const l = Math.hypot(x, y, z);
  const s = l > 1e-6 ? Math.sin(l / 2) / l : 0.5;
  return [x * s, y * s, z * s, Math.cos(l / 2)];
};

/** Something a person holds: middle, turn and how big it is, in body heights */
export interface Held { kind: 1 | 2; at: V3; turn: Q4; size: number }

export interface Figure {
  /** Rows of the matrices for the graphics card */
  skin: Float32Array;
  /** Where every joint is, y up, feet on 0, facing the visitor */
  joint: Float32Array;
  turn: Float32Array;
  held: Held | null;
}
export const figure = (): Figure => ({ skin: new Float32Array(JOINTS * 12), joint: new Float32Array(JOINTS * 3), turn: new Float32Array(JOINTS * 4), held: null });

const J = (f: Figure, j: number): V3 => [f.joint[j * 3], f.joint[j * 3 + 1], f.joint[j * 3 + 2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1e-6; return [a[0] / l, a[1] / l, a[2] / l]; };
/** The turn that brings x, y, z to three directions */
const facing = (x: V3, y: V3, z: V3): Q4 => {
  const t = x[0] + y[1] + z[2];
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  if (x[0] > y[1] && x[0] > z[2]) { const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2; return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  if (y[1] > z[2]) { const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2; return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2; return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s];
};

/** On the back, head to the left, turned a little to the visitor */
const LIE = facing([0, 0.3, -0.954], [-1, 0, 0], [0, 0.954, 0.3]);

/** Works out one person from the numbers in its rows */
export const animate = (rows: Float32Array, slot: number, body: Body, clips: Moves, woman: boolean, skirt: boolean, f: Figure) => {
  const k = (CAST + slot * SPAN) * STRIDE;
  const h = k + STRIDE * 2;
  const beat = rows[h + 7];
  const code = Math.round(rows[h + 4]);
  const before = Math.round(rows[h + 5]);
  const m = rows[h + 6];
  const walking = rows[h + 9];
  const play = (c: number, out: Pose) => {
    const name = clipOf(c, woman);
    const clip = clips.get(name)!;
    const still = HOLD[name];
    sample(clip, (still ? still + Math.sin(beat * 0.8) * 0.4 : beat) * clip.rate, out);
  };
  play(m > 0 ? code : before, now_);
  if (m > 0 && m < 1 && before !== code) {
    play(before, was_);
    mix(now_, was_, 1 - m);
  }
  if (walking > 0) {
    const w = clips.get(woman ? 'walk-f' : 'walk-m')!;
    // A narrow skirt only allows short steps
    const step = skirt ? 0.6 : 1;
    sample(w, (rows[h + 8] / (w.stride * step)) * w.frames, walk_);
    // Hands that hold something go on holding it
    const busy = holds(code) ? 0.12 : 1;
    mix(now_, walk_, walking, (j) => (j >= AT.thighL ? step : j >= 2 ? busy : 1));
  }

  const { rest, parent } = body;
  const { joint, turn, skin } = f;
  const lying = rows[h + 3] > 0.5;
  const root = lying ? LIE : around(0, rows[k + 4], 0);
  const lift = rest[1];
  const nod = rows[k + 13];
  // The ear goes to the phone, and the phone to the ear
  const call = (holds(code) === 1 ? m : 0) + (holds(before) === 1 ? 1 - m : 0);
  const look = rows[k + 14] + call * 0.3;
  const tip = rows[k + 15];
  const put = (j: number, q: Q4) => turn.set(q, j * 4);
  // First without the turn of the whole body, so that looking and nodding are easy to add
  for (let j = 0; j < JOINTS; j++) {
    const up = parent[j];
    if (up < 0) {
      put(j, times(now_.turn, j * 4, [0, 0, 0, 1], 0));
      joint[0] = now_.hip[0] * lift;
      joint[1] = now_.hip[1] * lift;
      joint[2] = now_.hip[2] * lift;
      continue;
    }
    let q = times(turn, up * 4, now_.turn, j * 4);
    if (j === AT.neck) q = times(around(nod * 0.4, look * 0.4, tip * 0.4), 0, q, 0);
    if (j === AT.head) q = times(around(nod * 0.6, look * 0.6, tip * 0.6), 0, q, 0);
    if (j === AT.armR && call > 0) q = times(around(0.03 * call, -0.3 * call, 0), 0, q, 0);
    if (j === AT.eyeL || j === AT.eyeR) {
      // Eyes rest in the head and look where the scene says
      const straight = times(rest, j * 7 + 3, [0, 0, 0, 1], 0);
      const headTurn = times(turn, up * 4, [-rest[up * 7 + 3], -rest[up * 7 + 4], -rest[up * 7 + 5], rest[up * 7 + 6]], 0);
      q = times(times(headTurn, 0, around(-rows[k + 7] * 0.2, rows[k + 6] * 0.34, 0), 0), 0, straight, 0);
    }
    put(j, q);
    const bone = spin(rest, up * 7 + 3, [rest[j * 7] - rest[up * 7], rest[j * 7 + 1] - rest[up * 7 + 1], rest[j * 7 + 2] - rest[up * 7 + 2]], -1);
    const p = spin(turn, up * 4, bone);
    for (let c = 0; c < 3; c++) joint[j * 3 + c] = joint[up * 3 + c] + p[c];
  }
  // The lower foot always carries the body: nobody floats or sinks in
  let ground = 9;
  for (const j of [AT.footL, AT.toeL, AT.footR, AT.toeR]) ground = Math.min(ground, joint[j * 3 + 1] - rest[j * 7 + 1]);

  for (let j = 0; j < JOINTS; j++) {
    const p = spin(root, 0, [joint[j * 3], joint[j * 3 + 1] - ground, joint[j * 3 + 2]]);
    joint.set(p, j * 3);
    const q = times(root, 0, turn, j * 4);
    put(j, q);
    const [x, y, z, w] = times(q, 0, [-rest[j * 7 + 3], -rest[j * 7 + 4], -rest[j * 7 + 5], rest[j * 7 + 6]], 0);
    const o = j * 12;
    const R = [
      1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
      2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
      2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y),
    ];
    for (let r = 0; r < 3; r++) {
      skin[o + r * 4] = R[r * 3];
      skin[o + r * 4 + 1] = R[r * 3 + 1];
      skin[o + r * 4 + 2] = R[r * 3 + 2];
      skin[o + r * 4 + 3] = p[r] - R[r * 3] * rest[j * 7] - R[r * 3 + 1] * rest[j * 7 + 1] - R[r * 3 + 2] * rest[j * 7 + 2];
    }
  }

  // What they hold follows the hand
  f.held = null;
  const [a, b] = [holds(code), holds(before)];
  const kind = (a || b) as 0 | 1 | 2;
  const size = lying ? 0 : (a ? m : 0) + (b ? 1 - m : 0);
  if (kind && size > 0.02) f.held = grip(f, rest, kind, size);
};

/** Between thumb and fingers of the hand that is raised, or on both hands */
const grip = (f: Figure, rest: Float32Array, kind: 1 | 2, size: number): Held => {
  const mean = (...list: number[]): V3 => {
    const o: V3 = [0, 0, 0];
    for (const j of list) for (let c = 0; c < 3; c++) o[c] += f.joint[j * 3 + c] / list.length;
    return o;
  };
  const up = J(f, AT.handL)[1] > J(f, AT.handR)[1] ? AT.handL : AT.handR;
  const finger = (hand: number, n: number, j: number) => hand + 1 + n * 3 + j;
  if (kind === 1) {
    // The screen lies against the ear, the lower end points to the mouth
    const at = mean(finger(up, 0, 2), finger(up, 1, 2), finger(up, 2, 2), finger(up, 3, 2));
    const head = times(f.turn, AT.head * 4, [-rest[AT.head * 7 + 3], -rest[AT.head * 7 + 4], -rest[AT.head * 7 + 5], rest[AT.head * 7 + 6]], 0);
    const z = unit(sub(J(f, AT.head), at));
    const y = unit(cross(z, cross(spin(head, 0, [0, 1, -0.5]), z)));
    return { kind, at, turn: facing(unit(cross(y, z)), y, z), size };
  }
  const [l, r] = [AT.handL, AT.handR].map((hand) => mean(finger(hand, 0, 2), finger(hand, 1, 1), finger(hand, 2, 1)));
  const at: V3 = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2, (l[2] + r[2]) / 2];
  const x = unit(sub(l, r));
  const z = unit(cross(x, unit(cross(sub(J(f, AT.head), at), x))));
  return { kind, at, turn: facing(x, cross(z, x), z), size };
};

/** The same outline as eight simple pills, for the soft shade behind a person */
export const shade = (rows: Float32Array, slot: number, f: Figure, pills: Float32Array) => {
  const k = (CAST + slot * SPAN) * STRIDE;
  const s = rows[k + 3];
  const Z = rows[k + 2];
  const p = EYE / (EYE - Z);
  const list: Array<[number, number, number]> = [
    [AT.head, AT.head, 0.075], [AT.neck, AT.pelvis, 0.085], [AT.armL, AT.foreL, 0.03], [AT.foreL, AT.handL, 0.025],
    [AT.armR, AT.foreR, 0.03], [AT.foreR, AT.handR, 0.025], [AT.thighL, AT.footL, 0.04], [AT.thighR, AT.footR, 0.04],
  ];
  list.forEach(([a, b, r], i) => {
    const n = (slot * SPAN + i) * STRIDE;
    const A = J(f, a), B = J(f, b);
    const [ax, ay, bx, by] = [rows[k] + A[0] * s * p, rows[k + 1] - A[1] * s * p, rows[k] + B[0] * s * p, rows[k + 1] - B[1] * s * p];
    pills.fill(0, n, n + STRIDE);
    pills[n] = (ax + bx) / 2;
    pills[n + 1] = (ay + by) / 2;
    pills[n + 2] = Math.max(0, Z);
    pills[n + 3] = Math.hypot(bx - ax, by - ay) / 2;
    pills[n + 4] = s > 1 ? r * s : 0;
    pills[n + 5] = 1;
    pills[n + 6] = Math.atan2(by - ay, bx - ax);
    pills[n + 8] = 1e4;
    pills[n + 10] = 0.16 * rows[k + 10];
    pills[n + 11] = rows[k + 11];
  });
};

/* ---- drawing ---- */

const VERT = `#version 300 es
layout(location=0) in vec3 P;
layout(location=1) in vec2 T;
layout(location=2) in vec3 N;
layout(location=3) in float M;
layout(location=4) in vec4 J;
layout(location=5) in vec4 W;
layout(location=6) in vec3 f0; layout(location=7) in vec3 f1; layout(location=8) in vec3 f2;
layout(location=9) in vec3 f3; layout(location=10) in vec3 f4; layout(location=11) in vec3 f5;
layout(location=12) in float open;
uniform vec4 skin[${JOINTS * 3}];
uniform vec3 face[2]; // smile sad open, round blink brows
uniform vec4 root; uniform vec2 tilt; uniform vec2 view; uniform vec2 middle; // of the scene: the eye is straight in front of it
out vec3 n; out vec3 at3; out vec2 uv; out float ao; out float eye; flat out int mat;
${CAST_V}
void main(){
  vec3 q=P/16000.+f0*face[0].x+f1*face[0].y+f2*face[0].z+f3*face[1].x+f4*face[1].y+f5*face[1].z;
  vec4 h=vec4(q,1.); vec3 p=vec3(0.), m=vec3(0.);
  for(int i=0;i<4;i++){
    int b=int(J[i]+.5)*3;
    p+=W[i]*vec3(dot(skin[b],h),dot(skin[b+1],h),dot(skin[b+2],h));
    m+=W[i]*vec3(dot(skin[b].xyz,N),dot(skin[b+1].xyz,N),dot(skin[b+2].xyz,N));
  }
  eye=(J.x>5.5&&J.x<7.5)?1.:0.; mat=int(M+.5); uv=T; ao=open;
  p=vec3(p.x,-p.y,p.z)*root.w; m.y=-m.y;
  float cy=cos(tilt.y), sy=sin(tilt.y), cx=cos(tilt.x), sx=sin(tilt.x);
  p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
  m=vec3(m.x*cy+m.z*sy,m.y,-m.x*sy+m.z*cy); m=vec3(m.x,m.y*cx-m.z*sx,m.y*sx+m.z*cx);
  // From here y points up, as normal maps expect
  n=vec3(m.x,-m.y,m.z); at3=vec3(p.x,-p.y,p.z);
  vec2 at=middle+((root.xy-middle)*(${EYE}.-root.z)/${EYE}.+p.xy)*${EYE}./(${EYE}.-root.z-p.z);
  gl_Position=seen(at,root.z+p.z,view,true);
}`;

const FRAG = `#version 300 es
precision highp float; precision highp int;
in vec3 n; in vec3 at3; in vec2 uv; in float ao; in float eye; flat in int mat;
uniform sampler2D colour; uniform sampler2D shape; uniform sampler2D strands;
uniform vec2 light; uniform vec2 look; // grey, 1 while the soft ends of the hair are drawn
uniform float here;
out vec4 o;
${SHADOW_F}
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
void main(){
  vec4 c=vec4(1.);
  if(mat<2) c.rgb=texture(colour,uv).rgb;
  else { c=texture(strands,uv); if(mat==3) c.a=1.; }
  bool hair=mat==2;
  if(hair){
    if(lamp.w>.5||look.y<.5){ if(c.a<.62) discard; c.a=1.; }
    else if(c.a>=.62||c.a<.03) discard;
  }
  if(lamp.w>.5){ o=vec4(1.); return; }
  vec3 base=lin(c.rgb)*.92;
  vec3 N=normalize(n);
  if(N.z<0.) N=hair?-N:vec3(N.xy,-N.z);
  float spec=.25;
  if(mat<2){
    vec3 s=texture(shape,uv).rgb; spec=s.b;
    // Creases, knitting and pores from the picture, laid over the surface
    vec3 dx=dFdx(at3), dy=dFdy(at3); vec2 ux=dFdx(uv), uy=dFdy(uv);
    vec3 px=cross(N,dx), py=cross(dy,N);
    vec3 T=py*ux.x+px*uy.x, B=py*ux.y+px*uy.y;
    float k=max(dot(T,T),dot(B,B));
    if(k>1e-12){ vec2 b=s.rg*2.-1.; k=inversesqrt(k); N=normalize(N*sqrt(max(.1,1.-dot(b,b)))+T*k*b.x-B*k*b.y); }
  }
  // Skin is warm: more red than green, more green than blue
  float skin=mat==0?1.:mat==1?smoothstep(.04,.16,c.r-c.b)*smoothstep(.0,.05,c.g-c.b)*smoothstep(.16,.30,c.r):0.;
  if(eye>.5) skin=0.;
  base=mix(base,vec3(dot(base,vec3(.25,.6,.15))),skin*.14);
  vec3 L=normalize(vec3(light.x,-light.y,.95));
  float dark_=smoothstep(.010,.055,dot(base,vec3(.25,.6,.15)));
  float d=dot(N,L), sun=mix(.10,1.,sunlight(1.5)), open=mix(mat==0?.22:.05,1.,ao*ao);
  // Light enters skin and comes out red a little further into the shade
  vec3 soft=mix(vec3(.10),vec3(.40,.19,.12),skin);
  vec3 key=clamp((d+soft)/(1.+soft),0.,1.); key*=mix(vec3(1.),key,.35);
  key*=mix(vec3(sun),pow(vec3(sun),vec3(.6,1.,1.1)),skin);
  float up=.5+.5*N.y;
  vec3 sky=mix(vec3(.17,.12,.17),vec3(.50,.53,.66),up)+vec3(.20,.17,.16)*max(0.,N.z);
  // Shade between the lips or under a chin keeps some colour
  vec3 shut=mix(vec3(open),pow(vec3(max(open,.001)),vec3(.72,1.,1.06)),skin);
  vec3 col=base*(sky*shut+vec3(1.72,1.63,1.54)*key*mix(.55,1.,open));
  // A second lamp behind them, so that they stand out from the ground
  float edge=pow(1.-clamp(N.z,0.,1.),3.);
  float back=smoothstep(.0,.8,dot(N,normalize(vec3(-.75,.35,-.35))))+.55*smoothstep(.1,.9,dot(N,normalize(vec3(.85,.25,-.4))));
  col+=(edge*.5+back*.35)*vec3(.40,.42,.66)*open*(.10+base*1.3);
  vec3 H=normalize(L+vec3(0.,0.,1.));
  float nh=max(dot(N,H),0.);
  if(hair){
    // Light runs across the strands
    vec3 T=normalize(vec3(.08,1.,0.)-N*N.y); float th=dot(T,H);
    float g=pow(max(0.,1.-th*th),40.)*.16+pow(max(0.,1.-(th+.16)*(th+.16)),12.)*.22;
    col+=(base*2.4+.012)*g*sun*open;
  } else {
    float rough=mix(.66,mix(.42,.36,spec),skin);
    float a=rough*rough, q=nh*nh*(a*a-1.)+1.;
    float f=.04+.96*pow(1.-max(dot(H,vec3(0.,0.,1.)),0.),5.);
    float g=min(a*a/(q*q)*.25,8.)*f*max(d,0.)*(.25+1.5*spec);
    col+=vec3(1.7,1.62,1.55)*g*sun*open*mix(.7,1.15*dark_,skin);
    col+=edge*sky*(.05+.22*spec)*open;
  }
  if(eye>.5){
    // Eyes are wet
    col+=vec3(1.1)*smoothstep(.985,.997,nh)+sky*pow(1.-clamp(N.z,0.,1.),4.)*.25;
  }
  col=mix(col,vec3(dot(col,vec3(.25,.6,.15)))*vec3(.98,.96,1.04),look.x);
  // Like film: bright places roll off, the picture keeps its colour
  col*=.86; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  col=mix(1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,12.92*col,step(col,vec3(.0031308)));
  float a=here*c.a;
  o=vec4(col*a,a);
}`;

interface Ready { body: Body; vao: WebGLVertexArrayObject; pics: WebGLTexture[]; since: number }

export type Crew = ReturnType<typeof crewPainter>;
export const crewPainter = (gl: WebGL2RenderingContext, build: (vs: string, fs: string) => WebGLProgram, small: boolean, onFail: () => void) => {
  const program = build(VERT, FRAG);
  const u = Object.fromEntries(
    ['skin', 'face', 'root', 'tilt', 'view', 'middle', 'colour', 'shape', 'strands', 'light', 'look', 'here'].map((n) => [n, gl.getUniformLocation(program, n)])
  );
  gl.useProgram(program);
  gl.uniform1i(u.colour, 1);
  gl.uniform1i(u.shape, 2);
  gl.uniform1i(u.strands, 3);
  const fine = gl.getExtension('EXT_texture_filter_anisotropic');
  const ready = new Map<number, Ready>();
  const asked = new Set<number>();
  const figures = Array.from({ length: CREW }, figure);
  let clips: Moves | null = null;
  let alive = true;

  const upload = (body: Body): Ready => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, body.data, gl.STATIC_DRAW);
    const list: Array<[number, number, number, boolean, number]> = [
      [0, 3, gl.SHORT, false, 0], [1, 2, gl.UNSIGNED_SHORT, true, 6], [2, 3, gl.BYTE, true, 10], [3, 1, gl.UNSIGNED_BYTE, false, 13],
      [4, 4, gl.UNSIGNED_BYTE, false, 14], [5, 4, gl.UNSIGNED_BYTE, true, 18],
      ...Array.from({ length: 6 }, (_, i): [number, number, number, boolean, number] => [6 + i, 3, gl.BYTE, true, 22 + i * 3]),
      [12, 1, gl.UNSIGNED_BYTE, true, 40],
    ];
    for (const [at, n, type, norm, from] of list) {
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, n, type, norm, BYTES, from);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, body.index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const pics = body.pics.map((im) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (fine) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    });
    gl.activeTexture(gl.TEXTURE0);
    return { body, vao, pics, since: performance.now() };
  };

  /** Fetches somebody before their scene comes into the window */
  const want = (who: number) => {
    if (asked.has(who) || !PEOPLE[who]) return;
    asked.add(who);
    Promise.all([loadBody(PEOPLE[who].name, small), loadMoves()]).then(([body, m]) => {
      if (!alive) return;
      if (!body || !m) return onFail();
      clips = m;
      ready.set(who, upload(body));
    });
  };

  const whoIs = (rows: Float32Array, slot: number) => Math.round(rows[(CAST + slot * SPAN + 2) * STRIDE]);

  /** Moves everybody of a scene; true for those who can be drawn */
  const move = (rows: Float32Array, pills: Float32Array) => {
    for (let slot = 0; slot < CREW; slot++) {
      const k = (CAST + slot * SPAN) * STRIDE;
      const who = whoIs(rows, slot);
      figures[slot].held = null;
      pills.fill(0, slot * SPAN * STRIDE, (slot + 1) * SPAN * STRIDE);
      if (rows[k + 3] < 2) continue;
      const r = ready.get(who);
      if (!r || !clips) {
        want(who);
        rows[k + 11] = 0;
        continue;
      }
      // They fade in once they have arrived
      rows[k + 11] *= Math.min(1, (performance.now() - r.since) / 500);
      if (rows[k + 11] < 0.02) continue;
      animate(rows, slot, r.body, clips, PEOPLE[who].woman, !!PEOPLE[who].skirt, figures[slot]);
      shade(rows, slot, figures[slot], pills);
    }
  };

  const paint = (rows: Float32Array, vw: number, ch: number, mx: number, my: number, lx: number, ly: number, casting: boolean) => {
    gl.useProgram(program);
    gl.uniform2f(u.view, vw, ch);
    gl.uniform2f(u.middle, mx, my);
    gl.uniform2f(u.light, lx, ly);
    for (let slot = 0; slot < CREW; slot++) {
      const k = (CAST + slot * SPAN) * STRIDE;
      const g = k + STRIDE;
      if (rows[k + 3] < 2 || rows[k + 11] < 0.02) continue;
      const r = ready.get(whoIs(rows, slot));
      if (!r) continue;
      const { body } = r;
      gl.bindVertexArray(r.vao);
      r.pics.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE1 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      gl.activeTexture(gl.TEXTURE0);
      const [mood, mouth, lids] = [rows[g + 12], rows[g + 13], rows[g + 14]];
      const lips = rows[g + 19];
      const F = body.faces;
      gl.uniform3fv(u.face, [
        Math.max(0, mood) * 1.6 * F[0], Math.max(0, -mood) * F[1], mouth * (1 - lips * 0.6) * F[2],
        mouth * lips * F[3], lids * F[4], Math.max(0, mood * 0.5 + mouth * 0.25) * F[5],
      ]);
      gl.uniform4fv(u.skin, figures[slot].skin);
      gl.uniform4f(u.root, rows[k], rows[k + 1], rows[k + 2], rows[k + 3]);
      gl.uniform2f(u.tilt, rows[k + 18], rows[k + 19]);
      gl.uniform1f(u.here, Math.min(1, rows[k + 11]));
      gl.uniform2f(u.look, rows[k + 12], 0);
      gl.drawElements(gl.TRIANGLES, body.indices, gl.UNSIGNED_SHORT, 0);
      if (!casting && body.solid < body.indices) {
        gl.uniform2f(u.look, rows[k + 12], 1);
        gl.depthMask(false);
        gl.drawElements(gl.TRIANGLES, body.indices - body.solid, gl.UNSIGNED_SHORT, body.solid * 2);
        gl.depthMask(true);
      }
    }
    gl.bindVertexArray(null);
  };
  return {
    lit: { p: program, lamp: gl.getUniformLocation(program, 'lamp'), slope: gl.getUniformLocation(program, 'slope'), rich: gl.getUniformLocation(program, 'rich') },
    want, move, paint, figures, whoIs,
    stop: () => { alive = false; },
  };
};
