/**
 * One light for everything in a scene. The scene is first drawn from the
 * lamp into a small depth picture; every surface then looks up whether
 * something stands between it and the lamp.
 */
export const SHADOW_SIZE = { small: 1024, large: 2048 };

/** For vertex shaders. `seen` places a point on the screen, or in the lamp's picture while that is drawn */
export const CAST_V = `
uniform vec4 lamp; // middle of the scene, 1 / half its size, 1 while the lamp's picture is drawn
uniform vec2 slope; // how far a shadow moves for every pixel of depth
out vec3 inLamp;
vec4 seen(vec2 at, float z, vec2 view, bool casts){
  vec3 s=vec3((at-slope*z-lamp.xy)*lamp.z, -z/1400.);
  inLamp=s*.5+.5;
  if(lamp.w>.5) return casts?vec4(s,1.):vec4(2.,2.,2.,1.);
  return vec4(at.x/view.x*2.-1., 1.-at.y/view.y*2., -z/2400., 1.);
}`;

/** For fragment shaders. 1 in the light, 0 in the shadow */
export const SHADOW_F = `
in vec3 inLamp;
uniform highp sampler2DShadow lampPicture; uniform vec4 lamp; uniform float rich;
float sunlight(float soft){
  if(rich<.5) return 1.;
  vec3 p=inLamp; p.z-=.0032;
  if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.;
  float r=soft*lamp.z*.5, sum=0.;
  for(int i=0;i<8;i++){ float a=float(i)*2.39996, q=sqrt((float(i)+.5)/8.)*2.*r; sum+=texture(lampPicture,vec3(p.xy+vec2(cos(a),sin(a))*q,p.z)); }
  return sum/8.;
}`;

/** For the floor. A shadow is sharp where something touches the ground and melts away the higher that thing is */
export const SOFT_F = `
uniform highp sampler2D lampDepth;
float softly(float turn){
  if(rich<.5) return 1.;
  vec3 p=inLamp; p.z-=.0022;
  if(p.x<0.||p.x>1.||p.y<0.||p.y>1.) return 1.;
  float px=lamp.z*.5, high=0., hits=0.;
  for(int i=0;i<12;i++){ float a=float(i)*2.39996+turn, q=sqrt((float(i)+.5)/12.)*15.*px; float z=texture(lampDepth,p.xy+vec2(cos(a),sin(a))*q).r; if(z<p.z){ high+=p.z-z; hits+=1.; } }
  if(hits<.5) return 1.;
  float r=clamp(high/hits*2800.*.078,1.3,22.)*px, sum=0.;
  for(int i=0;i<20;i++){ float a=float(i)*2.39996+turn, q=sqrt((float(i)+.5)/20.)*r; sum+=texture(lampPicture,vec3(p.xy+vec2(cos(a),sin(a))*q,p.z)); }
  return sum/20.;
}`;

/** The room as a shiny surface sees it, x to the right, y up, z to the visitor: soft lamps above and at the side, a floor below */
export const ROOM_F = `
vec3 roomLight(vec3 R, float rough){
  float w=.03+rough*.55;
  vec3 c=mix(vec3(.05,.035,.09),vec3(.30,.33,.46),smoothstep(-w,.10+w,R.y));
  c=mix(c,vec3(.62,.66,.80),smoothstep(.05,1.,R.y)*.55);
  // A long lamp over the scene and a tall one on each side
  float bar=smoothstep(.62-w,.62+w,R.y)*smoothstep(.30+w,.30-w,abs(R.z-.12))*smoothstep(.95,.70,abs(R.x));
  float left=smoothstep(-.62+w,-.62-w,R.x)*smoothstep(.06-w,.06+w,R.y)*smoothstep(.60+w,.60-w,R.y);
  float right=smoothstep(.78-w,.78+w,R.x)*smoothstep(.02-w,.02+w,R.y)*smoothstep(.42+w,.42-w,R.y);
  return c+vec3(2.7,2.65,2.6)*bar*(1.-rough*.55)+vec3(1.25,1.2,1.5)*left*(1.-rough*.5)+vec3(.8,.95,1.35)*right*(1.-rough*.5);
}`;
