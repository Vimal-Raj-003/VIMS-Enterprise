/**
 * Things that people know from life: a car, a phone, a bed, a tooth.
 * Shapes come from public/models (scripts/bake-*.mjs, scripts/car.py), the
 * colours are the site's own. Everything lies under the same lamp as the people.
 */
import { CAST_V, ROOM_F, SHADOW_F } from './light';
import { EYE, unpack } from './crew';
import type { Held } from './crew';
import { CAST, PROPS, SILVER, SPAN, STRIDE, THINGS, TOTAL } from './kit';

/** Which file a thing is in */
const FILE: Record<string, string> = { phone: 'gadgets', tablet: 'gadgets', bed: 'gadgets', blanket: 'gadgets', car: 'car', wheel: 'car' };
const fileOf = (name: string) => FILE[name] ?? 'clinic';

interface Pack { q: number; data: ArrayBuffer; index: Uint32Array; parts: Map<string, [number, number]> }
const packs = new Map<string, Promise<Pack | null>>();
const BYTES = 12;
const loadPack = (name: string) => {
  const known = packs.get(name);
  if (known) return known;
  const job = (async (): Promise<Pack | null> => {
    try {
      const file = await unpack(`/models/${name}.bin`);
      if (!file) return null;
      const head = file.head as unknown as { q: number; points: number; indices: number; parts: Array<[string, number, number, number, number]> };
      const { all } = file;
      const n = head.points;
      const data = new ArrayBuffer(n * BYTES);
      const i16 = new Int16Array(data);
      const u8 = new Uint8Array(data);
      let p = file.at;
      for (let c = 0; c < 3; c++, p += n * 2) for (let i = 0, was = 0; i < n; i++) i16[i * 6 + c] = was = (was + all[p + i] + (all[p + n + i] << 8)) & 0xffff;
      for (const at of [6, 7, 8, 9, 10, 11]) {
        for (let i = 0, was = 0; i < n; i++) u8[i * BYTES + at] = was = (was + all[p + i]) & 255;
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
      return null;
    }
  })();
  packs.set(name, job);
  return job;
};

const VERT = `#version 300 es
layout(location=0) in vec3 P;
layout(location=1) in vec3 N;
layout(location=2) in float open;
layout(location=3) in float M;
uniform mat3 turn; uniform vec3 move; uniform float q; // turn and place of the thing in its own space
uniform vec4 root; uniform vec2 tilt; uniform vec2 view; uniform vec2 middle; // of the scene: the eye is straight in front of it
out vec3 n; out vec3 own; out float ao; flat out int mat;
${CAST_V}
void main(){
  own=P/q; mat=int(M+.5); ao=open;
  vec3 p=(turn*own+move)*root.w, m=turn*N;
  p.y=-p.y; m.y=-m.y;
  float cy=cos(tilt.y), sy=sin(tilt.y), cx=cos(tilt.x), sx=sin(tilt.x);
  p=vec3(p.x*cy+p.z*sy,p.y,-p.x*sy+p.z*cy); p=vec3(p.x,p.y*cx-p.z*sx,p.y*sx+p.z*cx);
  m=vec3(m.x*cy+m.z*sy,m.y,-m.x*sy+m.z*cy); m=vec3(m.x,m.y*cx-m.z*sx,m.y*sx+m.z*cx);
  n=vec3(m.x,-m.y,m.z);
  vec2 at=middle+((root.xy-middle)*(${EYE}.-root.z)/${EYE}.+p.xy)*${EYE}./(${EYE}.-root.z-p.z);
  gl_Position=seen(at,root.z+p.z,view,true);
}`;

const FRAG = `#version 300 es
precision highp float; precision highp int;
in vec3 n; in vec3 own; in float ao; flat in int mat;
uniform vec3 paint; uniform vec2 light; uniform vec3 look; // grey, 1 for the pass with the glass, lamps on
uniform float here;
out vec4 o;
${SHADOW_F}
${ROOM_F}
vec3 lin(vec3 c){return c*(c*(c*.305306011+.682171111)+.012522878);}
void main(){
  bool glass=mat==12||mat==1;
  if(glass!=(look.y>.5)) discard;
  if(lamp.w>.5){ o=vec4(1.); return; }
  vec3 N=normalize(n); if(N.z<0.) N=-N;
  vec3 own_=lin(paint);
  // colour, roughness, how much of a mirror, clear coat
  vec3 base=vec3(.8); float rough=.5, metal=0., coat=0., a=1.; vec3 glow=vec3(0.);
  if(mat==0){ base=vec3(.90,.88,.83); rough=.22; coat=.6; }
  else if(mat==1){ base=own_; rough=.06; coat=1.; a=.55; }
  else if(mat==2){ base=vec3(.80,.78,.80); rough=.24; metal=1.; }
  else if(mat==3){ base=vec3(.035,.03,.05); rough=.55; }
  else if(mat==4){ base=vec3(.86,.85,.88); rough=.6; }
  else if(mat==5){ base=own_; rough=.38; coat=.25; }
  else if(mat==6){ base=vec3(.80,.78,.84); rough=.3; coat=.3; }
  else if(mat==7){ base=vec3(.9); glow=mix(vec3(.55),vec3(.45,.85,1.5),look.z); }
  else if(mat==8){ base=vec3(.02); rough=.1; coat=1.; glow=mix(vec3(.10,.16,.30),vec3(.42,.66,.95),smoothstep(-.5,.5,own.y))*look.z; }
  else if(mat==9){ base=vec3(.016,.014,.022); rough=.35; coat=.35; }
  else if(mat==10){ base=own_; rough=.36; metal=.55; coat=1.; }
  else if(mat==11){ base=vec3(.022,.018,.032); rough=.3; metal=.3; coat=1.; }
  else if(mat==12){ base=vec3(.012,.012,.02); rough=.04; coat=1.; a=.84; }
  else if(mat==13){ base=vec3(.72,.72,.76); rough=.16; metal=1.; }
  else if(mat==14){ base=vec3(.018,.017,.020); rough=.78; }
  else if(mat==15){ base=vec3(.55,.58,.62); rough=.1; coat=1.; glow=vec3(2.6,2.35,1.9)*look.z; }
  else if(mat==16){ base=vec3(.35,.006,.012); rough=.18; coat=1.; glow=vec3(1.7,.05,.08)*look.z; }
  else if(mat==18){ base=own_; rough=.92; }
  else { base=vec3(.10,.085,.12); rough=.7; }
  vec3 L=normalize(vec3(light.x,-light.y,.95));
  float sun=mix(.12,1.,sunlight(1.6)), d=dot(N,L), open=ao*ao, nv=clamp(N.z,0.,1.);
  vec3 sky=mix(vec3(.17,.13,.20),vec3(.52,.55,.68),.5+.5*N.y)+vec3(.16)*nv;
  float wrap=mat==0?.35:0.;
  vec3 col=base*(1.-metal)*(sky*open+vec3(1.9,1.8,1.68)*max(0.,(d+wrap)/(1.+wrap))*sun*mix(.6,1.,open));
  if(mat==0) col+=vec3(.12,.09,.07)*pow(1.-nv,2.)*open;
  vec3 R=vec3(0.,0.,-1.)+2.*N.z*N;
  float shut=mix(.12,1.,open)*mix(.55,1.,sun);
  float fres=pow(1.-nv,5.)*smoothstep(.45,.95,ao); // the gap between two panels stays dark
  vec3 F0=mix(vec3(.04),base,metal);
  col+=roomLight(R,rough)*(F0+(max(vec3(1.-rough),F0)-F0)*fres)*shut;
  if(coat>0.) col+=roomLight(R,.02)*(.045+.95*fres)*coat*shut;
  vec3 H=normalize(L+vec3(0.,0.,1.)); float nh=max(dot(N,H),0.);
  float r2=max(rough*rough,.02), q_=nh*nh*(r2*r2-1.)+1.;
  col+=mix(vec3(.04),base,metal)*min(r2*r2/(q_*q_)*.6,9.)*max(d,0.)*sun*1.6;
  col+=glow;
  col=mix(col,vec3(dot(col,vec3(.25,.6,.15)))*vec3(.96,.95,1.06),look.x);
  col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
  col=mix(1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,12.92*col,step(col,vec3(.0031308)));
  if(glass) a=clamp(a+fres*.5+dot(roomLight(R,.02),vec3(.08)),0.,1.);
  a*=here;
  o=vec4(col*a,a);
}`;

interface Ready { vao: WebGLVertexArrayObject; pack: Pack; since: number }
type M9 = number[];
const rot = (yaw: number, roll: number, pitch: number): M9 => {
  const [cy, sy, cr, sr, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(roll), Math.sin(roll), Math.cos(pitch), Math.sin(pitch)];
  // Columns, as the graphics card wants them: first roll around z, then pitch around x, then yaw around y
  const X = [cr, sr, 0], Y = [-sr, cr, 0], Z = [0, 0, 1];
  return [X, Y, Z].flatMap(([x, y, z]) => {
    const [y1, z1] = [y * cp - z * sp, y * sp + z * cp];
    return [x * cy + z1 * sy, y1, -x * sy + z1 * cy];
  });
};
const ofQuat = ([x, y, z, w]: readonly number[]): M9 => [
  1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w),
  2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w),
  2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y),
];
/** Middle of the car's wheels, as a share of its length; printed by scripts/car.py */
const WHEELS = [[0.2862, 1], [-0.3563, 1], [0.2862, -1], [-0.3563, -1]] as const;
const HUB = [0.0881, 0.2239];
/** Held things as a share of the body's height */
const HELD = ['', 'phone', 'tablet'];
const LONG = [0, 0.083, 0.142];

export const thingPainter = (gl: WebGL2RenderingContext, build: (vs: string, fs: string) => WebGLProgram) => {
  const program = build(VERT, FRAG);
  const u = Object.fromEntries(
    ['turn', 'move', 'q', 'root', 'tilt', 'view', 'middle', 'paint', 'light', 'look', 'here'].map((n) => [n, gl.getUniformLocation(program, n)])
  );
  const ready = new Map<string, Ready>();
  const asked = new Set<string>();
  let alive = true;

  const want = (file: string) => {
    if (asked.has(file)) return;
    asked.add(file);
    loadPack(file).then((pack) => {
      if (!alive || !pack) return;
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, pack.data, gl.STATIC_DRAW);
      for (const [at, n, type, norm, from] of [[0, 3, gl.SHORT, false, 0], [1, 3, gl.BYTE, true, 6], [2, 1, gl.UNSIGNED_BYTE, true, 9], [3, 1, gl.UNSIGNED_BYTE, false, 10]] as const) {
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, n, type, norm, BYTES, from);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, pack.index, gl.STATIC_DRAW);
      gl.bindVertexArray(null);
      ready.set(file, { vao, pack, since: performance.now() });
    });
  };

  const kindOf = (rows: Float32Array, i: number) => (rows[i * STRIDE + 4] === 0 && rows[i * STRIDE + 3] > 1 && rows[i * STRIDE + 11] > 0.02 ? THINGS[Math.round(rows[i * STRIDE + 15])] ?? '' : '');

  /** Fetches what a scene needs before it comes into the window */
  const wantAll = (rows: Float32Array) => {
    for (let i = PROPS; i < TOTAL; i++) {
      const name = kindOf(rows, i);
      if (name) want(fileOf(name));
    }
  };

  const paint = (rows: Float32Array, held: Array<Held | null>, vw: number, ch: number, mx: number, my: number, lx: number, ly: number, casting: boolean) => {
    const list: Array<[string, number, M9, number[], number, number, number, boolean?]> = []; // name, row, turn, move, size, grey, on, in a hand
    held.forEach((h, slot) => {
      if (!h) return;
      const k = (CAST + slot * SPAN) * STRIDE;
      list.push([HELD[h.kind], k, ofQuat(h.turn).map((v) => v * LONG[h.kind] * h.size), h.at, rows[k + 3], rows[k + 12], 1, true]);
    });
    for (let i = PROPS; i < TOTAL; i++) {
      const name = kindOf(rows, i);
      if (!name) continue;
      const k = i * STRIDE;
      const yaw = rows[k + 6];
      const grey = rows[k + 17];
      if (name === 'car') {
        // Four wheels turn with the way it has gone (kept in the roll of the row)
        const m = rot(yaw, 0, 0);
        const bob = rows[k + 16];
        list.push(['car', k, m, [0, bob, 0], rows[k + 3], grey, 1 - grey]);
        for (const [x, side] of WHEELS) {
          const z = HUB[1] * side;
          const w = rot(0, (side > 0 ? 1 : -1) * rows[k + 7], 0);
          const s = side < 0 ? w : w.map((v, n) => (n % 3 === 1 ? v : -v)); // turned round for the far side
          const all = [0, 1, 2].flatMap((c) => [0, 1, 2].map((r) => m[r] * s[c * 3] + m[3 + r] * s[c * 3 + 1] + m[6 + r] * s[c * 3 + 2]));
          list.push(['wheel', k, all, [m[0] * x + m[6] * z, HUB[0], m[2] * x + m[8] * z], rows[k + 3], grey, 1]);
        }
      } else list.push([name, k, rot(yaw, rows[k + 7], rows[k + 16]), [0, 0, 0], rows[k + 3], grey, 1 - grey]);
    }
    if (!list.length) return;
    gl.useProgram(program);
    gl.uniform2f(u.view, vw, ch);
    gl.uniform2f(u.middle, mx, my);
    gl.uniform2f(u.light, lx, ly);
    for (const clear of casting ? [0] : [0, 1]) {
      if (clear) gl.depthMask(false);
      for (const [name, k, turn, move, size, grey, on, inHand] of list) {
        const file = fileOf(name);
        const r = ready.get(file);
        if (!r) {
          want(file);
          continue;
        }
        const part = r.pack.parts.get(name);
        if (!part) continue;
        gl.bindVertexArray(r.vao);
        gl.uniformMatrix3fv(u.turn, false, turn);
        gl.uniform3fv(u.move, move);
        gl.uniform1f(u.q, r.pack.q);
        gl.uniform4f(u.root, rows[k], rows[k + 1], rows[k + 2], size);
        gl.uniform2f(u.tilt, rows[k + 18], rows[k + 19]);
        if (inHand) gl.uniform3fv(u.paint, SILVER);
        else gl.uniform3f(u.paint, rows[k + 12], rows[k + 13], rows[k + 14]);
        gl.uniform3f(u.look, grey, clear, on);
        gl.uniform1f(u.here, Math.min(1, rows[k + 11]) * Math.min(1, (performance.now() - r.since) / 500));
        gl.drawElements(gl.TRIANGLES, part[1], gl.UNSIGNED_INT, part[0] * 4);
      }
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);
  };
  return {
    lit: { p: program, lamp: gl.getUniformLocation(program, 'lamp'), slope: gl.getUniformLocation(program, 'slope'), rich: gl.getUniformLocation(program, 'rich') },
    want, wantAll, paint,
    stop: () => { alive = false; },
  };
};
