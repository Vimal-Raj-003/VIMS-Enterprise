import {
  CAST, COUNT, CREW, GROOVE, PROPS, SPAN, STRIDE, TOTAL,
  SceneState, SiteLayout, StageName, write,
} from './formations';
import { THINGS } from './kit';
import { SKELETON, pose } from './people';
import { crewPainter } from './crew';
import { thingPainter } from './things';
import { CAST_V, SHADOW_F, SHADOW_SIZE, SOFT_F } from './light';

/** Same distance as the CSS perspective of the labels, so both tilt together */
const EYE = 1400;

const INST = `
layout(location=2) in vec4 A; // x y z halfLength
layout(location=3) in vec4 B; // radius thickness angle tilt
layout(location=4) in vec4 C; // cut cutAngle shadow alpha
layout(location=5) in vec4 D; // r g b metal
layout(location=6) in vec4 E; // matte grey groupTiltX groupTiltY
uniform vec2 view;`;

const BODY_V = `#version 300 es
layout(location=0) in vec4 a0; // direction, how far out, which end
layout(location=1) in vec3 a1; // height, normal out, normal up
${INST}
out vec3 n; out vec2 l; flat out vec4 vb; flat out vec4 vd; flat out vec4 ve; flat out float va;
${CAST_V}
void main(){
  float r=B.x, h=A.w;
  vec2 core=vec2(a0.w*h,0.), rim=core+a0.xy*r, dir=a0.xy;
  l=mix(core,rim,a0.z);
  float c=cos(B.z), s=sin(B.z); mat2 m=mat2(c,s,-s,c);
  core=m*core; rim=m*rim; dir=m*dir;
  if(C.x<9000.){
    vec2 q=vec2(cos(C.y),sin(C.y));
    // Trim along the capsule, so its long edges stay straight as in the logo
    vec2 along=vec2(c,s); float lean=dot(along,q); lean=abs(lean)<.2?.2*sign(lean+1e-5):lean;
    float over=dot(rim,q)-C.x;
    if(over>0.){ rim-=along*over/lean; dir=normalize(mix(dir,q,smoothstep(0.,r*.25,over))+1e-4); }
    float in_=dot(core,q)-(C.x-r*.62);
    if(in_>0.) core-=along*in_/lean;
  }
  float thick=r*B.y;
  vec3 p=vec3(mix(core,rim,a0.z), a1.x*thick);
  vec3 N=normalize(vec3(dir*a1.y, a1.z));
  // end-over-end tumble while flying
  vec3 ax=vec3(-s,c,0.); float ct=cos(B.w), st=sin(B.w);
  p=p*ct+cross(ax,p)*st+ax*dot(ax,p)*(1.-ct);
  N=N*ct+cross(ax,N)*st+ax*dot(ax,N)*(1.-ct);
  float cy=cos(E.w), sy=sin(E.w), cx=cos(E.z), sx=sin(E.z);
  p=vec3(p.x*cy+p.z*sy, p.y, -p.x*sy+p.z*cy); p=vec3(p.x, p.y*cx-p.z*sx, p.y*sx+p.z*cx);
  N=vec3(N.x*cy+N.z*sy, N.y, -N.x*sy+N.z*cy); N=vec3(N.x, N.y*cx-N.z*sx, N.y*sx+N.z*cx);
  float k=${EYE}./(${EYE}.-A.z);
  vec2 at=A.xy+p.xy*k*(1.+p.z/${EYE}.);
  n=N; vb=vec4(h,r,0.,0.); vd=D; ve=E; va=C.w;
  gl_Position=seen(at,A.z+p.z,view,B.x>.05&&C.w>.3);
}`;

const BODY_F = `#version 300 es
precision highp float;
in vec3 n; in vec2 l; flat in vec4 vb; flat in vec4 vd; flat in vec4 ve; flat in float va;
uniform vec2 light;
out vec4 o;
${SHADOW_F}
/** The room as a shiny surface sees it: a wide soft lamp above, a window at the side, plum below */
vec3 studio(vec3 R){
  float up=-R.y;
  vec3 c=mix(vec3(.17,.10,.30),vec3(.50,.52,.74),smoothstep(-.5,.9,up));
  float lamp=smoothstep(.46,.74,up)*smoothstep(.95,.55,abs(R.x-light.x*.5))*smoothstep(-.35,.45,R.z+.3);
  float side=smoothstep(-.50,-.92,R.x)*smoothstep(.75,.05,abs(R.y+.12));
  return c+lamp*vec3(1.05,1.03,1.08)+side*vec3(.42,.34,.62);
}
void main(){
  if(va<.004||vb.y<.05) discard;
  vec3 N=normalize(vec3(n.xy,max(n.z,0.)+1e-4));
  vec3 base=vd.rgb;
  if(vd.a>.01){
    float t=clamp(l.x/(vb.x+vb.y)*.5+.5,0.,1.);
    vec3 st=mix(mix(vec3(.97,.95,.98),vec3(.33,.24,.52),smoothstep(.12,.46,t)),vec3(.71,.81,.89),smoothstep(.48,.86,t));
    base=mix(base,st,vd.a);
  }
  float g=dot(base,vec3(.3,.55,.15));
  base=mix(base,vec3(.60,.57,.68)*(.62+g*.6),ve.y*.92);
  vec3 L=normalize(vec3(light,.9));
  float d=dot(N,L), sun=sunlight(2.2);
  float open=.5-.5*N.y;
  vec3 col=base*(mix(vec3(.36,.31,.50),vec3(.60,.59,.63),open)+vec3(.66,.645,.62)*smoothstep(-.35,.92,d)*mix(.44,1.,sun));
  // Light that has gone through the edge of the capsule
  col+=base*base*.22*smoothstep(.75,.1,N.z)*open;
  vec3 R=2.*N.z*N-vec3(0.,0.,1.);
  float shine=1.-ve.x*.80;
  float edge=.055+.60*pow(1.-N.z,4.);
  vec3 room=studio(R);
  col=mix(col,room,edge*shine*.75)+max(room-.60,0.)*shine*.62*mix(.35,1.,sun);
  // Bright places keep their colour instead of burning out
  col=mix(col,.80+.20*(1.-exp(-(col-.80)/.20)),step(.80,col));
  o=vec4(col*va,va);
}`;

const SHADE_V = `#version 300 es
layout(location=0) in vec2 q;
${INST}
out vec2 p; flat out vec4 va; flat out vec4 vb; flat out vec4 vc; flat out float soft;
void main(){
  float r=B.x, lift=max(A.z,0.); soft=r*.75+4.+lift*.45;
  vec2 e=vec2(A.w+r+soft, r+soft);
  float c=cos(B.z), s=sin(B.z);
  p=mat2(c,s,-s,c)*(q*e);
  vec2 at=A.xy+p+vec2(-.30,.42)*min(r,44.)+vec2(-.22,.34)*lift;
  va=A; vb=B; vc=C;
  gl_Position=vec4(at.x/view.x*2.-1., 1.-at.y/view.y*2., 0., 1.);
}`;

const SHADE_F = `#version 300 es
precision highp float;
in vec2 p; flat in vec4 va; flat in vec4 vb; flat in vec4 vc; flat in float soft;
out vec4 o;
void main(){
  float r=vb.x, h=va.w; if(r<.05||vc.z<.01||vc.w<.01) discard;
  float c=cos(vb.z), s=sin(vb.z); vec2 l=mat2(c,-s,s,c)*p;
  float d=length(vec2(max(abs(l.x)-h,0.),l.y))-r;
  if(vc.x<9000.) d=max(d,dot(p,vec2(cos(vc.y),sin(vc.y)))-vc.x);
  float a=1.-smoothstep(-r*.55,soft,d);
  o=vec4(.055,.015,.13,1.)*(a*a*.44*vc.z*vc.w/(1.+max(va.z,0.)*.006));
}`;

/** The floor: a pool of light, the shadows of everything above it, and a dark touch under each foot */
const FLOOR_V = `#version 300 es
layout(location=0) in vec2 q;
uniform vec2 view; uniform vec4 at_; // centre, half width, height of the floor
uniform vec4 turn; // tilt x, tilt y, distance
out vec2 w;
${CAST_V}
void main(){
  vec3 p=vec3(q.x*at_.z, at_.w, mix(-300.,230.,q.y*.5+.5)); w=p.xz;
  float cy=cos(turn.y), sy=sin(turn.y), cx=cos(turn.x), sx=sin(turn.x);
  p=vec3(p.x*cy+p.z*sy, p.y, -p.x*sy+p.z*cy);
  p=vec3(p.x, p.y*cx-p.z*sx, p.y*sx+p.z*cx+turn.z);
  float k=(${EYE}.-p.z)/${EYE}.;
  gl_Position=seen(at_.xy+p.xy/k,p.z,view,true); gl_Position.xyz*=k; gl_Position.w=k; gl_Position.z=0.;
}`;
const FLOOR_F = `#version 300 es
precision highp float;
in vec2 w; uniform vec4 at_; uniform vec3 feet[3]; uniform vec3 power; // light, shadow, where the floor begins
out vec4 o;
${SHADOW_F}
${SOFT_F}
void main(){
  vec2 e=vec2(w.x/at_.z, (w.y+20.)/250.);
  float far=dot(e,e);
  if(far>1.) discard;
  float fade=(1.-far)*(1.-far);
  float touch=0.;
  for(int i=0;i<3;i++) if(feet[i].z>1.){ vec2 d=(w-feet[i].xy)/(feet[i].z*vec2(.105,.062)); touch=max(touch,exp(-dot(d,d))); }
  float here=smoothstep(power.z-30.,power.z+50.,w.y);
  float dark=here*max((1.-softly(fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453)*.5))*.58*smoothstep(0.,.45,1.-far),touch*.5)*power.y;
  float glow=here*fade*power.x*(1.-dark);
  o=vec4(vec3(.055,.015,.13)*dark+vec3(glow),min(1.,dark+glow));
}`;

const CAR = THINGS.indexOf('car');
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
/** A weight on a spring that never overshoots: movement starts and ends softly, however the wheel steps */
interface Spring { at: number; speed: number }
const pull = (p: Spring, goal: number, dt: number, stiff: number, lead: number) => {
  const to = Math.max(p.at - lead, Math.min(p.at + lead, goal));
  const n = Math.max(1, Math.ceil(dt / 0.012));
  for (let i = 0; i < n; i++) {
    p.speed += (stiff * stiff * (to - p.at) - 2 * stiff * p.speed) * (dt / n);
    p.at += p.speed * (dt / n);
  }
  if (Math.abs(goal - p.at) < 0.012 && p.speed < 0.25) Object.assign(p, { at: goal, speed: 0 });
  return p.at;
};
const smooth = (n: number) => n * n * n * (n * (n * 6 - 15) + 10);

/** A pill with a soft, flat top: rings of points from the middle of the top to the middle of the back */
const buildMesh = () => {
  const around = 26;
  const down = 18;
  const verts: number[] = [];
  const index: number[] = [];
  const ring = (around + 1) * 2;
  for (let j = 0; j <= down; j++) {
    const f = (Math.PI * j) / down;
    const sn = Math.sin(f);
    const cs = Math.cos(f);
    const k = Math.pow(Math.abs(sn), 0.62);
    const z = Math.sign(cs) * Math.pow(Math.abs(cs), 0.62);
    const nk = Math.pow(Math.abs(sn), 1.38);
    const nz = Math.sign(cs) * Math.pow(Math.abs(cs), 1.38);
    for (const side of [1, -1])
      for (let i = 0; i <= around; i++) {
        const a = -Math.PI / 2 + (Math.PI * i) / around + (side < 0 ? Math.PI : 0);
        verts.push(Math.cos(a), Math.sin(a), k, side, z, nk, nz);
      }
  }
  for (let j = 0; j < down; j++)
    for (let i = 0; i < ring; i++) {
      const a = j * ring + i;
      const b = j * ring + ((i + 1) % ring);
      index.push(a, b, a + ring, b, b + ring, a + ring);
    }
  return { verts: new Float32Array(verts), index: new Uint16Array(index) };
};

interface Stage {
  el: HTMLElement;
  name: StageName;
  tilted: HTMLElement[];
  /** The section around it: its button and labels follow the scene through --in and --live */
  sec: HTMLElement;
  x: number;
  y: number; // centre, measured from the top of the wrapper
  w: number;
  h: number;
}

/** What this machine can draw smoothly; learned once and kept for every page of the visit */
const able = { rich: true, quality: 1 };

/** What the drawing has to know about one scene */
interface Room {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Height of the floor, or NaN where people stand on something else */
  floor: number;
  /** Depth where the floor begins: a web page or a phone stands on it and hides what lies behind */
  back: number;
  /** People stand on a floor half-way up, with capsules below it */
  split: boolean;
  tilt: [number, number, number];
  /** Where people stand: x, z, size */
  feet: Float32Array;
  dark: boolean;
  /** 0 while the scene is still coming in */
  lit: number;
}

export interface Engine {
  destroy: () => void;
}


/**
 * Draws the capsules on one canvas that sits between the section colours and
 * the text. The canvas is taller than the window and moves with the page, so
 * the shapes stay locked to their section while the browser scrolls.
 */
export const startEngine = (
  canvas: HTMLCanvasElement,
  wrapper: HTMLElement,
  state: SceneState,
  reduced: boolean
): Engine => {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  const flat = gl ? null : canvas.getContext('2d');

  let stages: Stage[] = [];
  let vw = 0;
  let vh = 0;
  let ch = 0;
  let dpr = 1;
  let quality = able.quality;
  let wrapH = 0;
  let alive = true;

  const measure = () => {
    const box = wrapper.getBoundingClientRect();
    vw = wrapper.clientWidth;
    vh = window.innerHeight;
    wrapH = wrapper.offsetHeight;
    ch = Math.min(wrapH, Math.ceil(vh * 1.4));
    dpr = Math.min(window.devicePixelRatio || 1, vw < 768 ? 1.75 : 2) * quality;
    const W = Math.round(vw * dpr);
    const H = Math.round(ch * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${ch}px`;
    }
    stages = [...wrapper.querySelectorAll<HTMLElement>('[data-stage]')].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        el,
        name: el.dataset.stage as StageName,
        sec: el.closest<HTMLElement>('.vm-sec') ?? el,
        tilted: [...el.querySelectorAll<HTMLElement>('[data-tilt]')],
        x: r.left - box.left + r.width / 2,
        y: r.top - box.top + r.height / 2,
        w: r.width,
        h: r.height,
      };
    });
  };

  /* ---- drawing ---- */
  const rows = new Float32Array(TOTAL * STRIDE);
  const outline = new Float32Array(CREW * SPAN * STRIDE);
  const bones = Array.from({ length: CREW }, () => new Float32Array(SKELETON));
  let crew: ReturnType<typeof crewPainter> | null = null;
  let things: ReturnType<typeof thingPainter> | null = null;
  /** Simple figures take over where the models cannot be loaded or drawn */
  let crewState: 'models' | 'simple' = 'models';
  const crewRows = CREW * SPAN;
  let wipe: () => void = () => {};
  let draw: (lx: number, ly: number, room: Room) => void = () => {};
  /** True shadows and the floor's shadow picture; the first thing a slow machine gives up */
  let rich = able.rich;

  const program = (vs: string, fs: string) => {
    const p = gl!.createProgram()!;
    for (const [type, src] of [[gl!.VERTEX_SHADER, vs], [gl!.FRAGMENT_SHADER, fs]] as const) {
      const sh = gl!.createShader(type)!;
      gl!.shaderSource(sh, src);
      gl!.compileShader(sh);
      if (!gl!.getShaderParameter(sh, gl!.COMPILE_STATUS)) console.warn('Capsules:', gl!.getShaderInfoLog(sh));
      gl!.attachShader(p, sh);
    }
    gl!.linkProgram(p);
    return p;
  };

  if (gl) {
    const body = program(BODY_V, BODY_F);
    const shade = program(SHADE_V, SHADE_F);
    const mesh = buildMesh();
    const inst = gl.createBuffer();
    const bindInstances = () => {
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      for (let k = 0; k < 5; k++) {
        gl.enableVertexAttribArray(k + 2);
        gl.vertexAttribPointer(k + 2, 4, gl.FLOAT, false, STRIDE * 4, k * 16);
        gl.vertexAttribDivisor(k + 2, 1);
      }
    };
    const bodyVao = gl.createVertexArray();
    gl.bindVertexArray(bodyVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    gl.bufferData(gl.ARRAY_BUFFER, rows.byteLength, gl.DYNAMIC_DRAW);
    bindInstances();
    const shadeVao = gl.createVertexArray();
    gl.bindVertexArray(shadeVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    bindInstances();

    const uni = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
    const u = {
      view: uni(body, 'view'), light: uni(body, 'light'), sview: uni(shade, 'view'),
    };
    // The lamp's picture: how far away the nearest thing is, seen from the lamp
    const picture = (size: number) => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      ]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    const lampSize = window.innerWidth < 768 ? SHADOW_SIZE.small : SHADOW_SIZE.large;
    const lampPicture = picture(lampSize);
    // The same picture once more, read as plain depth
    const plain = gl.createSampler()!;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.NONE]]) gl.samplerParameteri(plain, k, v);
    gl.bindSampler(4, plain);
    const blank = picture(1);
    const lampFrame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, lampFrame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, lampPicture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) rich = false;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    const floor = program(FLOOR_V, FLOOR_F);
    const f = Object.fromEntries(['view', 'at_', 'turn', 'feet', 'power'].map((n) => [n, uni(floor, n)]));
    gl.useProgram(floor);
    gl.uniform1i(uni(floor, 'lampDepth'), 4);
    const lampOf = (p: WebGLProgram) => ({ p, lamp: uni(p, 'lamp'), slope: uni(p, 'slope'), rich: uni(p, 'rich') });
    const lit = [lampOf(body), lampOf(floor)];
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    const ordered = new Float32Array(rows.length);
    wipe = () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT);
    };
    draw = (lx, ly, room) => {
      // The channel first, then people and things, then the forty
      ordered.set(rows.subarray(GROOVE * STRIDE), 0);
      ordered.set(outline, 2 * STRIDE);
      ordered.set(rows.subarray(0, COUNT * STRIDE), (TOTAL - COUNT) * STRIDE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ordered);

      const half = Math.max(room.w, room.h) * 0.72 + 60;
      const slope: [number, number] = [lx * 0.95, ly * 1.75];
      const under = (casting: boolean) => {
        for (const q of [...lit, crew!.lit, things!.lit]) {
          gl.useProgram(q.p);
          gl.uniform4f(q.lamp, room.x, room.y, 1 / half, casting ? 1 : 0);
          gl.uniform2f(q.slope, slope[0], slope[1]);
          // What hangs below the floor gets no shadow through it
          gl.uniform1f(q.rich, rich && !casting && !(room.split && q.p === body) ? 1 : 0);
        }
        const seen = rich && !casting ? lampPicture : blank;
        gl.activeTexture(gl.TEXTURE4);
        gl.bindTexture(gl.TEXTURE_2D, seen);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, seen);
      };
      const solid = crewState === 'simple' ? 2 : 2 + crewRows;
      const from = (row: number) => {
        gl.bindVertexArray(bodyVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, inst);
        for (let k = 0; k < 5; k++) gl.vertexAttribPointer(k + 2, 4, gl.FLOAT, false, STRIDE * 4, row * STRIDE * 4 + k * 16);
      };
      const capsules = () => {
        gl.useProgram(body);
        gl.uniform2f(u.view, vw, ch);
        gl.uniform2f(u.light, lx, ly);
        from(solid);
        gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, TOTAL - solid);
        from(0);
      };
      const people = (casting: boolean) => {
        if (crewState === 'models') crew!.paint(rows, vw, ch, room.x, room.y, lx, ly, casting);
        // Last, because of its glass
        things!.paint(rows, crewState === 'models' ? crew!.figures.map((f) => f.held) : [], vw, ch, room.x, room.y, lx, ly, casting);
      };

      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      if (rich) {
        under(true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, lampFrame);
        gl.viewport(0, 0, lampSize, lampSize);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        capsules();
        people(true);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      under(false);

      if (rows[GROOVE * STRIDE + 11] > 0.01) {
        gl.useProgram(body);
        gl.uniform2f(u.view, vw, ch);
        gl.uniform2f(u.light, lx, ly);
        gl.bindVertexArray(bodyVao);
        gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, 2);
      }

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(shade);
      gl.uniform2f(u.sview, vw, ch);
      gl.bindVertexArray(shadeVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TOTAL);

      if (!Number.isNaN(room.floor)) {
        gl.useProgram(floor);
        gl.uniform2f(f.view, vw, ch);
        gl.uniform4f(f.at_, room.x, room.y, room.w * 0.66, room.floor);
        gl.uniform4f(f.turn, room.tilt[0], room.tilt[1], room.tilt[2], 0);
        gl.uniform3fv(f.feet, room.feet);
        gl.uniform3f(f.power, (room.dark ? 0.13 : 0.34) * room.lit, room.lit, room.back);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      capsules();
      people(false);
    };
    crew = crewPainter(gl, program, window.innerWidth < 768, () => { crewState = 'simple'; });
    things = thingPainter(gl, program);
  } else if (flat) {
    crewState = 'simple';
    // No WebGL: the same arrangements as flat shapes
    wipe = () => {
      flat.setTransform(dpr, 0, 0, dpr, 0, 0);
      flat.clearRect(0, 0, vw, ch);
    };
    draw = () => {
      flat.lineCap = 'round';
      rows.set(outline, CAST * STRIDE);
      for (let i = 0; i < TOTAL; i++) {
        const k = i * STRIDE;
        if (rows[k + 4] < 0.3 || rows[k + 11] < 0.02 || i === GROOVE || i === GROOVE + 1) continue;
        const cx = Math.cos(rows[k + 6]) * (rows[k + 3] + 0.01);
        const cy = Math.sin(rows[k + 6]) * (rows[k + 3] + 0.01);
        flat.globalAlpha = rows[k + 11];
        flat.strokeStyle = `rgb(${[12, 13, 14].map((n) => Math.round(rows[k + n] * 255)).join(',')})`;
        flat.lineWidth = rows[k + 4] * 2;
        flat.beginPath();
        flat.moveTo(rows[k] - cx, rows[k + 1] - cy);
        flat.lineTo(rows[k] + cx, rows[k + 1] + cy);
        flat.stroke();
      }
    };
  }

  /* ---- motion ---- */
  const [a, b, s1a, s1b, l1, l2] = Array.from({ length: 6 }, () => new Float32Array(TOTAL * STRIDE));
  const pointer = { x: -1e4, y: -1e4, nx: 0, ny: 0 };
  let px = 0;
  let py = 0;
  let turn = 0;
  /** What a tab has picked, what it was before, and since when */
  const pick = (to: SiteLayout) => ({ to, from: to, at: -10 });
  const site = pick(state.layout);
  const kind = pick(state.clinic ?? 0);
  const picked = (name: StageName) => (name === 'smile' ? kind : site);
  let last = 0;
  let frame = 0;
  let slow = 0;
  /** What each scene has reached. Scenes never share pieces, so none of them is ever empty */
  interface Progress {
    /** 0 not here yet, 1 everything has come in from the left */
    came: number;
    cameAt: number;
    /** 0 the problem, 1 the answer */
    solved: number;
    /** The furthest that scrolling has asked for */
    peak: number;
    /** Movement of the two above, and of the camera */
    in: Spring;
    done: Spring;
    camera: Spring;
    wasOpen: boolean;
    /** Scroll position of a click that asked for the problem again */
    asked?: number;
    pull: Float32Array;
    in_?: number;
    live?: number;
  }
  const progress: Partial<Record<StageName, Progress>> = {};
  const fetched = new Set<StageName>();
  const room: Room = { x: 0, y: 0, w: 1, h: 1, floor: NaN, back: -900, split: false, tilt: [0, 0, 0], feet: new Float32Array(9), dark: false, lit: 1 };

  /** People change as a whole: joints stay joined, and nobody turns into somebody else halfway */
  const blendCrew = (o: Float32Array, p: Float32Array, q: Float32Array, when: (k: number) => number, arc: number) => {
    for (let slot = 0; slot < CREW; slot++) {
      const k = (CAST + slot * SPAN) * STRIDE;
      const m = when(k);
      const hump = Math.sin(Math.PI * m);
      const g = k + STRIDE;
      const n = SPAN * STRIDE;
      const none0 = p[k + 3] <= 0;
      const none1 = q[k + 3] <= 0;
      const other = p[g + STRIDE] !== q[g + STRIDE] || p[g + STRIDE + 3] !== q[g + STRIDE + 3];
      if (none0 || none1 || other) {
        const src = none0 || (!none1 && m >= 0.5) ? q : p;
        for (let i = k; i < k + n; i++) o[i] = src[i];
        // One goes, the other comes; nobody shrinks
        o[k + 11] = src[k + 11] * (none0 ? m : none1 ? 1 - m : Math.abs(1 - 2 * m));
        // Somebody who is on the way in has a place already, only no size
        if ((!none0 || p[k + 10] > 0) && !none1) for (const i of [k, k + 1, k + 2, k + 18, k + 19]) o[i] = p[i] + (q[i] - p[i]) * m;
        continue;
      }
      for (let i = k; i < k + n; i++) o[i] = p[i] + (q[i] - p[i]) * m;
      const holds = m < 0.5 ? p : q;
      o[g + STRIDE + 1] = holds[g + STRIDE + 1];
      o[g + STRIDE + 2] = holds[g + STRIDE + 2];
      // One recorded movement runs over into the next
      const h = g + STRIDE;
      if (p[h + 4] !== q[h + 4]) {
        o[h + 4] = q[h + 4];
        o[h + 5] = p[h + 4];
        o[h + 6] = m;
      }
      o[k + 2] += hump * arc * 0.8;
      // Whoever changes places walks there
      const way = q[k] - p[k];
      if (Math.abs(way) > p[k + 3] * 0.3 && p[g + STRIDE + 3] < 0.5) {
        const going = Math.min(1, hump * 2.4);
        o[g + STRIDE + 8] = (Math.abs(way) / p[k + 3]) * m;
        o[g + STRIDE + 9] = going;
        o[k + 4] += (Math.sign(way) * 1.4 - o[k + 4]) * going;
        o[k + 14] *= 1 - going;
      }
      // Hands travel around the shoulder, not through it
      for (const h of [6, 9]) {
        const far = Math.min(1, Math.abs(q[g + h + 1] - p[g + h + 1]) / 0.3) * hump;
        o[g + h] += (h === 6 ? -1 : 1) * 0.06 * far;
        o[g + h + 2] += 0.13 * far;
      }
    }
  };

  /** From p to q as a wave that runs from the left edge of the scene to the right */
  const sweep = (o: Float32Array, p: Float32Array, q: Float32Array, e: number, wide: number, arc: number, spread = 0.5) => {
    if (e <= 0) return void o.set(p);
    if (e >= 1) return void o.set(q);
    const when = (k: number) => {
      const late = clamp01((q[k + 11] > 0 ? q[k] : p[k]) / wide + 0.5) * spread;
      return smooth(clamp01((e - late) / (1 - spread)));
    };
    for (let i = 0; i < TOTAL; i++) {
      if (i >= CAST && i < PROPS) continue;
      const k = i * STRIDE;
      const m = when(k);
      for (let n = 0; n < STRIDE; n++) o[k + n] = p[k + n] + (q[k + n] - p[k + n]) * m;
      const hump = Math.sin(Math.PI * m);
      o[k + 2] += hump * arc;
      // Trimmed edges are released first, so nothing looks sliced on the way
      if (m > 0.02 && m < 0.98 && Math.abs(p[k + 8] - q[k + 8]) > 1) o[k + 8] = Math.max(o[k + 8], 400 * hump);
    }
    blendCrew(o, p, q, when, arc);
  };

  /**
   * The camera. It looks down a little, so the floor can be seen, and travels
   * from west to east: a scene that rises into the window is seen from the
   * left and from further away, in the middle from the front, then from the right.
   */
  const tiltOf = (s: Stage, t: number, along: number): [number, number, number] => {
    const pitch = s.name === 'web' || s.name === 'phone' || s.name === 'flow' ? -0.05 : -0.15;
    if (reduced) return [pitch, s.name === 'v' || s.name === 'close' ? -0.2 : 0, 0];
    const far = Math.sign(along) * Math.max(0, Math.abs(along) - 0.06);
    const orbit = far * (vw < 900 ? 0.62 : 0.78);
    const away = -Math.min(420, far * far * 1500);
    if (s.name === 'v' || s.name === 'close')
      return [pitch - py * 0.14 + Math.sin(t * 0.43) * 0.02, -0.16 + px * 0.34 + Math.sin(t * 0.37) * 0.09 + orbit, away];
    // What can be tapped stands still
    const sway = s.name === 'tryit' || s.name === 'demos' ? 0 : vw < 900 ? 0.05 : 0.028;
    return [pitch - py * 0.06 + (sway ? Math.sin(t * 0.5) * 0.012 : 0), px * 0.13 + Math.sin(t * 0.37 + s.y) * sway + orbit, away];
  };

  /** Turns the arrangement in space and moves it to its place on the canvas */
  const place = (o: Float32Array, s: Stage, anchor: number, t: number, along: number) => {
    const [rx, ry, away] = (room.tilt = tiltOf(s, t, along));
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    for (let i = 0; i < TOTAL; i++) {
      if (i >= CAST && i < PROPS && (i - CAST) % SPAN) continue; // numbers, not places
      const k = i * STRIDE;
      const x = o[k];
      const z0 = o[k + 2];
      const x1 = x * cy + z0 * sy;
      const z1 = -x * sy + z0 * cy;
      const y1 = o[k + 1] * cx - z1 * sx;
      const z2 = o[k + 1] * sx + z1 * cx + away;
      const f = EYE / (EYE - z2);
      o[k] = s.x + x1 * f;
      o[k + 1] = s.y - anchor + y1 * f;
      o[k + 2] = z2;
      o[k + 18] = rx;
      o[k + 19] = ry;
    }
    const css = `perspective(${EYE}px) translateZ(${away.toFixed(1)}px) rotateX(${rx.toFixed(4)}rad) rotateY(${ry.toFixed(4)}rad)`;
    for (const el of s.tilted) el.style.transform = el.dataset.tilt ? `${css} translateZ(${el.dataset.tilt}px)` : css;
  };

  const layoutFill = (o: Float32Array, s: Stage, t: number, now: number, ok: boolean) => {
    const e = (s.name !== 'web' && s.name !== 'phone' && s.name !== 'smile') || reduced ? 1 : clamp01((now - picked(s.name).at) / 1.1);
    const { from, to } = picked(s.name);
    if (e >= 1) return write(s.name, o, s.w, s.h, t, state, turn, to, ok);
    write(s.name, l1, s.w, s.h, t, state, turn, from, ok);
    write(s.name, l2, s.w, s.h, t, state, turn, to, ok);
    sweep(o, l1, l2, e, s.w, 0, 0.35);
  };

  const fill = (o: Float32Array, s: Stage, g: Progress, t: number, now: number, anchor: number) => {
    const whole = g.came >= 1 ? o : a;
    if (g.solved >= 1 || g.solved <= 0) layoutFill(whole, s, t, now, g.solved >= 1);
    else {
      layoutFill(s1a, s, t, now, false);
      layoutFill(s1b, s, t, now, true);
      sweep(whole, s1a, s1b, g.solved, s.w, 26);
    }
    if (g.came < 1) {
      // Things come out of the depth on the left
      b.set(a);
      for (let i = 0; i < TOTAL; i++) {
        if (i >= CAST && i < PROPS) continue;
        const k = i * STRIDE;
        if (a[k + 15] === CAR) {
          // A car drives in, straight ahead, and its wheels turn as far as it goes
          b[k] -= s.w * 0.6 * Math.cos(a[k + 6]);
          b[k + 2] += s.w * 0.6 * Math.sin(a[k + 6]);
          b[k + 7] = (-s.w * 0.6) / (a[k + 3] * 0.0881);
          b[k + 11] = 0;
          continue;
        }
        b[k] -= s.w * 0.24;
        b[k + 2] -= 300;
        b[k + 10] = 0;
        b[k + 11] = 0;
      }
      sweep(o, b, a, g.came, s.w, 0, 0.55);
      // People walk in, one after the other, and turn to what they do
      for (let n = 0; n < CREW; n++) {
        const k = (CAST + n * SPAN) * STRIDE;
        const g_ = k + STRIDE;
        for (let i = k; i < k + SPAN * STRIDE; i++) o[i] = a[i];
        if (a[k + 3] <= 0 || a[g_ + STRIDE + 3] > 0.5) {
          o[k + 11] = Math.min(o[k + 11], clamp01(g.came * 2 - 0.6));
          continue;
        }
        const m = clamp01((g.came - n * 0.09) / (1 - n * 0.09));
        const h_ = g_ + STRIDE;
        const left = Math.pow(1 - m, 1.7) * s.w * 0.36;
        const step = clamp01(left / (a[k + 3] * 0.12));
        const phase = left / (a[k + 3] * 0.105);
        o[k] -= left;
        o[h_ + 8] = 9 - left / a[k + 3];
        o[h_ + 9] = step;
        if (crewState === 'simple') o[k + 1] -= Math.abs(Math.cos(phase)) * a[k + 3] * 0.01 * step;
        o[k + 4] += (1.35 - a[k + 4]) * step;
        o[k + 14] *= 1 - step;
        o[k + 11] = clamp01(m * 3.2);
        for (const side of [0, 1]) {
          const q = -phase + side * Math.PI;
          o[g_ + 15 + side * 2] += (Math.sin(q) * 0.42 - a[g_ + 15 + side * 2]) * step;
          o[g_ + 16 + side * 2] += (Math.max(0, Math.cos(q)) * 0.7 + 0.05 - a[g_ + 16 + side * 2]) * step;
        }
      }
    }
    // The floor lies where people stand; in the lead flow somebody stands on a capsule instead
    room.floor = NaN;
    for (let n = 0; n < CREW; n++) {
      const k = (CAST + n * SPAN) * STRIDE;
      const stands = o[k + 3] > 0 && o[k + STRIDE * 2 + 3] < 0.5;
      room.feet[n * 3] = o[k];
      room.feet[n * 3 + 1] = o[k + 2];
      room.feet[n * 3 + 2] = stands ? o[k + 3] * Math.min(1, o[k + 11]) : 0;
      if (stands && s.name !== 'flow') room.floor = Number.isNaN(room.floor) ? o[k + 1] : Math.max(room.floor, o[k + 1]);
    }
    room.lit = clamp01(g.came * 1.6 - 0.2);
    room.back = s.name === 'web' || s.name === 'phone' ? 14 : -900;
    room.split = s.name === 'modules' || s.name === 'can';
    room.x = s.x;
    room.y = s.y - anchor;
    room.w = s.w;
    room.h = s.h;
    place(o, s, anchor, t, g.camera.at);
  };

  /**
   * Where the page is, seen from one scene: how far it should have come in and
   * how far it should be solved. In order: in from the left, the problem for a
   * moment, then the answer, complete when the picture is in the middle.
   */
  const byScroll = (i: number, top: number, g: Progress): [number, number] => {
    const s = stages[i];
    const at = (s.y - top) / vh; // 0.5 is the middle of the window
    const start = 1 + (0.3 * s.h) / vh;
    const here = Math.max(0.88, start - 0.28);
    const came = i === 0 ? 1 : clamp01((start - at) / (start - here));
    if (g.asked !== undefined || i === 0) return [came, clamp01((Math.abs(window.scrollY - (g.asked ?? 0)) / vh - 0.03) / Math.min(0.17, Math.max(0.07, s.y / vh - 0.3)))];
    return [came, clamp01((here - 0.08 - at) / (here - 0.08 - 0.58))];
  };

  const tick = (ms: number) => {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const now = ms / 1000;
    const raw_ = now - last;
    const dt = Math.min(0.4, raw_ || 0.016); // slow machines see fewer pictures, not slow motion
    last = now;
    if (!stages.length || !vw) return;

    const top = -wrapper.getBoundingClientRect().top;
    if (top > wrapH || top < -vh) return;

    // Draw fewer pixels on machines that cannot keep up
    if (raw_ > 0.04 && raw_ < 4) slow += raw_ > 0.25 ? 16 : raw_ > 0.12 ? 5 : 1;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 40 && (rich || quality > 0.7)) {
      if (rich) able.rich = rich = false;
      else able.quality = quality -= 0.2;
      slow = 0;
      measure();
    }

    const anchor = Math.max(0, Math.min(wrapH - ch, top - (ch - vh) / 2));
    if (!reduced) {
      px += (pointer.nx - px) * Math.min(1, dt * 4);
      py += (pointer.ny - py) * Math.min(1, dt * 4);
    }
    const t = reduced ? 1.2 : now;
    turn += (state.turn - turn) * (reduced ? 1 : Math.min(1, dt * 5));
    for (const [p, to] of [[site, state.layout], [kind, state.clinic ?? 0]] as const)
      if (p.to !== to) Object.assign(p, { from: p.to, to, at: now });

    let drawn = 0;
    const darkGround = (s: Stage) => state.dark || s.sec.matches('.vm-night, .vm-on-plum');
    stages.forEach((s, i) => {
      const open = state.solved[s.name] === false;
      const g = (progress[s.name] ??= {
        came: 0, cameAt: 0, solved: open ? 0 : 1, peak: 0, wasOpen: open, pull: new Float32Array(COUNT * 2),
        in: { at: 0, speed: 0 }, done: { at: open ? 0 : 1, speed: 0 }, camera: { at: i ? 0.5 : 0, speed: 0 },
      });
      const seen = s.y + s.h * 0.62 > top && s.y - s.h * 0.62 < top + vh;
      const passed = s.y + s.h * 0.62 <= top;
      if (open && !g.wasOpen) {
        // Asked to see the problem again: only new scrolling counts from here
        g.asked = window.scrollY;
        g.peak = 0;
      }
      g.wasOpen = open;
      const [came, solve] = byScroll(i, top, g);
      if (reduced || (passed && g.asked === undefined)) {
        // Nothing moves for visitors who asked for that, and what lies behind is finished
        g.came = 1;
        g.solved = open && reduced ? 0 : 1;
        g.in.at = 1;
        g.done.at = g.solved;
      } else if (seen) {
        // Forwards only, so a scene cannot stop halfway and fall apart when the page moves back
        g.came = Math.max(g.came, pull(g.in, came, dt, 13, 0.3));
        if (g.came < 1) g.cameAt = now;
        g.peak = Math.max(g.peak, solve);
        // The problem is always seen for a moment before the answer comes
        const goal = !open ? 1 : now - g.cameAt > 0.3 ? g.peak : 0;
        g.solved = goal > g.solved || open ? clamp01(pull(g.done, goal, dt, 17, 0.27)) : g.solved;
      }
      // The camera follows the scroll with a little weight
      if (!reduced) {
        const at = (s.y - top) / vh;
        const goal = Math.max(-0.75, Math.min(0.75, i ? at - 0.5 : Math.min(0, at - s.y / vh)));
        if (!seen) Object.assign(g.camera, { at: goal, speed: 0 });
        else pull(g.camera, goal, dt, 11, 1);
      }
      if (g.in_ !== g.came) s.sec.style.setProperty('--in', (g.in_ = g.came).toFixed(3));
      if (g.live !== g.solved) s.sec.style.setProperty('--live', (g.live = g.solved).toFixed(3));
      if (open && !reduced && g.solved >= 1) state.onSolved?.(s.name);
      // People and things are fetched before their scene comes into the window
      if (crew && !fetched.has(s.name) && s.y - s.h < top + vh * 2.2 && s.y + s.h > top - vh) {
        fetched.add(s.name);
        for (const ok of [true, false]) {
          // Of the clinic scene both kinds, so that its tab answers at once
          write(s.name, l1, s.w, s.h, t, state, turn, s.name === 'smile' ? (ok ? 1 : 0) : site.to, ok);
          for (let n = 0; n < CREW; n++) if (l1[(CAST + n * SPAN) * STRIDE + 3] > 0) crew.want(crew.whoIs(l1, n));
          things!.wantAll(l1);
        }
      }
      if (!seen) return;

      if (!drawn++) {
        canvas.style.visibility = 'visible';
        canvas.style.transform = `translate3d(0,${anchor}px,0)`;
        wipe();
      }
      fill(rows, s, g, t, now, anchor);

      // Capsules lean away from the pointer, and the light follows it
      if (!reduced) {
        const mx = pointer.x;
        const my = pointer.y + top - anchor;
        const reach = Math.min(170, vw * 0.2);
        const soft = Math.min(1, dt * 7);
        for (let n = 0; n < COUNT; n++) {
          const k = n * STRIDE;
          const dx = rows[k] - mx;
          const dy = rows[k + 1] - my;
          const d = Math.hypot(dx, dy);
          const f = d < reach && d > 0.01 ? Math.pow(1 - d / reach, 2) * 16 : 0;
          g.pull[n * 2] += ((dx / (d || 1)) * f - g.pull[n * 2]) * soft;
          g.pull[n * 2 + 1] += ((dy / (d || 1)) * f - g.pull[n * 2 + 1]) * soft;
          rows[k] += g.pull[n * 2];
          rows[k + 1] += g.pull[n * 2 + 1];
        }
      }
      if (crewState === 'models') crew!.move(rows, outline);
      else for (let n = 0; n < CREW; n++) pose(rows, n, bones[n], outline, 1);
      room.dark = darkGround(s);
      draw(0.5 + px * 0.4, -0.66 + py * 0.22, room);
    });
    if (!drawn && canvas.style.visibility !== 'hidden') canvas.style.visibility = 'hidden';
  };

  const onMove = (e: PointerEvent) => {
    pointer.nx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ny = (e.clientY / window.innerHeight) * 2 - 1;
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    alive = false;
    cancelAnimationFrame(frame);
    canvas.style.display = 'none';
    // The buttons go on working without the picture
    stages.forEach((s) => ['--in', '--live'].forEach((v) => s.sec.style.removeProperty(v)));
  };

  measure();
  const watch = new ResizeObserver(measure);
  watch.observe(wrapper);
  stages.forEach((s) => watch.observe(s.el));
  window.addEventListener('resize', measure);
  window.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('webglcontextlost', onLost);
  frame = requestAnimationFrame(tick);

  return {
    destroy: () => {
      alive = false;
      crew?.stop();
      things?.stop();
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('webglcontextlost', onLost);
    },
  };
};
