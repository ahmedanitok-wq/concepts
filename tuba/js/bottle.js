// The TUBA bottle: photographs of one bottle (rendered in _src/bottle), with the label put on live so it can spin.
// Cylinder maths below must match _src/bottle/bottle.py. Lengths in cm, measured from the middle of the bottle.
const FW = 8.2, FH = 17, SIZE = { hero: 16.55, ring: 16.3 };
const NECK = { w: 7.4, y0: .555 * FH - FH / 2, y1: .915 * FH - FH / 2, first: -19.125, step: 2.125, n: 29, cols: 6, rows: 5, pad: 4 };
const RING = { w: 7.95, n: 72, cols: 12, rows: 6, tip: 22 };

const VERT = `#version 300 es
in vec2 a; uniform vec4 P, Q; uniform vec2 S; out vec2 p;
void main() {
  p = Q.xy + a * Q.zw;
  float c = cos(P.w), s = sin(P.w);
  vec2 q = P.xy + vec2(p.x * c + p.y * s, p.x * s - p.y * c) * P.z;
  gl_Position = vec4(q.x / S.x * 2. - 1., 1. - q.y / S.y * 2., 0, 1);
}`;

const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 p; out vec4 o;
uniform sampler2D body, liquid, print, letters, grain, light, studio, ring, ringLight;
uniform vec4 F;      // frame a, frame b, blend, 1 = ring set
uniform vec3 V;      // spin, roll, alpha
uniform vec4 C, N;   // liquid sheet: cell size in texture, inner size, padding
const float PI = 3.14159265, R = 3.658, D = 58., Z0 = -6.4, Z1 = 1.1;
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 tone(vec3 x) {
  vec3 e = mix(x * 12.92, 1.055 * pow(max(x, 1e-6), vec3(1. / 2.4)) - .055, step(.0031308, x));
  return mix(e, .86 + .14 * (1. - exp((.86 - e) / .14)), step(.86, e));
}
vec4 neck(float i, vec2 t) { return texture(liquid, (vec2(mod(i, 6.), floor(i / 6.)) + N.zw + t * N.xy) * C.xy, -.3); }
vec4 roll(float i, vec2 t) { return texture(ring, (vec2(mod(i, 12.), floor(i / 12.)) + t) / vec2(12, 6), -.3); }
vec3 rlight(float i, vec2 t, float side) {   // 24 x 12 cells, half light, half sheen
  return texture(ringLight, (vec2(mod(i, 12.), floor(i / 12.)) + vec2((t.x * 23. + .5) / 48. + side * .5, (t.y * 11. + .5) / 12.)) / vec2(12, 6)).rgb;
}
void main() {
  bool rg = F.w > .5;
  vec4 g;
  if (rg) {
    vec2 t = vec2(p.x / ${RING.w} + .5, .5 - p.y / 17.);
    g = mix(roll(F.x, t), roll(F.y, t), F.z) * step(.016, t.y);   // the base above in the sheet touches this edge
  } else {
    g = texture(body, vec2(p.x / 8.2 + .5, .5 - p.y / 17.), -.3);
    vec2 t = vec2(p.x / ${NECK.w} + .5, (${NECK.y1.toFixed(4)} - p.y) / ${(NECK.y1 - NECK.y0).toFixed(4)});
    if (t.y > 0. && t.y < 1. && abs(t.x - .5) < .5)
      g = mix(g, mix(neck(F.x, t), neck(F.y, t), F.z), smoothstep(0., .02, t.y) * smoothstep(1., .985, t.y));
  }
  // where this pixel's line of sight meets the label
  float tip = rg ? ${(RING.tip * Math.PI / 180).toFixed(6)} : 0.;
  vec3 fw = vec3(0, cos(tip), sin(tip)), up = vec3(0, -sin(tip), cos(tip));
  vec3 d = fw * D + up * p.y + vec3(p.x, 0, 0), c0 = -fw * D;
  float A = dot(d.xy, d.xy), B = dot(c0.xy, d.xy), disc = B * B - A * (dot(c0.xy, c0.xy) - R * R);
  vec3 h = c0 + d * ((-B - sqrt(max(disc, 0.))) / A);
  float th = atan(h.x, -h.y), cover = clamp(disc / fwidth(disc) + .5, 0., 1.);
  float dz = max(fwidth(h.z), 1e-5);
  cover *= clamp((h.z - Z0) / dz + .5, 0., 1.) * clamp((Z1 - h.z) / dz + .5, 0., 1.);
  if (cover > 0.) {
    vec2 uv = vec2(.5 + (th + V.x) / (2. * PI), (Z1 - h.z) / (Z1 - Z0));
    vec3 ink = lin(texture(print, uv, -.6).rgb);
    vec2 lt = vec2(th / PI + .5, clamp(uv.y, 0., 1.));
    vec3 li, sh;
    if (rg) { li = mix(rlight(F.x, lt, 0.), rlight(F.y, lt, 0.), F.z); sh = mix(rlight(F.x, lt, 1.), rlight(F.y, lt, 1.), F.z); }
    else { vec2 q = vec2((lt.x * 47. + .5) / 96., (lt.y * 23. + .5) / 24.); li = texture(light, q).rgb; sh = texture(light, q + vec2(.5, 0)).rgb; }
    li *= li * 2.; sh *= sh * .5;
    float gr = texture(grain, uv * vec2(5., 1.632)).r * 2. - 1.;
    vec3 x = ink * li * (1. + gr * .075) + sh * (1. + gr * .3);
    // puffy letters
    vec2 w = vec2(fract(uv.x), uv.y) * vec2(4096, 1336) - vec2(1375.9, 552.9); w /= vec2(1344.21, 314.49);
    if (w.x > 0. && w.x < 1. && w.y > 0. && w.y < 1.) {
      vec2 k = vec2(w.x, clamp(w.y, .01, .99) / 3.), dx = dFdx(uv) * vec2(3.047, 1.416), dy = dFdy(uv) * vec2(3.047, 1.416);
      float m = textureGrad(letters, k + vec2(0, 2. / 3.), dx, dy).r;
      if (m > 0.) {
        vec2 s = vec2(textureGrad(letters, k, dx, dy).r, textureGrad(letters, k + vec2(0, 1. / 3.), dx, dy).r) * 2. - 1.;
        vec3 n0 = vec3(sin(th), -cos(th), 0), n = normalize(vec3(cos(th), sin(th), 0) * s.x + vec3(0, 0, s.y) + n0 * sqrt(max(1. - dot(s, s), .0)));
        // turn the reflection into the ball picture's frame; the ring's lights stay still while the bottle rolls
        vec3 r = reflect(normalize(d), n); r = vec3(r.x, dot(r, up), -dot(r, fw));
        vec3 q = normalize(r + vec3(0, 0, 1)); vec2 e0 = vec2(n0.x, dot(n0, up)), e1 = vec2(n.x, dot(n, up));
        if (rg) { mat2 T = mat2(cos(V.y), -sin(V.y), sin(V.y), cos(V.y)); q.xy = T * q.xy; e0 = T * e0; e1 = T * e1; }
        vec2 half_ = vec2(.25, -.5);
        vec3 a0 = texture(studio, e0 * half_ * .97 + vec2(.25, .5)).rgb, a1 = texture(studio, e1 * half_ * .97 + vec2(.25, .5)).rgb, v = texture(studio, q.xy * half_ * .97 + vec2(.75, .5)).rgb;
        v *= v; v = v / (1.004 - v);
        float st = 1. - sqrt(max(1. - dot(s, s), 0.));
        x = mix(x, ink * .94 * li * (a1 * a1 + .03) / (a0 * a0 + .03) * mix(vec3(1), vec3(1, .68, .5), st * st * .7) + v, m);   // steep sides pick up the orange
      }
    }
    g = mix(g, vec4(tone(x), 1), cover);
  }
  o = g * V.z;
}`;

// Shadow: r = close and dark, g = wide and faint, b = light that came through the drink
const SHADE = `#version 300 es
precision highp float; in vec2 p; out vec4 o; uniform sampler2D shadow; uniform vec4 P; uniform float k;
vec3 at(vec2 off) {   // offsets are on screen, so turn them back into the bottle's frame
  float c = cos(P.w), s = sin(P.w); vec2 q = p - vec2(off.x * c - off.y * s, off.x * s + off.y * c);
  return texture(shadow, vec2(q.x / 24. + .5, .5 - q.y / 34.)).rgb;
}
void main() {
  float a = at(vec2(.8, -.7)).r * .075 + at(vec2(3., -1.8)).g * .075, w = at(vec2(1.9, -1.5)).b * .36;
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;   // dither, no bands
  vec4 c = vec4(vec3(.25, .25, .27) * a, a); c = c * (1. - w) + vec4(1., .925, .70, 1.) * w;
  o = c * k; if (o.a > .002) o += n / 255.;
}`;

export async function createBottle(canvas, { base = 'img/bottle/' } = {}) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) throw new Error('WebGL2 is not available');
  const files = {}, tex = {}, size = {};
  const UNIT = ['body', 'liquid', 'print', 'letters', 'grain', 'light', 'studio', 'ring', 'ringLight', 'shadow'];
  const SRC = { ringLight: 'ring-light' };
  const PLAIN = new Set(['light', 'ringLight', 'studio', 'shadow']);   // smooth maps: no mipmaps
  let prog, shade, last = [], lost = false, ringReady = false, scale = 1;

  const pull = async n => { files[n] ??= await fetch(base + (SRC[n] || n) + '.webp').then(r => { if (!r.ok) throw new Error(r.url + ' ' + r.status); return r.blob(); }); };
  async function upload(n) {
    const img = await createImageBitmap(files[n], { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
    if (lost) return;
    gl.activeTexture(gl.TEXTURE0 + UNIT.indexOf(n)); gl.bindTexture(gl.TEXTURE_2D, tex[n] = gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    size[n] = [img.width, img.height]; img.close();
    const par = (k, v) => gl.texParameteri(gl.TEXTURE_2D, k, v), tile = n === 'print' || n === 'grain';
    par(gl.TEXTURE_WRAP_S, tile ? gl.REPEAT : gl.CLAMP_TO_EDGE); par(gl.TEXTURE_WRAP_T, n === 'grain' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (PLAIN.has(n)) return par(gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D); par(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (n === 'liquid' || n === 'ring') gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 3);   // frames must not mix
    const x = gl.getExtension('EXT_texture_filter_anisotropic');
    if (x && (n === 'print' || n === 'letters')) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(16, gl.getParameter(x.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  }
  function program(fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h));
    }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); gl.useProgram(p);
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); if (UNIT.includes(n)) gl.uniform1i(u[n], UNIT.indexOf(n)); }
    return { p, u };
  }
  async function start() {
    prog = program(FRAG); shade = program(SHADE);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
    await Promise.all(UNIT.filter(n => ringReady || !n.startsWith('ring')).map(n => upload(n)));
  }
  await Promise.all(UNIT.filter(n => !n.startsWith('ring')).map(pull));
  await start();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', async () => { lost = false; await start(); api.draw(last); });

  const rad = Math.PI / 180;
  const api = {
    resize(w, h, dpr = 1) { scale = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); },
    async loadRing() { if (ringReady) return; await Promise.all(['ring', 'ringLight'].map(async n => { await pull(n); await upload(n); })); ringReady = true; },
    draw(list) {
      last = list; if (lost) return;
      const W = canvas.width, H = canvas.height; gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      const quad = (u, b, cm, hw, hh) => { gl.uniform2f(u.S, W, H); gl.uniform4f(u.P, b.x * scale, b.y * scale, b.h * scale / cm, (b.tilt || 0) * rad); gl.uniform4f(u.Q, 0, 0, hw, hh); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
      for (const b of list) {
        const alpha = b.alpha ?? 1, cm = SIZE[b.ring ? 'ring' : 'hero'], r = b.h * .9;
        if (alpha <= 0 || (b.ring && !ringReady) || b.x + r < 0 || b.y + r < 0 || (b.x - r) * scale > W || (b.y - r) * scale > H) continue;
        if (b.shadow > 0) { gl.useProgram(shade.p); gl.uniform1f(shade.u.k, b.shadow * alpha); quad(shade.u, b, cm, 12, 17); }
        const { p, u } = prog; gl.useProgram(p);
        const liquid = b.liquid ?? b.tilt ?? 0; let f;
        if (b.ring) { f = (((liquid % 360) + 360) % 360) / 360 * RING.n; const i = Math.floor(f); gl.uniform4f(u.F, i % RING.n, (i + 1) % RING.n, f - i, 1); }
        else { f = Math.min(NECK.n - 1, Math.max(0, (liquid - NECK.first) / NECK.step)); const i = Math.min(NECK.n - 2, Math.floor(f)); gl.uniform4f(u.F, i, i + 1, f - i, 0); }
        const cw = size.liquid[0] / NECK.cols, ch = size.liquid[1] / NECK.rows, pad = NECK.pad;
        gl.uniform4f(u.C, 1 / NECK.cols, 1 / NECK.rows, 0, 0); gl.uniform4f(u.N, 1 - 2 * pad / cw, 1 - 2 * pad / ch, pad / cw, pad / ch);
        gl.uniform3f(u.V, (b.spin || 0) * rad, (b.tilt || 0) * rad, alpha);
        quad(u, b, cm, (b.ring ? RING.w : FW) / 2, FH / 2);
      }
    },
    hit(b, px, py) {
      const k = SIZE[b.ring ? 'ring' : 'hero'] / b.h, t = (b.tilt || 0) * rad, dx = (px - b.x) * k, dy = (b.y - py) * k;
      const x = Math.abs(dx * Math.cos(t) - dy * Math.sin(t)), y = dx * Math.sin(t) + dy * Math.cos(t);
      return Math.abs(y) < 8.4 && x < (y < 1 ? 3.8 : y > 5.2 ? 2.5 : 3.8 - (y - 1) * .32);
    },
  };
  return api;
}
