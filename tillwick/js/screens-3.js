'use strict';
// Regulars, Notices, Parcels, Errands
(() => {
  const T = window.TW, { goods, money, pic, icon, st, wait, flash } = T;
  const $ = (el, s) => el.querySelector(s), $$ = (el, s) => [...el.querySelectorAll(s)];
  const cents = n => Math.round(n * 100) / 100, first = k => goods[k][0].split(',')[0], sum = l => cents(l.reduce((s, [k, n]) => s + goods[k][1] * n, 0));

  T.screens.usual = el => {
    const usual = [['bread', 1], ['gouda', 1], ['milk', 2], ['lemon', 3]], sub = sum(usual), tax = cents(sub * .06);
    let rung = 0, touched = false;
    // Twelve weeks, Tuesday to Sunday. 1 = came in
    const came = '000100 010100 000100 000110 100100 000100 000000 000100 010100 000100 000101 000100'.split(' ');
    el.innerHTML = `<div class="tw-win us" role="group" aria-label="Customer page"><div class="us-top tw-row">${pic('lemon')}<div><p class="tw-h">Anna Visser</p><p class="tw-2 tw-s">Comes in since March 2023</p></div><div class="tw-end us-notes"><p>${st('bad', 'Allergic to walnuts')}</p><p>${st('idle', 'Prefers Frans')}</p></div></div>
      <div class="us-mid"><div class="us-l"><p class="tw-2 tw-s">The usual</p><ul>${usual.map(([k, n]) => `<li class="tw-row">${pic(k)}<span class="tw-one">${first(k)}</span><span class="tw-2 tw-end">${n}</span><span class="us-p">${money(goods[k][1] * n)}</span></li>`).join('')}</ul></div>
      <dl class="us-r"><div><dt class="tw-2 tw-s">Visits</dt><dd class="tw-big us-v"></dd></div><div><dt class="tw-2 tw-s">Average basket</dt><dd class="tw-big">$23.10</dd></div><div class="us-cal"><dt class="tw-2 tw-s">Twelve weeks, mostly Fridays</dt><dd role="img" aria-label="Fifteen visits in twelve weeks, nearly always on a Friday">${came.map(w => `<span>${[...w].map(d => `<i class="${d === '1' ? 'on' : ''}"></i>`).join('')}</span>`).join('')}</dd></div></dl></div>
      <div class="us-foot tw-row"><button type="button" class="tw-btn tw-btn--main">Ring up the usual</button><p class="us-say" role="status"></p></div></div>`;
    const b = $(el, '.us-foot button'), rows = () => $$(el, '.us-l li').forEach((li, i) => setTimeout(flash, i * 90, li));
    const draw = () => {
      b.textContent = ['Ring up the usual', `Take ${money(sub + tax)}`, 'Next in the queue'][rung];
      $(el, '.us-say').innerHTML = ['<span class="tw-2">Seven things, all in stock</span>', `<b>${money(sub + tax)}</b> <span class="tw-2">with ${money(tax)} tax</span>`, st('ok', 'Paid by card')][rung];
      $(el, '.us-v').textContent = rung === 2 ? 165 : 164;
      if (rung === 1) rows(); else if (rung === 2) flash($(el, '.us-v'));
    };
    b.onclick = () => { touched = true; rung = (rung + 1) % 3; draw(); };
    draw();
    return async () => { await wait(1300); if (!touched) { rung = 1; draw(); } };
  };

  let uid = 0;
  T.screens.stamps = el => {
    const id = 'rough' + ++uid, turn = [-9, 6, -3, 12, -14, 4, 9, -6, 15, -10];
    let n = 6, cards = 3, touched = false;
    el.innerHTML = `<div class="sm" role="group" aria-label="Stamp card"><svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="${id}" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -3.4 2.55" result="holes"/><feComposite in="d" in2="holes" operator="in"/></filter></svg>
      <button type="button" class="sm-card" aria-label="Stamp the card"><span class="sm-name">Halfpeel</span><span class="sm-rule">Ten stamps, one free loaf</span><span class="sm-grid">${turn.map((r, i) => `<span class="sm-hole" style="--r:${r}deg"><em>${i + 1}</em><svg viewBox="0 0 60 60"><g filter="url(#${id})"><circle cx="30" cy="30" r="26"/><circle cx="30" cy="30" r="21.5" stroke-width="1.4"/><path d="M14 37 39 21q8 5 8 16v5H14zM14 37h33"/><circle cx="36" cy="31" r="2.4"/></g></svg></span>`).join('')}</span></button>
      <div class="tw-win sm-app"><p class="tw-2 tw-s">Pim de Wit</p><p class="tw-big sm-n"></p><p class="tw-2 sm-say" role="status"></p><button type="button" class="tw-btn tw-btn--main tw-btn--wide"></button><p class="tw-2 tw-s sm-cards"></p></div></div>`;
    const holes = $$(el, '.sm-hole'), btn = $(el, '.sm-app button');
    const draw = () => {
      holes.forEach((h, i) => { h.classList.toggle('on', i < n); h.classList.toggle('new', i === n - 1); });
      $(el, '.sm-n').textContent = n === 10 ? 'Free loaf' : `${n} of 10`; $(el, '.sm-say').textContent = n === 10 ? 'The next crusty roll is on the house.' : `${10 - n} to go`;
      btn.textContent = n === 10 ? 'Hand it over' : 'Stamp'; $(el, '.sm-cards').textContent = `${cards} full cards so far`;
    };
    const go = () => { if (n < 10) n++; else { n = 0; cards++; } draw(); };
    $(el, '.sm-card').onclick = btn.onclick = () => { touched = true; go(); };
    draw();
    return async () => { for (let i = 0; i < 2; i++) { await wait(1000); if (touched) return; go(); } };
  };

  T.screens.letter = el => {
    const seg = [['Everyone', 1204], ['Bought cheese this month', 318], ['Not been in since October', 86]];
    const items = { bread: [12, 'Baked at five this morning. Gone by noon, usually.', 'The bread is out of the oven'], gouda: [7, 'Eight months old and starting to have opinions.', 'The Gouda is ready'], oysters: [0, 'Back on Friday, if the boat is.', 'A word about the oysters'], tulip: [140, 'Ten make a bunch. Eleven make a fuss.', 'Tulips, from next door'] };
    let s = 1, k = 'gouda', planned = false, touched = false;
    el.innerHTML = `<div class="lt" role="group" aria-label="Letter to customers"><article class="lt-mail"><p class="lt-logo">Halfpeel</p><h4 class="lt-sub"></h4><p>Dear Pim,</p><p class="lt-body"></p><div class="lt-item"></div><p>See you at the counter,<br>Clara</p></article>
      <form class="tw-win lt-form"><label>To<select class="tw-in" name="to">${seg.map(([n], i) => `<option value="${i}" ${i === s ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label>Subject<input class="tw-in" name="sub" value="${items[k][2]}" maxlength="40" autocomplete="off"></label>
      <label>Product<select class="tw-in" name="item">${Object.keys(items).map(i => `<option value="${i}" ${i === k ? 'selected' : ''}>${first(i)}</option>`).join('')}</select></label><p class="lt-n"><span class="tw-big"></span> <span class="tw-2">letters</span></p><button type="submit" class="tw-btn tw-btn--main tw-btn--wide"></button><p class="tw-2 tw-s" role="status"></p></form></div>`;
    const f = $(el, 'form');
    const draw = () => {
      const [left, text] = items[k], many = seg[s][1].toLocaleString('en-US');
      $(f, '.tw-big').textContent = many; $(el, '.lt-sub').textContent = f.sub.value || 'No subject yet'; $(el, '.lt-body').textContent = text;
      $(el, '.lt-item').innerHTML = `${pic(k)}<div><p class="tw-b">${goods[k][0]}</p><p>${money(goods[k][1])}</p><p class="tw-s">${left ? st(left < 10 ? 'warn' : 'ok', `${left} left`) : st('bad', 'Sold out today')}</p></div>`;
      $(f, 'button').textContent = planned ? 'Stop it' : 'Send Friday at 09:00'; $(f, '[role=status]').innerHTML = planned ? st('pink', `${many} people, 18 Dec at 09:00`) : 'You can stop it until then.';
    };
    const swap = i => { k = f.item.value = i; f.sub.value = items[i][2]; draw(); flash($(el, '.lt-item')); };
    f.onfocusin = () => { touched = true; };
    f.oninput = e => { touched = true; s = +f.to.value; if (e.target === f.item) swap(f.item.value); else draw(); };
    f.onsubmit = e => { e.preventDefault(); touched = true; planned = !planned; draw(); };
    draw();
    return async () => { for (const i of ['tulip', 'bread']) { await wait(1300); if (touched) return; swap(i); } };
  };

  T.screens.text = el => {
    const who = ['Rachel Ros', 'Pim de Wit', 'Cafe Roemer', 'Anna Visser', 'Jan Kok', 'Maria Bol', 'Sam Smit', 'Lotte Bos', 'Tom Vos', 'Eva Mol', 'Kees Dam', 'Noor Pol', 'Bas Kuip', 'Ida Veer'];
    let sent = false, touched = false;
    el.innerHTML = `<div class="tx" role="group" aria-label="Waiting list"><div class="tw-win tx-win"><div class="tw-top">${pic('bread')}<div><p class="tw-h">Seeded loaf</p><p class="tw-2 tw-s">14 people asked</p></div></div><ol class="tx-list"></ol><div class="tw-pad tw-ln"><p class="tx-say" role="status"></p><button type="button" class="tw-btn tw-btn--main tw-btn--wide"></button></div></div>
      <div class="tw-ph tx-ph"><div class="tw-ph-in" style="background-image:url(img/goods/bread.webp)"><div class="tw-ph-bar">10:42</div><p class="tx-day">Wednesday 16 December</p><p class="tx-time">10:42</p><div class="tx-msg"></div></div></div></div>`;
    const b = $(el, 'button');
    const draw = () => {
      $(el, '.tx-list').innerHTML = who.map((w, i) => `<li class="tw-row"><span class="tw-2 tx-i">${i + 1}</span><span class="tw-one">${w}</span><span class="tw-end tw-s">${i < 6 ? st(sent ? 'ok' : 'pink', sent ? 'Told' : 'Gets one') : '<span class="tw-2">Waits</span>'}</span></li>`).join('');
      $(el, '.tx-say').innerHTML = sent ? 'Held for them until 18:00.' : 'Six loaves are back on the shelf.'; b.textContent = sent ? 'Start again' : 'Text the first six';
      $(el, '.tx-msg').innerHTML = sent ? '<div class="tx-sms tw-in-up"><p class="tw-row tw-s"><b>Halfpeel</b><span class="tw-end">now</span></p><p>The seeded loaf is back. We have kept one for you until six.</p></div>' : '';
    };
    b.onclick = () => { touched = true; sent = !sent; draw(); };
    draw();
    return async () => { await wait(1400); if (!touched) { sent = true; draw(); } };
  };

  T.screens.label = el => {
    const car = [['Swan Post', 'Tomorrow by 13:00', 6.8, 'S', 'SW 4417 0825 31'], ['Kestrel', 'Tomorrow by 10:30', 11.2, 'K', 'KE 9022 1677 43'], ['Northmail', 'Friday', 4.95, 'N', 'NM 1048 2600 17']];
    let c = 0, printed = false, booked = false, touched = false;
    el.innerHTML = `<div class="lb" role="group" aria-label="Parcel label"><div class="tw-win lb-win"><div class="tw-top"><span class="tw-h">Order 10482</span><span class="tw-2">Pim de Wit</span><span class="tw-end tw-2">$66.00</span></div>
        <ul class="lb-what"><li class="tw-row">${pic('jug')}<span>Stoneware jug</span><span class="tw-end tw-2">1.9 kg</span></li><li class="tw-row">${pic('dish')}<span>Blue dish</span><span class="tw-end tw-2">0.8 kg</span></li><li class="tw-row tw-2"><span>Box M, 40 × 30 × 25 cm, with straw</span><span class="tw-end">3.1 kg</span></li></ul>
        <fieldset><legend class="tw-2 tw-s">Who takes it</legend>${car.map(([n, d, p], i) => `<label class="lb-car"><input type="radio" name="lb-c" value="${i}" ${i === c ? 'checked' : ''}><span><b>${n}</b><br><span class="tw-2 tw-s">${d}</span></span><span class="tw-end">${money(p)}</span></label>`).join('')}</fieldset>
        <div class="lb-foot"><button type="button" class="tw-btn tw-btn--main" data-a="print"></button><button type="button" class="tw-btn" data-a="book"></button><span class="tw-s lb-say" role="status"></span></div></div>
      <div class="lb-dev"><div class="lb-paper"></div><div class="lb-mach"></div></div></div>`;
    const radios = $$(el, '[name="lb-c"]'), pick = i => { c = i; radios[i].checked = true; draw(); };
    const draw = () => {
      const [n, d, , L, no] = car[c], p = $(el, '[data-a="print"]'), b = $(el, '[data-a="book"]');
      $(el, '.lb-paper').innerHTML = `<div class="lb-a"><span class="lb-L">${L}</span><div><p class="lb-cn">${n}</p><p>${d}</p></div></div><div class="lb-to"><p>To</p><p class="lb-big">Pim de Wit<br>41 Long Canal<br>Oldgate</p></div><div class="lb-from"><p>From: Halfpeel<br>3 Pear Lane, Tillwick End</p><p>1 of 1<br>3.1 kg</p></div>${T.bars(no.replace(/ /g, ''), 'lb-bar')}<p class="lb-no">${no}</p><p class="lb-note">Stoneware. Put it down like you mean it.</p>`;
      $(el, '.lb-dev').classList.toggle('is-out', printed); radios.forEach(r => { r.disabled = printed; });
      p.textContent = printed ? 'Throw it away' : 'Print label'; b.textContent = booked ? 'Cancel 16:30' : 'Book collection'; b.disabled = !printed;
      $(el, '.lb-say').innerHTML = booked ? st('ok', `${n}, 16:30`) : printed ? st('pink', 'Not booked yet') : '';
    };
    el.onchange = e => { touched = true; pick(+e.target.value); };
    el.onclick = e => { const a = e.target.closest('[data-a]'); if (!a) return; touched = true; if (a.dataset.a === 'print') { printed = !printed; booked = false; } else booked = !booked; draw(); };
    draw();
    return async () => { for (const i of [1, 0]) { await wait(900); if (touched) return; pick(i); } await wait(800); if (!touched) { printed = true; draw(); } };
  };

  T.screens.pack = el => {
    const shelves = [['Cold room', [['edam', 1, 10486], ['gouda', 1, 10484]]], ['Bread', [['bread', 1, 10486]]], ['Fruit', [['lemon', 3, 10486], ['apples', 8, 10487], ['grapes', 4, 10484]]], ['Home', [['roemer', 6, 10484], ['walnuts', 2, 10487]]]], all = shelves.flatMap(s => s[1]);
    let done = new Set(), wrong = false, wronged = false, touched = false;
    el.innerHTML = '<div class="tw-win pc" role="group" aria-label="Packing list"><div class="tw-top"><span class="tw-h">Three orders, one walk</span><span class="tw-end" role="status"></span></div><div class="pc-list"></div><div class="pc-foot"></div></div>';
    const next = () => all.findIndex((_, i) => !done.has(i));
    const draw = () => {
      const at = next(), t = all[at]; let i = -1;
      $(el, '[role=status]').innerHTML = t ? `<span class="tw-2">${done.size} of ${all.length} packed</span>` : st('ok', 'All packed');
      $(el, '.pc-list').innerHTML = shelves.map(([s, l]) => `<section><h4 class="tw-2 tw-s">${s}</h4>${l.map(([k, n, o]) => { i++; return `<button type="button" class="pc-row ${i === at ? 'is-next' : ''}" data-i="${i}" aria-pressed="${done.has(i)}"><span class="pc-box">${done.has(i) ? icon('check') : ''}</span>${pic(k)}<span class="tw-one">${first(k)}</span><span class="tw-2">${n}</span><span class="tw-2 tw-s">${o}</span></button>`; }).join('')}</section>`).join('');
      $(el, '.pc-foot').innerHTML = !t ? '<p>Everything is in its box.</p><button type="button" class="tw-btn" data-a="again">Unpack it all</button>'
        : wrong ? `<p class="tw-in-up">${st('bad', '<b>This is Old Edam.</b>')}<br><span class="tw-2">Order ${t[2]} says Gouda. Put it back.</span></p><button type="button" class="tw-btn tw-btn--main" data-a="scan">Scan again</button>`
        : `<p>Next: <b>${t[1] > 1 ? t[1] + ' × ' : ''}${first(t[0])}</b><br><span class="tw-2">for order ${t[2]}</span></p><button type="button" class="tw-btn tw-btn--main" data-a="scan">Scan</button>`;
    };
    const scan = () => { const at = next(); if (at === 1 && !wronged) { wrong = wronged = true; draw(); return; } wrong = false; done.add(at); draw(); flash($(el, `[data-i="${at}"]`)); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; touched = true;
      if (b.dataset.i) { const i = +b.dataset.i; wrong = false; if (!done.delete(i)) done.add(i); draw(); $(el, `[data-i="${i}"]`).focus({ preventScroll: true }); return; }
      if (b.dataset.a === 'again') { done = new Set(); wronged = false; draw(); } else scan();
      $(el, '.pc-foot button').focus({ preventScroll: true });
    };
    draw();
    return async () => { for (const t of [1000, 1100]) { await wait(t); if (touched) return; scan(); } };
  };

  T.screens.return = el => {
    let ok = true, to = 'card', done = false, touched = false;
    el.innerHTML = `<div class="rt" role="group" aria-label="Return"><figure class="rt-pic">${pic('dish')}</figure><div class="tw-win rt-win"></div></div>`;
    const two = (name, legend, now, opts) => `<fieldset class="rt-f"><legend class="tw-2 tw-s">${legend}</legend><div class="rt-two">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${now === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
    const draw = () => {
      const next = [[ok ? 'Shelf' : 'Breakages', ok ? '4 becomes 5' : '2 becomes 3'], ['Refund', '$28.00'], to === 'card' ? ['On the statement', 'by Mon 21 Dec'] : ['Ready to spend', 'now']];
      $(el, '.rt-win').innerHTML = done ? `<div class="rt-done tw-in-up"><p class="tw-h">Return finished</p><p class="tw-2">$28.00 went back to ${to === 'card' ? 'the card ending 4242' : 'Eva Mol as shop credit'}. The dish is ${ok ? 'on the shelf again' : 'with the breakages'}.</p><button type="button" class="tw-btn" data-a="undo">Undo</button></div>`
        : `<div class="tw-pad"><p class="tw-h">Blue dish</p><p class="tw-2 tw-s">Eva Mol, order 10431, bought 4 Dec</p></div>${two('rt-ok', 'What state is it in', ok ? 'fine' : 'bad', [['fine', 'Fine'], ['bad', 'Damaged']])}${two('rt-to', 'Money back to', to, [['card', 'Card 4242'], ['credit', 'Shop credit']])}
        <ul class="rt-next">${next.map(([a, b]) => `<li class="tw-row"><span class="tw-2">${a}</span><span class="tw-end tw-b">${b}</span></li>`).join('')}</ul><div class="tw-pad"><button type="button" class="tw-btn tw-btn--main tw-btn--wide" data-a="do">Finish return</button></div>`;
    };
    el.onchange = e => { touched = true; const { name, value } = e.target; if (name === 'rt-ok') ok = value === 'fine'; else to = value; draw(); $(el, `[name="${name}"]:checked`).focus({ preventScroll: true }); flash($$(el, '.rt-next li')[name === 'rt-ok' ? 0 : 2]); };
    el.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { touched = true; done = b.dataset.a === 'do'; draw(); $(el, '[data-a]').focus({ preventScroll: true }); } };
    draw();
    return async () => { for (const v of [false, true]) { await wait(1300); if (touched) return; ok = v; draw(); flash($(el, '.rt-next li')); } };
  };

  // One small invented town, 400 x 320, one unit is 10 metres.
  const blocks = [[36, 52, 44, 24], [104, 46, 34, 30], [200, 54, 38, 26], [262, 92, 56, 22], [40, 106, 40, 28], [100, 196, 34, 38], [40, 198, 42, 40], [198, 150, 42, 34], [262, 136, 52, 24], [202, 232, 30, 48], [262, 278, 72, 14], [106, 262, 38, 26], [342, 120, 40, 28], [36, 262, 46, 24], [104, 10, 60, 22], [200, 8, 40, 30], [262, 4, 56, 28], [348, 8, 40, 24]];
  const town = `<rect width="400" height="320" fill="#E6E2D3"/><path d="M-10 92C70 70 120 128 196 112S330 40 412 66M150 330C160 262 128 214 152 168S188 128 196 112" fill="none" stroke="#B4C9C8" stroke-width="20"/><path d="M262 196c34-14 84-10 96 16s-18 58-56 56-66-58-40-72z" fill="#C9D2B4"/>
    <g fill="none" stroke="#FBFAF4" stroke-linecap="round"><path stroke-width="9" d="M-10 186C90 176 200 196 410 158M88-10C96 90 70 200 92 330M250-10C240 90 262 200 236 330"/><path stroke-width="5" d="M-10 40C80 30 160 60 410 18M-10 250C90 244 200 262 410 240M-10 292 410 300M30-10 24 330M330-10C320 90 372 200 350 330M180-10 188 330M88 134 250 140 410 104M24 140 90 146M188 220 250 226"/></g>
    <g fill="#D5CFBC">${blocks.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</g>`;
  const SHOP = [92, 182], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * 10;
  const len = r => { let p = SHOP, d = 0; for (const s of r) { d += dist(p, s.at); p = s.at; } return d + dist(p, SHOP); };
  // Nearest neighbour, then 2-opt. shortcut: straight lines and local search, use a real router for real streets.
  const shortest = r => {
    const left = [...r]; let out = [], p = SHOP;
    while (left.length) { left.sort((a, b) => dist(p, a.at) - dist(p, b.at)); out.push(left.shift()); p = out.at(-1).at; }
    for (let again = true; again;) { again = false; for (let i = 0; i < out.length - 1; i++) for (let j = i + 1; j < out.length; j++) { const t = [...out.slice(0, i), ...out.slice(i, j + 1).reverse(), ...out.slice(j + 1)]; if (len(t) < len(out) - .01) { out = t; again = true; } } }
    return out;
  };

  T.screens.round = el => {
    const A = [['Cafe Roemer', '6 Quay Street', [200, 44]], ['Anna Visser', '12 Pear Lane', [28, 246]], ['The Pie House', '88 Mill Road', [214, 138]], ['Jan Kok', '3 Goose Yard', [186, 226]], ['Maria Bol', '27 Long Canal', [58, 40]], ['Tom Vos', '9 Orchard Way', [150, 296]]].map(([n, a, at]) => ({ n, a, at })), best = len(shortest(A));
    let r = [...A], touched = false, drag = null;
    el.innerHTML = `<div class="rd" role="group" aria-label="Delivery round"><svg class="rd-map" viewBox="0 0 400 320" preserveAspectRatio="xMinYMid slice" aria-hidden="true">${town}<path class="rd-line" pathLength="1" fill="none"/><g class="rd-pins"></g><g transform="translate(${SHOP})"><rect x="-9" y="-9" width="18" height="18" fill="#1F1F19"/><path d="M-4 5v-6h8v6zM-5-1l1-4h8l1 4" fill="none" stroke="#fff" stroke-width="1.5"/></g></svg>
      <div class="tw-win rd-win"><div class="rd-top"><p class="tw-h"></p><p class="tw-2 tw-s" role="status"></p></div><ol></ol><div class="tw-pad"><button type="button" class="tw-btn tw-btn--main tw-btn--wide"></button></div></div></div>`;
    const ol = $(el, 'ol'), go = $(el, '.tw-pad button'), line = $(el, '.rd-line'), isBest = () => len(r) - best < 1;
    const trace = () => { if (!T.reduced) line.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' }); };
    const draw = () => {
      const d = len(r), km = n => (n / 1000).toFixed(1) + ' km';
      $(el, '.tw-h').textContent = `${km(d)}, about ${Math.round(d / 1000 / 14 * 60 + r.length * 3)} min`; $(el, '[role=status]').textContent = isBest() ? 'The shortest way round' : `${km(d - best)} longer than it has to be`;
      ol.innerHTML = r.map((s, i) => `<li data-i="${i}"><span class="rd-no">${i + 1}</span><span class="tw-one rd-nm">${s.n}<br><span class="tw-2 tw-s">${s.a}</span></span><button type="button" data-m="-1" aria-label="Move ${s.n} up" ${i ? '' : 'disabled'}>${icon('up')}</button><button type="button" data-m="1" aria-label="Move ${s.n} down" ${i < r.length - 1 ? '' : 'disabled'}>${icon('down')}</button></li>`).join('');
      go.textContent = isBest() ? 'Back to how it was' : 'Shortest way'; line.setAttribute('d', 'M' + [SHOP, ...r.map(s => s.at), SHOP].map(p => p.join(' ')).join('L'));
      $(el, '.rd-pins').innerHTML = r.map((s, i) => `<g transform="translate(${s.at})"><circle r="11" fill="#D3246C"/><text y="4" text-anchor="middle">${i + 1}</text></g>`).join('');
    };
    go.onclick = () => { touched = true; r = isBest() ? [...A] : shortest(r); draw(); trace(); };
    ol.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; touched = true; const i = +b.closest('li').dataset.i, j = i + +b.dataset.m; [r[i], r[j]] = [r[j], r[i]]; draw(); const same = $(ol, `[data-i="${j}"] [data-m="${b.dataset.m}"]`); (same.disabled ? $(ol, `[data-i="${j}"] button:not([disabled])`) : same).focus({ preventScroll: true }); };
    // Mouse: pick a row up by its name. Touch uses the arrows, so a swipe still scrolls the page.
    ol.onpointerdown = e => { const n = e.target.closest('.rd-nm, .rd-no'); if (!n || e.pointerType === 'touch') return; touched = true; drag = +n.closest('li').dataset.i; ol.setPointerCapture(e.pointerId); e.preventDefault(); };
    ol.onpointermove = e => { if (drag === null) return; const b = ol.getBoundingClientRect(), j = Math.max(0, Math.min(r.length - 1, Math.floor((e.clientY - b.top) / b.height * r.length))); if (j !== drag) { r.splice(j, 0, r.splice(drag, 1)[0]); drag = j; draw(); } $(ol, `[data-i="${drag}"]`).classList.add('is-up'); };
    ol.onpointerup = ol.onpointercancel = () => { if (drag !== null) { drag = null; draw(); } };
    draw();
    return async () => { trace(); await wait(1900); if (!touched) { r = shortest(r); draw(); trace(); } };
  };

  T.screens.track = el => {
    const pts = [[250, 60], [246, 138], [188, 146], [186, 186], [92, 182], [84, 246], [30, 248]];
    let t = .18, near = false, started = false, on = false, last;
    el.innerHTML = `<div class="tk" role="group" aria-label="What the customer sees"><svg class="tk-bg" viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${town}</svg><div class="tw-ph"><div class="tw-ph-in"><div class="tw-ph-bar">15:20</div><svg class="tk-map" viewBox="0 30 290 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${town}<path class="tk-way" d="M${pts.map(p => p.join(' ')).join('L')}"/><g transform="translate(30 248)"><circle r="13" fill="#1F1F19"/><path d="M-5 5v-7l5-4 5 4v7z" fill="#fff"/></g><g class="tk-bike"><circle r="16" fill="#D3246C"/><path d="M-9.500 3a3.800 3.800 0 1 0 7.600 0a3.800 3.800 0 1 0-7.600 0M1.900 3a3.800 3.800 0 1 0 7.600 0a3.800 3.800 0 1 0-7.600 0M-5.700 3-2.500-3h5.500l2.700 6M-2.500-3 .5 3h-6.200M.5 3l2.500-6-.6-2.500h2.200M-4-4.700h2.800" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"/></g></svg>
      <div class="tk-txt"><p class="tw-h"></p><p class="tw-2" role="status"></p><button type="button" class="tw-btn tw-btn--wide"></button></div></div></div></div>`;
    const way = $(el, '.tk-way'), b = $(el, 'button'), say = $(el, '[role=status]'), set = (n, s) => { if (n.textContent !== s) n.textContent = s; };
    const draw = () => {
      const L = way.getTotalLength(), p = way.getPointAtLength(L * t), m = Math.max(1, Math.ceil((1 - t) * 14));
      $(el, '.tk-bike').setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); way.style.strokeDasharray = `0 ${L * t} 9999`;
      set($(el, '.tw-h'), `Frans is ${t >= 1 ? 'at the door' : t > .72 ? 'round the corner' : t > .45 ? 'one stop away' : 'two stops away'}`);
      set(say, t >= 1 ? (near ? 'Left next door, at number 14.' : 'One Edam, one loaf, three lemons.') : near ? `Going to number 14, in ${m} min.` : `12 Pear Lane, in ${m} min.`);
      set(b, t >= 1 ? 'Watch it again' : near ? 'I am home after all' : 'Leave it with a neighbour');
    };
    const tick = now => { if (!on || !started || t >= 1) return; if (last) t = Math.min(1, t + Math.min(100, now - last) / 26000); last = now; draw(); requestAnimationFrame(tick); };
    const run = () => { last = undefined; if (!T.reduced) requestAnimationFrame(tick); };
    new IntersectionObserver(es => { const was = on; on = es.at(-1).isIntersecting; if (on && !was) run(); }).observe(el);
    b.onclick = () => { if (t >= 1) { t = T.reduced ? .6 : .05; near = false; run(); } else near = !near; draw(); };
    draw();
    return () => { started = true; if (T.reduced) { t = .6; draw(); } else run(); };
  };
})();
