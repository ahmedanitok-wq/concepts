// The moving background: one camera move from a snow peak, through cloud and a storm at sea,
// up to a globe and down into a forest. Everything is keyed to `v`, the scroll position the
// same moment has on the 1440x900 layout, so laptop and phone share one timeline.
import * as THREE from 'three';

const root = document.documentElement;
const canvas = document.getElementById('scene');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ready = () => { root.dataset.sceneReady = '1'; dispatchEvent(new Event('scene-ready')); };

// ---------- small maths ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// Keyframes [v, ...numbers], eased with a Catmull-Rom curve so nothing changes speed with a jolt.
const track = keys => v => {
  if (v <= keys[0][0]) return keys[0].slice(1);
  const n = keys.length; if (v >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (v > keys[i + 1][0]) i++;
  const p1 = keys[i], p2 = keys[i + 1], p0 = keys[i - 1] || p1, p3 = keys[i + 2] || p2;
  const d = p2[0] - p1[0], t = (v - p1[0]) / d, t2 = t * t, t3 = t2 * t;
  return p1.slice(1).map((_, k) => {
    const a = p1[k + 1], b = p2[k + 1];
    const m1 = i ? (b - p0[k + 1]) / (p2[0] - p0[0]) * d : b - a;
    const m2 = i + 2 < n ? (p3[k + 1] - a) / (p3[0] - p1[0]) * d : b - a;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m2;
  });
};
const colours = keys => track(keys.map(([v, h]) => [v, ...hex(h)]));

// ---------- timeline ----------
const REF = [0, 1350, 2540, 6758, 9458, 11732, 13433, 14283, 16063, 16896];
// Light and shaded side of the cloud, by altitude. The bottom of the screen is "lower down",
// so it reads the same table a little further on and the storm climbs in from below.
const LIGHT = colours([[0, '#fdfeff'], [2300, '#fbfdfe'], [2900, '#e2ecef'], [3350, '#cddce1'], [3800, '#a9bcc4'], [4300, '#8fa4af'], [5000, '#7d919d'], [5700, '#9fb2bb'], [6600, '#b3c5cc']]);
const SHADE = colours([[0, '#bfcad2'], [2300, '#c2cdd5'], [2900, '#b4c5cd'], [3350, '#9aadb7'], [3800, '#657885'], [4300, '#4b5b68'], [5000, '#485966'], [5700, '#5f7380'], [6600, '#72868f']]);
// What shows where no picture covers the screen yet, so a late picture never leaves a white hole.
const BACK = colours([[0, '#dfe6ec'], [2600, '#d3dfe4'], [3500, '#73858f'], [4300, '#5a6b78'], [5900, '#82959f'], [6600, '#34495b'], [8800, '#1a3442'], [9300, '#06141c'], [9800, '#24454d']]);

// ---------- shaders ----------
const LAYER_VS = `
uniform vec4 box; uniform vec2 view; uniform float time, flow, sway, seed;
varying vec2 vUv, vFlow; varying float vY;
float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
void main(){
  vUv = uv;
  vec2 q = uv * vec2(5., 3.) + seed;
  vFlow = flow > 0. ? flow * (vec2(n(q), n(q + 17.)) - .5 + vec2(.22, .1)) : vec2(0.);
  vec2 p = box.xy + vec2(uv.x - .5, .5 - uv.y) * box.zw;
  if (sway > 0.) { float s = 1. - uv.y; p += sway * s * vec2(sin(time*.55 + uv.x*5. + seed) + .5*sin(time*1.3 + uv.x*13.), .5*cos(time*.7 + uv.x*7.)); }
  vY = 1. - p.y / view.y;
  gl_Position = vec4(p.x / view.x * 2. - 1., 1. - p.y / view.y * 2., 0., 1.);
}`;
const LAYER_FS = `
uniform sampler2D map; uniform vec3 lt, lb, st, sb; uniform vec2 tone; uniform float op, cloud, haze, time, flow, dim, floorY, gamma, top, gap, soft, rim;
varying vec2 vUv, vFlow; varying float vY;
void main(){
  vec4 c;
  if (flow > 0.) {
    float a = fract(time * .035), b = fract(a + .5);
    c = mix(texture2D(map, vUv - vFlow * a), texture2D(map, vUv - vFlow * b), abs(a * 2. - 1.));
  } else c = texture2D(map, vUv, soft);
  float y = clamp(1. - vY, 0., 1.);
  vec3 light = mix(lt, lb, y), shade = mix(st, sb, y), rgb = c.rgb / max(c.a, .001);
  // thin cloud carries too little colour data to stretch, so it leans on an even tone
  float l = mix((tone.x + tone.y) * .5, dot(rgb, vec3(.3, .55, .15)), smoothstep(.08, .55, c.a));
  vec3 duo = mix(shade, light, pow(smoothstep(tone.x, tone.y, l), gamma)) * mix(vec3(dim * .96, dim * .99, dim * 1.04), vec3(1.), step(1., dim));
  duo = mix(duo, vec3(.545, .582, .612), top * smoothstep(.38, 1.08, vY) * (1.15 - l));
  vec3 air = mix(shade, light, .72);
  vec3 col = mix(mix(rgb * dim, air, haze), duo, cloud);
  // a breath of film grain hides the compression grid that stretching the cloud pictures brings out
  col += cloud * (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .014;
  // gap eats the darker parts of a cloud picture away, so fog breaks open into real holes
  float hole = gap > 0. ? smoothstep(gap - .35, gap + .1, (l - tone.x) / (tone.y - tone.x)) : 1.;
  gl_FragColor = vec4(col, c.a * op * hole * (rim > 0. ? smoothstep(0., rim, vUv.x) * smoothstep(0., rim, 1. - vUv.x) * smoothstep(0., rim, vUv.y) * smoothstep(0., rim, 1. - vUv.y) : 1.) * (floorY > 0. ? smoothstep(0., floorY, vUv.y) : 1.));
}`;
const FULL_VS = `varying vec2 p; void main(){ p = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }`;

// Fine rain and slow shafts of light. Both faint.
const RAIN_FS = `
uniform float time, op; uniform vec2 view; varying vec2 p;
float h(vec2 q){ return fract(sin(dot(q, vec2(12.98, 78.23))) * 43758.5); }
float drops(vec2 q, float w, float len, float sp){
  q.x += q.y * .34; float col = floor(q.x / w), r = h(vec2(col, w));
  float y = q.y / len + time * sp * (.8 + .5*r) + r * 19.; float cell = floor(y), f = fract(y);
  float on = step(.80, h(vec2(col, cell)));
  float x = fract(q.x / w) - .5;
  return on * smoothstep(.5, .0, abs(x) * 1.6) * smoothstep(0., .25, f) * smoothstep(.55, .25, f);
}
void main(){
  vec2 q = p * view;
  float r = drops(q, 2.2, 90., 5.5) * .5 + drops(q + 91., 3.2, 150., 4.6) * .35;
  float s = p.x * view.x / view.y + p.y * .86;
  float shaft = pow(.5 + .5*sin(s*6.3 + time*.05), 18.) + .6*pow(.5 + .5*sin(s*9.7 - time*.04 + 2.), 26.);
  gl_FragColor = vec4(vec3(.84, .9, .93), op * (r * .20 + shaft * .07 * (.4 + p.y)));
}`;

// The globe is ray-drawn per pixel: centre and radius in pixels, so the limb is always perfect.
const GLOBE_FS = `
uniform sampler2D rMask, rClouds, rRelief, gMask, gClouds, gRelief; uniform vec2 view, centre; uniform float radius, op, night, dusk, hasRegion;
uniform mat3 turn; uniform vec4 bounds; varying vec2 p;
void main(){
  vec2 q = vec2(p.x, 1. - p.y) * view - centre; q.y = -q.y; q /= radius;
  float r = length(q), edge = 1.5 / radius;
  vec3 space = mix(mix(vec3(.322, .380, .435), vec3(.052, .118, .148), night), vec3(.016, .078, .112), dusk);
  vec3 glow = mix(vec3(.80, .86, .90), vec3(.30, .36, .39), night);
  vec2 lit = normalize(vec2(-.55, .83));
  float side = .42 + .58 * smoothstep(-.35, .75, dot(q / max(r, .001), lit));
  float halo = exp(-max(r - 1., 0.) * 34.) * side * step(1., r) + exp(-max(1. - r, 0.) * 26.) * side * step(r, 1.) * .55;
  halo *= 1. - dusk;
  vec3 col = space + (glow - space) * halo * .60;
  if (r < 1.) {
    float z = sqrt(1. - r * r); vec3 nrm = vec3(q, z), w = turn * nrm;
    float lat = asin(clamp(w.y, -1., 1.)), lon = atan(w.x, w.z);
    vec2 g = vec2(lon / 6.2831853 + .5, lat / 3.1415927 + .5), deg = vec2(degrees(lon), degrees(lat));
    vec2 k = (deg - bounds.xy) / (bounds.zw - bounds.xy);
    vec3 d = vec3(texture2D(gMask, g).r, texture2D(gClouds, g).r, texture2D(gRelief, g).r); // sea, cloud, ground detail
    float inside = hasRegion * smoothstep(0., .03, k.x) * smoothstep(1., .97, k.x) * smoothstep(0., .03, k.y) * smoothstep(1., .97, k.y);
    if (inside > 0.) { vec2 c = clamp(k, 0., 1.); d = mix(d, vec3(texture2D(rMask, c).r, texture2D(rClouds, c).r, texture2D(rRelief, c).r), inside); }
    d.b = clamp((d.b - .5) * 1.7 + .5, 0., 1.);
    vec3 land = mix(vec3(.085, .150, .205), vec3(.205, .300, .360), d.b);
    vec3 sea = mix(vec3(.200, .300, .385), vec3(.265, .370, .455), d.b);
    vec3 s = mix(land, sea, d.r);
    s = mix(s, vec3(.66, .74, .79), pow(d.g, .85) * .66);
    float sun = clamp(dot(nrm, normalize(vec3(-.45, .5, .74))), 0., 1.);
    s *= .50 + .58 * sun;
    s = mix(s, vec3(.50, .60, .67), pow(1. - z, 3.2) * .34 * side);
    s = mix(s, vec3(.016, .075, .110) + s * .05, night);
    col = mix(col, s + (glow - space) * halo * .5 * (1. - night * .6), smoothstep(0., edge * 1.5, 1. - r));
  }
  gl_FragColor = vec4(col, op);
}`;

// Sun shafts over the leaves.
const SHAFT_FS = `
uniform float time, op; uniform vec2 view; varying vec2 p;
void main(){
  float x = p.x * view.x / view.y - (1. - p.y) * .34, f = 0.;
  f += pow(.5 + .5*sin(x*17. + time*.07), 4.) * .5; f += pow(.5 + .5*sin(x*41. - time*.05 + 1.3), 3.) * .3; f += pow(.5 + .5*sin(x*7.3 + time*.03 + 4.), 5.) * .6;
  gl_FragColor = vec4(vec3(.78, .84, .74), op * f * .10 * smoothstep(0., .5, 1. - p.y) * (.35 + .65 * p.x));
}`;
const DUST_VS = `
attribute vec4 s; uniform vec2 view; uniform float time, rise, dpr; varying float a;
void main(){
  float y = fract(s.y - time * .006 * (.4 + s.z) - rise * (.35 + s.z)), x = fract(s.x + .012 * sin(time * .3 + s.w * 6.28));
  a = smoothstep(0., .1, y) * smoothstep(1., .85, y) * (.35 + .65 * abs(sin(time * .5 + s.w * 20.)));
  gl_Position = vec4(x * 2. - 1., 1. - y * 2., 0., 1.); gl_PointSize = (1.6 + 2.6 * s.z) * dpr;
}`;
const DUST_FS = `uniform float op; varying float a; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(.74, .92, .90, op * a * smoothstep(.5, .1, d)); }`;

// ---------- scene ----------
function start() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // colours are mixed as the page's own sRGB values
  renderer.sortObjects = true; renderer.setClearColor(new THREE.Color().setRGB(.933, .949, .961), 1);
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  let W = 1, H = 1, phone = false, tops = REF;
  const shared = { time: { value: 0 }, view: { value: new THREE.Vector2(1, 1) }, lt: { value: new THREE.Vector3() }, lb: { value: new THREE.Vector3() }, st: { value: new THREE.Vector3() }, sb: { value: new THREE.Vector3() } };

  // Pictures load when the scroll comes within reach of the scene that needs them.
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
  const groups = {}, files = new Map();
  const load = (name, data) => {
    if (!files.has(name)) files.set(name, fetch(new URL(`../img/${name}`, import.meta.url)).then(r => { if (!r.ok) throw Error(`${name} ${r.status}`); return r.blob(); })
      .then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: data ? 'none' : 'premultiply', colorSpaceConversion: 'none' }))
      .then(bmp => {
        const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true;
        t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = data ? 8 : 2; t.needsUpdate = true; t.userData = { ratio: bmp.height / bmp.width, tone: tone(bmp) }; renderer.initTexture(t); bmp.close?.(); return t;
      }));
    return files.get(name);
  };
  const pad = new OffscreenCanvas(64, 40).getContext('2d', { willReadFrequently: true });
  const tone = bmp => {
    pad.clearRect(0, 0, 64, 40); pad.drawImage(bmp, 0, 0, 64, 40); const d = pad.getImageData(0, 0, 64, 40).data, l = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 130) l.push((d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / 255);
    l.sort((a, b) => a - b); if (!l.length) return [0, 1];
    const lo = l[l.length * .04 | 0], hi = l[l.length * .97 | 0], gap = Math.max(0, .24 - (hi - lo)) / 2; return [lo - .02 - gap, hi + .02 + gap];
  };
  const need = (group, from, jobs) => { groups[group] = { from, jobs, done: null }; };
  const fetchNear = v => Object.values(groups).forEach(g => { if (!g.done && v > g.from) g.done = Promise.all(g.jobs.map(j => j().catch(e => console.warn('scene picture missing:', e.message)))); });

  const quad = new THREE.PlaneGeometry(1, 1), mesh = new THREE.PlaneGeometry(1, 1, 40, 24);
  const add = (geo, mat, order) => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return m; };
  const full = (fs, uniforms, order) => { const m = add(quad, new THREE.ShaderMaterial({ vertexShader: FULL_VS, fragmentShader: fs, uniforms, transparent: true, depthTest: false, depthWrite: false }), order); m.visible = false; return m; };

  // A picture on a plane. `place(v)` returns {x, y, w, op} in real pixels, centre-based.
  const layers = [];
  const layer = (order, file, opt, place) => {
    const u = { ...shared, map: { value: blank }, box: { value: new THREE.Vector4() }, op: { value: 0 }, tone: { value: new THREE.Vector2(0, 1) }, cloud: { value: opt.cloud ?? 0 }, haze: { value: 0 }, dim: { value: 1 }, gamma: { value: opt.gamma || 1.5 }, top: { value: 0 }, gap: { value: 0 }, soft: { value: opt.soft || 0 }, rim: { value: opt.rim || 0 }, floorY: { value: opt.floor || 0 }, flow: { value: still ? 0 : opt.flow || 0 }, sway: { value: 0 }, seed: { value: order * 3.7 } };
    const m = add(mesh, new THREE.ShaderMaterial({ vertexShader: LAYER_VS, fragmentShader: LAYER_FS, uniforms: u, transparent: true, depthTest: false, depthWrite: false }), order);
    m.visible = false;
    const L = { m, u, place, opt, ratio: 0 }; layers.push(L);
    return () => load(file).then(t => { u.map.value = t; L.ratio = t.userData.ratio; L.born = performance.now(); if (opt.cloud) u.tone.value.set(...t.userData.tone); });
  };

  // ---- hero: peak, ridges and the sea of cloud. Laptop keys are [v, x, y, width] of the picture's
  // centre line and top, measured from the reference; phone keys are in a 390x844 frame.
  let k = 1;                                                           // design px to real px
  const toX = x => W / 2 + (x - 720) * k, toY = y => H / 2 + (y - 450) * k;
  const at = (keys, phoneKeys) => { const L = track(keys), P = phoneKeys ? track(phoneKeys) : L; return v => (phone ? P : L)(v); };
  const tip = { peak: [.356, .075], far: [.5255, .053], ridge: [.530, .051], rock: [.724, .032] }; // where the summit sits inside each cut-out

  const peakAt = at([[0, 918, 222, 1000], [300, 868, 222, 640], [700, 845, 248, 460], [1050, 825, 282, 370], [1400, 800, 278, 315], [1900, 780, 262, 260], [2400, 770, 250, 230]],
    [[0, 785, 184, 1000], [400, 665, 215, 640], [860, 555, 248, 460], [1400, 540, 262, 330], [2000, 530, 262, 260], [2400, 530, 262, 230]]);
  const farAt = at([[0, 368, 290, 430], [300, 390, 322, 250], [700, 400, 360, 170]]);
  const ridgeAt = at([[0, 250, 492, 380], [300, 440, 420, 200], [700, 500, 398, 130], [1400, 540, 390, 90]]);
  const rockAt = at([[0, 1380, 595, 620], [300, 1112, 478, 320], [700, 1022, 436, 170], [1050, 960, 424, 100], [1400, 924, 396, 70]]);
  const tipped = (path, t, op, haze) => (v, L) => {
    const [x, y, w] = path(v), wpx = w * k, hpx = wpx * L.ratio;
    return { x: toX(x) + (.5 - t[0]) * wpx, y: toY(y) + (.5 - t[1]) * hpx, w: wpx, op: op(v), haze: haze(v) };
  };

  const jobs1 = [
    layer(0, 'sky.webp', { cloud: 1, full: 1.12, depth: 2 }, v => ({ op: 1 - smooth(3100, 3900, v), shift: -v * .02, top: 1.3 * (1 - smooth(2200, 2900, v)) })),
    layer(10, 'peak-far.webp', { depth: 4, floor: .35 }, tipped(farAt, tip.far, v => .9 * (1 - smooth(500, 1000, v)), () => .62)),
    layer(30, 'peak.webp', { depth: 9, floor: .22 }, tipped(peakAt, tip.peak, v => 1 - smooth(1500, 2150, v), v => (phone ? .34 : .04) + .3 * smooth(0, 1900, v))),
    layer(45, 'ridge.webp', { depth: 12, floor: .35 }, tipped(ridgeAt, tip.ridge, v => .85 * (1 - smooth(900, 1500, v)), v => .30 + .3 * smooth(0, 900, v))),
    layer(60, 'rock.webp', { depth: 24, floor: .25 }, tipped(rockAt, tip.rock, v => 1 - smooth(1100, 1500, v), v => .03 + .4 * smooth(0, 1300, v)))
  ];
  // Clouds: x and width in 1440 design px, `c` the scroll position where the sprite sits mid-screen,
  // `s` how fast it passes compared with the page. Nearer clouds pass faster.
  const cloud = (order, file, x, w, c, s, op, o = {}) => jobs1.push(layer(order, file, { cloud: 1, flow: .022, depth: order * .35, ...o }, v => {
    const y = toY(o.y ? o.y(v) : 450 + (c - v) * s), hgt = w * k * .5;
    const seen = smooth(o.in ?? -2000, (o.in ?? -2000) + 500, v) * (1 - smooth(o.out ?? 99999, (o.out ?? 99999) + 700, v));
    return { x: toX(x), y, w: w * k, op: y > H + hgt * 1.2 || y < -hgt * 1.2 ? 0 : op * seen, dim: o.dark?.(v) };
  }));
  const B1 = 'bank-1.webp', B2 = 'bank-2.webp', P = i => `puff-${i}.webp`;
  //    order file  x     w     c     s    op
  cloud(5, B1, 620, 2500, 0, 0, .9, { y: v => 760 - v * .02, out: 1900 });         // horizon behind the peak
  const foot = v => { const [, y, w] = peakAt(v); return y + w * .47; };             // where the peak sinks into the cloud
  cloud(40, B1, 900, 2700, 0, 0, .95, { y: v => foot(v) + 400, out: 1900 });
  cloud(42, P(1), 1180, 900, 0, 0, .7, { y: v => foot(v) + 60 - v * .05, out: 1500 });
  cloud(44, P(2), 470, 900, 0, 0, .7, { y: v => foot(v) + 40 - v * .03, out: 1500 });
  cloud(55, B2, 420, 3000, 2250, .36, 1);
  cloud(58, P(3), 330, 1000, 1150, .34, .8);
  cloud(70, P(4), 1180, 1100, 1300, .42, .7);
  cloud(72, B1, 980, 3200, 2500, .42, .95);
  cloud(74, P(1), 260, 1300, 1950, .5, .8);
  cloud(76, B2, 420, 3100, 2950, .45, .85);
  cloud(77, P(3), 1150, 1400, 2600, .56, .8);
  // the storm
  const front = v => .58 + .34 * smooth(3500, 4300, v);
  cloud(86, B1, 420, 2900, 3740, .85, 1, { y: v => 450 + ((phone && W >= 600 ? 3420 : 3740) - v) * .85, dark: front, gamma: 1.3, out: 4700 });        // the dark front that rolls in from below
  cloud(88, P(2), 1240, 1700, 3850, .7, .7, { dark: front, out: 4600 });
  cloud(94, P(1), 260, 1500, 4250, .5, .35);
  cloud(96, P(2), 1120, 1600, 4900, .34, .3, { dim: .8 });
  cloud(112, P(1), 60, 1700, 4700, .6, .35);
  // fog that closes over the ship and opens on the globe
  cloud(150, B1, 600, 3000, 6000, .6, .9, { out: 5900 });
  cloud(154, P(3), 300, 1700, 6050, .75, .7, { out: 6000 });
  cloud(156, P(2), 1150, 1900, 6700, .75, .8, { out: 6300 });

  // ---- storm: sky, water, ship
  const shipAt = track([[2950, 850, 985, 520], [3100, 838, 862, 514], [3500, 826, 742, 508], [3900, 804, 634, 500], [4200, 794, 555, 484], [4550, 775, 452, 462], [4900, 770, 340, 440], [5250, 758, 200, 415], [5600, 750, 150, 380], [6000, 748, 90, 350]]);
  const shipIn = v => smooth(3080, 3330, v) * (1 - smooth(4950, 5800, v));
  const bob = () => still ? 0 : Math.sin(shared.time.value * .6) * 2.2;
  const jobs2 = [
    layer(80, 'storm.webp', { cloud: 1, full: 1.25, depth: 3, gamma: 1.6 }, v => ({ op: smooth(3350, 4000, v) * (1 - smooth(6200, 6600, v)), shift: (4300 - v) * .05 })),
    layer(152, 'storm.webp', { cloud: 1, full: 1.5, depth: 14, gamma: 1.2, flow: .02 }, v => ({ op: smooth(5050, 5700, v) * (1 - smooth(6650, 7100, v)), shift: (6000 - v) * .25, gap: 1.15 * smooth(5500, 6900, v) })),
    layer(98, 'sea.webp', { cloud: .75, depth: 10, rim: .3 }, v => { const [x, y, w] = shipAt(v); return { x: toX(x + w * .06), y: toY(y + w * .03), w: w * 2.5 * k, op: .62 * shipIn(v) * smooth(3150, 3650, v) }; }),
    layer(100, 'ship.webp', { depth: 12 }, v => { const [x, y, w] = shipAt(v); return { x: toX(x), y: toY(y) + bob(), w: w * k, op: shipIn(v), haze: .6 * smooth(4500, 5700, v), dim: 1.12 }; })
  ];
  const rain = full(RAIN_FS, { time: shared.time, view: shared.view, op: { value: 0 } }, 120);

  // ---- globe
  const gu = { rMask: { value: blank }, rClouds: { value: blank }, rRelief: { value: blank }, gMask: { value: blank }, gClouds: { value: blank }, gRelief: { value: blank }, view: shared.view, dusk: { value: 0 }, centre: { value: new THREE.Vector2() }, radius: { value: 1 }, op: { value: 0 }, night: { value: 0 }, hasRegion: { value: 0 }, turn: { value: new THREE.Matrix3() }, bounds: { value: new THREE.Vector4(-40, -10, 110, 75) } };
  const globe = full(GLOBE_FS, gu, 140); gu.born = gu.sharp = Infinity;
  // Fitted to coastlines in the reference frames, so the same countries sit under the same words.
  //                     v     cx    cy    radius lat  lon roll
  const globeAt = at([[6000, 1440, 2500, 2900, -11, 14, 1], [6400, 1387, 2096, 2440, -8, 20, 2], [7000, 1269, 1528, 1714, -5, 27, 2.4], [7700, 1115, 1150, 1225, 0, 40, 3.2], [8400, 940, 1163, 1158, 0, 62, -.7], [9100, 535, 1160, 1075, 0, 78, -1], [9600, 470, 1200, 1060, 0, 84, -1]],
    // a phone sees only the middle, so its globe turns further and brings India in
    [[6000, 1440, 2500, 2900, -11, 14, 1], [6400, 1387, 2096, 2440, -8, 20, 2], [7000, 1269, 1528, 1714, -5, 27, 2.4], [7600, 1080, 1150, 1225, -6, 42, 3.2], [8350, 900, 1163, 1158, -16, 72, -.7], [9100, 720, 1162, 1075, -16, 84, -1], [9600, 700, 1200, 1060, -16, 88, -1]]);
  const offices = [...document.querySelectorAll('.offices li')].map(el => ({ el, lat: +el.dataset.lat * Math.PI / 180, lon: +el.dataset.lon * Math.PI / 180 }));
  const euler = new THREE.Euler(), m4 = new THREE.Matrix4(), inv = new THREE.Matrix3(), vec = new THREE.Vector3();
  const near = matchMedia('(max-width: 1023px)').matches ? 'region-s' : 'region', parts = ['Mask', 'Clouds', 'Relief'];
  const earth = (u, where, wrap) => load(`earth-${where}-${u.slice(1).toLowerCase()}.webp`, 1).then(t => { if (wrap) t.wrapS = THREE.RepeatWrapping; gu[u].value = t; });
  const jobs3 = [() => Promise.all(parts.map(p => earth('g' + p, 'global', 1))).then(() => { gu.born = performance.now(); }), () => Promise.all(parts.map(p => earth('r' + p, near))).then(() => { gu.sharp = performance.now(); })];
  const placeGlobe = (v, arrive) => {
    const op = v < 9900 ? smooth(5900, 6150, v) * arrive(gu.born) : 0; // stays solid until the forest covers it
    gu.hasRegion.value = arrive(gu.sharp);
    globe.visible = op > 0; gu.op.value = op;
    if (!op) { offices.forEach(o => { o.el.style.opacity = 0; }); return; }
    const [cx, cy, r, lat, lon, roll] = globeAt(v), px = toX(cx), py = toY(cy), R = r * k;
    gu.centre.value.set(px, py); gu.radius.value = R; gu.night.value = smooth(8550, 9100, v); gu.dusk.value = smooth(8950, 9350, v);
    euler.set(-lat * Math.PI / 180, lon * Math.PI / 180, -roll * Math.PI / 180, 'YXZ'); m4.makeRotationFromEuler(euler);
    gu.turn.value.setFromMatrix4(m4); inv.copy(gu.turn.value).transpose();
    const show = smooth(6300, 6700, v) * (1 - smooth(8700, 8950, v));
    for (const o of offices) {
      vec.set(Math.cos(o.lat) * Math.sin(o.lon), Math.sin(o.lat), Math.cos(o.lat) * Math.cos(o.lon)).applyMatrix3(inv);
      o.el.style.opacity = show * smooth(.12, .3, vec.z);
      o.el.style.transform = `translate3d(${(px + vec.x * R).toFixed(1)}px, ${(py - vec.y * R).toFixed(1)}px, 0)`;
    }
  };

  // ---- forest
  const inForest = v => smooth(9350, 9850, v), drift = v => Math.max(0, v - 9500);
  // Positions are centres in the 1440x900 picture. The camera pans right, so near leaves drift left
  // faster than the trees behind. The fronds keep to the right edge on every width.
  const leaf = (order, file, o, x, y, w, pan, dim) => layer(order, file, o, v => ({
    x: (o.right ? W - (1440 - x) * k * (phone ? .62 : 1) : toX(x)) - drift(v) * pan * k, y: toY(y) - drift(v) * pan * .06 * k, w: w * k * (1 + drift(v) * .000012), op: inForest(v), dim }));
  const jobs4 = [
    layer(160, 'forest-bg.webp', { full: 1.26, depth: 4 }, v => ({ op: inForest(v), shift: -drift(v) * .006, pan: 80 - drift(v) * .024, dim: .94 })),
    leaf(164, 'leaves-lit.webp', { sway: 4, depth: 10 }, 900, 258, 1100, .095, .72),
    leaf(168, 'fronds.webp', { sway: 8, depth: 16, right: 1, soft: 1.2 }, 1250, 246, 560, .018, 1),
    leaf(170, 'leaves-dark.webp', { sway: 5, depth: 22 }, 390, 177, 980, .034, 1)
  ];
  const shafts = full(SHAFT_FS, { time: shared.time, view: shared.view, op: { value: 0 } }, 166);
  const seeds = new Float32Array(90 * 4).map(() => Math.random());
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('s', new THREE.BufferAttribute(seeds, 4)); dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
  const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({ vertexShader: DUST_VS, fragmentShader: DUST_FS, uniforms: { time: shared.time, view: shared.view, rise: { value: 0 }, dpr: { value: 1 }, op: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false }));
  dust.frustumCulled = false; dust.renderOrder = 172; dust.visible = false; scene.add(dust);

  need('hero', -1, jobs1); need('storm', 700, jobs2); need('globe', 3400, jobs3); need('forest', 6600, jobs4);

  // ---------- frame ----------
  const marks = [...document.querySelectorAll('[data-scene]')];
  const measure = () => {
    W = innerWidth; H = innerHeight; phone = W < 1024; k = Math.max(W / 1440, H / 900);
    const dpr = Math.min(devicePixelRatio || 1, phone ? 1.5 : 1.5);
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); dust.material.uniforms.dpr.value = dpr; shared.view.value.set(W, H);
    tops = marks.map(m => m.getBoundingClientRect().top + scrollY); tops.push(root.scrollHeight);
  };
  const toV = y => { let i = 0; while (i < tops.length - 2 && y >= tops[i + 1]) i++; return REF[i] + clamp((y - tops[i]) / (tops[i + 1] - tops[i])) * (REF[i + 1] - REF[i]); };
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!still && matchMedia('(pointer: fine)').matches) addEventListener('pointermove', e => { mouse.tx = e.clientX / W - .5; mouse.ty = e.clientY / H - .5; }, { passive: true });

  const back = new THREE.Color(); let readyAt = Infinity;
  const set3 = (u, c) => u.value.set(c[0], c[1], c[2]);
  const draw = now => {
    const v = window.__v ?? toV(scrollY);
    shared.time.value = still ? 40 : now / 1000 + 40;
    mouse.x += (mouse.tx - mouse.x) * .04; mouse.y += (mouse.ty - mouse.y) * .04;
    fetchNear(v);
    const d = v + (phone && W >= 600 ? 450 * smooth(2850, 3150, v) * (1 - smooth(4300, 4900, v)) : 0); // a tablet reaches the white text sooner
    set3(shared.lt, LIGHT(d)); set3(shared.st, SHADE(d)); set3(shared.lb, LIGHT(d + 700)); set3(shared.sb, SHADE(d + 700));
    const arrive = born => still || born < readyAt ? 1 : smooth(0, 500, now - born); // a picture that loads late fades in
    renderer.setClearColor(back.setRGB(...BACK(v)), 1);
    for (const L of layers) {
      const p = L.ratio ? L.place(v, L) : { op: 0 }; p.op *= arrive(L.born);
      L.m.visible = p.op > .004; if (!L.m.visible) continue;
      let w = p.w, h;
      if (L.opt.full) { w = Math.max(W, H / L.ratio) * L.opt.full; h = w * L.ratio; p.x = clamp(W / 2 + (p.pan || 0) * k, W - w / 2, w / 2); p.y = H / 2 + (p.shift || 0) * H / 900; p.y = clamp(p.y, H - h / 2, h / 2); }
      else h = w * L.ratio;
      const d = L.opt.depth || 0;
      L.u.box.value.set(p.x - mouse.x * d * 2, p.y - mouse.y * d, w, h);
      L.u.op.value = p.op; L.u.haze.value = p.haze || 0; L.u.dim.value = p.dim ?? L.opt.dim ?? 1; L.u.top.value = p.top || 0; L.u.gap.value = p.gap || 0; L.u.sway.value = still ? 0 : L.opt.sway || 0;
    }
    rain.material.uniforms.op.value = smooth(3250, 3700, v) * (1 - smooth(5000, 5500, v)); rain.visible = rain.material.uniforms.op.value > 0;
    placeGlobe(v, arrive);
    const f = inForest(v); shafts.visible = dust.visible = f > 0; shafts.material.uniforms.op.value = f;
    dust.material.uniforms.op.value = f * .8; dust.material.uniforms.rise.value = drift(v) * .0004;
    renderer.render(scene, camera);
  };

  measure(); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);
  canvas.addEventListener('webglcontextlost', () => root.classList.add('no-gl'));
  fetchNear(toV(scrollY)); const here = toV(scrollY);
  Promise.all(Object.values(groups).filter(g => g.done).map(g => g.done)).then(() => {
    draw(performance.now()); readyAt = performance.now(); ready();
    if (still) { const once = () => requestAnimationFrame(draw); addEventListener('scroll', once, { passive: true }); addEventListener('resize', once); setInterval(once, 700); return; }
    renderer.setAnimationLoop(draw);
  });
}

try {
  if (location.protocol === 'file:') throw Error('opened from disk: pictures cannot reach WebGL');
  start();
} catch (e) { console.info('Background scene off:', e.message); root.classList.add('no-gl'); ready(); }
