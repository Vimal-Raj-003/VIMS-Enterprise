/**
 * Forty capsules, one set for the whole home page. Every section has its own
 * arrangement of the same forty: the V of the logo, a voice wave, a web page,
 * a lead flow, the MediCore modules (21 + 19 = 40) and a CAN bus signal.
 * The people around them are modelled, see people.ts; things are made of capsules.
 *
 * Each service has two arrangements: the problem (solved = false) and the
 * answer (solved = true). A row is in pixels from the centre of its stage,
 * y pointing down, z towards the visitor.
 */
export const COUNT = 40;
export const GROOVE = COUNT; // two rows: the pressed-in channel behind the V
/** Up to three people, eight rows of numbers each */
export const CAST = COUNT + 2;
export const CREW = 3;
export const SPAN = 8;
/** Things: a bed, a car, a phone */
export const PROPS = CAST + CREW * SPAN;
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
  /** Called when scrolling has brought a scene to its answer */
  onSolved?: (name: StageName) => void;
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

interface Look {
  /** Models in people.bin: hair 0 short, 1 curls, 2 long, 3 plait, 4 bun, 5 older, 6 afro, 7 bob, 8 head scarf, 9 puff, 10 crop */
  hair: number;
  /** 0 shirt, 1 hoodie, 2 tunic, 3 doctor's coat, 4 jacket, 5 jumper */
  body: number;
  sleeves: boolean;
  /** Small things from people.bin */
  wears: string[];
  /** 0 none, 1 full */
  beard: number;
  lashes: number;
  freckles: number;
  /** Width of the head, length of the head, width of the body */
  shape: RGB;
  skin: RGB;
  hairColour: RGB;
  eyes: RGB;
  /** Trim, badge ribbon or stethoscope */
  accent: RGB;
  scarf: RGB;
}
const BROWN = hex('#4A2817');
const man = { beard: 0, lashes: 0, freckles: 0, sleeves: true, wears: [] as string[], shape: [1.02, 1.02, 1.04] as RGB, hairColour: hex('#241820'), eyes: BROWN, accent: BLUE, scarf: PLUM };
const woman = { ...man, lashes: 1, shape: [0.965, 1, 0.93] as RGB, hairColour: hex('#231519'), wears: ['rings'] };
/** The cast: people from all over the world who play every part on the site */
export const PEOPLE: Look[] = [
  { ...man, hair: 0, body: 0, sleeves: false, wears: ['watch'], beard: 0.6, skin: hex('#D3A17B'), hairColour: hex('#3A2318'), eyes: hex('#6A4A22') },
  { ...man, hair: 1, body: 1, wears: ['glasses'], skin: hex('#7C4B32') },
  { ...woman, hair: 2, body: 4, freckles: 1, skin: hex('#F0C7AC'), hairColour: hex('#8C3F20'), eyes: hex('#4F7A4A') },
  { ...woman, hair: 3, body: 3, wears: ['rings', 'steth'], skin: hex('#B97C58'), accent: PLUM_DEEP },
  { ...man, hair: 5, body: 5, wears: ['glasses'], shape: [1.04, 1, 1.09], skin: hex('#EDC4A8'), hairColour: hex('#C9C5CC'), eyes: hex('#4A7FA8') },
  { ...woman, hair: 6, body: 5, shape: [0.98, 1, 0.95], skin: hex('#6C402B') },
  { ...man, hair: 10, body: 3, wears: ['steth'], shape: [1, 1, 1], skin: hex('#EAC19C'), hairColour: hex('#1B1620'), accent: PLUM_DEEP },
  { ...woman, hair: 8, body: 2, wears: [], skin: hex('#DDAE86'), scarf: PLUM, accent: SILVER },
  { ...woman, hair: 7, body: 4, skin: hex('#F1CAA8'), hairColour: hex('#1C141C'), eyes: hex('#3A2114') },
  { ...man, hair: 0, body: 0, wears: ['watch'], shape: [0.99, 1.03, 1], skin: hex('#F3CFB6'), hairColour: hex('#C9964A'), eyes: hex('#3F7FB0') },
  { ...woman, hair: 9, body: 2, wears: ['rings', 'badge'], shape: [0.99, 1, 0.98], skin: hex('#8A5638'), accent: BLUE_DEEP },
];

export type Pose = 'stand' | 'phone' | 'worry' | 'point' | 'raise' | 'tablet' | 'talk' | 'lie';
export interface Who {
  /** Which of the PEOPLE */
  who: number;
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
  /** -1 upset to 1 happy; follows the pose if left out */
  mood?: number;
  /** Steps: the legs swing with this phase */
  walk?: number;
}

/** Says where one person stands and what they do; people.ts turns it into a figure */
export const person = (o: Float32Array, slot: number, t: number, w: Who) => {
  const k = (CAST + slot * SPAN) * STRIDE;
  const g = k + STRIDE;
  const look = w.look ?? 0;
  const act = w.pose ?? 'stand';
  const side = look < 0 ? -1 : 1;
  const yaw = act === 'lie' ? 0 : look * 0.46;
  const beat = t + slot * 2.3;
  const legs = w.legs ?? PLUM_DEEP;
  o.fill(0, k, k + SPAN * STRIDE);

  // Slow, small movements that never quite repeat
  const sway = Math.sin(beat * 0.9) * 0.5 + Math.sin(beat * 0.53 + 1) * 0.5;
  const nod = Math.sin(beat * 1.3) * 0.5 + Math.sin(beat * 0.71) * 0.5;
  // Speech comes in phrases with pauses between them
  const phrase = Math.max(0, Math.min(1, Math.sin(beat * 0.9) * 2 + 0.7));
  const syllable = (0.5 + 0.5 * Math.sin(beat * 9.5)) * (0.6 + 0.4 * Math.sin(beat * 4.1));
  const blinkAt = (beat * 0.31 + slot * 0.37) % 1;
  const blink = blinkAt < 0.045 ? Math.sin((blinkAt / 0.045) * Math.PI) : 0;

  o[k] = w.x;
  o[k + 1] = w.y;
  o[k + 2] = w.z ?? 20;
  o[k + 3] = w.s;
  o[k + 4] = yaw + sway * 0.035;
  o[k + 5] = sway * 0.014;
  o[k + 10] = 1;
  o[k + 11] = 1;
  o[k + 13] = nod * 0.02;
  o[k + 14] = look * 0.1 + sway * 0.05;
  o[k + 15] = sway * 0.025;
  o[k + 17] = Math.sin(beat * 1.9) * 0.0028;

  // Hands, seen from the front of the body: right-hand side of the picture is +x
  let a: [number, number, number] = [-0.158, 0.352 + nod * 0.003, 0.035];
  let b: [number, number, number] = [0.158, 0.352 - nod * 0.003, 0.035];
  let mood = 0.55;
  let mouth = 0;
  let prop = 0;
  const reach = (p: [number, number, number]) => {
    if (side < 0) a = [-p[0], p[1], p[2]];
    else b = p;
  };
  /** A target given in the picture, for a body that is turned */
  const aim = (x: number, y: number, z: number): [number, number, number] => [
    Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw) * side), y, x * Math.sin(yaw) * side + z * Math.cos(yaw),
  ];
  if (act === 'worry') {
    a = [-0.118, 0.925 + nod * 0.006, 0.05];
    b = [0.118, 0.925 - nod * 0.006, 0.05];
    mood = -1;
    o[k + 13] = 0.1 + nod * 0.02;
    o[k + 14] += Math.sin(beat * 2.1) * 0.07;
    o[k + 16] = 0.03;
  } else if (act === 'tablet') {
    a = [-0.079, 0.535 + nod * 0.003, 0.158];
    b = [0.079, 0.535 + nod * 0.003, 0.158];
    prop = 2;
    o[k + 13] = 0.13 + nod * 0.03;
  } else if (act === 'phone') {
    reach([0.136, 0.822, 0.022]);
    prop = 1;
    mouth = phrase * syllable * 0.7;
    o[k + 15] -= side * 0.06;
  } else if (act === 'point') {
    reach(aim(0.345, 0.715 + nod * 0.006, 0.1));
    mood = 0.8;
  } else if (act === 'raise') {
    reach([0.225 + Math.sin(beat * 5.2) * 0.022, 0.95, 0.05]);
    mood = 1;
    mouth = 0.18;
  } else if (act === 'lie') {
    a = [-0.045, 0.53, 0.095];
    b = [0.05, 0.5, 0.095];
    o[k + 5] = 0;
    o[k + 14] = 0.25 + sway * 0.06;
  } else if (act === 'talk') {
    const wave = Math.sin(beat * 2.3) * phrase;
    a = [-0.15 - wave * 0.02, 0.5 + wave * 0.03, 0.15];
    b = [0.16 + wave * 0.02, 0.535 - wave * 0.035, 0.155];
    mouth = phrase * syllable * 0.8;
    mood = 0.7;
  }
  if (w.walk !== undefined) {
    const p = w.walk;
    for (const s of [0, 1]) {
      const q = p + s * Math.PI;
      o[g + 15 + s * 2] = Math.sin(q) * 0.42;
      o[g + 16 + s * 2] = Math.max(0, Math.cos(q)) * 0.75 + 0.06;
    }
    a = [-0.16, 0.37, 0.03 - Math.sin(p) * 0.09];
    b = [0.16, 0.37, 0.03 + Math.sin(p) * 0.09];
    o[k + 1] -= Math.abs(Math.cos(p)) * w.s * 0.012;
  }
  o.set(w.top, g);
  o.set(legs, g + 3);
  o.set(a, g + 6);
  o.set(b, g + 9);
  o[g + 12] = w.mood ?? mood;
  o[g + 13] = mouth;
  o[g + 14] = Math.max(blink, act === 'tablet' ? 0.2 : 0);
  // Eyes rest on something for a while, then move on
  o[k + 6] = look * 0.35 + Math.round(Math.sin(beat * 0.6) * 1.2) * 0.45;
  o[k + 7] = act === 'tablet' ? -0.8 : 0;
  o[g + STRIDE] = w.who;
  o[g + STRIDE + 1] = prop;
  o[g + STRIDE + 2] = side;
  o[g + STRIDE + 3] = act === 'lie' ? 1 : 0;
};

export const nobody = (o: Float32Array, fromSlot: number) => hide(o, CAST + fromSlot * SPAN, PROPS);
export const nothing = (o: Float32Array, from = 0) => hide(o, PROPS + from, TOTAL);

