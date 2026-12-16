// Ties the scroll to the film and runs the things a visitor can touch.
(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement, st = Film.st;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MODELS = [
    { name: 'Pello', text: 'The original. Raw terracotta, fired once and left alone. Holds keys, coins and one strong opinion.', ticks: ['Raw terracotta', 'Holds one handful', 'Zero settings'] },
    { name: 'Pello Pro', text: 'The same dish in green glaze, for people who wipe things. It shines. That is the upgrade.', ticks: ['Green glaze', 'Wipes clean', 'Same dish, more confident'] },
    { name: 'Pello Pro Max', text: 'Three dishes, smoked black in the kiln. The colour comes from the fire, not from paint. We stacked them and called it Max.', ticks: ['Smoke-fired black', 'Three dishes high', 'Still no settings'] }
  ];

  // ---- words and letters that arrive one after another ----
  function split(el) {
    const letters = el.dataset.split === 'letters', bits = [];
    if (letters) el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 1) return n.tagName !== 'BR' && walk(n); if (n.nodeType !== 3) return;
      const out = document.createDocumentFragment();
      for (const part of n.textContent.split(letters ? /(\s+|)/ : /(\s+)/)) { if (!part) continue; if (!part.trim()) { out.append(' '); continue; } const w = document.createElement('span'); w.className = 'w'; w.textContent = part; if (letters) w.setAttribute('aria-hidden', 'true'); bits.push(w); out.append(w); }
      n.replaceWith(out);
    });
    walk(el); const step = Math.min(letters ? 60 : 42, 700 / bits.length); bits.forEach((w, i) => w.style.setProperty('--d', Math.round(i * step) + 'ms'));
  }
  $$('.t:not(.hint)').forEach(split);
  $$('.feat').forEach(f => f.style.setProperty('--col', f.dataset.col)); $$('#column i').forEach((i, n) => { i.style.background = $$('.feat')[n].dataset.col; });

  // ---- sizes ----
  let W, H, D = {}, P, U, side, corners = {};
  const cv = $('#film'), stage = $('#stage'), row = $('.row'), gallery = $('#gallery'), topOf = el => el.getBoundingClientRect().top + scrollY;
  function measure() {
    W = root.clientWidth; H = still ? innerHeight : stage.clientHeight; const portrait = W / H < .85;
    if (!still) gallery.style.height = row.scrollWidth - W + H + 'px';
    D = { reviews: topOf($('#reviews')), gallery: topOf(gallery), finale: topOf($('#finale')), finaleEnd: topOf($('#contact')), page: root.scrollHeight - innerHeight };
    Film.resize(W, H, cv.clientHeight, D); ({ U, side } = Film.dims); P = portrait;
    root.style.setProperty('--giant', Film.fit('earthenware', W - 2 * side) + 'px');
    for (const set of ['flipdown', 'flip']) { const k = P ? 'p' : 'l', id = set + k; if (!corners[id]) { corners[id] = window.CORNERS?.[set]?.[k] || []; if (location.protocol !== 'file:') fetch(`img/seq/${set}/${k}.json`).then(r => r.json()).then(j => { corners[id] = j; dirty = true; if (still) stamp(); }).catch(() => {}); } }
    dirty = true;
  }

  // ---- state ----
  let s = 0, y = 0, last = 0, moving = 0, dirty = true, flipTo = 0, grainTo = st.grain, lightTo = 6, dragging = false, auto = false, modelTo = 0, shownModel = -1, open = false;
  const lenis = !still && window.Lenis ? new Lenis({ lerp: .11, wheelMultiplier: 1 }) : null;
  const blocks = $$('[data-t]').map(el => ({ el, at: TEXT[el.dataset.t], on: null }));
  const letters = $('#word .cream'); letters.innerHTML = [...letters.textContent].map(l => `<span>${l}</span>`).join(''); const lit = $$('span', letters);
  const el = { mark: $('#wordmark'), nav: $('#nav'), rail: $('#rail div'), railText: $('#rail span'), top: $('#top'), aura: $('#aura'), word: $('#word'), ink: $('#word .ink'), col: $('#column'), cols: $$('#column i'), stamp: $('#stamp'), stampText: $('#stamp span'), clay: $$('.clay'), title: $('.title'), models: $('.models'), about: $('.about'), ticks: $('.ticks'), flip: $('#flip'), knob: $('#slider i'), grab: $('.grab'), strip: $('#strip'), hint: $('#hint') };
  const green = $('.green'), table = $('#g4'), rows = $$('#reviews article'), wides = $$('.wide'), links = $$('#nav a');

  // four corners of the dish's underside -> the CSS matrix that lays a 300 px square on them
  function onto(p, w) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, ax = x1 - x2, bx = x3 - x2, cx = x0 - x1 + x2 - x3, ay = y1 - y2, by = y3 - y2, cy = y0 - y1 + y2 - y3, d = ax * by - bx * ay, g = (cx * by - bx * cy) / d, h = (ax * cy - cx * ay) / d;
    return `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + h * x3) / w, (y3 - y0 + h * y3) / w, 0, h / w, 0, 0, 1, 0, x0, y0, 0, 1].map(v => v.toFixed(7))})`;
  }
  function stamp() {
    const at = still ? ['flip', 0, 1 - flipTo] : Film.underside(s), list = at && corners[at[0] + (P ? 'p' : 'l')]; if (!list || !list.length) { el.stamp.style.opacity = 0; return; }
    const pos = Frames.scaled(Frames.set(at[0]), at[1]), i = Math.min(list.length - 1, Math.floor(pos)), k = Film.settle(pos - i), a = list[i], b = list[Math.min(i + 1, list.length - 1)], [rx, ry, rw, rh] = Film.plateRect();
    const q = [2, 3, 0, 1].map(n => [rx + lerp(a[n][0], b[n][0], k) * rw, ry + lerp(a[n][1], b[n][1], k) * rh]), face = lerp(a[4], b[4], k);
    el.stamp.style.opacity = face > .05 ? at[2] * .86 : 0; if (face > .05) el.stamp.style.transform = onto(q, 300);
  }
  function setStamp() { const t = $('#msg').value.trim().toUpperCase(); el.stampText.textContent = t; el.stampText.style.fontSize = '100px'; el.stampText.style.fontSize = Math.min(112, 100 * 286 / Math.max(1, el.stampText.offsetWidth)) + 'px'; }

  // the small picture of the surface under the slider, and its profile
  const bumps = Array.from({ length: 90 }, (_, i) => Math.sin(i * 1.7) * .4 + Math.sin(i * 3.1 + 1) * .35 + Math.sin(i * 7.7 + 2) * .5);
  function strip() {
    const c = el.strip, k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight, S = Frames.set('micro'), q = Frames.pair(S, st.grain), v = st.grain / 11, g = c.getContext('2d'); if (!w) return;
    if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#0c0907'; g.fillRect(0, 0, w, h); const ph = h * .58;
    if (q) { const b = q[0], sh = Math.min(b.height, ph * b.width / w), sw = sh * w / ph; g.filter = `brightness(${1.5 + v * .9})`; g.drawImage(b, 0, 0, sw, sh, 0, 0, w, ph); if (q[1]) { g.globalAlpha = q[2]; g.drawImage(q[1], 0, 0, sw, sh, 0, 0, w, ph); g.globalAlpha = 1; } g.filter = 'none'; }
    g.strokeStyle = '#FFEDD7'; g.lineWidth = 1.2; g.beginPath(); bumps.forEach((b, i) => g.lineTo(i / 89 * w, h * .8 + b * (1 + v * v * 15))); g.stroke();
  }
  function setGrain(v, fromUser) {
    v = clamp(v); grainTo = v * 11; $('#grit').textContent = v.toFixed(2); const b = $('#slider'); b.setAttribute('aria-valuenow', v.toFixed(2)); b.setAttribute('aria-valuetext', `${v.toFixed(2)}, ${v < .3 ? 'glazed' : v < .7 ? 'raw clay' : 'gravel'}`);
    const w = b.clientWidth, dy = 2 * (1 - v) * v * 34 * w / 300; el.knob.style.transform = `translate(${v * w}px, ${dy}px)`; el.grab.style.transform = `translate(${v * w}px, ${dy * .6}px)`; if (fromUser) el.grab.style.opacity = 0; dirty = true; if (still) stillPic('grain', grainTo);
  }

  // ---- one frame of the page ----
  function update() {                                               // DOM that follows the scroll
    const big = 1 - ease(ramp(s, ...AT.wordmark)), small = 1 - big, off = ramp(s, .2, .7);
    const bx = P ? side + 1 : side + 2 * U, by = P ? 80 * U : 68 * U, bw = P ? 353 * W / 390 : 610 * U, sx = side, sy = P ? 20 * U : 23 * U, sw = P ? 91 * U : 95 * U, k = Math.exp(lerp(Math.log(sw / bw), 0, big));
    el.mark.style.transform = `translate(${lerp(sx, bx, big)}px, ${lerp(sy, by, big)}px) scale(${k})`; el.nav.style.transform = `translateX(${-24 * U * (1 - off)}px)`;
    el.rail.style.transform = `translate(${P ? 0 : 46 * U * off}px, ${y / D.page * (H - (P ? 100 : 200) * U)}px)`; el.railText.style.opacity = 1 - ramp(s, .1, .4);
    for (const b of blocks) { const on = !root.classList.contains('ready') ? false : b.at.some(([a, z]) => s >= a && s < z); if (on !== b.on) { b.on = on; b.el.classList.toggle('on', on); } }
    const [i0, i1, o0, o1] = AT.aura, glow = ramp(s, i0, i1) * (1 - ramp(s, o0, o1)); el.aura.style.opacity = glow; el.aura.style.visibility = glow ? 'visible' : 'hidden';

    const c = AT.column, col = ease(ramp(s, c[0], c[1])) * (1 - ease(ramp(s, c[2], c[3]))); el.col.style.visibility = col > 0 ? 'visible' : 'hidden'; el.col.style.transform = P ? `translateY(${(1 - col) * 150}%)` : `translateX(${(col - 1) * 101}%)`;
    const now = s < 16.25 ? 0 : s < 18.1 ? 1 : 2; el.cols.forEach((n, i) => { n.style.opacity = i <= now ? 1 : 0; });
    stamp(); const turned = Film.flipAt(Math.min(s, 25.19)) > .5, label = turned ? 'Decode message' : 'Hide message'; if (el.flip.textContent !== label) el.flip.textContent = label;

    const shut = ease(ramp(s, ...AT.clayIn)) - ease(ramp(s, ...AT.clayOut)); el.clay.forEach((n, i) => { n.style.visibility = shut > 0 ? 'visible' : 'hidden'; n.style.transform = `translateY(${(i ? 1 : -1) * (1 - shut) * 103}%)`; });
    const dark = s > AT.clayIn[1] + .05, li = ramp(s, ...AT.light), cream = Film.creamAt(s); el.word.style.visibility = dark ? 'visible' : 'hidden'; if (dark) { lit.forEach((l, i) => { l.style.opacity = lerp(.05, 1, ease(clamp(li * 1.7 - (lit.length - 1 - i) * .07))); }); el.ink.style.opacity = cream; letters.style.opacity = 1 - cream; }

    const edge = D.reviews - y, bar = 34 * U, light = s > AT.paper && edge > bar, tone = v => v && !open ? 'var(--ink)' : 'var(--cream)', under = (n, x, from = 0) => { const b = n.getBoundingClientRect(); return x > b.left && x < b.right && bar > b.top + b.height * from && bar < b.bottom; };
    const pale = x => light ? !under(green, x) : y > D.gallery && y < D.finale + H && under(table, x, .56); root.style.setProperty('--fg', tone(light)); root.style.setProperty('--c1', tone(pale(side + 48 * U))); root.style.setProperty('--c2', tone(pale(W - side - 40 * U)));      // dark or light, by what lies under each end of the bar
    const mid = y + H / 2, here = mid > D.finaleEnd ? 'contact' : mid > D.reviews ? 'product' : s > 14.2 ? 'features' : 'intro'; links.forEach(a => { const on = a.dataset.go === here; if (on !== a.hasAttribute('aria-current')) on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    if (s >= END) pageBits();
  }
  function pageBits() { if (still) return;                          // after the film: rows that light up in the middle, the sideways gallery, the finale
    for (const r of rows) { const b = r.getBoundingClientRect(); r.style.opacity = lerp(1, .35, ease(ramp(Math.abs(b.top + b.height / 2 - H * .52), H * .2, H * .6))).toFixed(3); }
    const gx = clamp(y - D.gallery, 0, row.scrollWidth - W); row.style.transform = `translateX(${-gx}px)`;
    if (y > D.gallery - 2 * H && y < D.finale) for (const g of wides) { const b = g.getBoundingClientRect(); if (b.right > -200 && b.left < W + 200) $('h3', g).style.transform = `translateX(${clamp((W / 2 - b.left - b.width / 2) / W, -1.2, 1.2) * -40 * U}px)`; }
    el.hint.classList.toggle('on', y > D.gallery && gx < row.scrollWidth - W - H * .4);
    const f = (y - D.finale) / H, up = ease(ramp(f, .3, .8)); el.title.style.transform = P ? `translateY(${(1 - up) * H * .3}px) scale(${lerp(1.12, 1, up)})` : `translateY(${(1 - up) * 226 * U}px) scale(${lerp(1.241, 1, up)})`;
    const on = f > .78; el.models.classList.toggle('on', on); $$('.t', el.about).concat($$('.t', el.ticks)).forEach(t => t.classList.toggle('on', on && !swapping));
  }

  let swapping = false;
  function showModel(i) {
    const m = MODELS[i]; $('h3', el.about).textContent = m.name; $('p', el.about).textContent = m.text; $$('li', el.ticks).forEach((l, n) => { l.textContent = m.ticks[n]; }); $$('.about .t, .ticks .t').forEach(split); el.ticks.style.setProperty('--tone', MODEL_COLOUR[i]); shownModel = i;
  }
  $$('button', el.models).forEach((b, i) => b.addEventListener('click', () => {
    if (i === modelTo) return; modelTo = i; $$('button', el.models).forEach((o, n) => o.setAttribute('aria-pressed', n === i)); swapping = true; pageBits(); setTimeout(() => { if (shownModel !== modelTo) showModel(modelTo); swapping = false; requestAnimationFrame(pageBits); }, 520); if (still) stillModel(i);
  }));

  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(60, now - last) / 16.667; last = now; if (lenis) lenis.raf(now);
    if (auto) lenis ? lenis.scrollTo(scrollY + H * .0075 * dt, { immediate: true }) : scrollTo(0, scrollY + H * .0075 * dt);
    const py = y; y = scrollY; const goal = Math.min(END, y / H); if (y > Math.min((END + 1) * H, D.reviews - H)) s = END; else if (Math.abs(goal - s) > 3) s = goal - 3 * Math.sign(goal - s);      // a far jump skips what lies between
    let next = lerp(s, goal, 1 - Math.pow(.9, dt)); if (Math.abs(goal - next) < .0005) next = goal;
    if (next < END && !Film.ready(next, y)) next = s;                // like a video that waits for its next pictures
    const speed = Math.abs(next - s) / dt * 60, ps = s; s = next; moving = lerp(moving, clamp(Math.max(speed / .07, Math.abs(y - py) / dt / 4)), 1 - Math.pow(.85, dt)); if (moving < .004) moving = 0; Film.setMoving(moving);

    let busy = dirty || s !== ps || y !== py || moving > 0 || (s > AT.paper - .05 && y < D.reviews); dirty = false; const paper = s > AT.paper ? 1 : 0; if (st.cream !== paper) { st.cream = clamp(st.cream + (paper ? dt : -dt) / 30); busy = true; }
    if (s < .35) { const want = P && !dragging ? 6 + Math.sin(now / 2600) * 4.5 : lightTo, l = lerp(st.light, want, 1 - Math.pow(.93, dt)); if (Math.abs(l - st.light) > .002) { st.light = l; busy = true; } }
    if (st.flip !== flipTo) { st.flip = flipTo > st.flip ? Math.min(1, st.flip + dt * 16.667 / 900) : Math.max(0, st.flip - dt * 16.667 / 900); busy = true; }
    if (Math.abs(st.grain - grainTo) > .004) { st.grain = lerp(st.grain, grainTo, 1 - Math.pow(.8, dt)); busy = true; }
    if (now - st.nod < 1000) busy = true;
    const rest = y > D.finale + H * .73 ? 19 : 6, step = dt * 19 / 44;      // picture 6 is where the dish from the reviews hands over
    if (st.model !== modelTo && st.modelPos > 0) { st.modelPos = Math.max(0, st.modelPos - step * 1.4); busy = true; } else if (st.model !== modelTo) { st.modelFrom = st.model; st.model = modelTo; st.modelMix = 0; busy = true; } else if (st.modelPos !== rest) { st.modelPos = st.modelPos < rest ? Math.min(rest, st.modelPos + step) : Math.max(rest, st.modelPos - step); busy = true; }
    if (st.modelMix < 1) { st.modelMix = Math.min(1, st.modelMix + dt / 30); busy = true; }

    if (++beat % 4 === 0 || busy) { Frames.pump(Film.plan(s, y)); Film.preload(Math.max(s, s >= END ? 30 : 0)); } if (Frames.takeFresh()) busy = true;
    if (busy) { update(); Film.draw(s, y, now); if (s > 26.7 && s < 29) strip(); }
  }
  let beat = 0;

  // ---- loader ----
  async function begin() {
    const fonts = Promise.all(['600 20px "Hanken Grotesk"', '400 20px Literata'].map(f => document.fonts.load(f))).catch(() => {}); await fonts; measure(); setStamp(); setGrain(7 / 11); showModel(0);
    const deep = scrollY > H * .4, t0 = performance.now(); s = Math.min(END, scrollY / H); y = scrollY; st.cream = s > AT.paper ? 1 : 0; if (deep) { $('#veil').classList.add('on'); st.reveal = 1; }
    let shown = 0, opened = 0; last = t0;
    (function wait(now) {
      now = performance.now(); Frames.pump(Film.plan(s, y)); const L = Frames.set('light'), i = Frames.scaled(L, 6), ok = deep ? Film.ready(s, y) : L.missing || L.f[i].bmp, got = deep ? 0 : L.f.filter(f => f.st > 1).length / L.n;
      shown = Math.min(ok ? 1 : .2 + got * .5, shown + .022 * (ok ? 1.500 : .6)); st.load = ease(clamp(shown));
      if (ok && shown >= 1) { opened ||= now; if (deep) { root.classList.add('ready'); $('#veil').classList.remove('on'); requestAnimationFrame(tick); return; } st.reveal = clamp((now - opened) / 1500); if (st.reveal > .62) root.classList.add('ready'); if (st.reveal >= 1) { last = now; dirty = true; requestAnimationFrame(tick); afterLoad(); return; } }
      if (st.reveal > .62) update(); Film.draw(s, y, now); requestAnimationFrame(wait);
    })(t0);
  }
  function afterLoad() {                                            // the small "play" picture changes slowly
    const imgs = $$('.play img'); let n = 0, k = 0; (function next() { if (s > 3) return setTimeout(next, 3000); const i = imgs[k % 2], o = imgs[(k + 1) % 2]; n = n % 6 + 1; i.onload = () => { i.hidden = false; requestAnimationFrame(() => { i.classList.add('on'); o.classList.remove('on'); }); }; i.src = `img/reel/${n}.webp`; k++; setTimeout(next, 3600); })();
  }

  // ---- moving around ----
  function go(where) {
    const to = { intro: 0, features: 14.95 * H, product: D.reviews + 2, contact: D.page, five: 6 * H, msg: 24.4 * H, slider: 27.8 * H, models: D.finale + 1.6 * H }[where]; close();
    if (still) return false; if (Math.abs(to - scrollY) < 2.5 * H) { lenis ? lenis.scrollTo(to, { duration: 1.4 }) : scrollTo(0, to); return true; }
    const veil = $('#veil'); veil.classList.add('on');                // a far jump dips to dark instead of rushing through 30 scenes
    setTimeout(() => { lenis ? lenis.scrollTo(to, { immediate: true, force: true }) : scrollTo(0, to); y = to; s = Math.min(END, to / H); dirty = true; const t0 = performance.now(); (function wait() { if (Film.ready(s, y) || performance.now() - t0 > 2500) setTimeout(() => veil.classList.remove('on'), 120); else setTimeout(wait, 60); })(); }, 300); return true;
  }
  document.addEventListener('click', e => { const a = e.target.closest('[data-go], #wordmark a, .skip'); if (a && go(a.classList.contains('skip') ? 'product' : a.dataset.go || 'intro')) { e.preventDefault(); const t = $(a.hash); t.tabIndex = -1; t.focus({ preventScroll: true }); } });      // the keyboard carries on from where the page went
  for (const [spot, box] of [['five', '#five'], ['msg', '#s8 form'], ['slider', '#slider'], ['models', '.models']]) $(box).addEventListener('focusin', e => { if (!$(box).classList.contains('on') && e.target.matches(':focus-visible')) go(spot); });      // Tab takes the film along
  const shield = v => { for (const n of [$('main'), $('footer'), $('.skip')]) n.inert = v; };      // with the menu open, Tab stays in the menu
  function close() { open = false; shield(false); el.top.classList.remove('open'); $('#menu').setAttribute('aria-expanded', 'false'); $('#menu').textContent = 'Menu'; lenis && lenis.start(); dirty = true; }
  $('#menu').addEventListener('click', () => { if (open) return close(); open = true; shield(true); el.top.classList.add('open'); $('#menu').setAttribute('aria-expanded', 'true'); $('#menu').textContent = 'Close'; lenis && lenis.stop(); dirty = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) { close(); $('#menu').focus(); } });

  // ---- touch, pointer, keys ----
  const stop = () => { auto = false; }; for (const t of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(t, stop, { passive: true, capture: true });
  $('.play').addEventListener('click', () => { auto = true; });
  let dragX = 0, dragL = 6;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') lightTo = clamp(e.clientX / W) * 12; else if (dragging) lightTo = clamp(dragL + (e.clientX - dragX) / W * 14, 0, 12); }, { passive: true });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && s < .3) { dragging = true; dragX = e.clientX; dragL = lightTo = st.light; } }, { passive: true }); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { dragging = false; });
  for (const n of [$('#five'), $('.five')]) n.addEventListener('click', () => { if (performance.now() - st.nod < 900) return; st.nod = performance.now(); el.aura.classList.add('flare'); setTimeout(() => el.aura.classList.remove('flare'), 130); });
  $('#s8 form').addEventListener('submit', e => { e.preventDefault(); if (document.activeElement === $('#msg')) $('#msg').blur(); flipTo = flipTo ? 0 : 1; if (still) stillFlip(); }); $('#msg').addEventListener('input', () => { setStamp(); flipTo = 0; dirty = true; if (still) stillFlip(); });
  const slider = $('#slider'), at = e => { const b = slider.getBoundingClientRect(); setGrain((e.clientX - b.left) / b.width, true); };
  slider.addEventListener('pointerdown', e => { slider.setPointerCapture(e.pointerId); at(e); }); slider.addEventListener('pointermove', e => { if (slider.hasPointerCapture(e.pointerId)) at(e); });
  slider.addEventListener('keydown', e => { const v = grainTo / 11, to = { ArrowRight: v + .05, ArrowUp: v + .05, ArrowLeft: v - .05, ArrowDown: v - .05, PageUp: v + .2, PageDown: v - .2, Home: 0, End: 1 }[e.key]; if (to === undefined) return; e.preventDefault(); e.stopPropagation(); setGrain(to, true); });
  $$('#gallery figure').forEach(f => f.addEventListener('focus', () => { if (!still && f.matches(':focus-visible')) { const to = D.gallery + clamp(f.offsetLeft - (W - f.offsetWidth) / 2, 0, row.scrollWidth - W); lenis ? lenis.scrollTo(to, { duration: .8 }) : scrollTo(0, to); } }));

  // ---- pictures and drawings that wait until they are near ----
  const fetchImg = i => { i.onerror = () => i.classList.add('bad'); i.src = i.dataset.src; };
  const near = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; near.disconnect(); $$('#gallery [data-src]').forEach(fetchImg); }, { rootMargin: '200% 0px' }); if (!still) near.observe(gallery);
  const clay = setInterval(() => { if (s > 22 || still) { clearInterval(clay); if (!still) el.clay.forEach(fetchImg); } }, 400);
  const io = new IntersectionObserver(l => l.forEach(e => e.target.classList.toggle('on', e.isIntersecting)), { rootMargin: '-6% 0px -10%' }); $$('.io').forEach(i => io.observe(i));
  const draw = new IntersectionObserver(l => l.forEach(({ isIntersecting: on, target: v }) => v.classList.toggle('drawn', on)), { threshold: .35 });
  $$('[data-sketch]').forEach(v => { const K = window.SKETCHES && SKETCHES[v.dataset.sketch]; if (!K) return; v.setAttribute('viewBox', `0 0 ${K.w} ${K.h}`); v.innerHTML = K.strokes.map((a, i) => `<path pathLength="1" style="--d:${Math.round(i / K.strokes.length * 1500)}ms" d="M${a.slice(0, 2)}L${a.slice(2)}"/>`).join(''); draw.observe(v); });

  // ---- reduced motion: every scene as a block with a still picture ----
  const stills = [], stillSrc = (n, i) => { if (n === 'heat') return `img/seq/heat/${Frames.shape}.webp`; const S = Frames.set(n === 'model' ? 'model-' + (i + 1) : n); if (n === 'model') i = 19; return `img/seq/${S.name}/${S.k}/${String(Math.round(Frames.scaled(S, i))).padStart(3, '0')}.webp`; };
  function stillPic(name, i) { const q = stills.find(q => q[1] === name); if (!q) return; q[2] = i; const src = stillSrc(name, i); if (q[0].getAttribute('src') !== src) q[0].src = src; }
  function stillFlip() { stillPic('flip', flipTo * 23); stamp(); el.flip.textContent = flipTo ? 'Decode message' : 'Hide message'; }
  const stillModel = i => stillPic('model', i);
  function quiet() {
    root.classList.add('still', 'ready'); Frames.setShape(innerWidth / innerHeight < .85 ? 'p' : 'l');
    $$('[data-still]').forEach(x => { const v = x.dataset.still, [n, i] = v.split('/'); if (v === 'reel') { const g = document.createElement('div'); g.className = 'pics'; g.innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<img loading="lazy" alt="" src="img/reel/${i}.webp">`).join(''); x.append(g); return; } const m = new Image(); m.alt = ''; m.loading = 'lazy'; m.className = 'pic' + (n === 'dish' ? ' cut' : ''); m.src = stillSrc(n, +i); stills.push([m, n, +i]); x.prepend(m); });
    $$('#gallery [data-src]').forEach(i => { i.src = i.dataset.src; }); const shot = new Image(); shot.alt = ''; shot.className = 'shot'; shot.loading = 'lazy'; $('#finale .pin').append(shot); stills.push([shot, 'model', 0]); stillModel(0); showModel(0); $('#s8').append(el.stamp); $('.texture').style.display = 'none'; document.fonts.ready.then(() => { measure(); setStamp(); setGrain(7 / 11); stillFlip(); });
  }

  let size = ''; addEventListener('resize', () => { const now = root.clientWidth + 'x' + (still ? innerHeight : stage.clientHeight); if (now === size) return; size = now; const keep = y / (D.page || 1); measure(); setGrain(grainTo / 11); if (open && !P) close(); if (still) { stills.forEach(q => { q[0].src = stillSrc(q[1], q[2]); }); stamp(); } else if (s >= END) scrollTo(0, keep * D.page); });
  if (still) quiet(); else begin();
  window.PELLO = { get s() { return s; }, get y() { return y; }, D: () => D, jump: v => { lenis ? lenis.scrollTo(v, { immediate: true, force: true }) : scrollTo(0, v); } };
})();
