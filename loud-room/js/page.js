// Menu, clock, film button, label buttons, work strips, service columns, house rules, names strip.
(() => {
  const LL = window.LL, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const scroller = $('#scroller');

  // Labels that say something else for two seconds
  const say = (btn, text) => {
    const el = $('[data-label]', btn);
    btn.was ||= el.textContent;
    clearTimeout(btn.timer);
    LL.type(el, text);
    $('#say').textContent = text;
    btn.timer = setTimeout(() => { LL.type(el, btn.was); $('#say').textContent = ''; }, 2400);
  };
  $$('[data-says]').forEach(b => b.onclick = () => say(b, b.dataset.says));
  $('#copy').onclick = e => {
    const b = e.currentTarget;
    Promise.resolve().then(() => navigator.clipboard.writeText(b.dataset.mail))
      .then(() => say(b, 'Copied. Be loud.'), () => say(b, 'Browser said no'));
  };

  // Menu. Everything behind it is inert, which traps focus and stops the scroll.
  const burger = $('#burger'), menu = $('#menu');
  const behind = [scroller, $('#float'), $('.skip')];
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.inert = !open;
    behind.forEach(el => el.inert = open);
  };
  setMenu(false);
  burger.onclick = () => setMenu(burger.getAttribute('aria-expanded') === 'false');
  $('#veil').onclick = () => setMenu(false);
  // Close before core.js scrolls, so its target can take focus
  $('.bar').onclick = $('.stack').onclick = e => e.target.closest('a') && setMenu(false);
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
  });

  // Clock
  const clocks = $$('[data-clock]');
  const tick = () => clocks.forEach(c => c.textContent = new Date().toTimeString().slice(0, 8).replaceAll(':', ' : '));
  tick();
  setInterval(tick, 1000);

  // Film button (gl.js starts the film and rests it off screen)
  const film = $('#film'), pause = $('#pause');
  let playing = !LL.reduced;
  const label = () => LL.type(pause, playing ? '[ Pause the film ]' : '[ Play the film ]');
  if (!playing) label();
  pause.onclick = () => {
    playing = !playing;
    playing ? film.play() : film.pause();
    label();
  };

  // EN / LOUD
  const loud = $$('.loud-switch');
  loud.forEach(b => b.onclick = () => {
    const on = root.classList.toggle('loud');
    loud.forEach(x => x.setAttribute('aria-checked', on));
  });

  // Short loops run only while they can be seen
  const seen = new IntersectionObserver(es => es.forEach(({ target, isIntersecting }) =>
    isIntersecting ? target.play().catch(() => {}) : target.pause()));
  if (!LL.reduced) $$('video.loop').forEach(v => seen.observe(v));

  // Work rows: the strip slides on hover and can be dragged with a mouse; touch uses its own swipe
  $$('.row').forEach(row => {
    const strip = $('.strip', row);
    let from = null, dragged = false;
    const slide = left => LL.reduced || strip.scrollTo({ left, behavior: 'smooth' });
    row.onpointerenter = e => e.pointerType === 'mouse' && slide(strip.scrollWidth);
    row.onpointerleave = e => e.pointerType === 'mouse' && slide(0);
    strip.onpointerdown = e => {
      dragged = false;
      if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, left: strip.scrollLeft };
    };
    strip.onpointermove = e => {
      if (!from) return;
      const d = from.x - e.clientX;
      if (!dragged && Math.abs(d) < 5) return;
      if (!dragged) { dragged = true; strip.setPointerCapture(e.pointerId); strip.classList.add('is-dragging'); }
      strip.scrollTo({ left: from.left + d, behavior: 'instant' });
    };
    strip.onpointerup = strip.onpointercancel = () => { from = null; strip.classList.remove('is-dragging'); };
    strip.onclick = e => dragged && e.preventDefault();
    strip.ondragstart = e => e.preventDefault();
  });

  // "Yours": one small pixel mark per empty frame, now and then a different one
  const frames = $$('.frame canvas');
  const draw = (c, bits) => {
    const g = c.getContext('2d');
    g.clearRect(0, 0, 7, 7);
    g.fillStyle = '#F9F4EB';
    bits.forEach((b, i) => b && g.fillRect(i % 7, i / 7 | 0, 1, 1));
  };
  frames.forEach((c, i) => draw(c, LL.MARKS[i]));
  if (!LL.reduced) setInterval(() => draw(frames[Math.random() * 6 | 0], LL.MARKS[Math.random() * 6 | 0]), 900);

  // "All work" button only while the rows fill the screen
  new IntersectionObserver(([e]) => $('#float').classList.toggle('is-on', e.isIntersecting),
    { root: scroller, rootMargin: '-25% 0px' }).observe($('.rows'));

  // Services: light one column, and show the columns if they are still below the fold
  const cols = $('#cols'), lights = $$('[data-light]');
  lights.forEach(b => b.onclick = () => {
    const on = b.getAttribute('aria-pressed') === 'false';
    lights.forEach(x => x.setAttribute('aria-pressed', on && x === b));
    $$('.col').forEach(c => c.classList.toggle('is-dim', on && c.dataset.col !== b.dataset.light));
    if (on && cols.getBoundingClientRect().bottom > innerHeight) LL.scrollTo(scroller.scrollTop + b.getBoundingClientRect().top - 90);
  });
  cols.onscroll = () => cols.parentNode.style.setProperty('--p', (cols.scrollLeft + cols.clientWidth) / cols.scrollWidth);

  // House rules
  const rulesBtn = $('#rules-btn'), rules = $('#rules');
  rulesBtn.onclick = () => {
    const on = rules.classList.toggle('is-printed');
    rulesBtn.setAttribute('aria-expanded', on);
    if (on && rules.getBoundingClientRect().top < 70) LL.scrollTo('#culture');
  };

  // Pitch deck: the front slide goes to the back
  const deck = $('.deck'), slides = $$('.slide', deck);
  let turn = 0;
  deck.onclick = () => { turn++; slides.forEach((s, i) => s.style.setProperty('--i', (i - turn % 3 + 3) % 3)); };

  // Names strip: a second copy makes the loop seamless
  if (!LL.reduced) {
    const names = $('[data-drift]'), copy = names.firstElementChild.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    names.append(copy);
    names.classList.add('is-drifting');
  }
})();
