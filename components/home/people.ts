/**
 * The people of the site: modelled heads, hair, clothes and hands on a small
 * skeleton. The models come from scripts/bake-people.mjs. A scene only says
 * where somebody stands, where they look and what they do (see kit.ts); the
 * arms and legs are worked out here, so they always stay joined.
 */
import { CAST_V, SHADOW_F } from './light';
import { CAST, CREW, PEOPLE, RGB, SPAN, STRIDE, hex } from './kit';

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

/* ---- drawing ---- */

const VERT = `#version 300 es
layout(location=0) in vec3 P;
layout(location=1) in vec3 N;
layout(location=2) in vec2 K; // bone, material
layout(location=3) in float open; // how much light reaches the spot
uniform vec4 bone[48];
uniform vec4 root; uniform vec2 tilt; uniform vec2 view; uniform float q; uniform vec3 shape;
out vec3 n; out vec3 rest; out float ao; flat out int mat; flat out int part;
${CAST_V}
void main(){
  int b=int(K.x+.5)*3; vec4 h=vec4(P/q,1.);
  rest=h.xyz; mat=int(K.y+.5); part=b/3; ao=open;
  // No two people are built the same
  if(part==2){ h.x*=shape.x; h.y=.755+(h.y-.755)*shape.y; } else if(part<2) h.x*=shape.z;
  vec3 p=vec3(dot(bone[b],h),-dot(bone[b+1],h),dot(bone[b+2],h))*root.w;
  vec3 m=vec3(dot(bone[b].xyz,N),-dot(bone[b+1].xyz,N),dot(bone[b+2].xyz,N));
  float cy=cos(tilt.y), sy=sin(tilt.y), cx=cos(tilt.x), sx=sin(tilt.x);
  p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
  m=vec3(m.x*cy+m.z*sy,m.y,-m.x*sy+m.z*cy); n=vec3(m.x,m.y*cx-m.z*sx,m.y*sx+m.z*cx);
  float k=${EYE}./(${EYE}.-root.z);
  vec2 at=root.xy+p.xy*k*(1.+p.z/${EYE}.);
  gl_Position=seen(at,root.z+p.z,view,true);
}`;

/** Each part of a person only runs its own code: a sleeve does not have to work out a face */
const frag = (parts: string) => `#version 300 es
${parts.split(' ').map((x) => `#define ${x}`).join('\n')}
precision highp float; precision highp int;
in vec3 n; in vec3 rest; in float ao; flat in int mat; flat in int part;
uniform vec3 paint[12]; uniform vec3 iris; uniform vec2 extra; /* freckles, knitted */ uniform vec2 light;
uniform vec4 mood;  // smile, mouth open, eyelids, grey
uniform vec4 gaze;  // look x y, beard, lashes
uniform float here; // people fade in as they walk in
out vec4 o;
${SHADOW_F}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){
  vec3 N=normalize(n);
  vec3 base=paint[mat];
  float gloss=0., wet=0.;
  if(mat==0){
#ifdef FACE
    if(part==2&&rest.z>.015){
      vec2 f=(rest.xy-vec2(0.,.862))/.112;
      float px=max(fwidth(f.x),fwidth(f.y))+.004;
      #define ON(d) (1.-smoothstep(-px,px,d))
      vec2 m=vec2(abs(f.x),f.y); float sd=f.x<0.?-1.:1.;
      // Warm cheeks, nose and ears
      base=mix(base,base*vec3(1.10,.80,.76),.42*exp(-dot((m-vec2(.60,-.34))*vec2(1.,1.25),(m-vec2(.60,-.34))*vec2(1.,1.25))*13.));
      base=mix(base,base*vec3(1.05,.86,.82),.35*exp(-dot(f-vec2(0.,-.24),f-vec2(0.,-.24))*40.));
      if(extra.x>.5){
        vec2 c=f*17.; vec2 id=floor(c); vec2 r=vec2(hash(id),hash(id+7.3)); float at_=exp(-dot((m-vec2(.36,-.24))*vec2(1.3,2.6),(m-vec2(.36,-.24))*vec2(1.3,2.6))*3.);
        base=mix(base,base*vec3(.80,.62,.52),(1.-smoothstep(.10,.24,length(fract(c)-.25-.5*r)))*step(.42,hash(id+3.1))*at_*.75);
      }
      // Beard shadow
      float jaw=smoothstep(-.34,-.62,f.y+.22*m.x*m.x-.05)*(1.-smoothstep(.0,.05,.15-length((f-vec2(0.,-.60))*vec2(.62,1.2))));
      vec2 th=(f-vec2(0.,-.43+m.x*-.14))*vec2(3.4,11.); float tash=exp(-dot(th,th));
      base=mix(base,base*.45+paint[1]*.35,gaze.z*max(jaw,tash*.8)*smoothstep(.015,.075,rest.z));
      // Eyes
      vec2 e=m-vec2(.405,.005); float open=1.-mood.z;
      float rx=.168, top_=.165*open, low=.118*open;
      // An almond: a higher curve above than below, a little lifted outside
      float k=e.x/rx, arch=max(0.,1.-k*k), y=e.y-k*.018;
      float up_=top_*pow(arch,.62), dn=low*pow(arch,.72);
      float white=max(y-up_,-y-dn); white=max(white,abs(e.x)-rx);
      vec2 g=vec2(f.x-sd*.405,f.y-.012)-gaze.xy*vec2(.05,.045);
      float inn=ON(white);
      // Soft hollow around the eye, crease above the lid
      base=mix(base,base*vec3(.74,.62,.62),exp(-pow(max(white,0.)*13.,2.))*.62*(1.-inn));
      float fold=abs(y-up_-.055)-.006; base=mix(base,base*vec3(.62,.50,.50),ON(fold)*smoothstep(1.,.55,abs(k))*.5*open);
      vec3 eye=vec3(.965,.955,.97)*(.72+.28*smoothstep(.16,-.03,y));
      eye=mix(eye,vec3(.86,.62,.60),smoothstep(-.80,-1.05,k)*.7);
      float ir=length(g), ang=atan(g.y,g.x);
      vec3 ring_=iris*(.72+.55*smoothstep(.03,-.10,g.y)+.10*sin(ang*17.)*smoothstep(.05,.09,ir));
      ring_=mix(ring_,iris*.28,smoothstep(.088,.118,ir));
      eye=mix(eye,ring_,ON(ir-.118)); eye=mix(eye,vec3(.025,.015,.025),ON(ir-.056));
      eye=mix(eye,vec3(1.),ON(length(g-vec2(-.04,.05))-.031)+.55*ON(length(g-vec2(.044,-.05))-.015));
      base=mix(base,eye,inn); wet=inn*.5;
      // Lids and lashes
      float lid=max(abs(y-up_)-(.013+gaze.w*.011)*(.55+.45*smoothstep(-1.,.6,k)),abs(e.x)-rx-.004);
      lid=mix(lid,max(abs(y+dn)-.013,abs(e.x)-rx),step(.93,mood.z));
      if(gaze.w>.5) lid=min(lid,min(seg(e,vec2(.140,.075*open),vec2(.222,.128*open+.012))-.013,seg(e,vec2(.105,.115*open),vec2(.168,.178*open+.008))-.010));
      base=mix(base,mix(vec3(.10,.05,.06),paint[1]*.5,.25),ON(lid)*.95);
      base=mix(base,base*vec3(.66,.52,.52),ON(max(abs(y+dn)-.006,abs(e.x)-rx*.9))*.55*open);
      // Brows show the feeling
      float up=mood.x<0.?-mood.x:0.; float glad=max(mood.x,0.);
      vec2 b0=vec2(.215,.310+up*.10+glad*.045), b1=vec2(.40,.362+glad*.055+up*.01), b2=vec2(.59,.288-up*.055+glad*.03);
      float br=min(seg(m,b0,b1),seg(m,b1,b2))-mix(.036,.024,step(.5,gaze.w))*(1.-.6*smoothstep(.36,.60,m.x));
      float hairs=.80+.20*sin((m.x*1.3+m.y)*150.)*smoothstep(1.6,.5,px*150.);
      base=mix(base,mix(paint[1]*mix(.72,.95,step(.5,dot(paint[1],vec3(.34)))),base,.12)*hairs,ON(br)*.95);
      // Mouth
      vec2 c=f-vec2(0.,-.615-.02*glad); float half_=.215+.075*glad-.05*mood.y; float w=c.x/half_;
      float bow=mood.x*(mood.x>0.?.115:.085)*(w*w-.55);
      float gapH=(.018+.135*mood.y+.075*smoothstep(.75,1.,glad))*max(0.,1.-w*w);
      float line=max(abs(c.y-bow+gapH*.35)-gapH-.013,abs(c.x)-half_);
      float lipD=max(abs(c.y-bow+gapH*.35)-gapH-mix(.022,.05,gaze.w)*max(0.,1.-w*w)-.004,abs(c.x)-half_*.94);
      vec3 lip=mix(base*vec3(.86,.62,.60),base*vec3(.92,.40,.44),gaze.w*.8)*(c.y>bow?.86:1.08);
      base=mix(base,lip,ON(lipD)*.82); gloss=.10*ON(lipD);
      vec3 mouth=mix(vec3(.24,.06,.09),vec3(.80,.36,.38),smoothstep(-.02,-.11,c.y-bow+gapH*.3)*step(.03,gapH));
      mouth=mix(mouth,vec3(.97,.95,.94),ON(-(c.y-bow-gapH*.12))*step(.028,gapH)*ON(abs(c.x)-half_*.86));
      base=mix(base,mouth,ON(line));
    }
#endif
    gloss+=.13;
  } else if(mat==1){
#ifdef HAIR
    // Fine strands that follow the head, and light that runs across them
    float a=atan(rest.x,rest.z+.02), fine=smoothstep(1.5,.4,fwidth(a*70.));
    base*=.93+fine*(.10*sin(a*70.+rest.y*26.)+.07*sin(a*31.-rest.y*44.));
    vec3 T=normalize(vec3(.12,1.,0.)-N*dot(N,vec3(.12,1.,0.))); float th=dot(T,normalize(vec3(light.x,light.y,1.6)));
    base+=paint[1]*pow(max(0.,1.-pow(th+.06*sin(a*31.),2.)),26.)*.85*ao;
#endif
    gloss=.22;
  } else if(mat==4||mat==8) gloss=.55; else if(mat==10) gloss=1.3; else if(mat==6) gloss=.25; else gloss=.07;
#ifdef CLOTH
  if((mat==2||mat==9||mat==11||mat==3)&&part!=15){
    // Cloth: a knit for jumpers, a fine weave for the rest
    vec2 c=vec2(part<2?rest.x:atan(rest.x,rest.z)*.035,rest.y);
    float knit=(mat==2||mat==9)?extra.y:0.;
    float ph=mix((c.x+c.y)*900.,c.y*520.+abs(fract(c.x*42.)-.5)*7.,knit);
    base*=1.+mix(.030,.085,knit)*sin(ph)*smoothstep(2.4,.9,fwidth(ph));
  }
#endif
  base=mix(base,vec3(dot(base,vec3(.3,.55,.15)))*vec3(.98,.95,1.06),mood.w);
  vec3 L=normalize(vec3(light,.95));
  float d=dot(N,L), wrap=mat==0?.42:.25;
  float lit=smoothstep(-wrap,1.,d)*mix(.34,1.,sunlight(1.8));
  float open=mix(.38,1.,ao);
  vec3 sky=mix(vec3(.30,.22,.42),vec3(.62,.60,.70),.5-.5*N.y);
  vec3 col=base*(sky*open*.86+vec3(.98,.94,.90)*lit*mix(.62,1.,ao));
  // Light passes a little through skin at the edge of the shade
  if(mat==0) col+=base*vec3(.24,.08,.06)*smoothstep(-.35,.12,d)*(1.-smoothstep(.12,.55,d))*.55;
  if(mat==7) col=mix(base*1.05,vec3(1.),.12);
  vec3 R=2.*N.z*N-vec3(0.,0.,1.);
  float key=smoothstep(mat==1?.60:.80,.97,dot(R,normalize(vec3(light.x*.9,light.y-.25,.62))));
  col+=key*(gloss*(mat==1?base*1.6+.10:vec3(.55))+wet);
  float rim=pow(1.-clamp(N.z,0.,1.),2.6)*open;
  col+=rim*mix(vec3(.24,.20,.36),base,.35)*(.55-.35*N.y);
  // Bright places keep their colour
  vec3 hi=.72+.28*(1.-exp(-(col-.72)/.28)); col=mix(col,hi,step(.72,col));
  o=vec4(col*here,here);
}`;

interface Model {
  q: number;
  data: ArrayBuffer;
  index: Uint32Array;
  parts: Map<string, [number, number]>;
}

let model: Promise<Model | null> | null = null;
/** Loaded once and shared by every page */
export const loadPeople = () => {
  model ??= (async () => {
    try {
      const res = await fetch('/models/people.bin');
      if (!res.ok || !res.body) return null;
      const raw = new Uint8Array(await res.arrayBuffer());
      // Some servers unpack the file on the way
      const zipped = raw[0] === 0x1f && raw[1] === 0x8b;
      const all = zipped
        ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
        : raw;
      const size = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
      const head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + size))) as {
        q: number; points: number; indices: number; parts: Array<[string, number, number, number, number]>;
      };
      const n = head.points;
      const data = new ArrayBuffer(n * 12);
      const i16 = new Int16Array(data);
      const i8 = new Int8Array(data);
      const u8 = new Uint8Array(data);
      let p = 4 + size;
      for (let c = 0; c < 3; c++, p += n * 2) for (let i = 0, was = 0; i < n; i++) i16[i * 6 + c] = was = (was + all[p + i] + (all[p + n + i] << 8)) & 0xffff;
      for (let c = 0; c < 3; c++, p += n) for (let i = 0, was = 0; i < n; i++) i8[i * 12 + 8 + c] = was = (was + all[p + i]) & 255;
      for (const at of [11, 7, 6]) {
        for (let i = 0, was = 0; i < n; i++) u8[i * 12 + at] = was = (was + all[p + i]) & 255;
        p += n;
      }
      const m = head.indices;
      const index = new Uint32Array(m);
      for (let i = 0, was = 0; i < m; i++) {
        const z = all[p + i] | (all[p + m + i] << 8) | (all[p + 2 * m + i] << 16);
        index[i] = was += z & 1 ? -((z + 1) >> 1) : z >> 1;
      }
      return { q: head.q, data, index, parts: new Map(head.parts.map((x) => [x[0], [x[3], x[4]]])) };
    } catch {
      return null; // the scenes still work with simple figures
    }
  })();
  return model;
};

const WHITE = hex('#F4F1FA');
const DARK = hex('#1D1230');
const SCREEN = hex('#8FD0F7');
const GOLD = hex('#E7B85C');

export const crewPainter = (gl: WebGL2RenderingContext, build: (vs: string, fs: string) => WebGLProgram, m: Model) => {
  const programs = ['FACE', 'HAIR CLOTH', 'CLOTH'].map((x) => build(VERT, frag(x)));
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 8);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, false, 12, 6);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.UNSIGNED_BYTE, true, 12, 11);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.index, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  const names = ['bone', 'root', 'tilt', 'view', 'q', 'paint', 'light', 'mood', 'gaze', 'shape', 'iris', 'extra', 'here'];
  const places = programs.map((p) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)])));
  const colours = new Float32Array(36);
  const set = (i: number, c: RGB | Float32Array) => colours.set(c, i * 3);

  const lit = programs.map((p) => ({ p, lamp: gl.getUniformLocation(p, 'lamp'), slope: gl.getUniformLocation(p, 'slope'), rich: gl.getUniformLocation(p, 'rich') }));

  const paint = (rows: Float32Array, bones: Float32Array[], grown: number, vw: number, ch: number, lx: number, ly: number) => {
    gl.bindVertexArray(vao);
    for (let slot = 0; slot < CREW; slot++) {
      const k = (CAST + slot * SPAN) * STRIDE;
      const g = k + STRIDE;
      const s = rows[k + 3] * grown;
      if (s < 2 || rows[k + 11] < 0.02) continue;
      const who = PEOPLE[Math.max(0, Math.min(PEOPLE.length - 1, Math.round(rows[g + STRIDE])))];
      const top = rows.subarray(g, g + 3);
      set(0, who.skin);
      set(1, who.hairColour);
      set(2, top);
      set(3, rows.subarray(g + 3, g + 6));
      set(4, DARK);
      set(5, WHITE);
      set(6, who.accent);
      set(7, SCREEN);
      set(8, DARK);
      set(9, who.body === 3 ? WHITE : top);
      set(10, GOLD);
      set(11, who.scarf);
      const prop = Math.round(rows[g + STRIDE + 1]);
      const rest = [`body${who.body}`, who.sleeves ? 'armsLong' : 'armsRolled', 'hands', 'legs', ...who.wears];
      if (prop) rest.push(prop === 2 ? 'tablet' : 'phone');
      [['head'], [`hair${who.hair}`], rest].forEach((list, i) => {
        const at = places[i];
        gl.useProgram(programs[i]);
        gl.uniform2f(at.view, vw, ch);
        gl.uniform2f(at.light, lx, ly);
        gl.uniform1f(at.q, m.q);
        gl.uniform1f(at.here, Math.min(1, rows[k + 11]));
        gl.uniform3fv(at.shape, who.shape);
        gl.uniform3fv(at.iris, who.eyes);
        gl.uniform2f(at.extra, who.freckles, who.body === 1 || who.body === 5 ? 1 : 0);
        gl.uniform4fv(at.bone, bones[slot]);
        gl.uniform4f(at.root, rows[k], rows[k + 1], rows[k + 2], s);
        gl.uniform2f(at.tilt, rows[k + 18], rows[k + 19]);
        gl.uniform3fv(at.paint, colours);
        gl.uniform4f(at.mood, rows[g + 12], rows[g + 13], rows[g + 14], rows[k + 12]);
        gl.uniform4f(at.gaze, rows[k + 6], rows[k + 7], who.beard, who.lashes);
        for (const name of list) {
          const [from, count] = m.parts.get(name)!;
          gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, from * 4);
        }
      });
    }
    gl.bindVertexArray(null);
  };
  return { lit, paint };
};
