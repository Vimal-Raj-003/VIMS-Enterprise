import {
  CAST, COUNT, CREW, GROOVE, PROPS, SPAN, STRIDE, TOTAL,
  SceneState, SiteLayout, StageName, scatter, write,
} from './formations';
import { SKELETON, crewPainter, loadPeople, pose } from './people';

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
  gl_Position=vec4(at.x/view.x*2.-1., 1.-at.y/view.y*2., -(A.z+p.z)/2400., 1.);
}`;

const BODY_F = `#version 300 es
precision highp float;
in vec3 n; in vec2 l; flat in vec4 vb; flat in vec4 vd; flat in vec4 ve; flat in float va;
uniform vec2 light;
out vec4 o;
void main(){
  if(va<.004||vb.y<.05) discard;
  vec3 N=normalize(n); if(N.z<0.) N=-N;
  vec3 base=vd.rgb;
  if(vd.a>.01){
    float t=clamp(l.x/(vb.x+vb.y)*.5+.5,0.,1.);
    vec3 st=mix(mix(vec3(.97,.95,.98),vec3(.33,.24,.52),smoothstep(.12,.46,t)),vec3(.71,.81,.89),smoothstep(.48,.86,t));
    base=mix(base,st,vd.a);
  }
  float g=dot(base,vec3(.3,.55,.15));
  base=mix(base,vec3(.60,.57,.68)*(.62+g*.6),ve.y*.92);
  vec3 L=normalize(vec3(light,.9));
  float d=dot(N,L);
  vec3 col=base*(.40+.74*smoothstep(-.35,1.,d));
  vec3 R=2.*N.z*N-vec3(0.,0.,1.);
  // a big soft light above, a strip on the left and plum light from below
  float shine=1.-ve.x*.72;
  float key=shine*smoothstep(.70,.93,dot(R,normalize(vec3(light.x*.9,light.y-.25,.42))));
  float strip=shine*smoothstep(.80,.97,dot(R,normalize(vec3(-.93,-.12,.18))));
  float under=max(N.y,0.);
  col+=key*mix(vec3(.50),base+.25,.35)+strip*vec3(.34,.26,.50);
  col+=under*under*vec3(.10,.03,.20)*.8;
  col+=pow(1.-N.z,3.)*vec3(.16,.13,.24);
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

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const smooth = (n: number) => n * n * n * (n * (n * 6 - 15) + 10);

/** A pill with a soft, flat top: rings of points from the middle of the top to the middle of the back */
const buildMesh = () => {
  const around = 18;
  const down = 16;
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
  /** The button of this scene; it shows how far the scene has come */
  knob: HTMLElement | null;
  x: number;
  y: number; // centre, measured from the top of the wrapper
  w: number;
  h: number;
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
  let quality = 1;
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
        knob: document.getElementById(`switch-${el.dataset.stage}`),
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
  let paintCrew: ReturnType<typeof crewPainter> | null = null;
  /** People grow into place once their models have arrived */
  let grown = 0;
  let crewState: 'loading' | 'models' | 'simple' = 'loading';
  const crewRows = CREW * SPAN;
  let draw: (lx: number, ly: number) => void = () => {};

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
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    const ordered = new Float32Array(rows.length);
    draw = (lx, ly) => {
      // The channel first, then people and things, then the forty
      ordered.set(rows.subarray(GROOVE * STRIDE), 0);
      ordered.set(outline, 2 * STRIDE);
      ordered.set(rows.subarray(0, COUNT * STRIDE), (TOTAL - COUNT) * STRIDE);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, ordered);

      gl.useProgram(body);
      gl.uniform2f(u.view, vw, ch);
      gl.uniform2f(u.light, lx, ly);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LESS);
      gl.bindVertexArray(bodyVao);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, 2);

      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(shade);
      gl.uniform2f(u.sview, vw, ch);
      gl.bindVertexArray(shadeVao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, TOTAL);

      gl.useProgram(body);
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindVertexArray(bodyVao);
      // The channel is already there, and modelled people are drawn below
      const skip = crewState === 'simple' ? 2 : 2 + crewRows;
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      for (let k = 0; k < 5; k++) gl.vertexAttribPointer(k + 2, 4, gl.FLOAT, false, STRIDE * 4, skip * STRIDE * 4 + k * 16);
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0, TOTAL - skip);
      for (let k = 0; k < 5; k++) gl.vertexAttribPointer(k + 2, 4, gl.FLOAT, false, STRIDE * 4, k * 16);
      paintCrew?.(rows, bones, 1 - Math.pow(1 - grown, 3), vw, ch, lx, ly);
    };
    loadPeople().then((m) => {
      if (!alive) return;
      if (m) paintCrew = crewPainter(gl, program, m);
      crewState = m ? 'models' : 'simple';
    });
  } else if (flat) {
    crewState = 'simple';
    // No WebGL: the same arrangements as flat shapes
    draw = () => {
      flat.setTransform(dpr, 0, 0, dpr, 0, 0);
      flat.clearRect(0, 0, vw, ch);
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
  const buf = Array.from({ length: 7 }, () => new Float32Array(TOTAL * STRIDE));
  const [a, b, s1a, s1b, l1, l2, out2] = buf;
  const pull = new Float32Array(TOTAL * 2);
  const pointer = { x: -1e4, y: -1e4, nx: 0, ny: 0 };
  let px = 0;
  let py = 0;
  let ease = -1;
  let turn = 0;
  let shown: SiteLayout = state.layout;
  let from: SiteLayout = state.layout;
  let layoutAt = -10;
  let introAt = -1;
  let closeE = 0;
  let last = 0;
  let frame = 0;
  let slow = 0;
  type PerScene<T> = Partial<Record<StageName, T>>;
  const solved: PerScene<number> = {};
  const shownM: PerScene<number> = {};
  const peak: PerScene<number> = {};
  const askedAt: PerScene<number> = {};
  const wasSolved: PerScene<boolean> = {};

  /** People change as a whole: joints stay joined, and nobody turns into somebody else halfway */
  const blendCrew = (o: Float32Array, p: Float32Array, q: Float32Array, m: number, arc: number) => {
    const hump = Math.sin(Math.PI * m);
    for (let slot = 0; slot < CREW; slot++) {
      const k = (CAST + slot * SPAN) * STRIDE;
      const g = k + STRIDE;
      const n = SPAN * STRIDE;
      const none0 = p[k + 3] <= 0;
      const none1 = q[k + 3] <= 0;
      const other = p[g + STRIDE] !== q[g + STRIDE] || p[g + STRIDE + 3] !== q[g + STRIDE + 3];
      if (none0 || none1 || other) {
        const src = none0 || (!none1 && m >= 0.5) ? q : p;
        for (let i = k; i < k + n; i++) o[i] = src[i];
        const size = none0 ? m : none1 ? 1 - m : Math.abs(1 - 2 * m);
        o[k + 3] = src[k + 3] * size;
        if (!none0 && !none1) for (const i of [k, k + 1, k + 2, k + 18, k + 19]) o[i] = p[i] + (q[i] - p[i]) * m;
        continue;
      }
      for (let i = k; i < k + n; i++) o[i] = p[i] + (q[i] - p[i]) * m;
      const holds = m < 0.5 ? p : q;
      o[g + STRIDE + 1] = holds[g + STRIDE + 1];
      o[g + STRIDE + 2] = holds[g + STRIDE + 2];
      o[k + 2] += hump * arc * 0.8;
      // Hands travel around the shoulder, not through it
      for (const h of [6, 9]) {
        const far = Math.min(1, Math.abs(q[g + h + 1] - p[g + h + 1]) / 0.3) * hump;
        o[g + h] += (h === 6 ? -1 : 1) * 0.06 * far;
        o[g + h + 2] += 0.13 * far;
      }
    }
  };

  const blend = (o: Float32Array, p: Float32Array, q: Float32Array, e: number, arc: number, spread = 0.45, inOrder = false) => {
    if (e <= 0) return void o.set(p);
    if (e >= 1) return void o.set(q);
    for (let i = 0; i < TOTAL; i++) {
      if (i >= CAST && i < PROPS) continue;
      const late = i >= CAST ? spread * 0.5 : (inOrder ? i / COUNT : (i * 0.618) % 1) * spread;
      const m = smooth(clamp01((e - late) / (1 - spread)));
      const k = i * STRIDE;
      for (let n = 0; n < STRIDE; n++) o[k + n] = p[k + n] + (q[k + n] - p[k + n]) * m;
      const hump = Math.sin(Math.PI * m);
      if (arc) o[k + 2] += hump * arc * (i >= CAST ? 0.8 : 1.3);
      // Trimmed edges are released first, so nothing looks sliced in flight
      if (m > 0.02 && m < 0.98 && Math.abs(p[k + 8] - q[k + 8]) > 1) o[k + 8] = Math.max(o[k + 8], 400 * hump);
    }
    blendCrew(o, p, q, smooth(clamp01((e - spread * 0.25) / (1 - spread * 0.5))), arc);
  };

  const tiltOf = (s: Stage, t: number): [number, number] => {
    if (reduced) return s.name === 'v' || s.name === 'close' ? [0.1, -0.26] : [0, 0];
    if (s.name === 'v' || s.name === 'close')
      return [0.08 - py * 0.3 + Math.sin(t * 0.53) * 0.05, -0.2 + px * 0.55 + Math.sin(t * 0.41) * 0.13];
    const sway = vw < 900 ? 0.07 : 0.035;
    return [-py * 0.09 + Math.sin(t * 0.5) * sway * 0.6, px * 0.16 + Math.sin(t * 0.37 + s.y) * sway];
  };

  /** Turns the arrangement in space and moves it to its place on the canvas */
  const place = (o: Float32Array, s: Stage, anchor: number, t: number) => {
    const [rx, ry] = tiltOf(s, t);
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
      const z2 = o[k + 1] * sx + z1 * cx;
      const f = EYE / (EYE - z2);
      o[k] = s.x + x1 * f;
      o[k + 1] = s.y - anchor + y1 * f;
      o[k + 2] = z2;
      o[k + 18] = rx;
      o[k + 19] = ry;
    }
    const css = `perspective(${EYE}px) rotateX(${rx.toFixed(4)}rad) rotateY(${ry.toFixed(4)}rad)`;
    for (const el of s.tilted) el.style.transform = el.dataset.tilt ? `${css} translateZ(${el.dataset.tilt}px)` : css;
  };

  const layoutFill = (o: Float32Array, s: Stage, t: number, now: number, ok: boolean) => {
    const e = (s.name !== 'web' && s.name !== 'phone') || reduced ? 1 : clamp01((now - layoutAt) / 1.1);
    if (e >= 1) return write(s.name, o, s.w, s.h, t, state, turn, shown, ok);
    write(s.name, l1, s.w, s.h, t, state, turn, from, ok);
    write(s.name, l2, s.w, s.h, t, state, turn, shown, ok);
    blend(o, l1, l2, e, 0, 0.35);
  };

  const fill = (o: Float32Array, s: Stage, t: number, now: number, anchor: number) => {
    const m = solved[s.name] ?? 1;
    if (m >= 1 || m <= 0) layoutFill(o, s, t, now, m >= 1);
    else {
      layoutFill(s1a, s, t, now, false);
      layoutFill(s1b, s, t, now, true);
      blend(o, s1a, s1b, m, 0, 0.5);
    }
    place(o, s, anchor, t);
  };

  /** The first picture of a page rises gently out of its own place, so it is readable from the start */
  const begin = (o: Float32Array, s: Stage, anchor: number, t: number) => {
    if (s.name === 'v') {
      scatter(o, s.w, s.h);
      return place(o, s, anchor, t);
    }
    o.set(out2);
    for (let i = 0; i < TOTAL; i++) {
      const k = i * STRIDE;
      if (i >= CAST && i < PROPS) {
        if ((i - CAST) % SPAN === 0) o[k + 3] = 0;
        continue;
      }
      o[k + 1] += 26;
      o[k + 10] = 0;
      o[k + 11] = 0;
    }
  };

  /** How far scrolling has solved a scene that still shows its problem, from 0 to 1 */
  const byScroll = (i: number, top: number) => {
    const s = stages[i];
    const from_ = askedAt[s.name] ?? (i === 0 ? 0 : undefined);
    if (from_ !== undefined) return clamp01((Math.abs(window.scrollY - from_) / vh - 0.04) / 0.3);
    const gap = s.y - stages[i - 1].y;
    // Start when the capsules have landed, finish when the picture is in the middle
    const landed = gap > vh * 2 ? 0.92 : 0.5 + (1 - turnPoint(gap) - 0.12) * (gap / vh);
    const start = Math.min(0.9, landed - 0.02);
    return clamp01((start - (s.y - top) / vh) / Math.max(0.2, start - 0.58));
  };
  // A short stretch of scrolling sets the flight off, so it never rests over
  // text. On phones it waits until the next picture is coming into view.
  const turnPoint = (gap: number) => (gap > vh * 1.1 ? Math.max(0.46, 1 - (0.42 * vh) / gap) : 0.46);

  const tick = (ms: number) => {
    if (!alive) return;
    frame = requestAnimationFrame(tick);
    const now = ms / 1000;
    const raw_ = now - last;
    const dt = Math.min(0.1, raw_ || 0.016);
    last = now;
    if (!stages.length || !vw) return;

    const top = -wrapper.getBoundingClientRect().top;
    if (top > wrapH || top < -vh) return;

    // Draw fewer pixels on machines that cannot keep up
    if (raw_ > 0.04 && raw_ < 0.4) slow++;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 40 && quality > 0.7) {
      quality -= 0.2;
      slow = 0;
      measure();
    }

    const anchor = Math.max(0, Math.min(wrapH - ch, top - (ch - vh) / 2));
    const centre = top + vh / 2;

    let k = 0;
    while (k < stages.length - 1 && stages[k + 1].y <= centre) k++;
    const s0 = stages[k];
    const s1 = stages[Math.min(k + 1, stages.length - 1)];
    const gap = s1.y - s0.y;
    const only = stages.length < 2;
    const raw = gap > 0 ? clamp01((centre - s0.y) / gap) : 0;
    const far = only || gap > vh * 2;

    stages.forEach(({ name, knob }, i) => {
      const open = state.solved[name] === false;
      if (open && wasSolved[name]) {
        // Asked to see the problem again: only new scrolling counts from here
        askedAt[name] = window.scrollY;
        peak[name] = 0;
      }
      wasSolved[name] = !open;
      const at = solved[name] ?? (open ? 0 : 1);
      // Never back to the problem while scrolling, so a scene cannot stop half done and fall apart
      if (open && !reduced) peak[name] = Math.max(peak[name] ?? 0, byScroll(i, top));
      const goal = open ? peak[name] ?? 0 : 1;
      const m = reduced ? (open ? 0 : 1) : goal > at ? Math.min(goal, at + dt / 1.1) : Math.max(goal, at - dt / 0.9);
      solved[name] = m;
      if (knob && m !== shownM[name]) {
        shownM[name] = m;
        knob.style.setProperty('--live', m.toFixed(3));
      }
      if (open && !reduced && m >= 1) state.onSolved?.(name);
    });

    // Nothing to draw while only photos and text are on screen
    const seen = (s: Stage) => s.y + s.h * 0.7 > top && s.y - s.h * 0.7 < top + vh;
    if (far && introAt >= 0 && !seen(s0) && !seen(s1)) {
      if (canvas.style.visibility !== 'hidden') canvas.style.visibility = 'hidden';
      if (s1.name === 'close') closeE = 0;
      return;
    }
    canvas.style.visibility = 'visible';

    if (!reduced) {
      px += (pointer.nx - px) * Math.min(1, dt * 4);
      py += (pointer.ny - py) * Math.min(1, dt * 4);
    }
    const t = reduced ? 1.2 : now;
    turn += (state.turn - turn) * (reduced ? 1 : Math.min(1, dt * 5));
    if (state.layout !== shown) {
      from = shown;
      shown = state.layout;
      layoutAt = now;
    }

    // The first and last V are built from loose capsules
    if (introAt < 0) introAt = now;
    if (far) {
      const s = raw < 0.5 ? s0 : s1;
      fill(rows, s, t, now, anchor);
      ease = -1;
      const first = clamp01((now - introAt - 0.1) / 1.5);
      if (only && !reduced && first < 1) {
        out2.set(rows);
        begin(a, s, anchor, t);
        blend(rows, a, out2, first, 0, 0.6, true);
      }
      if (s.name === 'close') {
        const goal = top + vh > s.y - s.h * 0.1;
        closeE = reduced ? 1 : clamp01(closeE + (goal ? dt / 1.9 : -dt / 0.8));
        if (closeE < 1) {
          out2.set(rows);
          scatter(b, s.w, s.h);
          place(b, s, anchor, t);
          blend(rows, b, out2, closeE, 0, 0.6, true);
        }
      }
    } else {
      const turnAt = turnPoint(gap);
      const want = reduced ? (raw < 0.5 ? 0 : 1) : clamp01((raw - turnAt) / 0.12);
      const key = k + want;
      if (ease < 0 || Math.abs(key - ease) > 1.5 || reduced) ease = key;
      ease += Math.max(-dt * 0.95, Math.min(dt * 0.95, (key - ease) * Math.min(1, dt * 8)));
      const base = Math.min(stages.length - 2, Math.max(0, Math.floor(ease + 1e-4)));
      const e = clamp01(ease - base);
      const sa = stages[base];
      const sb = stages[base + 1];
      if (e < 0.001) fill(rows, sa, t, now, anchor);
      else if (e > 0.999) fill(rows, sb, t, now, anchor);
      else {
        fill(a, sa, t, now, anchor);
        fill(out2, sb, t, now, anchor);
        blend(rows, a, out2, e, Math.min(90, vw * 0.06), 0.5, true);
      }
      const intro = reduced ? 1 : clamp01((now - introAt - 0.1) / 1.5);
      if (intro < 1 && base === 0) {
        out2.set(rows);
        begin(a, sa, anchor, t);
        blend(rows, a, out2, intro, 0, 0.6, true);
      }
    }

    // Capsules lean away from the pointer, and the light follows it
    if (!reduced) {
      const mx = pointer.x;
      const my = pointer.y + top - anchor;
      const reach = Math.min(170, vw * 0.2);
      for (let i = 0; i < COUNT; i++) {
        const dx = rows[i * STRIDE] - mx;
        const dy = rows[i * STRIDE + 1] - my;
        const d = Math.hypot(dx, dy);
        const f = d < reach && d > 0.01 ? Math.pow(1 - d / reach, 2) * 16 : 0;
        const ease_ = Math.min(1, dt * 7);
        pull[i * 2] += ((dx / (d || 1)) * f - pull[i * 2]) * ease_;
        pull[i * 2 + 1] += ((dy / (d || 1)) * f - pull[i * 2 + 1]) * ease_;
        rows[i * STRIDE] += pull[i * 2];
        rows[i * STRIDE + 1] += pull[i * 2 + 1];
      }
    }

    if (crewState !== 'loading') grown = reduced ? 1 : Math.min(1, grown + dt / 0.7);
    const size = 1 - Math.pow(1 - grown, 3);
    for (let i = 0; i < CREW; i++) pose(rows, i, bones[i], outline, size);

    canvas.style.transform = `translate3d(0,${anchor}px,0)`;
    draw(0.5 + px * 0.5, -0.62 + py * 0.3);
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
    stages.forEach((s) => s.knob?.style.removeProperty('--live'));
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
      cancelAnimationFrame(frame);
      watch.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('webglcontextlost', onLost);
    },
  };
};
