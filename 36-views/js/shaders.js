// GLSL for the gallery. Colours inside the 3D scene are linear; the post pass turns them into screen colours.

export const noise = /* glsl */`
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return vnoise(p) * .5 + vnoise(p * 2.1 + 7.) * .28 + vnoise(p * 4.3 + 3.) * .22; }`;

export const worldVert = /* glsl */`
varying vec3 vW; varying vec2 vUv; varying vec3 vN;
void main(){ vUv = uv; vec4 p = vec4(position, 1.); vec3 n = normal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
  #endif
  vec4 w = modelMatrix * p; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`;

/* Black water: the mirrored room is drawn from below the surface, then looked up along the true
   reflected ray of a moving surface, several times per pixel so ripples smear the way real ones do. */
export const waterFrag = /* glsl */`
precision highp float;
uniform sampler2D tRef, tN, tRip; uniform mat4 uTexM; uniform vec3 uCam; uniform float uT, uAmp, uGain, uReach;
uniform vec2 uRip, uPx; uniform vec3 uDeep; varying vec3 vW;
${noise}
vec2 slope(vec2 p){
  vec2 a = texture2D(tN, p * .085 + uT * vec2(.0040, .0090)).xy * 2. - 1.;
  vec2 b = texture2D(tN, p.yx * .21 + uT * vec2(-.013, .007)).xy * 2. - 1.;
  vec2 c = texture2D(tN, p * .033 - uT * vec2(.0030, .0022)).xy * 2. - 1.;
  return a * .62 + b * .30 + c * .95; }
vec2 rip(vec2 p){ vec2 u = vec2(p.x / uRip.x + .5, p.y / uRip.y), e = uPx;
  return vec2(texture2D(tRip, u + vec2(e.x,0)).r - texture2D(tRip, u - vec2(e.x,0)).r,
              texture2D(tRip, u + vec2(0,e.y)).r - texture2D(tRip, u - vec2(0,e.y)).r); }
void main(){
  vec3 V = uCam - vW; float d = length(V); V /= d;
  vec2 w = rip(vW.xz), g = slope(vW.xz) * uAmp + w * .55;
  float j = h21(gl_FragCoord.xy + fract(uT) * 61.); vec3 acc = vec3(0.); float fr = 0.;
  for(int i = 0; i < TAPS; i++){
    float f = (float(i) + j) / float(TAPS) - .5;
    vec2 gi = g + f * vec2(.010, .034) * (1. + g.yx * 6.);
    vec3 N = normalize(vec3(-gi.x, 1., -gi.y)), R = reflect(-V, N); R.y = max(R.y, .015); R = normalize(R);
    vec4 q = uTexM * vec4(vW + R * uReach, 1.); vec2 uv = q.xy / q.w;
    acc += min(textureLod(tRef, clamp(uv, .002, .998), .6).rgb, vec3(6.));
    fr += pow(1. - clamp(dot(V, N), 0., 1.), 3.6);
  }
  acc /= float(TAPS); fr /= float(TAPS);
  float F = clamp(.075 + .925 * fr, 0., 1.) * uGain;
  vec3 R0 = reflect(-V, normalize(vec3(-g.x, 1., -g.y))); float hx = vW.x + R0.x * 7.4 / max(R0.y, .05); // stirred water catches the faint light from the roof
  gl_FragColor = vec4(uDeep * (1. - F) + acc * F + vec3(.30, .40, .66) * exp(-hx * hx * .5) * min(length(w) * 16., 1.) * F * 2.2, 1.);
}`;

/* Little wave tank that wraps along the room; the pointer, the blossoms and the rising words stir it. */
export const ripFrag = /* glsl */`
precision highp float; uniform sampler2D tPrev; uniform vec2 uPx; uniform vec4 uDrop[6]; varying vec2 vUv;
void main(){ vec2 c = texture2D(tPrev, vUv).rg;
  float s = texture2D(tPrev, vUv + vec2(uPx.x,0)).r + texture2D(tPrev, vUv - vec2(uPx.x,0)).r + texture2D(tPrev, vUv + vec2(0,uPx.y)).r + texture2D(tPrev, vUv - vec2(0,uPx.y)).r;
  float h = (s * .5 - c.g) * .976;
  for(int i = 0; i < 6; i++){ vec2 e = vUv - uDrop[i].xy; e.y = fract(e.y + .5) - .5; e /= uPx; h += uDrop[i].w * exp(-dot(e, e) / (uDrop[i].z * uDrop[i].z)); }
  gl_FragColor = vec4(clamp(h, -1., 1.), c.r, 0., 1.); }`;

export const quadVert = /* glsl */`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/* Baked surfaces. map = lamp light times surface colour; albedo times glow = what the arch adds. */
export const roomVert = /* glsl */`attribute float aRow; uniform float uFat; varying vec3 vW; varying vec2 vUv; varying float vRow; varying vec3 vN; void main(){ vUv = uv; vRow = aRow; vN = normal; vW = position + normal * uFat; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;
export const roomFrag = /* glsl */`
precision highp float; uniform sampler2D map, alb, far, tRef; uniform mat4 uTexM; uniform vec3 uCam; uniform vec3 uS; varying vec3 vW, vN; varying vec2 vUv; varying float vRow;
void main(){
  #ifdef ROWS
  vec2 u = vec2(vUv.x, (vRow + clamp(vUv.y, HALF, 1. - HALF)) / ROWS);
  #endif
  #ifdef STRIP
  vec3 c = texture2D(map, u).rgb * uS.x;
  #else
  vec3 c = texture2D(map, vUv).rgb * uS.x;
  #endif
  #ifdef FAR
  c += texture2D(alb, vUv).rgb * uS.y * texture2D(far, u).rgb * uS.z;
  #endif
  #ifdef SHEEN
  vec3 V = normalize(uCam - vW); vec4 q = uTexM * vec4(vW + reflect(-V, vec3(0.,1.,0.)) * 3.5, 1.); float F = .04 + .96 * pow(1. - clamp(V.y, 0., 1.), 5.), grain = dot(c, vec3(1.)) / (dot(c, vec3(1.)) + .10);
  c += min(textureLod(tRef, clamp(q.xy / q.w, .002, .998), 4.2).rgb, vec3(1.)) * F * .42 * (.45 + grain) * step(.5, vN.y);
  #endif
  gl_FragColor = vec4(c, 1.); }`;
/* Brass seen in the dark: it only shows what the room around it looks like. */
export const brassFrag = /* glsl */`
precision highp float; uniform sampler2D env; uniform float uS; uniform vec3 uCam; varying vec3 vW, vN;
void main(){ vec3 N = normalize(vN), R = reflect(normalize(vW - uCam), N); vec2 u = vec2(atan(R.x, -R.z) / 6.28318 + .5, asin(clamp(R.y, -1., 1.)) / 3.14159 + .5);
  gl_FragColor = vec4(textureLod(env, u, 3.).rgb * uS * vec3(.78,.53,.24) + vec3(.020,.011,.004), 1.); }`;

/* A print on the wall: paper colour times the pool of lamp light. */
export const printFrag = /* glsl */`
precision highp float; uniform sampler2D map; uniform float uLit, uFade; varying vec2 vUv;
#ifdef LIGHTMAP
uniform sampler2D light, far; uniform vec3 uS; // uS: scale of the lamp light, scale of the light from the arch, row in that picture
#endif
void main(){ vec3 c = texture2D(map, vUv).rgb; c = max(mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.18), 0.) * 1.22;
  #ifdef LIGHTMAP
  vec3 l = texture2D(light, vUv).rgb * uS.x + texture2D(far, vec2(vUv.x, (uS.z + clamp(vUv.y, .02, .98)) * .1)).rgb * uS.y;
  #else
  float x = (vUv.x - .5) * 1.5; vec3 l = vec3(1., .86, .66) * (.30 + 1.0 * exp(-x * x * 1.1) * exp(-pow(1.06 - vUv.y, 1.5) * 1.15));
  #endif
  gl_FragColor = vec4(c * l * uLit * (1. - uFade), 1.); }`;

/* Words standing in the water. uRise 0..1 lifts them out, uBreak 0..1 burns them into gold. */
export const textFrag = /* glsl */`
precision highp float; uniform sampler2D map; uniform float uBreak, uRise, uT; varying vec3 vW; varying vec2 vUv;
${noise}
void main(){ if(vW.y < .004) discard;
  vec2 u = vUv; float near = exp(-vW.y * 5.) * (1. - uRise); u.x += sin(vW.y * 60. + uT * 5.) * .012 * near;
  float a = texture2D(map, u).r; if(a < .02) discard;
  float n = fbm(vUv * vec2(26., 11.)) * .8 + vUv.x * .12 + (1. - vUv.y) * .08, k = uBreak * 1.25 - .12;
  float gone = smoothstep(k, k + .012, n), rim = (1. - smoothstep(k, k + .07, n)) * step(.001, uBreak);
  vec3 c = mix(vec3(.80, .74, .62), vec3(1.5, .86, .28), rim);
  c = mix(c, vec3(.05,.032,.018), (1. - smoothstep(k - .05, k + .01, n)) );
  a *= max(gone, (1. - smoothstep(.0, .22, k - n)) * .55 * step(.001, uBreak));
  gl_FragColor = vec4(c, a * smoothstep(0., .12, uRise)); }`;

/* Gold leaf that comes off the words. */
export const flakeVert = /* glsl */`
attribute vec3 aPos; attribute vec4 aRnd; uniform float uBreak, uT, uSize; varying float vGlint, vLife, vS; varying vec2 vQ;
mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t); vec3 k = a * (1. - c); return mat3(a.x*k.x+c, a.y*k.x+a.z*s, a.z*k.x-a.y*s, a.x*k.y-a.z*s, a.y*k.y+c, a.z*k.y+a.x*s, a.x*k.z+a.y*s, a.y*k.z-a.x*s, a.z*k.z+c); }
void main(){ float born = aRnd.x * .80 + .02, t = clamp((uBreak * 1.35 - born) / .62, 0., 1.);
  vec3 ax = normalize(aRnd.yzw - .5 + .001); mat3 r = rot(ax, aRnd.y * 40. + t * 9. * (aRnd.z - .3) + uT * (.5 + aRnd.w));
  vec3 p = r * (position * uSize * (.30 + pow(aRnd.w, 5.) * 2.4)); vec3 n = r * vec3(0,0,1);
  vec3 drift = vec3((aRnd.y - .5) * 2.6 + sin(uT * .7 + aRnd.z * 40.) * .25, (aRnd.z - .28) * 1.9 - t * t * 1.5, (aRnd.w - .2) * 2.2) * (t * (1.6 - .6 * t));
  vec4 w = modelMatrix * vec4(aPos + p + drift, 1.); w.y = max(w.y, .01 + aRnd.x * .01);
  vec3 V = normalize(cameraPosition - w.xyz); vGlint = pow(abs(dot(n, normalize(V + vec3(0., .9, .2)))), 14.); vLife = step(.0001, t) * (1. - smoothstep(.55, 1., t)) * smoothstep(.5, 1.7, distance(cameraPosition, w.xyz)); vQ = position.xy; vS = aRnd.y * 50.;
  gl_Position = projectionMatrix * viewMatrix * w; if(vLife < .001) gl_Position = vec4(2., 2., 2., 1.); }`;
export const flakeFrag = /* glsl */`
precision highp float; varying float vGlint, vLife, vS; varying vec2 vQ;
void main(){ float an = atan(vQ.y, vQ.x), r = length(vQ * vec2(1., 1.35)) - (.34 + .07 * sin(an * 3. + vS) + .05 * sin(an * 5. + vS * 1.7) + .03 * sin(an * 11. + vS)), a = clamp(.5 - r / fwidth(r), 0., 1.) * vLife; if(a < .05) discard;
  gl_FragColor = vec4(mix(vec3(.20, .105, .028), vec3(3.4, 2.1, .85), vGlint), a); }`;

/* Blossoms and petals: upright cards that turn toward the walker, anchored at the water line. */
export const floatVert = /* glsl */`
attribute vec4 aPose; attribute vec2 aVar; uniform vec3 uCam; uniform float uAspect; varying vec2 vUv; varying vec3 vW;
void main(){ vec3 o = vec3(aPose.x, aPose.y, aPose.z); vec2 f = normalize(uCam.xz - o.xz); vec3 r = vec3(f.y, 0., -f.x);
  vec2 q = vec2(position.x * aVar.y, position.y + .5); vec3 w = o + (r * q.x + vec3(0.,1.,0.) * q.y / uAspect) * aPose.w;
  vUv = uv; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`;
export const floatFrag = /* glsl */`
precision highp float; uniform sampler2D map; uniform vec3 uLight; varying vec2 vUv; varying vec3 vW;
void main(){ vec4 t = texture2D(map, vUv); if(t.a < .08) discard;
  float b = fract(-vW.z / 9.) - .5, lamp = exp(-b * b * 14.) * smoothstep(-.5, 3.2, abs(vW.x));
  gl_FragColor = vec4(t.rgb / max(t.a, .25) * min(t.a * 1.2, 1.) * uLight * (.34 + .75 * lamp), t.a); }`;

/* Last step: bloom from the small copies of the picture, film curve, dusk tint, blur, edges, grain. */
export const postFrag = /* glsl */`
precision highp float; uniform sampler2D tScene; uniform vec2 uRes; uniform float uBloom, uBlur, uAmber, uDim, uWash, uExp, uT, uVig; varying vec2 vUv;
FILM
${noise}
vec3 soft(vec2 u, float l){ vec2 e = exp2(l) * .75 / uRes; vec3 c = textureLod(tScene, u, l).rgb * .25;
  c += (textureLod(tScene, u + vec2(e.x,0), l).rgb + textureLod(tScene, u - vec2(e.x,0), l).rgb + textureLod(tScene, u + vec2(0,e.y), l).rgb + textureLod(tScene, u - vec2(0,e.y), l).rgb) * .125;
  return c + (textureLod(tScene, u + e, l).rgb + textureLod(tScene, u - e, l).rgb + textureLod(tScene, u + vec2(e.x,-e.y), l).rgb + textureLod(tScene, u + vec2(-e.x,e.y), l).rgb) * .0625; }
vec3 toSrgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
void main(){ vec3 c = uBlur > .01 ? soft(vUv, uBlur) : textureLod(tScene, vUv, 0.).rgb;
  vec3 b = soft(vUv, 3.4) * .42 + soft(vUv, 4.8) * .34 + soft(vUv, 6.2) * .24; c += max(b - .28, 0.) * uBloom;
  c *= uExp * (1. - uDim);
  float l = dot(c, vec3(.3, .55, .15)); c = mix(c, l * vec3(1.45, .93, .42) * 1.02, uAmber);
  #if CURVE == 1
  c = AgXToneMapping(c);
  #else
  c = c / (1. + max(c - .55, 0.) * .75);
  #endif
  vec3 o = mix(toSrgb(c), vec3(.60, .52, .40), uWash);
  vec2 q = vUv - .5; o *= 1. - uVig * smoothstep(.22, .86, length(q * vec2(1.05, .95)));
  float g = h21(gl_FragCoord.xy + fract(uT * 7.13) * 311.) + h21(gl_FragCoord.yx + fract(uT * 3.7) * 173.) - 1.;
  o += g * (.012 + .016 * (1. - smoothstep(0., .5, l)));
  gl_FragColor = vec4(o, 1.); }`;

/* A flat picture given gentle depth: every point slides by how near it is. Used for the story and for an opened print. */
export const depthVert = /* glsl */`varying vec2 vUv; varying vec4 vP; void main(){ vUv = uv; gl_Position = vP = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const depthFrag = /* glsl */`
precision highp float; uniform sampler2D map, next, dmap; uniform float uHasD, uMix, uT, uShade, uTrue, uLit, uZoom, uTall; uniform vec2 uShift; varying vec2 vUv; varying vec4 vP;
${noise}
vec3 toSrgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec2 dive(vec2 u){ if(uHasD < .5) return u; vec2 p = u; for(int i = 0; i < 5; i++){ float d = texture2D(dmap, p).r; p = u + uShift * (d - .45); } return p; }
float shade(vec2 s){ float wide = max((1. - smoothstep(-.75, .02, s.x)), smoothstep(.16, .62, s.x)) * .80 + smoothstep(.62, 1., abs(s.y)) * .25;
  float tall = max((1. - smoothstep(-.56, -.02, s.y)) * .84, smoothstep(.26, .62, s.y) * .84); return clamp(mix(wide, tall, uTall), 0., .88); }
void main(){ vec2 u = (vUv - .5) / uZoom + .5; vec2 p = clamp(dive(u), .001, .999);
  vec3 c = mix(texture2D(map, p).rgb, texture2D(next, p).rgb, uMix);
  vec2 s = vP.xy / vP.w; float x = (vUv.x - .5) * 1.5; vec3 wall = vec3(1., .86, .66) * (.30 + exp(-x * x * 1.1) * exp(-pow(1.06 - vUv.y, 1.5) * 1.15)) * uLit;
  c *= mix(wall, vec3(1.), uTrue);
  vec3 o = toSrgb(c) * (1. - uShade * shade(s)) + (h21(gl_FragCoord.xy + fract(uT * 7.) * 91.) - .5) * .016;
  gl_FragColor = vec4(o, 1.); }`;

export const dustVert = /* glsl */`uniform float uT, uPx; varying float a;
void main(){ vec3 p = position; float s = position.x * 7. + position.z * 3.; p += vec3(sin(uT * .21 + s), sin(uT * .17 + s * 1.7), cos(uT * .13 + s * .6)) * .22; vec4 v = modelViewMatrix * vec4(p, 1.); float d = -v.z;
  a = (.35 + .65 * sin(uT * .6 + s * 4.) * sin(uT * .37 + s)) * smoothstep(1., 3., d) * (1. - smoothstep(6., 22., d)); gl_Position = projectionMatrix * v; gl_PointSize = uPx * clamp(16. / d, 1.4, 4.2); }`;
export const dustFrag = /* glsl */`varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.9, .72, .46) * max(a, 0.) * (1. - smoothstep(.1, 1., r)) * .5, 1.); }`;

/* Story pictures, full screen, two at a time, melting into each other like wet ink. */
export const storyFrag = /* glsl */`
precision highp float; uniform sampler2D tA, tAd, tB, tBd; uniform vec3 uA, uB; uniform float uView, uMix, uT, uIn, uOut; uniform vec2 uPtr; uniform vec4 uText; varying vec2 vUv;
${noise}
vec3 toSrgb(vec3 c){ c = clamp(c, 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 pic(sampler2D m, sampler2D d, vec3 a, vec2 q){ // a = picture ratio, progress 0..1, has depth
  vec2 u = q - .5; if(a.x > uView) u.x *= uView / a.x; else u.y *= a.x / uView;
  u /= 1.16 - a.y * .10; u += .5 + vec2((a.y - .5) * .012, 0.);
  vec2 sh = (uPtr * vec2(.010, .006) + (a.y - .5) * vec2(.020, .006)) * a.z, p = u;
  for(int i = 0; i < 5; i++) p = u + sh * (texture2D(d, p).r - .4);
  return texture2D(m, clamp(p, .001, .999)).rgb; }
void main(){ float n = fbm(vUv * vec2(3.2 * uView, 3.2) + 4.), k = smoothstep(n * .7, n * .7 + .3, uMix);
  vec3 c = k < .999 ? pic(tA, tAd, uA, vUv) : vec3(0.); if(k > .001) c = mix(c, pic(tB, tBd, uB, vUv), k);
  vec2 q = vUv - .5; vec3 o = toSrgb(c); float l = dot(o, vec3(.3, .6, .1));
  o = mix(vec3(l), o, 1.08) * mix(vec3(.50, .58, .80), vec3(1.02, .94, .80), smoothstep(.25, .95, l)); o = o * o * .86; // printed paper seen by evening light
  o *= 1. - .90 * smoothstep(.16, .78, length(q * vec2(1.04, .98)));
  o *= 1. - uText.z * (1. - smoothstep(.10, uText.w, length((vUv - uText.xy) * vec2(1., min(1., 1.2 / uView)))));
  float a = smoothstep(n * .6, n * .6 + .4, uIn) * (1. - uOut);
  gl_FragColor = vec4(o * a + (h21(gl_FragCoord.xy + fract(uT * 7.) * 91.) - .5) * .035, 1.); }`;
