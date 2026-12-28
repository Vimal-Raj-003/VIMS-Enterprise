/**
 * Forty capsules, one set for the whole home page. Every section has its own
 * arrangement of the same forty: the V of the logo, a voice wave, a web page,
 * a lead flow, the MediCore modules (21 + 19 = 40) and a CAN bus signal.
 * The people and the things around them are made of capsules too.
 *
 * Each service has two arrangements: the problem (solved = false) and the
 * answer (solved = true). A row is in pixels from the centre of its stage,
 * y pointing down, z towards the visitor.
 */
export const COUNT = 40;
export const GROOVE = COUNT; // two rows: the pressed-in channel behind the V
/** Up to three people, eight capsules each */
export const CAST = COUNT + 2;
/** Things: a bed, a car, a phone */
export const PROPS = CAST + 24;
export const TOTAL = PROPS + 16;
export const STRIDE = 20;
// x y z halfLength | radius thickness angle tilt | cut cutAngle shadow alpha
// r g b metal | matte grey groupTiltX groupTiltY

export type StageName =
  | 'v' | 'voice' | 'web' | 'flow' | 'modules' | 'can' | 'close'
  // told on the service pages, see stories.ts
  | 'orb' | 'handover' | 'phone' | 'gauge' | 'belt' | 'journey' | 'apps' | 'loop' | 'meet' | 'plans';
export type SiteLayout = 0 | 1 | 2;

export interface SceneState {
  dark: boolean;
  /** 0 caller speaks, 1 Jill-Jill speaks */
  turn: number;
  /** Changes the rhythm of the wave with the language */
  voiceSeed: number;
  layout: SiteLayout;
  /** false shows the problem; a scene that is not listed shows its answer */
  solved: Partial<Record<StageName, boolean>>;
}

export type RGB = readonly [number, number, number];
export const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

// Sampled from the logo file
export const BLUE = hex('#38A5E3');
export const BLUE_DEEP = hex('#1F86C9');
export const STEEL = hex('#6A9CC6');
export const SILVER = hex('#E9E6EF');
export const PLUM = hex('#6A35A6');
export const PLUM_DEEP = hex('#3A1C6B');
export const LILAC = hex('#B592DE');
export const MIST = hex('#D9CFEA');
export const SKIN = [hex('#B87A57'), hex('#8F5A3E'), hex('#C98F6B')];
export const HAIR = hex('#23122F');
export const LAMP = hex('#FFD27A');

export const NO_CUT = 1e4;

export interface More {
  z?: number;
  thick?: number;
  tilt?: number;
  shadow?: number;
  alpha?: number;
  metal?: number;
  cut?: number;
  cutAngle?: number;
  grey?: number;
  matte?: number;
}

export const put = (o: Float32Array, i: number, x: number, y: number, h: number, r: number, c: RGB, angle = 0, m: More = {}) => {
  const k = i * STRIDE;
  o[k] = x;
  o[k + 1] = y;
  o[k + 2] = m.z ?? 0;
  o[k + 3] = Math.max(0, h);
  o[k + 4] = Math.max(0, r);
  o[k + 5] = m.thick ?? 0.5;
  o[k + 6] = angle;
  o[k + 7] = m.tilt ?? 0;
  o[k + 8] = m.cut ?? NO_CUT;
  o[k + 9] = m.cutAngle ?? 0;
  o[k + 10] = m.shadow ?? 1;
  o[k + 11] = m.alpha ?? 1;
  o[k + 12] = c[0];
  o[k + 13] = c[1];
  o[k + 14] = c[2];
  o[k + 15] = m.metal ?? 0;
  o[k + 16] = m.matte ?? 0;
  o[k + 17] = m.grey ?? 0;
  o[k + 18] = 0;
  o[k + 19] = 0;
};

/** Steady pseudo-random number for capsule i */
export const rnd = (i: number, k = 0) => {
  const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export const hideGroove = (o: Float32Array) => {
  put(o, GROOVE, 0, 0, 0, 0, PLUM_DEEP, 0, { shadow: 0, alpha: 0 });
  put(o, GROOVE + 1, 0, 0, 0, 0, PLUM_DEEP, 0, { shadow: 0, alpha: 0 });
};

export const hide = (o: Float32Array, fromRow: number, toRow: number) => {
  for (let i = fromRow; i < toRow; i++) put(o, i, 0, 0, 0, 0, MIST, 0, { shadow: 0, alpha: 0 });
};

export type P3 = readonly [number, number, number];

/** A capsule between two points in space */
export const rod = (o: Float32Array, i: number, p: P3, q: P3, r: number, c: RGB, m: More = {}) => {
  const dx = q[0] - p[0];
  const dy = q[1] - p[1];
  const dz = q[2] - p[2];
  const len = Math.hypot(dx, dy, dz) || 1e-3;
  put(o, i, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, len / 2, r, c, Math.atan2(dy, dx), {
    z: (p[2] + q[2]) / 2, tilt: -Math.asin(dz / len), thick: 1, shadow: 0.5, ...m,
  });
};

export type Pose = 'stand' | 'phone' | 'worry' | 'point' | 'raise' | 'tablet' | 'talk';
export interface Who {
  x: number;
  /** Where the feet are */
  y: number;
  z?: number;
  /** Height in pixels */
  s: number;
  /** -1 looks left, 0 looks at the visitor, 1 looks right */
  look?: number;
  pose?: Pose;
  top: RGB;
  legs?: RGB;
  skin?: number;
  /** Long hair instead of short */
  long?: boolean;
  grey?: number;
  /** Steps: the legs swing with this phase */
  walk?: number;
}

/** One person: head, hair, body, two arms, two legs and one thing in hand */
export const person = (o: Float32Array, slot: number, t: number, w: Who) => {
  const i = CAST + slot * 8;
  const { x, y, s } = w;
  const z = w.z ?? 20;
  const look = w.look ?? 0;
  const pose = w.pose ?? 'stand';
  const skin = SKIN[w.skin ?? 0];
  const legs = w.legs ?? PLUM_DEEP;
  const m: More = { matte: 1, grey: w.grey ?? 0 };
  const breathe = Math.sin(t * 1.8 + slot * 2) * 0.006;
  const wave = Math.sin(t * 4.2 + slot);
  const step = w.walk === undefined ? 0 : Math.sin(w.walk) * 0.13;
  const at = (px: number, py: number, pz: number): P3 => [x + px * s, y + py * s, z + pz * s];
  const up = (py: number) => py + breathe;

  put(o, i, x + look * 0.03 * s, y + up(-0.865) * s, 0, 0.108 * s, skin, 0, { ...m, z: z + 0.02 * s, thick: 1, shadow: 0.5 });
  const hx = x - look * 0.022 * s;
  if (w.long) rod(o, i + 1, [hx, y + up(-0.905) * s, z - 0.035 * s], [hx - look * 0.02 * s, y + up(-0.76) * s, z - 0.07 * s], 0.108 * s, HAIR, m);
  else put(o, i + 1, hx, y + up(-0.9) * s, 0, 0.112 * s, HAIR, 0, { ...m, z: z - 0.035 * s, thick: 1, shadow: 0.4 });
  rod(o, i + 2, at(0, up(-0.6), 0), at(0, -0.44, 0), 0.128 * s, w.top, m);
  rod(o, i + 5, at(-0.062, -0.38, 0), at(-0.075 + step, -0.05 - Math.max(0, step) * 0.25, 0), 0.056 * s, legs, m);
  rod(o, i + 6, at(0.062, -0.38, 0), at(0.075 - step, -0.05 - Math.max(0, -step) * 0.25, 0), 0.056 * s, legs, m);

  const side = look < 0 ? -1 : 1;
  let l: [number, number, number] = [-0.18, -0.36, 0.05];
  let r: [number, number, number] = [0.18, -0.36, 0.05];
  if (pose === 'worry') {
    // Both hands to the head
    l = [-0.13, -0.88 + wave * 0.008, 0.07];
    r = [0.13, -0.88 - wave * 0.008, 0.07];
  } else if (pose === 'tablet') {
    l = [-0.09 + side * 0.08, -0.5, 0.2];
    r = [0.09 + side * 0.08, -0.5, 0.2];
  } else {
    const hand: [number, number, number] =
      pose === 'phone' ? [side * 0.15, -0.82, 0.07]
      : pose === 'point' ? [side * 0.36, -0.7, 0.08]
      : pose === 'raise' ? [side * (0.23 + wave * 0.025), -1.0, 0.06]
      : pose === 'talk' ? [side * 0.27, -0.56 + wave * 0.03, 0.12]
      : [side * 0.18, -0.36, 0.05];
    if (side < 0) l = hand;
    else r = hand;
  }
  rod(o, i + 3, at(-0.125, up(-0.64), 0), at(...l), 0.044 * s, w.top, m);
  rod(o, i + 4, at(0.125, up(-0.64), 0), at(...r), 0.044 * s, w.top, m);
  if (pose === 'phone') rod(o, i + 7, at(side * 0.155, -0.92, 0.1), at(side * 0.13, -0.79, 0.1), 0.03 * s, BLUE, { matte: 0, grey: w.grey });
  else if (pose === 'tablet') put(o, i + 7, x + side * 0.08 * s, y - 0.56 * s, 0.035 * s, 0.062 * s, BLUE, Math.PI / 2, { z: z + 0.22 * s, thick: 0.2, grey: w.grey, shadow: 0 });
  else put(o, i + 7, x + (side < 0 ? l : r)[0] * s, y + (side < 0 ? l : r)[1] * s, 0, 0.043 * s, skin, 0, { ...m, z: z + 0.09 * s, thick: 1, shadow: 0 });
};

export const nobody = (o: Float32Array, fromSlot: number) => hide(o, CAST + fromSlot * 8, PROPS);
export const nothing = (o: Float32Array, from = 0) => hide(o, PROPS + from, TOTAL);

