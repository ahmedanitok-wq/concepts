// The page side of 36 Views: the gate, scroll to story / gallery / panorama / closing, opened prints, carousel and sound.
import * as data from './works.js';
import { statements } from './words.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, upright = () => innerWidth / innerHeight < .8;
const LEN = { story: 3000, gallery: upright() ? 14000 : 11000, round: 2000, last: 2000 }, A = { story: 0, gallery: 3000 }; A.round = A.gallery + LEN.gallery; A.last = A.round + LEN.round; A.end = A.last + LEN.last;
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
const PLACES = { 'red-fuji': 'South Wind, Clear Sky', ejiri: 'Suruga Province', kajikazawa: 'Kai Province', fujimigahara: 'Owari Province', storm: 'Lightning on the slope', mishima: 'Kai Province', 'mannen-bridge': 'Fukagawa, Edo', honganji: 'Asakusa, Edo', 'tama-river': 'Musashi Province', misaka: 'Kai Province' };
const NAMES = { 'red-fuji': 'Red Fuji', ejiri: 'Ejiri', kajikazawa: 'Kajikazawa', fujimigahara: 'Fujimigahara', storm: 'Storm below Fuji', mishima: 'Mishima Pass', 'mannen-bridge': 'Mannen Bridge', honganji: 'Honganji', 'tama-river': 'Tama River', misaka: 'Lake at Misaka' };
const lite = matchMedia('(pointer: coarse)').matches || innerWidth < 900;

html.classList.add('js'); carousel();
addEventListener('pointerdown', () => html.classList.add('touch'), true); addEventListener('keydown', () => html.classList.remove('touch'), true); // focus rings are for the keyboard
if (!calm && location.protocol !== 'file:' && webgl()) cinema().catch(e => { console.error(e); html.classList.remove('cinema', 'locked'); plain(); }); else { html.classList.remove('cinema', 'locked'); plain(); }
function plain() { $('.enter').onclick = () => $('#story').scrollIntoView(); $('#end [data-go]').onclick = () => scrollTo(0, 0); }

async function cinema() {
  html.classList.add('cinema', 'locked'); history.scrollRestoration = 'manual'; scrollTo(0, 0);
  const walk = $('#walk'), gate = $('#gate'), bar = $('.bar'), corner = $('.corner'), hint = $('.hint'), year = $('#year'), labels = $('#labels'), dlg = $('#print'), nav = { gallery: $('.a1'), wave: $('.a2') };
  if (matchMedia('(pointer: coarse)').matches) $('.tip', dlg).textContent = 'Drag to look around';
  const below = [$('#gallery'), $('#end'), $('#works')]; below.forEach(x => x.inert = true); // behind the gate, out of reach of the Tab key
  const layers = { story: $('#story'), gallery: $('#gallery'), round: $('#wave'), last: $('#last') };
  walk.style.height = `calc(${A.end}px + 100vh)`; let stage = null, entered = false, s = 0, target = 0, now = performance.now(), chapter = -1, returnTo = null;

  // words of the story, one span each
  const texts = $$('#story article p').map(p => { const w = p.textContent.trim().split(/\s+/); p.setAttribute('aria-label', w.join(' ')); p.innerHTML = w.map(x => `<span class="w" aria-hidden="true">${x}</span>`).join(' '); return $$('.w', p); });
  const articles = $$('#story article'), progress = $('.progress'), names = articles.map(a => a.dataset.name), years = [[1760, 1779], [1780, 1832], [1833, 1849]];

  // one button per print: they sit beside the frames, and the keyboard walks through them
  const tags = data.gallery.map((g, i) => { const b = document.createElement('button'); b.innerHTML = `<small></small><span></span>`; b.firstChild.textContent = PLACES[g.id] || ''; b.lastChild.textContent = NAMES[g.id] || g.title; b.setAttribute('aria-label', `Open ${g.title}`); if (i % 2) b.className = 'r'; b.onclick = () => openPrint(i); b.onfocus = () => { if (b.matches(':focus-visible') && !html.classList.contains('touch')) go(A.gallery + at(i) * LEN.gallery, true); }; labels.append(b); return b; });
  let at = i => (i >> 1) / 5, fetched = false;

  const ready = (async () => {
    const [{ createStage, printProgress }] = await Promise.all([import('./gallery.js'), document.fonts.load('400 40px Display'), document.fonts.load('500 20px Manrope')]); at = printProgress;
    stage = await createStage($('#stage'), {
      gallery: data.gallery, wave: data.wave, story: ['scene1', 'scene2', 'scene3'], statements, lite, fonts: { display: 'Display', text: 'Manrope' }, on: {
        labels(ls) { for (const l of ls) { const b = tags[l.i], show = l.a > .01; b.style.opacity = 0; if (show) { b.style.transform = `translate(${l.x | 0}px,${l.y | 0}px)` + (l.mid ? ' translateX(-50%)' : l.side > 0 ? ' translateX(-100%)' : ''); b.style.opacity = Math.max(l.a * .8, l.hover); } b.style.pointerEvents = l.a > .5 ? '' : 'none'; } },
        hover(i) { html.style.cursor = i >= 0 ? 'zoom-in' : ''; }, closed() { returnTo?.focus({ preventScroll: true }); returnTo = null; },
      },
    });
    window.stage = stage; await stage.loadStory(0); stage.start();
  })();

  /* ---------- gate ---------- */
  const film = () => $(upright() ? '#gate video.p' : '#gate video.l'); addEventListener('load', () => setTimeout(() => { const v = film(); v.preload = 'auto'; v.load(); }, 300)); if (document.readyState === 'complete') film().preload = 'auto';
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { if (entered) return; const b = $('.branches').style; b.setProperty('--px', (.5 - e.clientX / innerWidth) * 26 + 'px'); b.setProperty('--py', (.5 - e.clientY / innerHeight) * 14 + 'px'); }, { passive: true });
  $('.enter').onclick = () => enter(0);
  async function enter(to) {
    if (entered) return; entered = true; gate.classList.add('go'); if (!fetched) { fetched = true; ready.then(() => Promise.all([stage.loadStory(1), stage.loadStory(2), stage.loadGallery()])).then(() => stage.loadRound()).then(loadBloom); } /* the heavy part waits for the door */ const v = film(), t0 = performance.now();
    const played = new Promise(ok => { v.onended = ok; setTimeout(ok, 4200); v.play().catch(() => setTimeout(ok, 700)); }); await Promise.all([played, Promise.race([ready, new Promise(r => setTimeout(r, 9000))])]); await ready;
    if (to >= A.gallery) while (!stage?.state.readyG && performance.now() - t0 < 12000) await new Promise(r => setTimeout(r, 60));
    s = target = to; scrollTo(0, to); html.classList.remove('locked'); below.forEach(x => x.inert = false); scrollTo(0, to); gate.classList.add('gone'); corner.classList.add('on'); gate.inert = true; now = performance.now(); requestAnimationFrame(tick); if (!to) hint.classList.add('on');
  }
  $$('[data-go]').forEach(a => a.addEventListener('click', e => { const k = a.dataset.go; e.preventDefault(); if (k === 'gate') return back(); const y = k === 'works' ? $('#works').getBoundingClientRect().top + scrollY : k === 'wave' ? A.round + LEN.round * .86 : A.gallery + (upright() ? at(0) * LEN.gallery : 40); entered ? go(y) : enter(Math.min(y, A.end)).then(() => go(y)); }));
  function go(y, smooth) { if (!smooth) { s = y; scrollTo({ top: y, behavior: 'instant' }); } else scrollTo({ top: y, behavior: Math.abs(y - scrollY) < 3600 ? 'smooth' : 'instant' }); }
  function back() { html.classList.add('locked'); below.forEach(x => x.inert = true); entered = false; gate.inert = false; gate.classList.remove('go', 'gone'); corner.classList.remove('on'); bar.classList.remove('on'); const v = film(); v.pause(); v.currentTime = 0; scrollTo({ top: 0, behavior: 'instant' }); s = target = 0; stage?.set({ mode: 'gate' }); Object.values(layers).forEach(l => l.classList.remove('on')); $('.enter').focus({ preventScroll: true }); }

  /* ---------- scroll ---------- */
  function tick(t) {
    if (!entered) return; requestAnimationFrame(tick); const dt = Math.min(.05, (t - now) / 1000); now = t; target = held < 0 ? scrollY : held; s += (target - s) * (1 - Math.exp(-dt * (lite ? 9 : 6))); if (Math.abs(target - s) < .3) s = target;
    const mode = s < A.gallery ? 'story' : s < A.round ? 'gallery' : 'round', last = s >= A.last, off = s > A.end + innerHeight; if (off !== tick.off) { tick.off = off; off ? stage.stop() : stage.start(); } if (off) return;
    const p = { story: s / LEN.story, gallery: clamp((s - A.gallery) / LEN.gallery), round: clamp((s - A.round) / LEN.round), last: clamp((s - A.last) / LEN.last) };
    stage.set({ mode, story: p.story, gallery: p.gallery, round: last ? 1 : p.round, close: last ? ss(.50, .74, p.last) : 0 });
    layers.story.classList.toggle('on', mode === 'story'); layers.gallery.classList.toggle('on', mode === 'gallery'); layers.round.classList.toggle('on', mode === 'round' && !last); layers.last.classList.toggle('on', last);
    bar.classList.toggle('on', held < 0 && mode !== 'story' && s < A.end + innerHeight * .1); mode === 'gallery' ? nav.gallery.setAttribute('aria-current', 'true') : nav.gallery.removeAttribute('aria-current'); mode === 'round' ? nav.wave.setAttribute('aria-current', 'true') : nav.wave.removeAttribute('aria-current');
    corner.classList.toggle('on', s < A.end + innerHeight * .5); if (s > 260) hint.classList.remove('on');
    html.classList.toggle('dark', mode === 'gallery' ? !stage.state.readyG : mode === 'round' && !stage.state.readyR);
    if (mode === 'story') story(p.story); $('.words', layers.round).classList.toggle('up', p.round > .60 && !last); layers.round.classList.toggle('deep', p.round > .52); $('.words', layers.last).classList.toggle('up', p.last > .72); bloom(p.last);
  }
  function story(p) {
    const x = clamp(p) * 3, i = Math.min(2, x | 0), f = x - i; if (i !== chapter) { chapter = i; $('i b', progress).style.transform = 'scaleX(0)'; $('span', progress).textContent = ['I', 'II', 'III'][i] + ' · ' + names[i]; }
    articles.forEach((a, k) => a.classList.toggle('off', k !== i || (i < 2 && f > .93) || (i === 2 && f > .95))); const n = clamp((f - .06) / .62) * texts[i].length; texts.forEach((ws, k) => ws.forEach((w, j) => w.classList.toggle('on', k === i && j < n)));
    const [a, b] = years[i]; year.textContent = Math.round(a + (b - a) * clamp(f / .9)); year.style.opacity = 1 - ss(.95, 1, p); $('i b', progress).style.transform = `scaleX(${clamp(f / .86)})`;
  }

  /* ---------- opened print ---------- */
  function openPrint(i) { if (!stage.open(i)) return; const g = data.gallery[i]; returnTo = tags[i]; $('h2', dlg).textContent = g.title; $('.meta', dlg).innerHTML = ''; const m = $('.meta', dlg); for (const line of [g.titleJa, g.year.replace(/^a/, 'A'), `${g.medium}, ${g.size}`]) if (line) m.append(line, document.createElement('br')); const a = document.createElement('a'); a.href = g.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${g.museum}, ${g.accession}`; m.append(a); $('.tale', dlg).textContent = g.text; dlg.showModal(); $('.shut', dlg).focus({ preventScroll: true }); html.classList.add('held'); held = scrollY; openedAt = performance.now(); requestAnimationFrame(() => dlg.classList.add('in')); }
  let openedAt = 0, downX = 0, held = -1;
  function closePrint() { if (!dlg.open || performance.now() - openedAt < 400) return; dlg.classList.remove('in'); stage.close(); setTimeout(() => { dlg.close(); html.classList.remove('held'); scrollTo({ top: held, behavior: 'instant' }); held = -1; }, 420); }
  dlg.addEventListener('cancel', e => { e.preventDefault(); closePrint(); }); dlg.addEventListener('pointerdown', e => { downX = e.clientX; }); dlg.addEventListener('click', e => { if (!e.target.closest('a') && Math.abs(e.clientX - downX) < 10) closePrint(); });
  addEventListener('click', e => { if (dlg.open || !stage || stage.state.mode !== 'gallery' || e.target.closest('a,button,dialog')) return; const i = stage.pick(e.clientX, e.clientY); if (i >= 0) openPrint(i); });

  /* ---------- the big blossom: 60 rendered frames on a small canvas ---------- */
  const bc = $('#bloom'), bx = bc.getContext('2d'), N = 60, shots = []; let shown = '';
  async function loadBloom() { for (let i = 0; i < N; i += 1) { if (lite && i % 2) continue; const im = new Image(); im.src = `img/blossom/open-${String(i).padStart(3, '0')}.webp`; await im.decode().then(() => shots[i] = im, () => { }); } }
  function bloom(p) {
    const rise = ss(.0, .15, p), openT = ss(.09, .40, p) * (1 - ss(.54, .76, p)), fade = 1 - ss(.64, .78, p), f = Math.round(openT * (N - 1)); let im = shots[f]; for (let k = 1; !im && k < 8; k++) im = shots[f - k] || shots[f + k]; const vis = p > 0 && p < 1 && !!im; if (!vis) stage.set({ stem: null }); bc.style.visibility = vis ? 'visible' : 'hidden'; if (!vis) return;
    const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), key = [f, rise.toFixed(3), fade.toFixed(3), w, h, p.toFixed(3)].join(); if (key === shown) return; shown = key; if (bc.width !== w || bc.height !== h) { bc.width = w; bc.height = h; } bx.clearRect(0, 0, w, h);
    const z = Math.min(h * 1.02, w * 1.12) * (1 + .05 * p), dark = ss(.50, .78, p), y = h * (1.52 - .98 * rise) - h * .05 * ss(.3, .8, p); bx.globalAlpha = fade; bx.filter = dark > .01 ? `brightness(${1 - .52 * dark}) sepia(${.75 * dark}) saturate(${1 - .2 * dark}) blur(${(dark * 5 * d).toFixed(1)}px)` : 'none'; bx.drawImage(im, w / 2 - z / 2, y - z / 2, z, z);
    const foot = y + z * .47, wet = foot < h && fade > .3; stage.set({ stem: wet ? [innerWidth / 2, foot / d] : null }); if (wet) { bx.save(); bx.globalAlpha = fade * .3; bx.filter = `blur(${3 * d}px)`; bx.translate(0, 2 * foot); bx.scale(1, -1); bx.drawImage(im, w / 2 - z / 2, y - z / 2, z, z); bx.restore(); } bx.filter = 'none';
  }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => stage?.resize(), 80); });
}

/* ---------- all works ---------- */
function carousel() {
  const rail = $('.rail'), W = [...data.works, ...data.gallery.filter(g => !data.works.some(w => w.id === g.id)).map(g => ({ age: 71, ...g }))].sort((a, b) => a.y - b.y), figs = []; let pos = Math.max(0, W.findIndex(w => w.id === 'red-fuji')), aim = pos, raf = 0, cur = -1; const num = $('.wtop output'), h = $('.wtop h2'), info = $('.wtop div p'), count = $('.wtop .count'), cinema3d = () => html.classList.contains('cinema');
  W.forEach((w, i) => { const f = document.createElement('figure'), im = new Image(); im.className = 'frame'; im.alt = w.title; im.loading = 'lazy'; im.decoding = 'async'; im.draggable = false; im.dataset.src = `img/prints/${w.id}-m.webp`; const cap = document.createElement('figcaption'), a = document.createElement('a'); a.href = w.url; a.textContent = w.title; cap.append(a, `, ${w.year}`); f.append(im, cap); rail.append(f); figs.push({ f, im, r: w.ratio }); });
  const size = () => { const box = rail.getBoundingClientRect(), H = Math.min(box.height * .74, 560), MW = Math.min(innerWidth * (upright() ? .74 : .40), 760); figs.forEach(g => { const hgt = Math.min(H, MW / g.r); g.w = Math.round(hgt * g.r); g.h = Math.round(hgt); g.im.style.height = g.h + 'px'; g.im.style.width = g.w + 'px'; }); };
  const near = i => figs.slice(Math.max(0, i - 3), i + 5).forEach(g => { if (g.im.dataset.src) { g.im.src = g.im.dataset.src; delete g.im.dataset.src; } });
  function label(i) { if (i === cur) return; cur = i; const w = W[i]; num.textContent = w.yl || w.y; num.classList.toggle('long', !!w.yl); h.textContent = w.title; info.innerHTML = ''; const b = document.createElement('b'); b.textContent = w.museum; const a = document.createElement('a'); a.href = w.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'See it at the museum'; info.append(b, document.createElement('br'), `Dated ${w.year}.` + (w.age ? ` He was about ${w.age}.` : ''), document.createElement('br'), a); count.textContent = `${i + 1} of ${W.length}`; near(i); }
  function draw() { raf = 0; pos += (aim - pos) * .12; if (Math.abs(aim - pos) < .001) pos = aim; const flat = !cinema3d(); figs.forEach((g, i) => { if (flat) return; const d = i - pos, a = Math.abs(d), near1 = clamp(a), sg = Math.sign(d), gap = Math.min(innerWidth * (upright() ? .58 : .315), 620); g.f.style.visibility = a < 4.2 ? 'visible' : 'hidden'; if (a >= 4.2) return; const x = sg * (near1 * gap + Math.max(0, a - 1) * gap * .62), z = -near1 * 150 - Math.max(0, a - 1) * 190, ry = -sg * near1 * 38; g.f.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${ry.toFixed(2)}deg)`; g.im.style.filter = `brightness(${(1 - near1 * .42 - Math.max(0, a - 1) * .16).toFixed(3)})`; g.f.style.zIndex = 50 - Math.round(a * 10); }); label(clamp(Math.round(pos), 0, W.length - 1)); if (pos !== aim) raf = requestAnimationFrame(draw); }
  const to = v => { aim = clamp(v, 0, W.length - 1); if (!raf) raf = requestAnimationFrame(draw); };
  rail.tabIndex = 0; rail.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); to(Math.round(aim) + k); } if (e.key === 'Home') { e.preventDefault(); to(0); } if (e.key === 'End') { e.preventDefault(); to(W.length - 1); } });
  let down = null, moved = 0; rail.addEventListener('pointerdown', e => { if (!cinema3d() || e.button) return; down = { x: e.clientX, aim, v: 0, t: e.timeStamp }; moved = 0; rail.setPointerCapture(e.pointerId); rail.classList.add('drag'); });
  rail.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x, step = Math.min(innerWidth * .3, 420); down.v = .7 * down.v + .3 * e.movementX; moved = Math.abs(dx); to(down.aim - dx / step); });
  const up = e => { if (!down) return; rail.classList.remove('drag'); const v = down.v; down = null; if (e.type === 'pointerup' && moved < 8) { const b = rail.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2; if (Math.abs(x) > b.width * .2) to(Math.round(aim) + Math.sign(x)); return; } to(Math.round(aim - v / 40)); }; rail.addEventListener('pointerup', up); rail.addEventListener('pointercancel', up);
  const boot = () => { size(); pos = aim; label(aim); draw(); if (!cinema3d()) figs.forEach(g => { if (g.im.dataset.src) { g.im.src = g.im.dataset.src; delete g.im.dataset.src; } }); };
  new IntersectionObserver(es => es.some(x => x.isIntersecting) && boot(), { rootMargin: '1200px' }).observe(rail); addEventListener('resize', () => { size(); draw(); });
}

/* ---------- sound: made in the browser, off until asked for ---------- */
{
  let ac, out, on = false, drip; const btns = $$('[data-sound]');
  const start = () => {
    ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); const n = ac.sampleRate * 6, buf = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { b = (b + (Math.random() * 2 - 1) * .02) / 1.02; d[i] = b * 3.2 * Math.min(1, i / 9000, (n - i) / 9000); } }
    const echo = ac.createDelay(1); echo.delayTime.value = .37; const fb = ac.createGain(); fb.gain.value = .42; const damp = ac.createBiquadFilter(); damp.frequency.value = 1500; echo.connect(damp).connect(fb).connect(echo); fb.connect(out);
    const water = ac.createBufferSource(); water.buffer = buf; water.loop = true; const lp = ac.createBiquadFilter(); lp.frequency.value = 420; const wg = ac.createGain(); wg.gain.value = .5; water.connect(lp).connect(wg).connect(out); water.start(); const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .07; lg.gain.value = 170; lfo.connect(lg).connect(lp.frequency); lfo.start();
    for (const [f, g] of [[73.4, .05], [110, .032], [146.8, .014]]) { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f; a.gain.value = g; o.connect(a).connect(out); o.start(); }
    const drop = () => { if (on) { const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = 700 + Math.random() * 900; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 * Math.random() + .015, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + .16); o.connect(g); g.connect(out); g.connect(echo); o.start(t); o.stop(t + .2); } drip = setTimeout(drop, 900 + Math.random() * 4200); }; drop();
  };
  const set = v => { on = v; if (on && !ac) start(); ac?.resume(); out?.gain.setTargetAtTime(on ? .55 : 0, ac.currentTime, .6); html.classList.toggle('sound-on', on); btns.forEach(b => { b.setAttribute('aria-pressed', on); const t = $('span', b); if (t) t.textContent = on ? 'Sound on' : 'Sound off'; }); };
  btns.forEach(b => b.addEventListener('click', () => set(!on))); document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : on && ac.resume(); });
}
