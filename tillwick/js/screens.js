'use strict';
// Product screens: shared data, helpers and mounting. Each screen lives in screens-*.js as TW.screens.<name> = el => { ...; return play }
// play() is optional: it runs once, the first time 40% of the screen is visible.
window.TW = window.TW || {};
(() => {
  const T = window.TW;
  T.screens = T.screens || {};

  // key: [full name, price, short name]
  T.goods = {
    edam: ['Old Edam, half wheel', 24, 'Old Edam'], gouda: ['Farm Gouda, wedge', 9.5, 'Gouda'], grapes: ['Black grapes, bunch', 4.2, 'Grapes'],
    apples: ['Red apples, six', 3.9, 'Apples'], loaf: ['Crusty roll', 1.4, 'Crusty roll'], bread: ['Seeded loaf', 5.6, 'Seeded'], pretzel: ['Pretzel', 1.8, 'Pretzel'],
    lemon: ['Half-peeled lemon', 0.9, 'Lemon'], oysters: ['Oysters, six', 14, 'Oysters'], walnuts: ['Walnuts, 250 g', 4.75, 'Walnuts'],
    jug: ['Stoneware jug', 38, 'Stone jug'], roemer: ['Green wine glass', 22, 'Wine glass'], tulip: ['Striped tulip, stem', 3.2, 'Tulip'],
    milk: ['Milk, one jug', 2.6, 'Milk'], pear: ['Pears, four', 3.6, 'Pears'], dish: ['Blue dish', 28, 'Blue dish'],
  };
  T.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  T.money = n => (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  T.pic = (key, cls = '') => `<img class="tw-pic ${cls}" src="img/goods/${key}.webp" alt="" width="480" height="480" loading="lazy" decoding="async">`;
  T.st = (kind, text) => `<span class="tw-st"><i class="tw-mk tw-mk--${kind}" aria-hidden="true"></i>${text}</span>`;
  T.step = (label, value) => `<span class="tw-step" role="group" aria-label="${label}"><button type="button" data-d="-1" aria-label="One less">−</button><output>${value}</output><button type="button" data-d="1" aria-label="One more">+</button></span>`;
  const path = {
    search: '<circle cx="7" cy="7" r="4.5"/><path d="m10.5 10.5 3.5 3.5"/>', check: '<path d="m3 8.5 3.2 3.2L13 5"/>', close: '<path d="m4 4 8 8M12 4l-8 8"/>',
    down: '<path d="m4 6 4 4 4-4"/>', right: '<path d="m6 4 4 4-4 4"/>', up: '<path d="m4 10 4-4 4 4"/>', plus: '<path d="M8 3v10M3 8h10"/>', back: '<path d="M10 3 5 8l5 5"/>',
    print: '<path d="M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z"/>', van: '<path d="M1.5 4h8v7h-8zM9.5 6.5h3l2 2.5v2h-5"/><circle cx="4.5" cy="11.8" r="1.4"/><circle cx="11.5" cy="11.8" r="1.4"/>',
    person: '<circle cx="8" cy="5.5" r="2.7"/><path d="M2.8 14c.5-3 2.5-4.4 5.2-4.4s4.7 1.4 5.2 4.4"/>', clock: '<circle cx="8" cy="8" r="5.8"/><path d="M8 4.700V8l2.3 1.5"/>',
    card: '<path d="M1.8 3.800h12.400v8.400H1.800zM1.8 6.700h12.4"/>', more: '<path d="M3.5 8h.01M8 8h.01M12.5 8h.01"/>', note: '<path d="M3 2.500h10v11H3zM5.5 6h5M5.5 9h3"/>', send: '<path d="M8 13V3M4 7l4-4 4 4"/>',
  };
  // One icon set: 16px grid, 1.4 stroke, currentColor.
  T.icon = n => `<svg class="tw-i" viewBox="0 0 16 16" aria-hidden="true">${path[n]}</svg>`;
  T.wait = ms => new Promise(r => setTimeout(r, T.reduced ? 0 : ms));
  // Brief highlight on something that just changed.
  T.flash = n => { if (!n || T.reduced) return; n.classList.remove('tw-flash'); void n.offsetWidth; n.classList.add('tw-flash'); };

  const plays = new WeakMap();
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target); e.target.classList.add('play');
    const f = plays.get(e.target); if (f) f();
  }), { threshold: .4 });
  const near = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, make = T.screens[el.dataset.screen]; near.unobserve(el);
    if (!make) return;
    const play = make(el); el.classList.add('is-on');
    if (typeof play === 'function') plays.set(el, play);
    seen.observe(el);
  }), { rootMargin: '120% 0px' });
  T.mount = () => document.querySelectorAll('[data-screen]').forEach(el => near.observe(el));
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', T.mount); else T.mount();
})();
