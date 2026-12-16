// Paintings, rail and scrolling. One animation loop; everything that moves is a transform or an opacity.
'use strict';
window.TW = window.TW || {};
(() => {
  const T = window.TW, doc = document, html = doc.documentElement;
  const $ = (s, e = doc) => e.querySelector(s), $$ = (s, e = doc) => [...e.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = v => (v = clamp(v)) * v * (3 - 2 * v);
  const reduced = T.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches, bigQ = matchMedia('(min-width: 1024px)');
  const lenis = T.lenis = !reduced && window.Lenis ? new window.Lenis({ lerp: .1, allowNestedScroll: true }) : null;
  T.onFrame = []; // f(y, time): film.js

  const rail = $('#rail'), bar = $('.bar');
  const links = $$('.toc a, .menu nav a').map(a => [a, a.hash.slice(1)]);
  const inks = [bar, $('.title', rail), ...$$('.toc li', rail), $('.print', rail)].map(el => ({ el, y: 0, ink: '' }));

  // Construction lines and dust are decoration, so they are added here and not in the page.
  const MARKS = '<svg class="marks" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g vector-effect="non-scaling-stroke"><path d="M549 0V900M720 0V900M890 0V900M0 346H549M890 553H1440M340 217H549V553M340 217V346M390 217V266M340 266H420M420 217V346M1098 553V682M890 682H1098M1048 682V633M1098 633H1018M720 450 0 34M720 450 1440 34M720 450 0 866M720 450 1440 866M720 450 549 0M720 450 890 900"/><circle cx="720" cy="450" r="424"/><path d="M0 450A720 720 0 0 1 720-270M1440 450A720 720 0 0 1 720 1170"/></g></svg>';

  const sections = $$('.hero, .chapter').map((el, i) => {
    const stage = $('.stage', el), sheet = $('.sheet', stage), name = $('.name', sheet);
    const layers = $$('.l', sheet).map(l => ({ l, kind: l.classList[1] }));
    const trace = $('.trace', sheet);
    const deco = h => sheet.insertAdjacentHTML('beforeend', h);
    deco(MARKS); if (!reduced) deco('<i class="dust"></i><i class="dust"></i>');
    return { el, i, stage, sheet, name, layers, trace, ink: el.dataset.ink, open: $('.open', el), film: $('.film', el), panel: $('.panel', el), loaded: !i };
  });
  $$('.pin .sheet').forEach(s => s.insertAdjacentHTML('beforeend', MARKS));

  // ---------- pictures ----------
  const show = pic => {
    const img = $('img', pic), done = () => img.decode().catch(() => {}).then(() => pic.classList.add('ok')), gone = () => pic.remove();
    if (img.complete && img.currentSrc) return img.naturalWidth ? done() : gone();
    img.addEventListener('load', done, { once: true }); img.addEventListener('error', gone, { once: true });
  };
  const load = T.load = root => $$('.l', root).forEach(pic => {
    if (reduced && pic.classList.contains('trace')) return;
    const src = $('source', pic), img = $('img', pic);
    if (src) src.srcset = src.dataset.srcset || src.srcset;
    img.src = img.dataset.src; show(pic);
  });
  $$('.hero .l').forEach(show);

  // ---------- measuring ----------
  // Where a torn edge runs behind the rail, as a share of its height (read from torn.css), so each name turns dark when the paper reaches it.
  const lean = el => { const a = [...getComputedStyle(el).getPropertyValue('--torn').matchAll(/\*(\d\.\d+)\)/g)].slice(3, 33).map(m => +m[1]); return (1 - (a.length ? a.reduce((x, v) => x + v) / a.length : .5)) * T.torn; };
  let vh = 1, vw = 1, lift = 0, big = true, zones = [], max = 1, stale = true, dirty = true;
  const measure = () => {
    const y = scrollY, top = el => el.getBoundingClientRect().top + y;
    big = T.big = bigQ.matches; vw = T.vw = html.clientWidth; max = html.scrollHeight - innerHeight;
    lift = 1.25 * parseFloat(getComputedStyle(html).fontSize); // .hero .left in style.css
    T.torn = $('.fringe').offsetHeight; vh = T.vh = sections[1].stage.offsetHeight - T.torn;
    zones = [];
    sections.forEach(s => {
      s.top = top(s.el); zones.push([s.top - (s.i ? lean(s.sheet) : 0), s.ink]);
      if (!s.panel) return;
      s.filmAt = s.film ? s.top + s.open.offsetHeight : 0;
      s.panelAt = top(s.panel);
      if (s.film) { zones.push([s.filmAt - lean($('.sheet', s.film)), s.film.dataset.ink]); Object.assign(s.film, { at: s.filmAt, scrub: Math.max(1, s.panelAt - s.filmAt - vh) }); }
      if (s.panel.dataset.ink) zones.push([s.panelAt - lean($('.paper', s.panel)), s.panel.dataset.ink]);
    });
    sections.forEach((s, i) => {
      const next = sections[i + 1] ? sections[i + 1].top : Infinity, full = !big || (s.panel && s.panel.classList.contains('wide'));
      s.next = next; s.end = s.film && !reduced ? s.filmAt : full && s.panel ? s.panelAt : next; // from here on the painting is covered
    });
    rail.style.setProperty('--p', 1); rail.p = -1; // read where the rail's parts sit when parked; travel() puts --p back
    inks.forEach(k => { const r = k.el.getBoundingClientRect(); k.y = k.el === bar ? 25 : r.top + r.height / 2; });
    stale = false; dirty = true;
  };

  // ---------- drawing ----------
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const DEPTH = { bg: 4, fg: 12, obj: 18, trace: 4, sky: 2, trees: 5, left: 10, right: 12, front: 18 };
  const move = (el, x, y) => { el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`; };
  const vis = (o, key, el, on) => { if (o[key] !== on) { o[key] = on; el.style.visibility = on ? '' : 'hidden'; } };

  const paint = (s, y) => {
    const d = s.top - y; // how far the chapter's top edge still is below the top of the screen
    const on = d < vh + T.torn && y < s.end + T.torn * .1;
    if (s.on !== on) { vis(s, 'on', s.stage, on); s.stage.classList.toggle('near', on); }
    if (!on) return;
    if (s.name) { const edge = d > -2; if (s.edge !== edge) s.stage.classList.toggle('edge', s.edge = edge); }
    let t = 0;
    if (s.trace && !reduced) {
      const into = 1 - smooth((vh - d) / vh * 1.35 - .3), out = !s.i ? .9 * smooth((y - vh * .55) / (vh * .8)) : big && s.panelAt ? smooth((vh * .62 - (s.panelAt - y)) / (vh * .62)) : 0;
      t = Math.max(into, out);
      if (s.t !== t) { s.trace.style.opacity = s.t = t; for (const { l, kind } of s.layers) if (kind === 'fg' || kind === 'obj') l.style.opacity = 1 - t; } // the figure paints itself over the word
    }
    const solid = t > .995;
    // The painting hardly moves while the torn edge uncovers it; after that it drifts a little inside its spare margin.
    const hold = reduced ? 0 : -Math.max(0, d) * .9, span = (s.next === Infinity ? s.panelAt : Math.min(s.next, s.panelAt || s.next)) - s.top + vh;
    const q = reduced ? .5 : clamp((vh - d) / span), near = s.i ? t : smooth(y / (vh * .6)); // 1: all layers lie exactly on the line drawing
    for (const { l, kind } of s.layers) {
      if (kind !== 'trace') { const hide = solid; if (l.hid !== hide) { l.hid = hide; l.style.visibility = hide ? 'hidden' : ''; } if (hide) continue; }
      const k = DEPTH[kind] + (DEPTH.trace - DEPTH[kind]) * near, drift = (.5 - q) * vh * (.02 + k * .0028);
      let x = -mouse.x * k;
      if (!s.i && !reduced) x += (kind === 'left' ? -1 : kind === 'right' ? 1 : 0) * (5 + 4 * Math.abs(mouse.x)) * (1 - near); // the two lean towards each other
      move(l, x, hold + drift - mouse.y * k * .7 - (kind === 'left' && !reduced ? lift * near : 0));
    }
    if (s.name) move(s.name, -mouse.x * 6, Math.min(0, d) * (big && s.name.classList.contains('high') ? .55 : 1) - mouse.y * 4); // a name placed high leaves more slowly
  };

  let cur = '', was = '';
  const travel = y => {
    const p = reduced ? +(y > 150) : smooth(y / 300);
    if (rail.p !== p) { rail.p = p; rail.style.setProperty('--p', p.toFixed(4)); rail.classList.toggle('parked', p > .98); }
    for (const k of inks) {
      const yy = y + k.y; let ink = 'cream';
      if (p > .9) for (const z of zones) if (yy >= z[0]) ink = z[1];
      if (k.ink !== ink) { k.ink = ink; k.el.classList.toggle('olive', ink !== 'cream'); k.el.classList.toggle('full', ink === 'full'); }
    }
    let now = ''; for (const s of sections) if (s.i && y + vh * .5 >= s.top) now = s.el.id;
    if (now !== cur) { cur = now; links.forEach(([a, id]) => id === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    bar.classList.toggle('over', big && sections.some(s => s.panelAt && y + 42 > s.panelAt && y + 12 < s.next));
    const solid = y > 50 ? 'solid' : ''; // phone: the bar goes black before the title slides under it
    if (solid !== was) { was = solid; bar.classList.toggle('solid', !!solid); }
  };

  let last = -1, speed = 0, goal = null;
  const frame = time => {
    requestAnimationFrame(frame);
    if (lenis) lenis.raf(time);
    if (stale) measure();
    const y = clamp(scrollY, 0, max + 200);
    if (fine && !reduced && (Math.abs(mouse.tx - mouse.x) > .001 || Math.abs(mouse.ty - mouse.y) > .001)) { mouse.x += (mouse.tx - mouse.x) * .07; mouse.y += (mouse.ty - mouse.y) * .07; dirty = true; }
    speed = speed * .8 + Math.abs(y - last) * .2;
    for (const s of sections) // about 1.5 screens ahead; a long jump does not load what it flies past
      if (!s.loaded && (s === goal || (speed < vh * .12 && s.top - y < vh * 2.5 && y < s.next))) { s.loaded = true; load(s.sheet); }
    for (const f of T.onFrame) f(y, time);
    if (y === last && !dirty) return;
    last = y; dirty = false;
    travel(y); for (const s of sections) paint(s, y);
  };

  // ---------- jumps ----------
  T.scrollTo = (target, focus = true) => {
    const el = target === 'top' ? null : typeof target === 'string' ? doc.getElementById(target) : target;
    if (target !== 'top' && !el) return;
    if (stale) measure();
    const s = el && sections.find(s => s.el === el), film = el && el.closest('.film');
    const y = !el ? 0 : s ? s.top : film && !reduced ? film.at + film.scrub * (+el.dataset.at + .12) : el.getBoundingClientRect().top + scrollY - Math.max(96, innerHeight * .14);
    goal = s || null;
    const land = () => { if (!focus || !el) return; if (!el.hasAttribute('tabindex')) el.tabIndex = -1; el.focus({ preventScroll: true }); };
    if (lenis) lenis.scrollTo(y, { duration: clamp(.7 + Math.abs(y - scrollY) / 9000, .7, 2), easing: t => 1 - Math.pow(1 - t, 4), force: true, onComplete: () => { goal = null; if (film) land(); } }); // a film caption cannot take focus until it is on screen
    else scrollTo(0, y);
    land();
  };
  doc.addEventListener('click', e => {
    const a = !e.defaultPrevented && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.target.closest?.('a[href^="#"]');
    if (!a || !a.hash) return;
    e.preventDefault(); T.scrollTo(a.hash.slice(1));
    history.replaceState(null, '', a.hash === '#top' ? location.pathname + location.search : a.hash);
  });

  if (fine) addEventListener('pointermove', e => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const again = () => { stale = true; };
  addEventListener('resize', again); addEventListener('load', again); doc.fonts?.ready.then(again);
  new ResizeObserver(again).observe($('main'));
  requestAnimationFrame(frame);
})();
