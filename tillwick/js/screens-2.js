'use strict';
// Window and Till
(() => {
  const T = window.TW, { goods, money, pic, icon, step, st, wait, flash } = T;
  const $ = (el, s) => el.querySelector(s), $$ = (el, s) => [...el.querySelectorAll(s)];
  const cents = n => Math.round(n * 100) / 100, first = k => goods[k][0].split(',')[0];

  T.screens.window = el => {
    const at = ['Now', 'Fri 18 Dec', 'Fri 1 Jan'], hours = ['17:00', '18:00', '19:00'];
    const pages = [
      { cls: 'wn-1', img: 1, head: 'Cheese, bread and the good lemons', sub: 'Open until six. Order by three and Frans brings it round today.', go: 'See what came in', row: ['edam', 'bread', 'lemon', 'jug'] },
      { cls: 'wn-2', img: 2, head: 'Friday cheese night', sub: 'Nine cheeses, one long table, and wine in the green glasses. $18 a seat.', go: 'Save a seat', row: ['gouda', 'grapes', 'roemer', 'walnuts'] },
      { cls: 'wn-3', img: 3, head: 'Shut today. Happy new year.', sub: 'We are back on Saturday at nine, with fresh bread and probably a headache.', go: 'Send flowers instead', row: ['tulip', 'dish', 'pear', 'oysters'] },
    ];
    let now = 0, hour = 1, touched = false;
    el.innerHTML = `<div class="wn" role="group" aria-label="Planned changes to the shop front page">
      <div class="tw-win wn-win"><div class="wn-page" aria-live="polite"></div></div>
      <div class="tw-win wn-note"></div>
      <div class="tw-win wn-time"><input type="range" min="0" max="2" step="1" value="0" aria-label="Which day to look at"><div class="wn-days">${at.map((d, i) => `<button type="button" data-i="${i}">${d}<span class="tw-2 tw-s">${['Showing now', '', '00:00'][i]}</span></button>`).join('')}</div></div></div>`;
    const range = $(el, 'input');
    const draw = () => {
      const p = pages[now];
      $(el, '.wn-page').innerHTML = `<div class="wn-site ${p.cls}"><div class="wn-nav"><span class="wn-logo">Halfpeel</span><span class="wn-links">Cheese &nbsp; Bread &nbsp; Fruit &nbsp; For the table</span><span class="wn-bag">Basket 0</span></div>
        <div class="wn-hero"><img src="img/goods/banner-${p.img}.webp" alt="" width="1400" height="800"><div><p class="wn-head">${p.head}</p><p class="wn-sub">${p.sub}</p><span class="wn-go">${p.go}</span></div></div>
        <div class="wn-row">${p.row.map(k => `<div>${pic(k)}<span class="tw-one">${first(k)}</span><span class="wn-pr">${money(goods[k][1])}</span></div>`).join('')}</div></div>`;
      range.value = now; range.style.setProperty('--at', now * 50 + '%');
      $$(el, '.wn-days button').forEach((b, i) => b.setAttribute('aria-pressed', i === now));
      $(el, '[data-i="1"] .tw-s').textContent = hours[hour];
      $(el, '.wn-note').innerHTML = now === 0 ? `<p>${st('ok', 'Live')}</p><p class="tw-2 tw-s">Two changes are waiting.</p>`
        : now === 1 ? `<p>${st('pink', 'Planned')}</p><label class="tw-s tw-2">Goes up at <select class="tw-in">${hours.map((h, i) => `<option ${i === hour ? 'selected' : ''}>${h}</option>`).join('')}</select></label>`
        : `<p>${st('pink', 'Planned')}</p><p class="tw-2 tw-s">Goes back to normal on Saturday at 09:00.</p>`;
    };
    range.oninput = () => { touched = true; now = +range.value; draw(); };
    el.onchange = e => { if (e.target.matches('select')) { hour = e.target.selectedIndex; draw(); $(el, '.wn-note select').focus({ preventScroll: true }); } };
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (b) { touched = true; now = +b.dataset.i; draw(); } };
    draw();
    return async () => { await wait(1400); if (!touched) { now = 1; draw(); } };
  };

  T.screens.editor = el => {
    // Colours picked from the paintings on this page: paper, text
    const paints = [['#22301F', '#F7F7EE', 'Leaf'], ['#6E2233', '#F9ECE4', 'Wine'], ['#E4B64A', '#2A2210', 'Cheese'], ['#26405C', '#F1EFE4', 'Delft'], ['#EFE9DA', '#292919', 'Cloth']];
    let hist = [{ text: 'The bread is out of the oven', paint: 0, size: 1 }], i = 0, live = 0, touched = false;
    el.innerHTML = `<div class="tw-win ed" role="group" aria-label="Page editor">
      <div class="tw-top"><span class="tw-h">Front page</span><span class="ed-hist"><button type="button" class="tw-btn" data-a="undo">Undo</button><button type="button" class="tw-btn" data-a="redo">Redo</button></span><span class="tw-end tw-row"><span class="ed-say" role="status"></span><button type="button" class="tw-btn tw-btn--main" data-a="publish">Publish</button></span></div>
      <div class="ed-main"><div class="ed-tools"><fieldset><legend class="tw-2 tw-s">Background</legend><div class="ed-paints">${paints.map(([c, , n], k) => `<button type="button" data-p="${k}" style="background:${c}" aria-label="${n}" title="${n}"></button>`).join('')}</div></fieldset>
        <fieldset><legend class="tw-2 tw-s">Headline size</legend><div class="tw-tabs"><button type="button" data-s="0">Small</button><button type="button" data-s="1">Large</button></div></fieldset>
        <p class="tw-2 tw-s">Click the headline and type.</p></div>
        <div class="ed-page"><div class="ed-band"><h4 class="ed-head" contenteditable="plaintext-only" role="textbox" aria-label="Headline" spellcheck="false"></h4><p>Baked at five, gone by noon.</p></div><div class="ed-goods">${['bread', 'loaf', 'pretzel'].map(k => `<div>${pic(k)}<span>${first(k)}</span><span class="tw-2">${money(goods[k][1])}</span></div>`).join('')}</div></div></div></div>`;
    const head = $(el, '.ed-head'), band = $(el, '.ed-band'), cur = () => hist[i];
    const push = o => { hist = hist.slice(0, i + 1); hist.push({ ...cur(), ...o }); i++; draw(); };
    const draw = () => {
      const s = cur(), [bg, fg] = paints[s.paint]; if (head.textContent !== s.text) head.textContent = s.text;
      band.style.background = bg; band.style.color = fg; head.classList.toggle('is-big', !!s.size);
      $$(el, '[data-p]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.p === s.paint)); $$(el, '[data-s]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.s === s.size));
      $(el, '[data-a="undo"]').disabled = !i; $(el, '[data-a="redo"]').disabled = i === hist.length - 1; $(el, '[data-a="publish"]').disabled = live === i;
      $(el, '.ed-say').innerHTML = live === i ? st('ok', 'Published') : st('wait', 'Draft');
    };
    head.onfocus = () => { touched = true; };
    head.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); head.blur(); } };
    head.onblur = () => { const t = head.textContent.trim().slice(0, 60); if (!t) { head.textContent = cur().text; return; } if (t !== cur().text) push({ text: t }); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; touched = true; const { p, s, a } = b.dataset;
      if (p && +p !== cur().paint) push({ paint: +p }); else if (s && +s !== cur().size) push({ size: +s });
      else if (a === 'undo') { i--; draw(); } else if (a === 'redo') { i++; draw(); } else if (a === 'publish') { live = i; draw(); }
    };
    draw();
    return async () => { for (const p of [3, 2]) { await wait(900); if (touched) return; push({ paint: p }); } };
  };

  T.screens.orders = el => {
    const D = [
      [10486, 'Online', 'Anna Visser', '10:37', [['edam', 1], ['bread', 1], ['lemon', 3]], 'pack', 'Bicycle, today'], [2215, 'Counter', 'Frans at till 1', '10:31', [['gouda', 1], ['milk', 2]], 'done', 'Paid by card'],
      [10485, 'Online', 'Rachel Ros', '10:04', [['oysters', 2], ['lemon', 2]], 'late', 'Oysters are sold out'], [10484, 'Online', 'Cafe Roemer', '09:52', [['roemer', 6], ['grapes', 4], ['gouda', 1]], 'pack', 'Collects at 16:00'],
      [2214, 'Counter', 'Clara at till 1', '09:48', [['loaf', 6]], 'done', 'Paid in cash'], [10482, 'Online', 'Pim de Wit', '08:15', [['jug', 1], ['dish', 1]], 'pack', 'By post, box M'], [2213, 'Counter', 'Judith at till 2', '09:20', [['tulip', 10]], 'back', 'Refunded, wrong colour'],
    ].map(([no, door, who, at, lines, state, how]) => ({ no, door, who, at, lines, state, how }));
    const words = { pack: ['pink', 'To pack'], done: ['ok', 'Done'], late: ['bad', 'Short'], back: ['wait', 'Refunded'], ready: ['ok', 'Packed'] };
    const sum = o => cents(o.lines.reduce((s, [k, n]) => s + goods[k][1] * n, 0)), items = o => o.lines.reduce((s, l) => s + l[1], 0);
    let tab = 'All', open = 10486, touched = false;
    const has = t => D.filter(o => t === 'All' || o.door === t || (t === 'To pack' && o.state === 'pack'));
    el.innerHTML = `<div class="tw-win or" role="group" aria-label="Orders"><div class="tw-top"><span class="tw-h">Orders</span><div class="tw-tabs or-tabs"></div></div><div class="or-main"><div class="or-list"></div><div class="or-one"></div></div></div>`;
    const draw = () => {
      $(el, '.or-tabs').innerHTML = ['All', 'Online', 'Counter', 'To pack'].map(t => `<button type="button" data-t="${t}" aria-pressed="${t === tab}">${t}${t === 'To pack' ? ` <span class="tw-2">${has(t).length}</span>` : ''}</button>`).join('');
      $(el, '.or-list').innerHTML = has(tab).map(o => `<button type="button" class="or-row" data-no="${o.no}" aria-pressed="${o.no === open}"><span class="tw-one tw-b">${o.who}</span><span class="tw-r">${money(sum(o))}</span><span class="tw-2 tw-s tw-one">${o.door} ${o.no}, ${items(o)} item${items(o) > 1 ? 's' : ''}</span><span class="tw-s">${st(...words[o.state])}</span></button>`).join('') || '<p class="or-none tw-2">All packed. Put the kettle on.</p>';
      const o = D.find(x => x.no === open);
      $(el, '.or-one').innerHTML = `<p class="tw-h">${o.who}</p><p class="tw-2 tw-s">${o.door} ${o.no}, today ${o.at}</p><ul>${o.lines.map(([k, n]) => `<li class="tw-row">${pic(k)}<span class="tw-one">${first(k)}</span><span class="tw-end tw-2">${n}</span></li>`).join('')}</ul>
        <div class="tw-row tw-b"><span>Total</span><span class="tw-end">${money(sum(o))}</span></div><p class="tw-2 tw-s">${o.how}</p>
        ${o.state === 'pack' ? '<button type="button" class="tw-btn tw-btn--main tw-btn--wide" data-a="ready">Mark packed</button>' : o.state === 'ready' ? '<button type="button" class="tw-btn tw-btn--wide" data-a="pack">Unpack it</button>' : o.state === 'late' ? '<button type="button" class="tw-btn tw-btn--wide" data-a="back">Refund the oysters</button>' : ''}`;
    };
    el.onclick = e => {
      const t = e.target.closest('[data-t]'), r = e.target.closest('[data-no]'), a = e.target.closest('[data-a]'); if (!(t || r || a)) return; touched = true;
      if (t) tab = t.dataset.t; else if (r) open = +r.dataset.no; else D.find(x => x.no === open).state = a.dataset.a;
      draw(); (t ? $(el, `[data-t="${tab}"]`) : r ? $(el, `[data-no="${open}"]`) : $(el, '.or-one button') || $(el, '.or-row'))?.focus({ preventScroll: true });
    };
    draw();
    return async () => { await wait(1100); if (touched) return; D.unshift({ no: 10487, door: 'Online', who: 'The Pie House', at: '10:42', lines: [['apples', 8], ['walnuts', 2]], state: 'pack', how: 'Bicycle, today' }); draw(); flash($(el, '.or-row')); };
  };

  T.screens.checkout = el => {
    const basket = [['edam', 1], ['bread', 2], ['lemon', 3], ['roemer', 1]], ways = [['Collect in the shop', 'Today until 18:00', 0], ['By bicycle', 'Today, 15:00 to 17:00', 4], ['By post', 'Tomorrow by 13:00', 7.5]], places = ['12 Pear Lane, Tillwick End', '12 Peartree Walk, Oldgate'];
    let way = 1, off = 0, paid = false, touched = false;
    el.innerHTML = `<div class="tw-win co" role="group" aria-label="Checkout"><form class="co-form" novalidate>
        <p class="co-logo">Halfpeel</p>
        <label class="co-l">Email<input class="tw-in" type="email" value="anna@example.com" autocomplete="off"></label>
        <fieldset><legend>Delivery</legend><div class="co-ways">${ways.map(([n, t, p], i) => `<label><input type="radio" name="co-way" value="${i}" ${i === way ? 'checked' : ''}><span>${n}<br><span class="tw-2 tw-s">${t}</span></span><span class="tw-end">${p ? money(p) : 'Free'}</span></label>`).join('')}</div></fieldset>
        <div class="co-addr"><label class="co-l">Address<input class="tw-in" type="text" value="" placeholder="Start with the number" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="co-places"></label><ul class="tw-win co-places" id="co-places" role="listbox" hidden></ul></div>
        <fieldset><legend>Card <span class="tw-2 tw-s">(a demo card, nothing is charged)</span></legend><div class="co-card"><input class="tw-in" readonly value="4242 4242 4242 4242" aria-label="Card number"><input class="tw-in" readonly value="12 / 30" aria-label="Expiry"><input class="tw-in" readonly value="123" aria-label="Code"></div></fieldset>
        <button type="submit" class="tw-btn tw-btn--main tw-btn--wide co-pay"></button></form>
      <div class="co-sum"><ul>${basket.map(([k, n]) => `<li class="tw-row">${pic(k)}<span class="tw-one">${first(k)}<br><span class="tw-2 tw-s">${n} at ${money(goods[k][1])}</span></span><span class="tw-end">${money(goods[k][1] * n)}</span></li>`).join('')}</ul>
        <form class="co-code tw-row"><input class="tw-in" placeholder="Code, try GOUDA" aria-label="Discount code" autocomplete="off"><button type="submit" class="tw-btn">Use</button></form><div class="co-tot" aria-live="polite"></div></div></div>`;
    const addr = $(el, '.co-addr input'), drop = $(el, '.co-places'), win = $(el, '.co');
    const total = () => { const sub = basket.reduce((s, [k, n]) => s + goods[k][1] * n, 0), cut = cents(sub * off), tax = cents((sub - cut) * .06), del = ways[way][2]; return { sub, cut, tax, del, all: cents(sub - cut + tax + del) }; };
    const draw = () => {
      const t = total(); $(el, '.co-addr').hidden = !way;
      $(el, '.co-tot').innerHTML = [['Subtotal', money(t.sub)], t.cut && ['GOUDA, 10% off', money(-t.cut)], ['Delivery', t.del ? money(t.del) : 'Free'], ['Tax 6%', money(t.tax)]].filter(Boolean).map(([a, b]) => `<div class="tw-row tw-2"><span>${a}</span><span class="tw-end">${b}</span></div>`).join('') + `<div class="tw-row co-all"><span>Total</span><span class="tw-end">${money(t.all)}</span></div>`;
      $(el, '.co-pay').textContent = `Pay ${money(t.all)}`;
    };
    const suggest = () => { const v = addr.value.trim().toLowerCase(), hit = v ? places.filter(p => p.toLowerCase().startsWith(v) && p.toLowerCase() !== v) : []; drop.innerHTML = hit.map(p => `<li role="option"><button type="button">${p}</button></li>`).join(''); drop.hidden = !hit.length; addr.setAttribute('aria-expanded', !!hit.length); };
    el.oninput = e => { touched = true; if (e.target === addr) suggest(); else if (e.target.name === 'co-way') { way = +e.target.value; draw(); } };
    const shut = () => { drop.hidden = true; addr.setAttribute('aria-expanded', false); }, left = e => { if (!drop.hidden && !e.target.closest?.('.co-addr')) shut(); };
    document.addEventListener('pointerdown', left); document.addEventListener('focusin', left);
    $(el, '.co-addr').onkeydown = e => { if (e.key === 'Escape' && !drop.hidden) { e.preventDefault(); shut(); addr.focus({ preventScroll: true }); } };
    drop.onclick = e => { const b = e.target.closest('button'); if (b) { addr.value = b.textContent; suggest(); addr.focus({ preventScroll: true }); } };
    $(el, '.co-code').onsubmit = e => { e.preventDefault(); touched = true; const c = $(el, '.co-code input'), ok = c.value.trim().toUpperCase() === 'GOUDA'; off = ok ? .1 : 0; draw(); if (!ok) { c.value = ''; c.placeholder = 'Not a code we know'; } };
    $(el, '.co-form').onsubmit = e => {
      e.preventDefault(); touched = true;
      if (way && !addr.value.trim()) { addr.setAttribute('aria-invalid', 'true'); addr.placeholder = 'Where should Frans go? Try 12'; addr.focus({ preventScroll: true }); return; }
      const d = document.createElement('div'); d.className = 'co-done tw-in-up'; d.innerHTML = `<p class="co-logo">Thank you, Anna.</p><p>Order 10488 is paid, ${money(total().all)}.<br><span class="tw-2">${way ? `${way === 1 ? 'Frans brings it' : 'It arrives'} ${ways[way][1].toLowerCase().replace('today, ', 'between ').replace(' to ', ' and ')}, ${addr.value.replace(/[<&]/g, '')}.` : 'It is ready in the shop until 18:00.'}</span></p><button type="button" class="tw-btn">Start again</button>`;
      win.append(d); $(el, '.co-form').inert = true; $(el, '.co-sum').inert = true; const b = $(d, 'button'); b.focus({ preventScroll: true });
      b.onclick = () => { d.remove(); $(el, '.co-form').inert = false; $(el, '.co-sum').inert = false; addr.value = ''; off = 0; $(el, '.co-code input').value = ''; draw(); $(el, '.co-pay').focus({ preventScroll: true }); };
    };
    addr.onfocus = () => { touched = true; }; draw();
    return async () => { for (const c of ['1', '12', '12 ', '12 P', '12 Pe', '12 Pea']) { await wait(c === '1' ? 700 : 130); if (touched) return; addr.value = c; suggest(); } await wait(800); if (touched) return; addr.value = places[0]; suggest(); };
  };

  T.screens.split = el => {
    const bill = [['edam', 1], ['oysters', 2], ['bread', 1], ['grapes', 1], ['walnuts', 2], ['milk', 1], ['lemon', 1]], tax = 0; // prices on this bill include tax
    const ALL = cents(bill.reduce((s, [k, n]) => s + goods[k][1] * n, 0)) + tax, names = ['Maria', 'Jan', 'Rachel', 'Floris'];
    let n = 3, how = 'Equal', paid = {}, touched = false; const who = bill.map((_, i) => i % 3);
    el.innerHTML = `<div class="tw-win sp" role="group" aria-label="Split the bill"></div>`;
    const box = $(el, '.sp');
    // Equal shares in whole cents; the first people take the odd cents
    const shares = () => { const c = Math.round(ALL * 100); return how === 'Equal' ? names.slice(0, n).map((_, i) => (Math.floor(c / n) + (i < c % n ? 1 : 0)) / 100) : names.slice(0, n).map((_, i) => cents(bill.reduce((s, [k, q], j) => s + (who[j] % n === i ? goods[k][1] * q : 0), 0))); };
    const draw = () => {
      const sh = shares(), left = cents(sh.reduce((s, v, i) => s + (paid[i] ? 0 : v), 0)), any = Object.keys(paid).length;
      box.innerHTML = `<div class="tw-top"><div><span class="tw-2 tw-s">Left to pay</span><p class="tw-big" role="status">${left ? money(left) : 'All paid'}</p></div><div class="tw-end tw-row"><div class="tw-tabs">${['Equal', 'By item'].map(h => `<button type="button" data-h="${h}" aria-pressed="${h === how}" ${any ? 'disabled' : ''}>${h}</button>`).join('')}</div>${any ? step('People', n).replaceAll('<button', '<button disabled') : step('People', n)}</div></div>
        ${how === 'By item' && !any ? `<ul class="sp-items">${bill.map(([k, q], j) => `<li class="tw-row">${pic(k)}<span class="tw-one">${q > 1 ? q + ' × ' : ''}${first(k)}</span><span class="tw-2">${money(goods[k][1] * q)}</span><button type="button" class="tw-btn" data-w="${j}" aria-label="${first(k)} is for ${names[who[j] % n]}. Change.">${names[who[j] % n]}</button></li>`).join('')}</ul>` : ''}
        <ul class="sp-who">${sh.map((v, i) => `<li><span class="tw-b">${names[i]}</span><span class="sp-amt">${money(v)}</span>${paid[i] ? `<span class="sp-ok">${st('ok', paid[i])}</span>` : `<span class="sp-pay"><button type="button" class="tw-btn" data-c="${i}">Cash</button><button type="button" class="tw-btn tw-btn--main" data-k="${i}">Card</button></span>`}</li>`).join('')}</ul>
        <div class="sp-foot tw-row tw-2 tw-s"><span>Table 4, ${money(ALL)} with tax</span>${any ? `<button type="button" class="tw-btn tw-end" data-a="undo">${left ? 'Undo last' : 'Next table'}</button>` : ''}</div>`;
    };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; touched = true; const { h, d, w, c, k, a } = b.dataset;
      if (h) how = h; else if (d) { if (Object.keys(paid).length) return; n = Math.max(2, Math.min(4, n + +d)); } else if (w) who[w] = (who[w] % n + 1) % n; else if (c) paid[c] = 'Cash'; else if (k) paid[k] = 'Card';
      else if (a) { const keys = Object.keys(paid); if (keys.length === n) paid = {}; else delete paid[keys.pop()]; }
      draw(); $(box, w ? `[data-w="${w}"]` : h ? `[data-h="${h}"]` : d ? `[data-d="${d}"]` : '.sp-pay button, [data-a]')?.focus({ preventScroll: true });
    };
    draw();
    return async () => { await wait(1100); if (touched) return; paid[0] = 'Card'; draw(); await wait(900); if (touched) return; paid[1] = 'Cash'; draw(); };
  };

  T.screens.tap = el => {
    const sums = [17.49, 6.2, 41.8, 9.5]; let i = 0, busy = false;
    el.innerHTML = `<div class="tw-ph tp"><div class="tw-ph-in tw-win--dark"><div class="tw-ph-bar">10:42</div><button type="button" class="tp-in"><span class="tw-2">Halfpeel</span><span class="tp-amt"></span>
      <svg class="tp-art" viewBox="0 0 120 120" aria-hidden="true"><path class="tp-w" d="M44 76a24 24 0 0 1 0-32"/><path class="tp-w" d="M56 82a36 36 0 0 0 0-44" transform="matrix(-1 0 0 1 88 0)"/><g class="tp-waves"><path d="M50 46a20 20 0 0 1 0 28"/><path d="M62 37a33 33 0 0 1 0 46"/><path d="M74 28a46 46 0 0 1 0 64"/></g><path class="tp-tick" pathLength="1" d="m38 62 16 16 30-36"/></svg><span class="tp-say" role="status"></span><span class="tw-2 tw-s tp-hint"></span></button></div></div>`;
    const b = $(el, '.tp-in'), show = s => { b.dataset.s = s; $(el, '.tp-amt').textContent = money(sums[i]); $(el, '.tp-say').textContent = { ready: 'Hold card here', read: 'Reading the card', ok: 'Approved' }[s]; $(el, '.tp-hint').textContent = { ready: 'Tap the screen to try it', read: ' ', ok: 'You can take it away now' }[s]; };
    const run = async () => { if (busy) return; busy = true; show('read'); await wait(900); show('ok'); await wait(2400); i = (i + 1) % sums.length; show('ready'); busy = false; };
    b.onclick = run; show('ready');
    return async () => { await wait(900); run(); };
  };

  T.screens.receipt = el => {
    const lines = [['Farm Gouda, 386 g', 9.5], ['Crusty roll × 2', 2.8], ['Black grapes', 4.2]];
    el.innerHTML = `<div class="rc" role="group" aria-label="Receipt"><div class="rc-slot"></div><div class="rc-paper"><p class="rc-logo">Halfpeel</p><p>3 Pear Lane, Tillwick End</p><p>Wed 16 Dec 2026, 10:42<br>Sale 2216, Clara</p><dl>${lines.map(([a, b]) => `<div><dt>${a}</dt><dd>${b.toFixed(2)}</dd></div>`).join('')}<div class="rc-ln"><dt>Subtotal</dt><dd>16.50</dd></div><div><dt>Tax 6%</dt><dd>0.99</dd></div><div class="rc-all"><dt>Total</dt><dd>$17.49</dd></div><div><dt>Card ending 4242</dt><dd>17.49</dd></div></dl><p>Bring it back within thirty days. Cheese excepted.</p></div>
      <form class="tw-win rc-send"><label class="tw-s tw-2">Text it to<input class="tw-in" type="tel" value="555-0134" autocomplete="off"></label><button type="submit" class="tw-btn tw-btn--main">Send</button></form></div>`;
    const f = $(el, 'form'), b = $(f, 'button'), inp = $(f, 'input'); let t;
    f.onsubmit = e => { e.preventDefault(); const ok = inp.value.replace(/\D/g, '').length >= 7; b.textContent = ok ? 'Sent' : 'Too short'; $(el, '.rc').classList.toggle('is-sent', ok); clearTimeout(t); t = setTimeout(() => { b.textContent = 'Send'; $(el, '.rc').classList.remove('is-sent'); }, 2200); };
  };
})();
