// Everything on the page that moves or can be touched, apart from the bottles.
import { $, $$, clamp, mod, M, state, calm } from './kit.js';

export const play = { mx: 0, my: 0, rise: 0, measure: () => {}, frame: () => {}, scrollTo: () => {}, show: () => {}, settle: () => {} };
export const grab = { what: null, on: false };   // what the hand holds: 'bottle', a sticker or a row
const BACK = 'cubic-bezier(.34, 1.56, .64, 1)', OUT = 'cubic-bezier(.16, 1, .3, 1)';
const put = (el, key, v) => { if (el['_' + key] !== v) el.style[key] = el['_' + key] = v; };   // write only what changed

const css = `
.js .sticker, .js .pill, .js .strip, .js .wave, .js .pattern, .js .spin, .js .ground { will-change: translate }
.js .pattern { left: calc(-1 * var(--pw)) }
.js .sticker, .js .pill, .js .row { touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none }
.js .bar { transition: none }
.js .bar.on { outline: 3px solid var(--orange); outline-offset: 3px }
section:focus { outline: none }
.cur, .cur * { cursor: none !important }
.hand { position: fixed; left: 0; top: 0; z-index: 9; pointer-events: none; will-change: transform }
.hand svg { position: absolute; overflow: visible; fill: var(--orange); stroke: var(--paper); stroke-width: 3; stroke-linejoin: round; stroke-linecap: round; paint-order: stroke; scale: 0; transition: scale .18s ${BACK} }
.hand[data-is=arrow] .arrow, .hand[data-is=open] .open, .hand[data-is=shut] .shut { scale: 1 }
.hand[data-is=link] .arrow { scale: 1.25 }
.hand .arrow { left: -1px; top: -2px; transform-origin: 1px 2px }
.hand .open, .hand .shut { left: -20px; top: -22px }`;

export function setupPlay() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  faq(); pour();
  if (calm) return;
  const rows = slide(), floats = stickers(), grounds = waves(), round = $('.spin');
  reveal(); hands(floats, rows); if (matchMedia('(pointer: fine)').matches) cursor();
  let roundY = 0;
  play.measure = () => {
    for (const f of [...floats, ...rows, ...grounds]) f.measure();
    const b = round.getBoundingClientRect(); roundY = b.top + scrollY + b.height / 2;
  };
  play.frame = (s, dt) => {
    for (const f of floats) f.frame(s, dt);
    for (const r of rows) r.frame(s, dt);
    for (const g of grounds) g.frame(s);
    if (Math.abs(roundY - s - M.vh / 2) < M.vh) put(round, 'rotate', (s / M.u * .07 + state.t * 6) % 360 + 'deg');
    play.point?.();
  };
}

/* ---------- stickers, pills and cards: own speed; stickers and pills also rock slowly and can be thrown ---------- */
function stickers() {
  return $$('.sticker, .pill, .card').map((el, i) => {
    const { speed = 1, spin = 0, bob = 0 } = el.dataset, section = el.closest('section').id, f = { el, x: 0, y: 0, vx: 0, vy: 0, mid: 0 };
    f.measure = () => { f.mid = M.top[section] + el.offsetTop + el.offsetHeight / 2; };
    f.frame = (s, dt) => {
      const far = f.mid - s - M.vh / 2;   // zero when it is mid window, which is where the layout put it
      if (Math.abs(far) > M.vh && !f.x && !f.y) return;
      if (grab.what !== f && (f.x || f.y || f.vx || f.vy)) {
        f.vx += (-13 * f.x - 4.6 * f.vx) * dt; f.vy += (-13 * f.y - 4.6 * f.vy) * dt; f.x += f.vx * dt; f.y += f.vy * dt;   // the bottle's spring: it flies, then swings home
        if (Math.hypot(f.x, f.y) < .3 && Math.hypot(f.vx, f.vy) < 4) f.x = f.y = f.vx = f.vy = 0;
      }
      const t = state.t * .55 + i * 1.7, held = grab.what === f ? 0 : 1;
      put(el, 'translate', `${f.x.toFixed(2)}px ${(far * (speed - 1) + f.y + Math.sin(t * 1.3) * bob * .45 * held).toFixed(2)}px`);
      if (+spin) put(el, 'rotate', (Math.sin(t) * spin * .4).toFixed(2) + 'deg');
    };
    if (!el.matches('.card')) el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !grab.on) el.animate({ scale: [1, 1.12, .97, 1.02, 1] }, { duration: 520, easing: 'ease-out' }); });
    el.addEventListener('dragstart', e => e.preventDefault());
    return f;
  });
}

/* ---------- colour rises like liquid over the section before; the wave drifts ---------- */
function waves() {
  return $$('.ground').map(el => {
    const id = el.closest('section').id, wave = $('.wave', el), pattern = $('.pattern', el), g = { el };
    let len = 0, pw = 0, end = 0;
    g.measure = () => { len = wave.clientWidth / 6; end = M.top[id] + el.closest('section').offsetHeight; if (pattern) pw = parseFloat(getComputedStyle(pattern).backgroundSize); };
    g.frame = s => {
      const t = M.top[id] - s;
      // measured: the edge starts to run ahead of the page at 2/3 of the window and reaches the top while the section is still a sixth down
      const from = M.vh * .667, to = M.vh * .158, p = clamp((t - to) / (from - to), 0, 1);
      const rise = t >= from || t <= 0 ? '0' : ((from * p ** (1.5 + .35 * (1 - p)) - t) / M.u).toFixed(2);
      if (g.rise !== rise) el.style.setProperty('--rise', g.rise = rise);
      if (id === 'claims') play.rise = +rise;
      if (t > M.vh || end - s < -M.vh * .1) return;
      if (id !== 'loop' && t > -M.vh * .2) put(wave, 'translate', (-len + mod(state.t * 30 * M.u, len)).toFixed(2) + 'px');   // the last wave carries the frame lines, so it stays
      if (pattern) put(pattern, 'translate', mod(state.t * 14 * M.u, pw).toFixed(2) + 'px');
    };
    return g;
  });
}

/* ---------- questions: rows slide against each other, bars flip ---------- */
let open = null;   // the question that shows its answer
function slide() {
  const rows = $$('.row').map(el => {
    const strip = $('.strip', el), bars = $$('.bar', el), dir = +el.dataset.dir, r = { el, x: 0, v: 0, hold: null };   // hold: where an open or keyboard-focused bar wants its strip
    let cycle = 1, rest = 0, lead = 0, mid = 0;
    const centre = b => {
      const dy = el.offsetTop + el.offsetHeight / 2 - el.parentElement.clientHeight / 2;   // the rows lean 7 degrees, so the middle of the window is elsewhere in each
      return el.parentElement.clientWidth / 2 - strip.offsetLeft - (b.offsetLeft - bars[0].offsetLeft) - b.offsetWidth / 2 - dy * Math.tan(7 * Math.PI / 180);
    };
    r.settle = () => {
      const b = bars.find(b => b.matches(':focus-visible')) || bars.find(b => b.dataset.q === open);   // its twin may be the one that ends up in view
      r.hold = b ? centre(b) : null; r.v = 0;
    };
    r.measure = () => { cycle = bars[2].offsetLeft - bars[0].offsetLeft; lead = -strip.offsetLeft; rest = M.tall ? centre(bars[0]) : 0; mid = M.tall ? M.top.faq + el.parentElement.offsetTop - M.vh * .44 : M.top.faq + M.vh * .48; if (r.hold !== null) r.settle(); };
    r.frame = (s, dt) => {
      const far = s + M.vh / 2 - M.top.faq; if (far < -M.vh * .2 || far > M.vh * 1.2 + el.closest('section').clientHeight) return;
      const at = rest + dir * .42 * (s - mid);   // .42 of the scroll, measured; on a tall screen every row shows a whole question while the rows are mid window
      if (r.hold !== null) r.x += (mod(r.hold - at - r.x + cycle / 2, cycle) - cycle / 2) * (1 - Math.exp(-dt * 9));
      else if (grab.what !== r) { r.x += r.v * dt; r.v *= Math.exp(-dt * 3.5); }
      put(strip, 'translate', (lead - mod(lead - at - r.x, cycle)).toFixed(2) + 'px');   // lead: the strip never starts inside the window
    };
    const ring = (e, on) => { bars.forEach(b => b.classList.toggle('on', on && b.dataset.q === e.target.dataset.q)); r.settle(); };
    el.addEventListener('focusin', e => e.target.matches(':focus-visible') && ring(e, true));
    el.addEventListener('focusout', e => ring(e, false));
    return r;
  });
  play.settle = () => rows.forEach(r => r.settle());
  return rows;
}
let dragged = false;
function faq() {
  const all = $$('.bar');
  const flip = (q, on) => all.filter(b => b.dataset.q === q).forEach(b => {
    const turn = () => b.setAttribute('aria-expanded', on);
    b._flip?.cancel(); if (calm) return turn();
    const a = b._flip = b.animate({ transform: ['perspective(1200px) rotateX(0)', 'perspective(1200px) rotateX(90deg)'] }, { duration: 130, easing: 'ease-in' });
    a.onfinish = () => { turn(); b._flip = b.animate({ transform: ['perspective(1200px) rotateX(-90deg)', 'perspective(1200px) rotateX(0)'] }, { duration: 380, easing: BACK }); };
    a.oncancel = turn;   // a quick second click: show the state it was heading for
  });
  const set = q => { if (open) flip(open, false); open = open === q ? null : q; if (open) flip(open, true); play.settle(); };
  $('.rows').addEventListener('click', e => { const b = e.target.closest('.bar'); if (b && !dragged) { set(b.dataset.q); if (open) play.show(b); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) set(open); });
}

/* ---------- one hand for the bottle, the stickers and the rows ---------- */
const onBottle = e => !!state.pose && !e.target.closest?.('a, button') && state.hit?.(e.clientX, e.clientY);
function hands(floats, rows) {
  const { turn } = state, of = list => e => list.find(f => f.el === e.target.closest?.('.sticker, .pill, .row'));
  const sticker = of(floats), row = of(rows); let id = null, x = 0, y = 0, x0 = 0, y0 = 0, t = 0, vx = 0, vy = 0;
  const move = (dx, dy, vx, vy) => {
    const w = grab.what;
    if (w === 'bottle') {   // the label follows the finger across the curve of the glass
      const { tilt, h } = state.pose, a = tilt * Math.PI / 180, k = -180 / Math.PI / (h * .2214), along = (p, q) => (p * Math.cos(a) + q * Math.sin(a)) * k;
      turn.a += along(dx, dy); turn.v = along(vx, vy);
    } else if (rows.includes(w)) { w.hold = null; w.x += dx; w.v = vx; } else { w.x += dx; w.y += dy; w.vx = vx; w.vy = vy; }
  };
  const drop = () => {
    if (grab.what === 'bottle') turn.home = Math.round((turn.a + turn.v * .3) / 360) * 360;   // a hard throw goes round, then it settles back
    grab.what = null; grab.on = false; id = null;
  };
  addEventListener('pointerdown', e => {
    dragged = false; if (e.button || !e.isPrimary) return;
    const what = onBottle(e) ? 'bottle' : sticker(e) || row(e); if (!what) return;
    id = e.pointerId; x = x0 = e.clientX; y = y0 = e.clientY; t = e.timeStamp; vx = vy = 0;
    grab.want = what; if (e.pointerType === 'mouse' && !row(e)) { grab.what = what; grab.on = true; }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    if (!grab.on) {
      const dx = Math.abs(e.clientX - x0), dy = Math.abs(e.clientY - y0); if (Math.hypot(dx, dy) < 7) return;
      if (e.pointerType !== 'mouse' && dy > dx) return drop();   // mostly up or down on a touch screen: that is a scroll
      grab.what = grab.want; grab.on = true;
    }
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > 6) dragged = true;
    const dx = e.clientX - x, dy = e.clientY - y, dt = Math.max(1, e.timeStamp - t) / 1000;
    vx += (dx / dt - vx) * .45; vy += (dy / dt - vy) * .45; x = e.clientX; y = e.clientY; t = e.timeStamp; move(dx, dy, vx, vy);
  });
  addEventListener('pointerup', e => { if (e.pointerId !== id) return; if (grab.on && e.timeStamp - t > 80) move(0, 0, 0, 0); drop(); });
  addEventListener('pointercancel', e => e.pointerId === id && drop());
  addEventListener('touchmove', e => grab.on && e.cancelable && e.preventDefault(), { passive: false });
  addEventListener('selectstart', e => grab.on && e.preventDefault());
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { play.mx = clamp(e.clientX / M.vw * 2 - 1, -1, 1); play.my = clamp(e.clientY / M.vh * 2 - 1, -1, 1); } });
}

/* ---------- pointer ---------- */
function cursor() {
  const el = document.createElement('div'); el.className = 'hand'; el.setAttribute('aria-hidden', 'true'); el.hidden = true;
  el.innerHTML = `<svg class="arrow" width="34" height="40" viewBox="0 0 34 40"><path d="M3 5.500V33c0 1.800 2 2.600 3.200 1.400l5.600-5.800 4 8.600c.5 1 1.600 1.400 2.600 1l4-1.900c1-.5 1.400-1.600.9-2.600l-4-8.400h8c1.800 0 2.600-2.100 1.300-3.300L6.300 4C5 2.800 3 3.700 3 5.500Z"/></svg>
<svg class="open" width="40" height="44" viewBox="0 0 40 44"><path d="M12.500 24V9.500a2.800 2.800 0 0 1 5.600 0V6a2.800 2.800 0 0 1 5.600 0v3a2.800 2.800 0 0 1 5.600 0v5a2.800 2.800 0 0 1 5.600 0v13c0 8-5 13.500-12.500 13.500-6 0-9-2.500-11.500-7L5 22.500a2.900 2.900 0 0 1 4.800-3.200Z"/><path d="M18.100 9.500V20M23.700 9V20M29.300 14v7" style="fill:none;stroke-width:1.600"/></svg>
<svg class="shut" width="40" height="44" viewBox="0 0 40 44"><path d="M11 24v-5.500a2.800 2.800 0 0 1 5-1.700 3 3 0 0 1 5.600-.8 3 3 0 0 1 5.600.8 2.900 2.900 0 0 1 5.300 1.700V28c0 7.500-4 12.500-10.700 12.500S9.500 36.500 8 31l-1.300-3.500C6 25 8.500 22.800 11 24Z"/><path d="M16 17.500V23M21.600 17V23M27.200 17.500V23" style="fill:none;stroke-width:1.600"/></svg>`;
  document.body.append(el);
  let x = 0, y = 0, on = null;
  const see = e => { if (e.pointerType !== 'mouse') return; x = e.clientX; y = e.clientY; on = e.target; if (el.hidden) { el.hidden = false; document.documentElement.classList.add('cur'); } };
  addEventListener('pointermove', see); addEventListener('pointerover', see);
  document.documentElement.addEventListener('pointerleave', () => { el.hidden = true; document.documentElement.classList.remove('cur'); });
  play.point = () => {
    if (el.hidden) return;
    const is = grab.on ? 'shut' : on?.closest?.('.sticker, .pill, .row') ? 'open' : on?.closest?.('a, button') ? 'link' : state.hit?.(x, y) ? 'open' : 'arrow';
    if (el.dataset.is !== is) el.dataset.is = is;
    put(el, 'transform', `translate(${x}px, ${y}px)`);
  };
}

/* ---------- things that arrive once ---------- */
function reveal() {
  const jobs = new Map(), see = new IntersectionObserver(list => list.forEach(e => { const [part, show] = jobs.get(e.target); if (e.intersectionRatio >= part) { see.unobserve(e.target); show(); } }), { threshold: [.15, .5] });
  const add = (watch, hide, show, part = .15) => { hide(); jobs.set(watch, [part, show]); see.observe(watch); };
  // titles come up line by line out of nothing; on a phone the lines are the browser's own, so the block comes up whole
  for (const h of $$('#intro h2, #ingredients h2, .big, .said')) {
    const lines = getComputedStyle($('.l', h)).display === 'block' ? $$('.l', h) : [h];
    add(h, () => lines.forEach(l => l.style.opacity = 0), () => lines.forEach((l, i) => {
      l.style.opacity = '';
      l.animate([{ translate: '0 105%', clipPath: 'inset(-10% -5% 105% -5%)' }, { translate: '0 0', clipPath: 'inset(-10% -5% -12% -5%)' }], { duration: 950, delay: i * 90, easing: OUT, fill: 'backwards' });
    }));
  }
  for (const w of $$('.sticker, .pill')) {
    const el = $('img', w) || w;
    add(w, () => el.style.opacity = 0, () => { el.style.opacity = ''; el.animate([{ opacity: 0, transform: 'rotate(-14deg) scale(.35)' }, { opacity: 1, offset: .35 }, { opacity: 1, transform: 'none' }], { duration: 750, easing: BACK, fill: 'backwards' }); }, .5);
  }
  for (const row of $$('.scores .five')) {
    const b = $$('.b', row);
    add(row, () => b.forEach(x => x.style.opacity = 0), () => b.forEach((x, i) => { x.style.opacity = ''; x.animate([{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 80, easing: BACK, fill: 'backwards' }); }));
  }
  for (const c of $$('.curl')) {
    const p = $('path', c); p.style.strokeDasharray = 1;
    add(c, () => p.style.strokeDashoffset = 1, () => { p.style.strokeDashoffset = 0; p.animate({ strokeDashoffset: [1, 0] }, { duration: 1300, easing: 'cubic-bezier(.5, 0, .2, 1)' }); });
  }
}

/* ---------- Pour me one ---------- */
function pour() {
  const b = $('#pour'), label = $('.t', b), words = label.textContent; let back;
  b.addEventListener('click', () => {
    state.turn.home += 360;   // one full turn
    label.textContent = 'Made up. Sorry!'; clearTimeout(back); back = setTimeout(() => label.textContent = words, 3500);
  });
}
