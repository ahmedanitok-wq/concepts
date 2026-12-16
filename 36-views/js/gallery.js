// The 3D side of 36 Views: story pictures, the flooded gallery, the round room and an opened print.
// main.js tells it where the visitor is (set); it answers with label positions, hovers and load progress.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as S from './shaders.js';

const BAY = 9, BAYS = 5, EYE = 1.6, START = 3.5, END = -49.3, ARCHZ = -51.15, PW = 2.40, PH = 1.62, PY = 2.05;
const V3 = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

// Progress 0..1 to a camera position, slower where there is something to see. slow(z) = how many times slower.
const makePath = slow => {
  const n = 600, t = [0]; for (let i = 1; i <= n; i++) t.push(t[i - 1] + slow(mix(START, END, i / n)));
  return {
    z(p) { const v = clamp(p) * t[n]; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; t[m] > v ? b = m : a = m; } return mix(START, END, (a + (v - t[a]) / (t[b] - t[a])) / n); },
    p(z) { const f = clamp((START - z) / (START - END)) * n, i = Math.min(n - 1, f | 0); return mix(t[i], t[i + 1], f - i) / t[n]; },
  };
};
const bays = Array.from({ length: BAYS }, (_, k) => BAY * (k + .5));
const widePath = makePath(z => bays.reduce((s, b) => s + .95 * Math.exp(-((z + b - 8.3) ** 2) / 3.2), 1));
// An upright screen is too narrow to see both walls, so there the visitor turns to the left print, then the right one, then walks on to the sentence.
const LEFT = 4.45, RIGHT = 2.8, tallPath = makePath(z => bays.reduce((s, b, k) => { const d = z + b; return s + 3 * ss(6.2, 5.2, d) * ss(1.4, 2.3, d) + (k < BAYS - 1 ? 1.3 * ss(1.2, .6, d) * ss(-3, -2.4, d) : 0); }, 1));
const turn = z => { const k = clamp(Math.round(-z / BAY + .1), 0, BAYS - 1), d = z + bays[k]; return { k, d, l: ss(6.4, 4.8, d) * ss(3.1, 4.1, d), r: ss(4.1, 3.1, d) * ss(1.2, 2.5, d) }; };
const EXPO = 2.3; // how bright the film is for the baked light
const SHADE = [[.2, .24], [.22, .78], [.2, .48]]; // where the story text sits, so the picture can be darker there
export const printProgress = i => innerWidth < innerHeight ? tallPath.p(-bays[i >> 1] + (i % 2 ? RIGHT : LEFT)) : widePath.p(-bays[i >> 1] + 8.6); // gallery progress at which print i is well in view

export async function createStage(canvas, { gallery, wave, story = [], statements = [], fonts = {}, lite = false, on = {} }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  gl.autoClear = false; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.toneMapping = THREE.NoToneMapping; gl.info.autoReset = false;
  const maxAni = Math.min(8, gl.capabilities.getMaxAnisotropy()), TL = new THREE.TextureLoader();
  let dpr = Math.min(devicePixelRatio || 1, lite ? 1.6 : 1.75), W = 1, H = 1, t = 0;
  const flat = v => { const x = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1); x.needsUpdate = true; return x; };
  const black = flat(0), grey = flat(128);
  const tex = (url, srgb = true, o = {}) => new Promise(ok => TL.load('img/' + url, x => { x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = maxAni; Object.assign(x, o); gl.initTexture(x); ok(x); }, undefined, () => ok(null)));

  const scene = new THREE.Scene(), round = new THREE.Scene(), over = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(50, 1.6, .08, 90), mir = new THREE.PerspectiveCamera(); cam.rotation.order = 'YXZ';
  scene.background = round.background = new THREE.Color(0x000000);
  const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), full = new THREE.PlaneGeometry(2, 2);
  const quad = (fragmentShader, uniforms, defines = {}) => {
    const m = new THREE.Mesh(full, new THREE.ShaderMaterial({ vertexShader: S.quadVert, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false })), s = new THREE.Scene();
    m.frustumCulled = false; s.add(m); return { m: m.material, u: uniforms, draw(target = null) { gl.setRenderTarget(target); gl.render(s, ortho); } };
  };

  const target = o => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, ...o });
  const mips = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
  const rtScene = target({ samples: 4, ...mips }), rtRef = target({ samples: lite ? 0 : 2, ...mips });
  const ripW = lite ? 96 : 192, ripH = ripW * 2, ripO = { depthBuffer: false, wrapT: THREE.RepeatWrapping };
  let ripA = target(ripO), ripB = target(ripO); ripA.setSize(ripW, ripH); ripB.setSize(ripW, ripH);

  /* ---------- water ---------- */
  const tN = (() => { // a repeating tile of wave slopes: a sum of waves, worked out once
    const n = 256, hx = new Float32Array(n * n), hy = new Float32Array(n * n); let seed = 7;
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
    for (let w = 0; w < 46; w++) {
      const a = rnd() * 6.283, k = 1 + Math.pow(rnd(), 1.7) * 15, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), l = Math.hypot(kx, ky); if (!l) continue;
      const amp = 1 / Math.pow(l, 1.55), ph = rnd() * 6.283, c = 6.28319 / n;
      for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const v = Math.cos((kx * x + ky * y) * c + ph) * amp; hx[i] += v * kx; hy[i] += v * ky; }
    }
    let m = 0; for (let i = 0; i < hx.length; i++) m = Math.max(m, Math.abs(hx[i]), Math.abs(hy[i]));
    const d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = 127.5 + hx[i] / m * 127; d[i * 4 + 1] = 127.5 + hy[i] / m * 127; d[i * 4 + 3] = 255; }
    const x = new THREE.DataTexture(d, n, n); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; Object.assign(x, mips); x.anisotropy = maxAni; x.needsUpdate = true; return x;
  })();
  const shared = { tRef: { value: rtRef.texture }, uTexM: { value: new THREE.Matrix4() }, uCam: { value: new V3() }, uT: { value: 0 } };
  const ripU = { tRip: { value: ripA.texture }, uRip: { value: new THREE.Vector2(6, 12) }, uPx: { value: new THREE.Vector2(1 / ripW, 1 / ripH) } };
  const waterMat = new THREE.ShaderMaterial({ vertexShader: S.worldVert, fragmentShader: S.waterFrag, defines: { TAPS: lite ? 5 : 9 }, uniforms: { ...shared, ...ripU, tN: { value: tN }, uAmp: { value: .15 }, uGain: { value: 1 }, uReach: { value: 5 }, uDeep: { value: new THREE.Color(.0030, .0040, .0065) } } });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(6.04, 66).rotateX(-Math.PI / 2), waterMat); water.position.z = -24; scene.add(water);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), waterMat); round.add(pool);

  /* ---------- the room: grey stand-in until the baked one is in ---------- */
  const room = new THREE.Group(), roundRoom = new THREE.Group(); scene.add(room); round.add(roundRoom);
  {
    const box = (w, h, d, x, y, z, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); room.add(m); };
    for (const s of [-1, 1]) { box(.1, 7.5, 60, s * 5.05, 3.75, -21, 0x070b18); box(2, .5, 60, s * 4, -.03, -21, 0x1c0d06); for (let k = -1; k <= BAYS; k++) box(.2, 7.5, .24, s * 4.95, 3.75, -BAY * k, 0x0b0705); box(2.5, 7.5, .2, s * 3.95, 3.75, -51.1, 0x0a1126); }
    box(6, 1, .2, 0, 7.1, -51.1, 0x0a1126);
  }

  /* ---------- prints ---------- */
  const printU = []; const prints = gallery.map((g, i) => {
    const side = i % 2 ? 1 : -1, k = i >> 1, r = g.ratio || 1.47, w = PW, h = PH;
    const u = { map: { value: grey }, light: { value: black }, far: { value: black }, uS: { value: new V3() }, uLit: { value: 1 }, uFade: { value: 0 } }; printU.push(u);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ vertexShader: S.worldVert, fragmentShader: S.printFrag, uniforms: u })), uv = mesh.geometry.attributes.uv, cx = Math.min(1, PW / PH / r) * .988, cy = Math.min(1, r * PH / PW) * .988; // fill the opening, trim a hair of paper edge
    for (let q = 0; q < 4; q++) uv.setXY(q, (uv.getX(q) - .5) * cx + .5, (uv.getY(q) - .5) * cy + .5);
    mesh.position.set(side * 4.966, PY, -BAY * (k + .5)); mesh.rotation.y = -side * Math.PI / 2; mesh.userData.i = i; scene.add(mesh);
    return { g, i, side, k, w, h, r, mesh, u, hover: 0, anchor: new V3(side * 4.9, PY + .70, -BAY * (k + .5) - 1.58) };
  });
  const meshes = prints.map(p => p.mesh);

  /* ---------- arch picture ---------- */
  const shape = new THREE.Shape(); shape.moveTo(-2.7, 0); shape.lineTo(2.7, 0); shape.lineTo(2.7, 3.9); shape.absarc(0, 3.9, 2.7, 0, Math.PI); shape.lineTo(-2.7, 0);
  const archGeo = new THREE.ShapeGeometry(shape, 48); { const p = archGeo.attributes.position, uv = archGeo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 5.4 + .5, p.getY(i) / 6.6); }
  const archMat = new THREE.MeshBasicMaterial({ map: black, color: new THREE.Color(.50, .54, .62) }), arch = new THREE.Mesh(archGeo, archMat); arch.position.z = ARCHZ; scene.add(arch);

  /* ---------- statements that stand in the water, and their gold ---------- */
  const TW = 6, TH = 2.75, TY = 1.62, leaf = lite ? 1400 : 6000;
  const words = statements.map((s, k) => {
    const u = { map: { value: black }, uBreak: { value: 0 }, uRise: { value: 0 }, uT: shared.uT }, z = -BAY * (k + 1) + .4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.ShaderMaterial({ vertexShader: S.worldVert, fragmentShader: S.textFrag, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u }));
    mesh.position.set(0, TY, z); mesh.visible = false; mesh.renderOrder = 5; scene.add(mesh); return { s, z, mesh, u, flakes: null, wet: 0 };
  });
  function drawWords() {
    for (const w of words) {
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = lite ? 1536 : 2048; c.height = Math.round(c.width * TH / TW);
      const u = c.width / 1000; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center';
      let fs = 160; do { fs -= 2; x.font = `400 ${fs * u}px ${fonts.display || 'serif'}`; } while (Math.max(...w.s.lines.map(l => x.measureText(l).width)) > c.width * .965);
      w.s.lines.forEach((l, i) => x.fillText(l, c.width / 2, (fs * .80 + i * fs * .98) * u)); x.font = `500 ${35 * u}px ${fonts.text || 'sans-serif'}`; x.fillText(w.s.sub, c.width / 2, (fs * 1.78 + 76) * u);
      const d = x.getImageData(0, 0, c.width, c.height).data, pos = new Float32Array(leaf * 3), rnd = new Float32Array(leaf * 4);
      for (let i = 0, guard = 0; i < leaf && guard < leaf * 400; guard++) {
        const px = Math.random() * c.width | 0, py = Math.random() * c.height | 0; if (d[(py * c.width + px) * 4] < 120) continue;
        pos.set([(px / c.width - .5) * TW, (.5 - py / c.height) * TH, 0], i * 3); rnd.set([clamp(px / c.width * .25 + Math.random() * .75), Math.random(), Math.random(), Math.random()], i * 4); i++;
      }
      const map = new THREE.CanvasTexture(c); map.anisotropy = maxAni; Object.assign(map, mips); w.u.map.value = map;
      if (w.flakes) scene.remove(w.flakes);
      const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.instanceCount = leaf;
      g.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3)); g.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 4));
      w.flakes = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S.flakeVert, fragmentShader: S.flakeFrag, side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { uBreak: w.u.uBreak, uT: shared.uT, uSize: { value: lite ? .030 : .020 } } }));
      w.flakes.frustumCulled = false; w.flakes.position.copy(w.mesh.position); w.flakes.visible = false; scene.add(w.flakes);
    }
  }

  /* ---------- dust in the lamp light ---------- */
  const dustU = { uT: shared.uT, uPx: { value: 1 } };
  {
    const n = lite ? 90 : 260, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 9.4, .3 + Math.random() * 4.6, 4 - Math.random() * 54], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: dustU, vertexShader: S.dustVert, fragmentShader: S.dustFrag })); m.frustumCulled = false; scene.add(m);
  }

  /* ---------- blossoms ---------- */
  const floats = [], floatU = { uCam: shared.uCam };
  function addFloats(list) {
    for (const it of list) {
      if (!it.map) continue;
      const n = it.count, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1), pose = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), vary = new Float32Array(n * 2);
      g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; g.instanceCount = n; pose.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < n; i++) { vary[i * 2] = Math.random(); vary[i * 2 + 1] = Math.random() < .5 ? -1 : 1; const x = Math.random() * 2 - 1; floats.push({ a: pose, i, x: Math.sign(x) * Math.pow(Math.abs(x), .6) * 2.75, z: 1 - Math.random() * 49, vx: 0, vz: 0, s: mix(...it.size, Math.random() ** 1.6), ph: Math.random() * 9, sink: it.sink }); }
      g.setAttribute('aPose', pose); g.setAttribute('aVar', new THREE.InstancedBufferAttribute(vary, 2));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S.floatVert, fragmentShader: S.floatFrag, side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...floatU, map: { value: it.map }, uAspect: { value: it.map.image.width / it.map.image.height }, uLight: { value: new THREE.Color(.62, .577, .533) } } })); m.frustumCulled = false; scene.add(m);
    }
  }
  function moveFloats(dt, z) {
    for (const f of floats) {
      if (f.z > z + 1.5 || f.z < z - 30) continue; const dx = f.x - pt.water.x, dz = f.z - pt.water.z, d2 = dx * dx + dz * dz;
      if (d2 < 1.9) { const k = (1.9 - d2) * (1.1 + pt.speed * 1.4) * dt / Math.sqrt(d2 + .01); f.vx += dx * k; f.vz += dz * k; }
      f.vx += (Math.sin(t * .13 + f.ph * 3) * .012 - f.vx * .9) * dt; f.vz += (Math.cos(t * .11 + f.ph * 2) * .014 - f.vz * .9) * dt; f.x += f.vx * dt; f.z += f.vz * dt;
      if (Math.abs(f.x) > 2.86) { f.x = Math.sign(f.x) * 2.86; f.vx *= -.4; }
      f.a.array.set([f.x, -f.sink * f.s + Math.sin(t * .9 + f.ph) * .004, f.z, f.s], f.i * 4); f.a.needsUpdate = true;
    }
  }

  /* ---------- round room ---------- */
  const panMat = new THREE.MeshBasicMaterial({ map: black, color: new THREE.Color(.74, .72, .68), side: THREE.DoubleSide }), arc = 106 * Math.PI / 180, panH = 9 * arc / (wave?.ratio || 1.47);
  { const pan = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, panH, 96, 1, true, Math.PI - arc / 2, arc), panMat); pan.scale.x = -1; pan.position.y = .55 + panH / 2; round.add(pan); }

  /* ---------- opened print, story, post ---------- */
  const ou = { map: { value: grey }, next: { value: grey }, dmap: { value: grey }, uHasD: { value: 0 }, uMix: { value: 0 }, uT: shared.uT, uShade: { value: 0 }, uTrue: { value: 0 }, uLit: { value: 1 }, uShift: { value: new THREE.Vector2() }, uZoom: { value: 1 }, uTall: { value: 0 } };
  const openMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: S.depthVert, fragmentShader: S.depthFrag, depthTest: false, depthWrite: false, uniforms: ou })); openMesh.frustumCulled = false; openMesh.visible = false; over.add(openMesh);
  const storyQ = quad(S.storyFrag, { tA: { value: black }, tAd: { value: grey }, tB: { value: black }, tBd: { value: grey }, uA: { value: new V3(1.6, 0, 0) }, uB: { value: new V3(1.6, 0, 0) }, uView: { value: 1.6 }, uMix: { value: 0 }, uT: shared.uT, uIn: { value: 0 }, uOut: { value: 0 }, uPtr: { value: new THREE.Vector2() }, uText: { value: new THREE.Vector4() } });
  const film = THREE.ShaderChunk.tonemapping_pars_fragment.replace('color = agxDefaultContrastApprox( color );', 'color = pow( max( agxDefaultContrastApprox( color ), 0. ), vec3( 1.15 ) ); float lum = dot( color, vec3( .2126, .7152, .0722 ) ); color = lum + 1.15 * ( color - lum );'); // a little more contrast and colour than the standard curve
  const post = quad(S.postFrag.replace('FILM', film), { tScene: { value: rtScene.texture }, uRes: { value: new THREE.Vector2() }, uBloom: { value: .55 }, uBlur: { value: 0 }, uAmber: { value: 0 }, uWash: { value: 0 }, uDim: { value: 0 }, uExp: { value: 1 }, uT: shared.uT, uVig: { value: .5 }, toneMappingExposure: { value: 1 } }, { CURVE: 0 });
  const ripQ = quad(S.ripFrag, { tPrev: { value: null }, uPx: ripU.uPx, uDrop: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 1, 0)) } });

  /* ---------- pointer ---------- */
  const pt = { x: 0, y: 0, sx: 0, sy: 0, on: false, speed: 0, water: new V3(99, 0, 99), last: new V3(99, 0, 99), drag: 0 };
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new V3(0, 1, 0), 0), v2 = new THREE.Vector2(), tmp = new V3(), tmp2 = new V3();
  const place = e => { pt.x = e.clientX / W * 2 - 1; pt.y = 1 - e.clientY / H * 2; pt.on = true; };
  let lastX = 0; addEventListener('pointerdown', e => { lastX = e.clientX; }, { passive: true });
  addEventListener('pointermove', e => { if (state.open && e.pointerType === 'touch') pt.drag = clamp(pt.drag - (e.clientX - lastX) / (state.open.room || W), -1, 1); lastX = e.clientX; place(e); }, { passive: true }); // the print follows the finger one to one
  addEventListener('pointerdown', place, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => pt.on = false); addEventListener('pointerup', e => { if (e.pointerType === 'touch') pt.on = false; });

  /* ---------- state ---------- */
  let inkIn = 0, litG = 0, litR = 0; // the first scene bleeds in after the door; rooms stay dark until their light has loaded, then come up
  const state = { mode: 'gate', readyG: false, readyR: false, story: 0, gallery: 0, round: 0, close: 0, open: null, openT: 0, hover: -1, calm: false };
  const drops = [], drop = (x, z, size, force) => { if (drops.length < 6) drops.push([x / 6 + .5, ((z / 12) % 1 + 1) % 1, size * ripW / 192, force]); };

  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; gl.setPixelRatio(dpr); gl.setSize(W, H, false);
    const w = Math.round(W * dpr), h = Math.round(H * dpr), k = lite ? .5 : .62, a = W / H; rtScene.setSize(w, h); rtRef.setSize(Math.round(w * k), Math.round(h * k)); post.u.uRes.value.set(w, h); dustU.uPx.value = dpr;
    cam.aspect = a; lens(0); storyQ.u.uView.value = a; ou.uTall.value = a < 1 ? 1 : 0;
  }
  function lens(lean) { const f = Math.atan(Math.max(Math.tan(25 * Math.PI / 180), .405 / cam.aspect) * (1 - .24 * lean)) * 360 / Math.PI; if (f !== cam.fov || !lens.a || lens.a !== cam.aspect) { cam.fov = f; lens.a = cam.aspect; cam.updateProjectionMatrix(); } }
  resize();

  const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), flipY = new THREE.Matrix4().makeScale(1, -1, 1), clip = new THREE.Vector4(), qv = new THREE.Vector4(), pl = new THREE.Plane();
  function mirror() { // the same view from under the water (a left-right flipped camera), its near plane laid along the surface
    mir.matrixAutoUpdate = false; mir.matrixWorld.copy(flipY).multiply(cam.matrixWorld).multiply(flipY); mir.matrix.copy(mir.matrixWorld); mir.matrixWorldInverse.copy(mir.matrixWorld).invert(); mir.projectionMatrix.copy(cam.projectionMatrix);
    shared.uTexM.value.copy(bias).multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
    pl.copy(plane).applyMatrix4(mir.matrixWorldInverse); clip.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant + .002); const m = mir.projectionMatrix.elements;
    qv.set((Math.sign(clip.x) + m[8]) / m[0], (Math.sign(clip.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); clip.multiplyScalar(2 / clip.dot(qv)); m[2] = clip.x; m[6] = clip.y; m[10] = clip.z + 1; m[14] = clip.w;
  }
  function draw3d(sc) {
    cam.updateMatrixWorld(); shared.uCam.value.setFromMatrixPosition(cam.matrixWorld); mirror(); const w = sc === scene ? water : pool;
    w.visible = false; shared.tRef.value = black; gl.setRenderTarget(rtRef); gl.setClearColor(0); gl.clear(); gl.render(sc, mir); w.visible = true; shared.tRef.value = rtRef.texture; gl.setRenderTarget(rtScene); gl.clear(); gl.render(sc, cam); gl.setRenderTarget(null);
  }
  function ripples() {
    for (let n = 0; n < 2; n++) { ripQ.u.uDrop.value.forEach((v, i) => !n && drops[i] ? v.set(...drops[i]) : v.set(0, 0, 1, 0)); ripQ.u.tPrev.value = ripA.texture; ripQ.draw(ripB); [ripA, ripB] = [ripB, ripA]; }
    drops.length = 0; ripU.tRip.value = ripA.texture;
  }

  let frames = 0, spent = 0, last = 0, running = false, raf = 0; const labels = prints.map(p => ({ i: p.i, side: p.side, x: 0, y: 0, a: 0, hover: 0 }));
  function frame(now) {
    if (!running) return; raf = requestAnimationFrame(frame); const ms = now - last; last = now;
    if (!document.hidden && ms < 200 && state.mode === 'gallery') { frames++; spent += ms; if (frames > 70) { if (spent / frames > 25 && dpr > .85) { dpr = Math.max(.85, dpr * .82); resize(); } frames = spent = 0; } } // slow machine: fewer pixels, same picture
    step(Math.min(.05, ms / 1000));
  }
  function step(dt) {
    t += dt; shared.uT.value = t; gl.info.reset(); const k = 1 - Math.exp(-dt * 3.2); pt.sx += ((state.calm ? 0 : pt.x) - pt.sx) * k; pt.sy += ((state.calm ? 0 : pt.y) - pt.sy) * k;
    if (state.mode === 'gate') { inkIn = .45; return; } if (state.mode === 'story') { inkIn = clamp(inkIn + dt / 1.6); return drawStory(); }
    if (state.mode === 'gallery') drawGallery(dt); else drawRound(dt);
    post.draw(); if (openMesh.visible) { gl.setRenderTarget(null); gl.render(over, cam); }
  }

  function drawStory() {
    const n = story.length, p = clamp(state.story) * n, i = Math.min(n - 1, p | 0), f = p - i, u = storyQ.u, m = i < n - 1 ? clamp((f - .86) / .14) : 0;
    const put = (s, a, d, v, q) => { u[a].value = s ? s.map : black; u[d].value = s?.depth || grey; if (s) u[v].value.set(s.ratio, q, s.depth ? 1 : 0); };
    put(storyTex[i], 'tA', 'tAd', 'uA', i ? (f + .14) / 1.14 : f); put(storyTex[i + 1], 'tB', 'tBd', 'uB', m * .14 / 1.14); u.uMix.value = m; u.uIn.value = Math.max(ss(0, .10, state.story * n), inkIn); u.uOut.value = ss(n - .12, n, state.story * n); u.uPtr.value.set(pt.sx, pt.sy);
    const at = SHADE[i], to = SHADE[Math.min(n - 1, i + 1)]; cam.aspect < 1 ? u.uText.value.set(.4, .16, .72, .75) : u.uText.value.set(mix(at[0], to[0], m), mix(at[1], to[1], m), .72, .55); storyQ.draw();
  }

  function touchWater(dt, maxX, far) {
    pt.water.set(99, 0, 99); if (!pt.on || state.open || state.calm) return; ray.setFromCamera(v2.set(pt.x, pt.y), cam); const hit = ray.ray.intersectPlane(plane, tmp);
    if (!hit || Math.abs(hit.x) > maxX || cam.position.z - hit.z > far) return; const go = hit.distanceTo(pt.last); pt.speed = mix(pt.speed, clamp(go / Math.max(dt, .008) / 4), .3);
    if (go > .03) drop(((hit.x + 3) % 6 + 6) % 6 - 3, hit.z, 2.6, -.055 - .10 * pt.speed); pt.last.copy(hit); pt.water.copy(hit);
  }

  function drawGallery(dt) {
    const tall = cam.aspect < 1, z = (tall ? tallPath : widePath).z(state.gallery), o = state.open, at = tall && turn(z);
    cam.position.set(pt.sx * (tall ? .12 : .34), EYE + pt.sy * .10 + Math.sin(t * .5) * .012, z); cam.rotation.set(pt.sy * .020 + (tall ? .012 : 0), -pt.sx * .045, 0); 
    if (tall) { const x = 1.1 * at.r - 1.5 * at.l, aim = s => Math.atan2(4.97 - s * x, at.d); cam.position.x += x; cam.rotation.y += .97 * (at.l * aim(-1) - at.r * aim(1)); lens(Math.max(at.l, at.r)); }
    cam.updateMatrixWorld(); touchWater(dt, 3, 14);
    for (const w of words) {
      const wz = w.z - (tall ? 5.5 : 0), wy = tall ? 1.72 : TY, d = z - wz, rise = tall ? ss(10.9, 9.5, d) : ss(11.6, 8.8, d), br = tall ? clamp((8.3 - d) / 1.3) : clamp((5.9 - d) / 2.9); w.mesh.visible = d < 11.6 && d > (tall ? 6.4 : 2.2); w.mesh.position.z = wz; w.u.uRise.value = rise; w.u.uBreak.value = br; w.mesh.scale.setScalar(.94); w.mesh.position.y = wy - (1 - rise) * 3.2;
      if (w.flakes) { w.flakes.visible = br > 0 && d > (tall ? 5 : .6); w.flakes.scale.copy(w.mesh.scale); w.flakes.position.set(0, wy, wz); }
      if (rise > .02 && rise < .98 && Math.abs(rise - w.wet) > .004) { drop((Math.random() - .5) * 4.6, wz + (Math.random() - .5) * .3, 3, .05); w.wet = rise; }
    }
    let said = 0; for (const w of words) if (w.mesh.visible) said = Math.max(said, w.u.uRise.value * (1 - ss(.5, 1, w.u.uBreak.value))); archMat.color.setRGB(.85, .85, .85).multiplyScalar(1 - .90 * said); // the picture at the end steps back while words are up
    moveFloats(dt, z); ripples();
    let hov = -1; if (!o && pt.on && !state.calm) { ray.setFromCamera(v2.set(pt.x, pt.y), cam); const h = ray.intersectObjects(meshes, false)[0]; if (h && z - h.object.position.z < 15) hov = h.object.userData.i; }
    if (hov !== state.hover) { state.hover = hov; on.hover?.(hov); }
    for (const p of prints) {
      p.hover = mix(p.hover, p.i === state.hover ? 1 : 0, 1 - Math.exp(-dt * 7)); p.u.uLit.value = (1 + p.hover * .38) * (1 - .88 * said); p.mesh.visible = !(o && o.p === p);
      const d = z - p.mesh.position.z, l = labels[p.i]; tmp.copy(p.anchor).project(cam); l.x = (tmp.x * .5 + .5) * W; l.y = (.5 - tmp.y * .5) * H; l.hover = p.hover; l.mid = tall; if (tall) { tmp.copy(p.mesh.position).setY(PY - PH / 2 - .34).project(cam); l.x = (tmp.x * .5 + .5) * W; l.y = (.5 - tmp.y * .5) * H + 10; } // no room beside the prints on a phone: the name hangs under the one in view
      l.a = (tall ? (p.k === at.k ? ss(.75, 1, p.side < 0 ? at.l : at.r) : 0) : tmp.z < 1 ? ss(14.5, 11, d) * ss(6.0, 7.2, d) : 0) * (1 - state.openT) * (1 - said);
    }
    on.labels?.(labels);
    const near = ss(-47.4, END + .1, z), u = post.u; u.uBlur.value = near * 2.2 + state.openT * 2.6; u.uDim.value = state.openT * .82; u.uWash.value = near; u.uAmber.value = 0; u.uBloom.value = .55; u.uVig.value = .5;
    waterMat.uniforms.uReach.value = 5; waterMat.uniforms.uDeep.value.setRGB(.0030, .0040, .0065);
    if (o) flyPrint(dt); litG = clamp(litG + (state.readyG ? dt / 1.4 : -1)); u.uDim.value = Math.max(u.uDim.value, 1 - io(litG)); draw3d(scene);
  }

  let stemT = 0;
  function drawRound(dt) {
    const r = state.round, go = io(clamp((r - .10) / .62)), tall = cam.aspect < 1, m = cam.projectionMatrix.elements; lens(0); const keep = m[9];
    cam.position.set(pt.sx * .5, 1.75 + pt.sy * .12, mix(tall ? 8.2 : 7.8, tall ? 1 : 4.9, go)); cam.rotation.set(0, -pt.sx * .03, 0);
    m[9] = tall ? mix(.12, .16, go) : mix(.38, .42, go); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); touchWater(dt, 8, 16); if (state.stem && (stemT += dt) > .8) { stemT = 0; ray.setFromCamera(v2.set(state.stem[0] / W * 2 - 1, 1 - state.stem[1] / H * 2), cam); const hit = ray.ray.intersectPlane(plane, tmp); if (hit) drop(((hit.x + 3) % 6 + 6) % 6 - 3, hit.z, 2.4, -.07); } ripples(); // a shifted lens keeps the walls upright, like an architect's camera
    const wake = ss(0, .22, r), c = state.close, u = post.u; u.uBlur.value = (1 - wake) * 3.2 + c * 2.4; u.uWash.value = 1 - ss(0, .16, r); u.uDim.value = c * .88; u.uAmber.value = Math.max((1 - wake) * .35, c * .85); // in through the paper of one print, out of the other u.uBloom.value = .3; u.uVig.value = .42;
    waterMat.uniforms.uReach.value = 4; waterMat.uniforms.uDeep.value.setRGB(.0055, .0042, .0030); litR = clamp(litR + (state.readyR ? dt / 1.4 : -1)); u.uDim.value = Math.max(u.uDim.value, 1 - io(litR)); draw3d(round); m[9] = keep; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  /* ---------- opening a print ---------- */
  const q0 = new THREE.Quaternion(), p0 = new V3(), p1 = new V3();
  function flyPrint(dt) {
    const o = state.open, p = o.p; o.t = clamp(o.t + (o.closing ? -dt : dt / 1.25)); const e = io(o.t); state.openT = e; p.mesh.getWorldPosition(p0); p.mesh.getWorldQuaternion(q0);
    const dist = 2.2, vh = 2 * dist * Math.tan(cam.fov * Math.PI / 360), vw = vh * cam.aspect, r = p.r, w = (vw / vh > r ? vw : vh * r) * 1.045, slack = Math.max(0, w - vw) / 2; o.room = Math.max(60, slack / vh * H); o.pan = mix(o.pan, pt.drag, 1 - Math.exp(-dt * 8));
    p1.set((cam.aspect < 1 ? -clamp(o.pan + Math.sin(t * .12) * .12, -1, 1) * slack : -pt.sx * Math.min(slack, .03)) * e, 0, -dist).applyMatrix4(cam.matrixWorld);
    openMesh.position.lerpVectors(p0, p1, e).addScaledVector(tmp2.set(0, 0, 1).applyQuaternion(cam.quaternion), Math.sin(e * Math.PI) * .25); openMesh.quaternion.slerpQuaternions(q0, cam.quaternion, e); openMesh.scale.set(mix(p.w, w, e), mix(p.h, w / r, e), 1); openMesh.visible = true;
    ou.uShade.value = e * e; ou.uTrue.value = e; ou.uLit.value = (1 + p.hover * .38) * .9; ou.uShift.value.set(-pt.sx * .016 + Math.sin(t * .35) * .003, -pt.sy * .012 + Math.cos(t * .29) * .002).multiplyScalar(state.calm ? 0 : e); ou.uZoom.value = 1 + .012 * e;
    if (o.next && ou.uMix.value < 1) ou.uMix.value = Math.min(1, ou.uMix.value + dt * 2.5);
    if (o.closing && o.t <= 0) { openMesh.visible = false; state.open = null; state.openT = 0; p.mesh.visible = true; on.closed?.(p.i); }
  }
  function open(i) {
    if (state.open || state.mode !== 'gallery') return false; const p = prints[i], me = state.open = { p, t: 0, closing: false, pan: 0, next: null }; pt.drag = 0; ou.map.value = p.u.map.value; ou.uMix.value = ou.uHasD.value = 0; state.hover = -1; on.hover?.(-1);
    tex(`prints/${p.g.id}-d.webp`, false).then(d => { if (d && state.open === me) { ou.dmap.value = d; ou.uHasD.value = 1; } });
    tex(`prints/${p.g.id}-${lite ? 'm' : 'l'}.webp`).then(m => { if (m && state.open === me) ou.next.value = me.next = m; }); return true;
  }

  /* ---------- loading ---------- */
  const storyTex = []; let done = 0, total = 1; const tick = () => on.load?.(++done / total);
  async function loadStory(i) {
    const s = cam.aspect < 1 ? ['p', 'pd'] : ['l', 'd'], id = story[i];
    { const [map, depth] = await Promise.all([tex(`story/${id}-${s[0]}.webp`), tex(`story/${id}-${s[1]}.webp`, false)]); storyTex[i] = map && { map, depth, ratio: map.image.width / map.image.height }; }
  }
  async function loadGallery() {
    total = prints.length + 3; done = 0; drawWords();
    await Promise.all([...prints.map(async p => { const m = await tex(`prints/${p.g.id}-s.webp`); if (m) p.u.map.value = m; tick(); }), tex('prints/wave-arch.webp').then(m => { if (m) { archMat.map = m; archMat.needsUpdate = true; } tick(); }), loadRoom().then(tick), loadFloats().then(tick)]); state.readyG = true;
    if (!lite) for (const p of prints) { const m = await tex(`prints/${p.g.id}-m.webp`); if (m) p.u.map.value = m; }
  }
  async function loadFloats() {
    const n = lite ? .55 : 1, get = k => Promise.all([1, 2, 3, 4].map(i => tex(`blossom/${k}-${i}.webp`))), [f, p] = await Promise.all([get('float'), get('petal')]);
    addFloats([...f.map(map => ({ map, size: [.22, .42], count: Math.round(7 * n), sink: .04 })), ...p.map(map => ({ map, size: [.055, .11], count: Math.round(64 * n), sink: 0 }))]);
  }
  let addRound = () => { };
  async function loadRoom() { // geometry once per kind, repeated down the hall; light comes ready-made in the pictures (img/room/_room.md)
    const get = n => tex(`room/${n}${lite && !/beams|far_|printlight|env/.test(n) ? '-sm' : ''}.webp`, true, { wrapS: THREE.ClampToEdgeWrapping }), names = ['bay_wall', 'bay_wall_albedo', 'bay_walk', 'bay_walk_albedo', 'bay_frame', 'bay_frame_albedo', 'far_wall', 'far_walk', 'far_frame', 'far_print', 'printlight', 'beams', 'end_wall', 'end_side', 'end_walk', 'end_trim', 'arch_reveal', 'env'];
    const [glb, scale, ...maps] = await Promise.all([new GLTFLoader().loadAsync('img/room/room.glb').catch(() => null), fetch('img/room/room.json').then(r => r.json()).catch(() => null), ...names.map(get)]); if (!glb || !scale) return;
    const M = Object.fromEntries(names.map((n, i) => [n, maps[i] || black])), G = {}; glb.scene.traverse(o => { if (o.isMesh) G[o.name] = o.geometry; }); room.clear();
    const merge = (geo, list) => { // list: [x sign, z offset, turned?, row]; turned = the same piece swung round to the right wall
      const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, I = geo.index, n = P.count, m = I.count, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3 * list.length), nor = pos.slice(), uv = new Float32Array(n * 2 * list.length), row = new Float32Array(n * list.length), idx = new Uint32Array(m * list.length);
      list.forEach(([sx, dz, turned, r], k) => { const sz = turned ? -1 : 1, flip = sx * sz < 0; for (let i = 0, o = k * n; i < n; i++, o++) { pos.set([P.getX(i) * sx, P.getY(i), P.getZ(i) * sz + dz], o * 3); nor.set([N.getX(i) * sx, N.getY(i), N.getZ(i) * sz], o * 3); if (U) uv.set([U.getX(i), 1 - U.getY(i)], o * 2); row[o] = r; } for (let i = 0; i < m; i++) idx[k * m + i] = k * n + I.getX(flip ? i - i % 3 + 2 - i % 3 : i); });
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('aRow', new THREE.BufferAttribute(row, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g;
    };
    const add = (name, list, uniforms, defines = {}, fragmentShader = S.roomFrag, into = room) => { if (!G[name]) return; const m = new THREE.Mesh(merge(G[name], list), new THREE.ShaderMaterial({ vertexShader: S.roomVert, fragmentShader, uniforms, defines })); m.frustumCulled = false; into.add(m); };
    addRound = async () => { const names = ['round_wall', 'round_kerb', 'round_base', 'round_edge'], t = await Promise.all(names.map(get)); names.forEach((q, i) => t[i] && scale[q] && add(q, q === 'round_wall' ? [[1, 0, false, 0], [-1, 0, false, 0]] : [[1, 0, false, 0]], { map: { value: t[i] }, uS: { value: new V3(scale[q]) } }, {}, S.roomFrag, roundRoom)); };
    const sides = Array.from({ length: 2 * BAYS }, (_, r) => r < BAYS ? [1, -BAY * r, false, r] : [-1, -BAY * (r - BAYS) - BAY, true, r]), once = [[1, 0, false, 0]], pair = [[1, -45, false, 0], [-1, -45, false, 0]];
    for (const [q, h, more] of [['wall', 256], ['walk', 64, { SHEEN: 1 }], ['frame', 128]]) add('bay_' + q, sides, { map: { value: M['bay_' + q] }, alb: { value: M[`bay_${q}_albedo`] }, far: { value: M['far_' + q] }, uS: { value: new V3(scale['bay_' + q], scale[`bay_${q}_albedo`], scale['far_' + q] || 0) }, ...shared }, { FAR: 1, ROWS: '10.', HALF: (.5 / h).toFixed(5), ...more });
    for (const q of ['end_wall', 'end_trim', 'arch_reveal']) add(q, once, { map: { value: M[q] }, uS: { value: new V3(scale[q] || 0) } });
    add('end_side', pair, { map: { value: M.end_side }, uS: { value: new V3(scale.end_side || 0) } }); add('end_walk', pair, { map: { value: M.end_walk }, uS: { value: new V3(scale.end_walk || 0) }, ...shared }, { SHEEN: 1 });
    add('bay_beam', Array.from({ length: 6 }, (_, k) => [1, -BAY * k, false, k]), { map: { value: M.beams }, uS: { value: new V3(scale.beams || 0) } }, { STRIP: 1, ROWS: '6.', HALF: '.0104' });
    add('lamp_brass', sides, { env: { value: M.env }, uS: { value: scale.env || 0 }, uCam: shared.uCam }, {}, S.brassFrag); add('lamp_glow', sides, { uFat: { value: .007 } }, {}, 'void main(){ gl_FragColor = vec4(4.5, 3.7, 2.8, 1.); }');
    add('bay_print', sides, {}, {}, 'void main(){ gl_FragColor = vec4(.02, .017, .012, 1.); }');
    for (const p of prints) { const u = p.u; u.light.value = M.printlight; u.far.value = M.far_print; u.uS.value.set(scale.printlight || 0, scale.far_print || 0, p.k + (p.side > 0 ? BAYS : 0)); p.mesh.material.defines = { LIGHTMAP: 1 }; p.mesh.material.needsUpdate = true; }
    post.u.toneMappingExposure.value = EXPO; post.m.defines.CURVE = 1; post.m.needsUpdate = true;
  }
  async function loadRound() { const [m] = await Promise.all([tex(`prints/wave-${lite ? 'm' : 'l'}.webp`), addRound()]); if (m) { panMat.map = m; panMat.needsUpdate = true; } state.readyR = true; }

  return {
    state, resize, open, close() { if (state.open) state.open.closing = true; }, set(o) { Object.assign(state, o); }, loadStory, loadGallery, loadRound, step,
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }, stop() { running = false; cancelAnimationFrame(raf); },
    pick(x, y) { ray.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / H * 2), cam); const h = ray.intersectObjects(meshes, false)[0]; const far = cam.aspect < 1 ? 24 : 16; if (h && cam.position.z - h.object.position.z < far) return h.object.userData.i;
      let best = -1, near = 46; for (const p of prints) { const dz = cam.position.z - p.mesh.position.z; if (dz < 3 || dz > far) continue; tmp.copy(p.mesh.position).project(cam); const d = Math.hypot((tmp.x * .5 + .5) * W - x, (.5 - tmp.y * .5) * H - y); if (d < near) { near = d; best = p.i; } } return best; }, // a fingertip is wider than a far print
    info: () => ({ dpr, calls: gl.info.render.calls, tris: gl.info.render.triangles, z: cam.position.z }), _: { scene, round, cam, prints, waterMat, post, room, roundRoom, words, archMat, panMat, gl },
  };
}
