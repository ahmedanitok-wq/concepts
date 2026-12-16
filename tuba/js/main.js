// TUBA motion. One clock: Lenis moves the page, then everything is placed from the same scroll value.
// All places and speeds were measured on our reference frames; notes in _src/motion/measured.txt.
import { $, $$, clamp, mod, ease, M, state, calm } from './kit.js';
import { setupPlay, play, grab } from './play.js';

const root = document.documentElement; root.classList.add('js');
const copy = $('#loop .hero'), loop = $('#loop'), canvas = $('#stage');
const TALL = matchMedia('(orientation: portrait) and (max-width: 1199.98px)');
let lenis = null, bottle = null, stills = [], ringAsked = false, ringAt = 1e9, shown = true, jumped = true, last = 0;

/* ---------- the bottle's path: x, y, height, tilt, spin; y from the top of its own section, all in u ---------- */
const PATH = {
  wide: { intro: [211, 836, 630, 0, -348], ingredients: [842, 752, 640, 25.5, -702], // from/to: scroll, relative to the section it lands in
    go: { intro: [-745, 115], ingredients: [-655, 95] }, dip: .06 },
  tall: { intro: [129, 537, 427, 0, -348], ingredients: [200, 591, 400, 25.5, -702],
    go: { intro: [-764, -54], ingredients: [-584, 56] }, dip: .5 },   // on a phone it shrinks to pass the words
};
const HERO_SPIN = 12;
function heroPose() {
  const h = M.hero / M.u;
  if (!M.tall) { const k = Math.min(1, h / 900); return [506 * k + 720 * (1 - k) * .55, h * .559, 746 * k, 25.5, HERO_SPIN]; }
  const room = h - M.words - 32, k = Math.min(1, room / 461);   // what is left under the words
  return [154 * M.wide, M.words + 12 + 225 * k + Math.max(0, room - 541) / 2, 465 * k, 25.5, HERO_SPIN];
}
const bell = t => t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 1.3;
function path(s) {
  const u = M.u, a = heroPose();
  if (s > M.limit / 2) return [a[0] * u, M.limit + a[1] * u, a[2] * u, a[3], a[4]];
  const P = M.tall ? PATH.tall : PATH.wide, o = a.slice(); let h = 1;
  let prev = a, base = 0;
  for (const name of ['intro', 'ingredients']) {
    const to = P[name], top = M.top[name] / u, [g0, g1] = P.go[name], from = Math.max(40, top + g0), trip = top + g1 - from;   // 40: at the very top it must look exactly like the copy
    const t = (s / u - from) / trip, f = ease(t), early = Math.min(.1, from / trip);
    o[0] += (to[0] - prev[0]) * f; o[1] += (to[1] + top - prev[1] - base) * f; o[2] += (to[2] - prev[2]) * f; o[3] += (to[3] - prev[3]) * f;
    o[4] += (to[4] - prev[4]) * ease((t - .08) / .8);   // it has finished turning before it lands
    h -= P.dip * bell((t + early) / (1.1 + early));
    prev = to; base = top;
  }
  return [o[0] * u, o[1] * u, o[2] * h * u, o[3], o[4]];
}

/* ---------- weight: every value trails its target on a spring (stiffness, damping) ---------- */
const SPRING = [[90, 15], [90, 15], [90, 19], [70, 9], [55, 12]];
const S = [0, 0, 0, 0, 0], V = [0, 0, 0, 0, 0], liquid = { a: 25.5, v: 0 }, { turn } = state;   // turn = what the visitor's hand adds
let side = null;
function step(T, dt, s) {
  const now = s > M.limit / 2;
  if (jumped) { S.splice(0, 5, ...T); V.fill(0); liquid.a = T[3]; liquid.v = 0; jumped = false; }
  else if (now !== side) {
    // same picture at both ends of the page: carry the springs over. Anywhere else the bottle is out of sight: start clean.
    if (s < M.vh || s > M.limit - M.vh) S[1] += now ? M.limit : -M.limit; else { S.splice(0, 5, ...T); V.fill(0); }
  }
  side = now;
  for (let n = Math.ceil(dt / .008), d = dt / n; n--;) {
    for (let i = 0; i < 5; i++) { V[i] += (SPRING[i][0] * (T[i] - S[i]) - SPRING[i][1] * V[i]) * d; S[i] += V[i] * d; }
    liquid.v += (130 * (S[3] - V[0] * .012 / M.u - liquid.a) - 4.6 * liquid.v) * d; liquid.a += liquid.v * d;
    if (grab.what !== 'bottle') { turn.v += (13 * (turn.home - turn.a) - 4.6 * turn.v) * d; turn.a += turn.v * d; }
  }
}

/* ---------- twelve bottles round the statement: x, y from its middle, height, tilt, then drift in x and y per 100u of scroll ---------- */
const RING = [
  [-164, -304, 103, -49, -9.3, 7.4], [-68, -408, 134, -20, -13.9, 4.7], [126, -443, 164, 5, -16.2, -2.1], [314, -378, 191, 32, -15.9, -7.9],
  [463, -215, 236, 63, -12.4, -13.9], [499, 85, 251, 114, -3.7, -17.4], [374, 359, 307, 131, 4.4, -17], [112, 532, 300, 164, 11.8, -13.2],
  [-245, 584, 400, 206, 18.4, -6.3], [-572, 330, 407, 239, 18, 11.5], [-723, -20, 440, 261, 8, 22], [-714, -358, 440, 277, -6.5, 31],
];
function ring(s, list) {
  const u = M.u, t = (s - M.ring) / (100 * u), q = M.tall ? .43 * M.wide : 1, grow = calm ? 1 : ease((state.t - ringAt) / .6), k = calm ? 0 : M.tall ? t * 1.25 : t;
  if (Math.abs(t) > 18 || !grow) return;
  const cx = (M.tall ? 201 * M.wide : 753) * u, cy = M.ring - s + M.hero * (M.tall ? .5 : .44);
  RING.forEach(([x, y, h, a, vx, vy], i) => {
    const spin = i > 7 || i % 2 ? Math.sin(state.t * .9 + i * 2) * 32 : i * 77 + state.t * 40;   // the big ones rock so the name stays in view, four small ones go all the way round
    const b = { x: cx + (x + vx * k) * q * u, y: cy + (y + vy * k) * q * u, h: h * q * u * grow, tilt: mod(a - 1.8 * k, 360), spin, shadow: 0, ring: true };
    if (b.y > -b.h * .6 && b.y < M.vh + b.h * .6) list.push(b);
  });
}

/* ---------- what is on the canvas this frame ---------- */
// the shadow is made for paper: it is gone before the orange gets under the bottle
const shade = (y, h, s) => s > M.limit / 2 ? 1 : clamp((M.top.claims - s + play.rise * M.u - y - h * .5) / (h * .15), 0, 1);
const sway = { x: 0, y: 0 };
function draw(s, dt) {
  const list = [];
  if (calm) {   // still bottles that belong to the page
    const P = M.tall ? PATH.tall : PATH.wide, u = M.u;
    for (const [p, top] of [[heroPose(), 0], [P.intro, M.top.intro], [P.ingredients, M.top.ingredients]]) { const y = top + p[1] * u - s, h = p[2] * u; list.push({ x: p[0] * u, y, h, tilt: p[3], spin: p[4], shadow: shade(y, h, s) }); }
  } else {
    step(path(s), dt, s);
    const e = 1 - Math.exp(-dt * 4); sway.x += (play.mx - sway.x) * e; sway.y += (play.my - sway.y) * e;
    const t = state.t, tilt = S[3] + sway.y * 4.5 + Math.sin(t * .8) * .35;
    state.pose = { x: S[0], y: S[1] - s + Math.sin(t * 1.1) * 2.5 * M.u, h: S[2], tilt, spin: S[4] + turn.a - sway.x * 12, liquid: clamp(liquid.a + sway.y * 4.5, -19, 40), shadow: shade(S[1] - s, S[2], s), alpha: state.alpha };
    if (state.pose.y > -S[2] * .7 && state.pose.y < M.vh + S[2] * .7) list.push(state.pose);
  }
  ring(s, list);
  if (!list.length && !shown) return;
  bottle.draw(list);
  if (shown !== !!list.length) canvas.style.visibility = (shown = !!list.length) ? '' : 'hidden';
}

/* ---------- sizes: read once here, never while moving ---------- */
function measure() {
  const top = el => el.getBoundingClientRect().top + scrollY;
  M.vw = root.clientWidth; M.vh = innerHeight; M.u = parseFloat(getComputedStyle(root).getPropertyValue('--u')); M.tall = TALL.matches;
  M.hero = $('#hero').offsetHeight; M.top = {}; M.wide = M.vw / M.u / 390;   // 1 on a phone, 1.5 on a portrait tablet
  const punch = $('#hero .punch'); M.words = (punch.offsetTop + punch.offsetHeight) / M.u;
  for (const x of $$('section')) M.top[x.id] = top(x);
  M.ring = top($('.ring'));
  if (!calm) {
    // the copy must start on a whole pixel, and the page must reach past it when a phone hides its address bar
    copy.style.marginTop = loop.style.paddingBottom = ''; const y = top(copy); copy.style.marginTop = Math.ceil(y - .01) - y + 'px';
    M.limit = Math.round(top(copy)); loop.style.paddingBottom = Math.max(0, M.vh - copy.offsetHeight) + 'px';
  } else M.limit = 1e9;
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(M.vw, M.vh) < 600, dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (bottle && (M.cw !== w || M.ch !== h || M.dpr !== dpr)) { bottle.resize(M.cw = w, M.ch = h, M.dpr = dpr); if (shown) draw(pos(), 0); }
  const p = heroPose();
  for (const i of stills) i.style.cssText = `position:absolute;left:${p[0] * M.u}px;top:${p[1] * M.u}px;height:${p[2] * 1.5 * M.u}px;width:auto;max-width:none;translate:-50% -50%;pointer-events:none`;   // the picture is 1.5 bottles high, for the shadow
  play.measure();
}
const pos = () => calm ? scrollY : lenis ? lenis.scroll : mod(scrollY, M.limit);
function resized() {
  const part = pos() / M.limit, w = M.vw; measure();
  if (!calm && M.vw !== w) { scrollTo(0, part * M.limit); jumped = true; }
  if (calm) frame(performance.now());
}

/* ---------- every frame ---------- */
function frame(now) {
  if (!calm) requestAnimationFrame(frame);
  const dt = clamp((now - last) / 1000, 0, .1); last = now;
  if (!state.freeze) state.t += dt;
  lenis?.raf(now);
  const s = pos(), still = Math.abs(s - state.s) < .5, near = Math.abs(s - M.ring) / M.vh; state.s = s;
  if (bottle) {
    state.alpha = Math.min(1, state.alpha + dt * 3); draw(s, dt);
    if (!ringAsked && s > 1 && near < (still ? 5 : 4)) {   // not part of the first view; unpacking it costs one slow frame, better while the page rests
      ringAsked = true; bottle.loadRing().then(() => { ringAt = state.t; if (calm) frame(performance.now()); }); }
  }
  if (!calm) play.frame(s, dt);
}

/* ---------- endless page ---------- */
async function loopPage() {
  history.scrollRestoration = 'manual';
  // the copy can be clicked like the real first screen, but stays out of the tab order
  copy.inert = false; $$('a', copy).forEach(a => { a.tabIndex = -1; a.addEventListener('mousedown', e => e.preventDefault()); });
  try {
    const { default: Lenis } = await import('https://cdn.jsdelivr.net/npm/lenis@1.3.30/dist/lenis.mjs');
    let speed = 0, at = 0;   // of the finger, px per 1/60 s
    const virtualScroll = ({ event: e, deltaY }) => {
      if (e.type[0] !== 't') return true;
      if (grab.on || e.touches.length > 1 || (window.visualViewport?.scale ?? 1) > 1.01) return false;
      const dt = e.timeStamp - at;
      // Lenis takes the finger's speed per frame, so the same flick went three times as far at 60 Hz as at 240: hand it one that does not depend on the screen
      if (e.type === 'touchend') lenis.velocity = dt > 80 ? 0 : speed;
      else { speed = e.type === 'touchstart' ? 0 : speed + (deltaY / Math.max(dt, 4) * 16.67 - speed) * .4; at = e.timeStamp; }
      return true;
    };
    lenis = state.lenis = new Lenis({ infinite: true, syncTouch: true, virtualScroll });
    Object.defineProperty(lenis, 'limit', { get: () => M.limit });   // wrap at the top of the copy, whatever the window height
  } catch (e) { console.warn('Lenis did not load, plain scrolling instead', e); }

  play.scrollTo = (y, duration = .7, shortest = true) => lenis ? lenis.scrollTo(y, { duration, easing: ease, programmatic: shortest }) : scrollTo({ top: y, behavior: 'smooth' });
  // what was focused or opened must end up in view, also when the page is still on its way to something else
  play.show = el => {
    const r = el.getBoundingClientRect(), air = M.vh * .08;
    if (r.top < air || r.bottom > M.vh - air || lenis?.isScrolling === 'smooth') play.scrollTo(clamp(r.top + scrollY + r.height / 2 - M.vh / 2, 0, M.limit));
  };
  addEventListener('focusin', e => e.target.matches(':is(a, button):focus-visible') && play.show(e.target));

  // keys, scroll bar and plain scrolling stop at the end of the page: hand over to the same picture at the other end
  let rest; const wrap = () => { if (scrollY >= M.limit - 1 && !lenis?.isSmooth) scrollTo({ top: scrollY - M.limit, behavior: 'instant' }); };
  addEventListener('scroll', () => { clearTimeout(rest); rest = setTimeout(wrap, 140); }, { passive: true });
  addEventListener('keydown', e => {
    if (e.target.closest?.('button, a') && e.key === ' ') return;
    if (['ArrowDown', 'PageDown', ' '].includes(e.key) && !e.shiftKey) wrap();
    else if ((['ArrowUp', 'PageUp'].includes(e.key) || e.key === ' ') && scrollY < 1) { clearTimeout(rest); scrollTo({ top: M.limit, behavior: 'instant' }); }
  });

  addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="#"]'), to = a && $(a.getAttribute('href')); if (!to || !lenis) return;
    e.preventDefault();
    const el = $('h2:not(.hid), .rows, .card', to), r = el.getBoundingClientRect(), at = r.top + scrollY;
    const y = Math.max(M.top[to.id], Math.min(at + r.height / 2 - M.vh * .42, at - M.vh * .08));   // a tall thing shows its top
    if (a.closest('.hero')) play.scrollTo(y + (copy.contains(a) ? M.limit : 0), 1.6, false);   // from the first screen, and its copy, always onwards
    else play.scrollTo(y, 1.6);
    to.tabIndex = -1; to.focus({ preventScroll: true });
  });
}

/* ---------- start ---------- */
state.hit = (x, y) => bottle?.hit(state.pose, x, y);
if (calm) { copy.hidden = true; $('.demo.on').hidden = true; } else loopPage();
setupPlay();
measure();
addEventListener('resize', resized);
new ResizeObserver(() => { measure(); if (calm) frame(performance.now()); }).observe(document.body);
$$('.sticker img').forEach(i => i.complete || i.addEventListener('load', () => play.measure()));
if (calm) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
requestAnimationFrame(frame);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());
window.__tuba = { get lenis() { return lenis; }, state };

import('./bottle.js').then(m => m.createBottle(canvas, { base: 'img/bottle/' })).then(b => { bottle = b; measure(); if (calm) frame(performance.now()); }).catch(e => {
  console.warn('No live bottle, showing the photograph', e);
  canvas.remove();
  stills = $$('.hero').map(hero => {
    const i = new Image(); i.src = 'img/bottle/still.webp'; i.alt = hero === copy ? '' : 'A glass bottle of TUBA, tilted';
    hero.append(i); return i;
  });
  measure();
});
