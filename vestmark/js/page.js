// Everything on the page except the moving background (scene.js).
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const laptop = matchMedia('(min-width:1024px)');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const header = $('.nav'), foot = $('footer');

// ---------- smooth wheel ----------
const lenis = !still && window.Lenis ? new Lenis({ autoRaf: true }) : null;
const goTo = el => {
  const y = el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
  if (lenis) lenis.scrollTo(y, { duration: 1.8 }); else scrollTo(0, y);
  el.tabIndex = -1; el.focus({ preventScroll: true });
};

// ---------- headings: split into the lines the browser made, then light them with scroll ----------
// `done`: how far up the screen the last line is when the heading is fully lit
const heads = $$('.hl').map(el => ({ el, text: el.textContent, done: el.matches('.h40, #offices *') ? .16 : .45 }));
const split = () => heads.forEach(h => {
  const span = (text, cls) => Object.assign(document.createElement('span'), { textContent: text, className: cls });
  h.el.replaceChildren(...h.text.split(' ').flatMap(w => [span(w, 'ln-word'), ' ']));
  const rows = []; let y;
  for (const w of h.el.children) { if (w.offsetTop !== y) { y = w.offsetTop; rows.push([]); } rows.at(-1).push(w.textContent); }
  const shown = document.createElement('span'); shown.ariaHidden = 'true';
  h.lines = rows.map(r => span(r.join(' '), 'ln')); shown.append(...h.lines);
  h.el.replaceChildren(span(h.text, 'sr'), shown);
  h.el.classList.toggle('run', !still);
});
const light = vh => heads.forEach(h => {
  const r = h.el.getBoundingClientRect(); if (r.top > vh * 1.2 || r.bottom < -vh) return;
  const p = clamp((vh - r.top) / (h.done * vh + r.height) * 1.15), n = h.lines.length, edge = 1.3;
  const at = c => (.3 + .7 * clamp((p * (1 + edge) - c) / edge)).toFixed(3);
  h.lines.forEach((l, i) => { l.style.setProperty('--l', at(i / n)); l.style.setProperty('--r', at((i + 1) / n)); });
});

// ---------- stand-in backgrounds: each one rises from below at the gap between two pieces of text ----------
const stills = $$('.stills i'), plan = $('#plan'), grain = $('#grain');
const top = s => $(s).getBoundingClientRect().top;
const edges = () => {
  const a = plan.getBoundingClientRect().bottom, b = grain.getBoundingClientRect().top - (laptop.matches ? 40 : 0);
  return [[-9e3, 0], [(a + b) / 2, Math.min(160, (b - a) / 2)], [top('#offices') + 20, 90], [top('#responsibility') + 60, 260], [top('#equality'), 300]];
};

// ---------- per scroll frame ----------
const links = $$('.nav nav a, .menu nav a'), parts = ['top', 'grain', 'shipping', 'terminals', 'milling', 'offices'].map(id => document.getElementById(id));
let last = scrollY, queued = false, current = '';
const frame = () => {
  queued = false;
  const y = scrollY, vh = innerHeight, d = y - last;
  if (y < 20) header.classList.remove('off', 'solid');
  else if (Math.abs(d) > 2) { header.classList.toggle('off', d > 0); header.classList.toggle('solid', d < 0); }
  last = y;
  root.toggleAttribute('data-top', y < vh * .8);
  parts[0].style.setProperty('--fade', clamp(1 - y / (vh / 3)));
  const end = foot.getBoundingClientRect().top; root.toggleAttribute('data-end', end < vh * .93);
  const here = parts.findLast(p => p.getBoundingClientRect().top < vh * .6) || parts[0], id = here.id === 'offices' ? 'top' : here.id;
  if (id !== current) { current = id; links.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  const es = edges();
  root.dataset.tone = es[1][0] < vh * .88 && end > vh * .93 ? 'dark' : 'light';
  stills.forEach((s, i) => { s.style.setProperty('--e', es[i][0]); s.style.setProperty('--soft', es[i][1]); s.style.visibility = i && es[i][0] - es[i][1] > vh ? 'hidden' : ''; });
  if (!still) light(vh);
  wind.follow(y);
};
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
addEventListener('scroll', queue, { passive: true });
let w = innerWidth;
addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; split(); place(); } queue(); });
header.addEventListener('focusin', () => { if (scrollY > 20) { header.classList.remove('off'); header.classList.add('solid'); } });

// ---------- fade in once ----------
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
$$('.fade, .num').forEach(el => seen.observe(el));

// ---------- panels, menu, links ----------
const ring = $('.ring');
document.addEventListener('click', e => {
  const opener = e.target.closest('[data-open]'), closer = e.target.closest('[data-close]'), link = e.target.closest('a[href^="#"]');
  const dlg = e.target.closest('dialog');
  if (closer || e.target === dlg) dlg.close();
  if (opener) { dlg?.close(); const d = document.getElementById(opener.dataset.open); d.showModal(); d.append(ring); lenis?.stop(); }
  if (link) { e.preventDefault(); dlg?.close(); lenis?.start(); goTo($(link.hash)); }
});
$$('dialog').forEach(d => d.addEventListener('close', () => { if (!$('dialog[open]')) { document.body.append(ring); lenis?.start(); } }));

// ---------- "read the rest" ----------
$$('.more').forEach(b => b.addEventListener('click', () => {
  const p = document.getElementById(b.getAttribute('aria-controls')), open = b.getAttribute('aria-expanded') !== 'true', from = p.offsetHeight;
  p.classList.toggle('clamp', !open);
  b.setAttribute('aria-expanded', open); b.setAttribute('aria-label', open ? 'Show less' : 'Read the rest');
  if (!still) p.animate([{ height: from + 'px' }, { height: p.offsetHeight + 'px' }], { duration: 420, easing: 'cubic-bezier(.22,.7,.2,1)' });
  queue();
}));

// ---------- tabs ----------
const tabs = $$('[role=tab]');
const pick = t => tabs.forEach(o => {
  const on = o === t; o.setAttribute('aria-selected', on); o.tabIndex = on ? 0 : -1;
  document.getElementById(o.getAttribute('aria-controls')).classList.toggle('on', on);
});
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t));
  t.addEventListener('keydown', e => {
    const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n === undefined) return;
    e.preventDefault(); const to = tabs[(n + tabs.length) % tabs.length]; pick(to); to.focus();
  });
});

// ---------- three photos on a ring: drag, arrow keys or dots (phones swipe a plain row) ----------
const trio = $('.trio'), figs = $$('figure', trio), dots = $$('.dots button'), N = figs.length, TURN = 2 * Math.PI / N;
let pos = 0, shown = 0;
const place = () => {
  figs.forEach((f, i) => {
    const a = (i - pos) * TURN, img = $('img', f), z = Math.cos(a);
    img.style.setProperty('--tx', Math.sin(a) / Math.sin(TURN)); img.style.setProperty('--k', 1 - .14 * (1 - z) / 1.5); img.style.zIndex = Math.round(z * 10) + 10;
  });
  const on = ((Math.round(pos) % N) + N) % N; if (on === shown) return;
  shown = on; figs.forEach((f, i) => f.classList.toggle('on', i === on)); dots.forEach((b, i) => b.setAttribute('aria-pressed', i === on));
  $('#trio-live').textContent = `Photo ${on + 1} of ${N}: ${$('h3', figs[on]).textContent}`;
};
const turn = by => { if (laptop.matches) { pos = Math.round(pos) + by; place(); } else figs[clamp(Math.round(trio.scrollLeft / 320) + by, 0, N - 1)].scrollIntoView({ inline: 'start', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); };
const nearest = i => ((i - Math.round(pos)) % N + N + 1) % N - 1;   // -1, 0 or 1 step
dots.forEach((b, i) => b.addEventListener('click', () => turn(nearest(i))));
trio.addEventListener('keydown', e => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); turn(by); } });
trio.addEventListener('pointerdown', e => {
  const img = e.target.closest('img'); if (!img || !laptop.matches || e.button) return;
  const x0 = e.clientX, p0 = pos, step = innerWidth / 1440 * 287; let v = 0, lx = x0, lt = e.timeStamp, moved = false;
  const move = m => {
    if (!moved && Math.abs(m.clientX - x0) < 5) return;
    moved = true; trio.classList.add('drag'); v = (m.clientX - lx) / Math.max(1, m.timeStamp - lt); lx = m.clientX; lt = m.timeStamp;
    pos = p0 - (m.clientX - x0) / step; place();
  };
  const up = u => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
    trio.classList.remove('drag');
    if (u.type === 'pointerup' && !moved) return turn(nearest(figs.indexOf(img.parentElement)));
    pos = Math.round(pos - clamp(u.timeStamp - lt < 80 ? v * .35 : 0, -.6, .6)); place();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
});

// ---------- wind: filtered noise, off until asked ----------
const wind = (() => {
  //             low-pass Hz, whistle Hz, whistle level, loudness
  const MOOD = { hero: [620, 520, .10, .20], statement: [520, 460, .07, .16], divisions: [900, 380, .16, .30], offices: [240, 180, .02, .12], sustain: [1500, 900, .05, .12] };
  const zones = $$('[data-scene]'), btn = $('.sound'); let ac, low, peak, whistle, out, on = false, mood = '';
  const build = () => {
    ac = new AudioContext(); const n = ac.sampleRate * 7, buf = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let b = 0; for (let i = 0; i < n; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.2; }
      for (let i = 0, f = ac.sampleRate; i < f; i++) d[i] = d[i] * (i / f) + d[n - f + i] * (1 - i / f); }   // seam of the loop
    const src = new AudioBufferSourceNode(ac, { buffer: buf, loop: true, loopEnd: 6 });
    low = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 500, Q: .4 }); peak = new BiquadFilterNode(ac, { type: 'bandpass', frequency: 450, Q: 7 });
    whistle = new GainNode(ac, { gain: .08 }); out = new GainNode(ac, { gain: 0 }); const gust = new GainNode(ac, { gain: .75 });
    src.connect(low).connect(gust); src.connect(peak).connect(whistle).connect(gust); gust.connect(out).connect(ac.destination);
    for (const [f, amt, to] of [[.07, .2, gust.gain], [.19, .09, gust.gain], [.05, 120, low.frequency], [.11, 70, peak.frequency]]) { const o = new OscillatorNode(ac, { frequency: f }); o.connect(new GainNode(ac, { gain: amt })).connect(to); o.start(); }
    src.start();
  };
  const set = () => { const [f, p, g, v] = MOOD[mood] || MOOD.sustain, t = ac.currentTime; low.frequency.setTargetAtTime(f, t, 1.6); peak.frequency.setTargetAtTime(p, t, 1.6); whistle.gain.setTargetAtTime(g, t, 1.6); out.gain.setTargetAtTime(on ? v : 0, t, on ? 1 : .25); };
  btn.addEventListener('click', () => { on = !on; btn.setAttribute('aria-pressed', on); if (!ac) build(); ac.resume(); set(); if (!on) setTimeout(() => on || ac.suspend(), 1500); });
  document.addEventListener('visibilitychange', () => { if (on) document.hidden ? ac.suspend() : ac.resume(); });
  return { follow() { const z = zones.findLast(s => s.getBoundingClientRect().top < innerHeight * .6)?.dataset.scene; if (z !== mood) { mood = z; if (on) set(); } } };
})();

// ---------- ring that follows the pointer ----------
if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  let x = 0, y = 0, tx = 0, ty = 0, s = 1, ts = 1, run = false;
  const step = () => {
    x += (tx - x) * .16; y += (ty - y) * .16; s += (ts - s) * .16;
    ring.style.transform = `translate(${x}px,${y}px) scale(${s})`;
    run = Math.abs(tx - x) + Math.abs(ty - y) > .1 || Math.abs(ts - s) > .002; if (run) requestAnimationFrame(step);
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    if (!ring.style.opacity || ring.style.opacity === '0') { x = e.clientX; y = e.clientY; ring.style.opacity = 1; }
    tx = e.clientX; ty = e.clientY; ts = e.target.closest?.('a,button,.trio img') ? 1.16 : 1;
    if (!run) { run = true; requestAnimationFrame(step); }
  }, { passive: true });
  root.addEventListener('pointerleave', () => ring.style.opacity = 0);
}

// ---------- intro ----------
$$('.hero .wm span').forEach((s, i) => s.style.setProperty('--i', i));
const wait = ms => new Promise(r => setTimeout(r, ms));
const settle = () => { root.classList.remove('intro', 'type'); setTimeout(() => root.classList.add('settled'), 1500); };
if (root.classList.contains('intro')) {
  const ready = new Promise(r => root.dataset.sceneReady ? r() : addEventListener('scene-ready', r, { once: true }));
  const font = Promise.race([document.fonts.load('300 46px "Josefin Sans"', 'BRIMFELL'), wait(1200)]).catch(() => {}).then(() => { root.classList.add('type'); return wait(1000); });
  Promise.all([font, Promise.race([ready, wait(4000)])]).then(settle);
  const skip = () => { if (scrollY > 40) { settle(); removeEventListener('scroll', skip); } };
  addEventListener('scroll', skip, { passive: true }); skip();
} else settle();

split(); place(); frame();
document.fonts.ready.then(() => { split(); frame(); });
}
