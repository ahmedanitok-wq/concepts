// Dialogs (menu, search, start) and the search over every feature, card and update.
'use strict';
(() => {
  const T = window.TW, doc = document, $ = (s, e = doc) => e.querySelector(s), $$ = (s, e = doc) => [...e.querySelectorAll(s)];

  let moved = -1e9; // when a dialog last opened or closed: the second half of a double click must not hit what is behind it
  doc.addEventListener('click', e => { if (e.detail && e.timeStamp - moved < 400) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  const open = id => {
    moved = performance.now();
    $$('dialog[open]').forEach(d => d.close());
    const d = doc.getElementById(id); d.showModal(); T.lenis?.stop();
    if (id === 'search') { const i = $('input', d); i.select(); i.focus(); }
  };
  doc.addEventListener('click', e => {
    const b = e.target.closest('[data-open]'); if (b) return open(b.dataset.open);
    const d = e.target.closest('dialog'); if (!d) return;
    const r = d.getBoundingClientRect(), outside = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside || e.target.closest('[data-close]')) { moved = e.timeStamp; d.close(); }
  });
  // A link inside a dialog closes it first, so the page can scroll and take the focus. Runs before the link handler in stage.js.
  doc.addEventListener('click', e => { if (e.target.closest?.('a[href^="#"]')) { e.target.closest('dialog')?.close(); T.lenis?.start(); const p = e.target.closest('[popover]'); p?.hidePopover(); } }, true);
  $$('dialog').forEach(d => d.addEventListener('close', () => { moved = performance.now(); if (!$('dialog[open]')) T.lenis?.start(); }));
  matchMedia('(min-width: 1024px)').addEventListener('change', e => { if (e.matches && $('#menu').open) $('#menu').close(); });

  // ---------- search ----------
  const box = $('#search'), input = $('input', box), list = $('.found', box), none = $('.none', box);
  const flat = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
  const items = $$('main h3').map(h => {
    const host = h.closest('[id]'), chapter = h.closest('.chapter'), text = h.nextElementSibling.textContent;
    const li = doc.createElement('li'), a = doc.createElement('a'), em = doc.createElement('em'), b = doc.createElement('b'), p = doc.createElement('span');
    const place = $('.name', chapter).textContent;
    a.href = '#' + host.id; b.textContent = h.textContent; p.textContent = text; em.textContent = `${place} ${chapter.dataset.chapter}`;
    a.append(b, p, em); li.append(a);
    const more = $('.more p', host)?.textContent || '';
    return { li, host, head: flat(h.textContent), all: flat(`${h.textContent} ${text} ${more} ${place}`) };
  });
  list.append(...items.map(i => i.li));
  const find = () => {
    const words = flat(input.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const i of items) { const hit = words.every(w => i.all.includes(w)); i.li.hidden = !hit; n += hit; }
    // names before descriptions
    const score = i => words.length && words.every(w => i.head.includes(w)) ? 0 : 1;
    list.append(...[...items].sort((a, b) => score(a) - score(b)).map(i => i.li));
    none.hidden = n > 0; list.hidden = !n; list.scrollTop = 0;
  };
  input.addEventListener('input', find);
  const shown = () => $$('li:not([hidden]) a', list);
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target === input) { e.preventDefault(); shown()[0]?.click(); return; }
    if (e.key === 'Escape') { e.preventDefault(); box.close(); return; } // the field would only empty itself
    const way = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!way) return;
    e.preventDefault(); const all = shown(), at = all.indexOf(doc.activeElement) + way;
    if (at < 0) input.focus(); else all[Math.min(at, all.length - 1)]?.focus();
  });
  list.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    const host = doc.getElementById(a.hash.slice(1)); host.classList.remove('hit'); void host.offsetWidth; host.classList.add('hit');
  });
  addEventListener('keydown', e => { if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !e.target.closest('input, textarea, [contenteditable]'))) { e.preventDefault(); if (!box.open) open('search'); } });
})();
