'use strict';
// Counter and Shelf. These two set the standard for the other screens.
(() => {
  const T = window.TW, { goods, money, pic, icon, step, st, wait, flash } = T;
  const $ = (el, s) => el.querySelector(s), $$ = (el, s) => [...el.querySelectorAll(s)];
  // Code 128 B, so the bars really say what is printed under them
  const W = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232'.match(/.{6}/g);
  T.bars = (t, cls = 'ct-code') => { const v = [104, ...[...t].map(c => c.charCodeAt(0) - 32)]; v.push(v.reduce((s, x, i) => s + x * (i || 1)) % 103); const w = v.map(x => W[x]).join('') + '2331112'; let x = 0, out = ''; [...w].forEach((d, i) => { if (i % 2 === 0) out += `M${x} 0h${d}v20h-${d}z`; x += +d; }); return `<svg class="${cls}" viewBox="0 0 ${x} 20" preserveAspectRatio="none" role="img" aria-label="Barcode ${t}"><path d="${out}"/></svg>`; };

  T.screens['quick-sale'] = el => {
    const shelves = { 'Cheese': ['edam', 'gouda', 'milk'], 'Fruit': ['grapes', 'apples', 'pear', 'lemon', 'walnuts'], 'Bread': ['loaf', 'bread', 'pretzel'], 'Home': ['jug', 'roemer', 'dish', 'tulip'] };
    const common = ['gouda', 'loaf', 'grapes', 'lemon', 'pretzel', 'apples', 'milk', 'bread', 'walnuts'];
    const TAX = .06, basket = new Map();
    let sale = 2216, touched = false;
    el.innerHTML = `
      <div class="tw-win qs" role="group" aria-label="Till: quick sale">
        <div class="qs-l">
          <div class="tw-tabs qs-tabs">${['Often', ...Object.keys(shelves)].map((s, i) => `<button type="button" aria-pressed="${!i}">${s}</button>`).join('')}</div>
          <div class="qs-grid"></div>
        </div>
        <div class="qs-r">
          <div class="tw-row qs-head"><span class="tw-h">Sale <span class="qs-no">${sale}</span></span><span class="tw-end tw-2">Clara</span></div>
          <ul class="qs-list" aria-live="polite"></ul>
          <div class="qs-sum">
            <div class="tw-row tw-2"><span>Subtotal</span><span class="tw-end qs-sub"></span></div>
            <div class="tw-row tw-2"><span>Tax 6%</span><span class="tw-end qs-tax"></span></div>
            <button type="button" class="tw-btn tw-btn--main tw-btn--wide qs-pay"></button>
          </div>
        </div>
      </div>`;
    const grid = $(el, '.qs-grid'), list = $(el, '.qs-list'), pay = $(el, '.qs-pay');
    const tiles = keys => { grid.innerHTML = keys.map(k => `<button type="button" class="qs-tile" data-k="${k}">${pic(k)}<span>${goods[k][2]}</span><span class="tw-2">${money(goods[k][1])}</span></button>`).join(''); };
    const total = () => [...basket].reduce((s, [k, n]) => s + goods[k][1] * n, 0);
    const sums = () => {
      const t = total(), tax = Math.round(t * TAX * 100) / 100;
      $(el, '.qs-sub').textContent = money(t); $(el, '.qs-tax').textContent = money(tax);
      pay.textContent = t ? `Charge ${money(t + tax)}` : 'Charge'; pay.disabled = !t;
    };
    const line = k => $(list, `[data-k="${k}"]`);
    const add = (k, d) => {
      if (list.firstElementChild && !list.firstElementChild.dataset.k) list.innerHTML = '';
      const n = (basket.get(k) || 0) + d;
      if (n <= 0) { basket.delete(k); line(k)?.remove(); if (!basket.size) empty(); return sums(); }
      basket.set(k, n);
      if (!line(k)) { list.insertAdjacentHTML('beforeend', `<li class="tw-row tw-in-up" data-k="${k}"><span class="qs-n tw-one">${goods[k][2] || goods[k][0]}</span>${step('How many: ' + goods[k][0], n)}<span class="qs-amt tw-r"></span></li>`); list.scrollTop = 1e4; }
      $(line(k), 'output').textContent = n; $(line(k), '.qs-amt').textContent = money(goods[k][1] * n); flash(line(k)); sums();
    };
    const empty = t => { list.innerHTML = `<li class="qs-none tw-2">${t || 'Tap a product to start.'}</li>`; };
    grid.onclick = e => { const b = e.target.closest('[data-k]'); if (b) { touched = true; add(b.dataset.k, 1); } };
    list.onclick = e => { const b = e.target.closest('[data-d]'); if (b) { touched = true; add(b.closest('[data-k]').dataset.k, +b.dataset.d); } };
    $(el, '.qs-tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$(el, '.qs-tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); tiles(shelves[b.textContent] || common); };
    pay.onclick = () => {
      touched = true; const paid = pay.textContent.replace('Charge ', ''); basket.clear(); sums();
      $(el, '.qs-no').textContent = ++sale; empty(`${st('ok', `${paid} paid by card.`)}<br>Receipt sent. Ready for the next one.`);
    };
    tiles(common); empty(); sums();
    return async () => { for (const k of ['gouda', 'loaf', 'loaf', 'grapes']) { await wait(650); if (touched) return; const t = $(grid, `[data-k="${k}"]`); t?.classList.add('is-tap'); add(k, 1); setTimeout(() => t?.classList.remove('is-tap'), 220); } };
  };

  T.screens.stock = el => {
    // key, code, shelf, cellar, sold per day over eight weeks (one bar a week)
    const rows = [
      ['edam', 'CH-004', 6, 14, [4, 5, 5, 6, 5, 7, 8, 9]], ['gouda', 'CH-011', 3, 0, [9, 11, 10, 12, 13, 12, 15, 16]], ['loaf', 'BR-001', 42, 0, [60, 64, 58, 66, 70, 68, 72, 75]],
      ['oysters', 'FI-002', 0, 0, [6, 8, 7, 9, 4, 6, 8, 0]], ['lemon', 'FR-019', 31, 60, [14, 12, 15, 13, 12, 14, 16, 15]], ['jug', 'HO-007', 4, 2, [1, 0, 1, 2, 1, 1, 0, 1]], ['tulip', 'FL-003', 18, 0, [10, 14, 9, 16, 20, 18, 22, 26]], ['walnuts', 'FR-022', 12, 24, [5, 4, 6, 6, 5, 7, 6, 8]],
    ].map(([k, code, shelf, cellar, weeks]) => ({ k, code, shelf, cellar, weeks, name: goods[k][0] }));
    const today = new Date(2026, 11, 16), left = r => r.shelf + r.cellar, perDay = r => (r.weeks.reduce((a, b) => a + b) / 8 / 6) || .01;
    const state = r => !left(r) ? 'bad' : left(r) / perDay(r) < 4 ? 'warn' : 'ok';
    const runsOut = r => { if (!left(r)) return 'Out now'; const d = Math.floor(left(r) / perDay(r)); if (d > 45) return 'After January'; const t = new Date(today); t.setDate(t.getDate() + d); return d < 1 ? 'Today' : t.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
    const bars = w => { const m = Math.max(...w); return `<svg class="sk-bars" viewBox="0 0 46 18" aria-hidden="true">${w.map((v, i) => `<rect x="${i * 6}" y="${18 - Math.max(1, v / m * 18)}" width="4" height="${Math.max(1, v / m * 18)}"/>`).join('')}</svg>`; };
    let filter = 'All', word = '', open = null, why = 'Count', d = 0, touched = false;
    el.innerHTML = `
      <div class="tw-win sk" role="group" aria-label="Stock list">
        <div class="tw-top"><span class="tw-h">Stock</span><div class="tw-tabs sk-tabs"></div>
          <label class="sk-find tw-end">${icon('search')}<span class="tw-vh">Find a product</span><input class="tw-in" type="search" placeholder="Find a product"></label></div>
        <div class="sk-head tw-s tw-2"><span>Product</span><span class="tw-r">Shelf</span><span class="tw-r sk-c">Cellar</span><span class="sk-w">Eight weeks</span><span>Runs out</span></div>
        <div class="sk-body"></div>
        <div class="tw-top sk-foot tw-ln tw-2 tw-s" role="status">Last sale 10:41. Numbers move by themselves.</div>
      </div>`;
    const body = $(el, '.sk-body'), foot = $(el, '.sk-foot'), shown = () => rows.filter(r => (filter === 'All' || (filter === 'Low' ? state(r) === 'warn' : !left(r))) && r.name.toLowerCase().includes(word));
    const tabs = () => { $(el, '.sk-tabs').innerHTML = [['All', rows.length], ['Low', rows.filter(r => state(r) === 'warn').length], ['Out', rows.filter(r => !left(r)).length]].map(([t, n]) => `<button type="button" data-t="${t}" aria-pressed="${t === filter}">${t} <span class="tw-2">${n}</span></button>`).join(''); };
    const draw = () => {
      tabs();
      body.innerHTML = shown().map(r => `
        <button type="button" class="sk-row" data-k="${r.k}" aria-expanded="${open === r.k}">
          <span class="tw-row">${pic(r.k)}<span class="tw-one">${r.name}<br><span class="tw-2 tw-s">${r.code}</span></span></span>
          <span class="tw-r sk-n">${r.shelf}</span><span class="tw-r sk-c">${r.cellar}</span><span class="sk-w">${bars(r.weeks)}</span><span>${st(state(r), runsOut(r))}</span>
        </button>${open === r.k ? `
        <div class="sk-edit"><fieldset class="tw-row"><legend class="tw-vh">Reason</legend>${['Count', 'Delivery', 'Breakage'].map(x => `<label class="sk-why"><input type="radio" name="sk-why" ${x === why ? 'checked' : ''}>${x}</label>`).join('')}</fieldset>${step('Change shelf stock', d > 0 ? '+' + d : d)}<button type="button" class="tw-btn tw-btn--main sk-save" ${d ? '' : 'disabled'}>Save ${r.shelf + d} on the shelf</button></div>` : ''}`).join('') || `<p class="sk-none tw-2">${word ? `Nothing called "${word.replace(/[<&]/g, '')}".` : 'Nothing here today.'}</p>`;
    };
    const focusRow = k => $(body, `[data-k="${k}"]`)?.focus({ preventScroll: true });
    el.oninput = e => { touched = true; if (e.target.type === 'search') { word = e.target.value.trim().toLowerCase(); open = null; draw(); } else if (e.target.name === 'sk-why') why = e.target.parentNode.textContent; };
    el.onclick = e => {
      const t = e.target.closest('[data-t]'), row = e.target.closest('.sk-row'), ds = e.target.closest('[data-d]'), r = rows.find(x => x.k === open);
      if (t || row || ds) touched = true;
      if (t) { filter = t.dataset.t; open = null; draw(); $(el, `[data-t="${filter}"]`).focus({ preventScroll: true }); }
      else if (row) { open = open === row.dataset.k ? null : row.dataset.k; d = 0; why = 'Count'; draw(); focusRow(row.dataset.k); }
      else if (ds) { d = Math.max(-r.shelf, d + +ds.dataset.d); draw(); $(body, `[data-d="${ds.dataset.d}"]`).focus({ preventScroll: true }); }
      else if (e.target.closest('.sk-save')) { r.shelf += d; foot.textContent = `${r.name}: ${d > 0 ? '+' : ''}${d} by Clara, ${why.toLowerCase()}, just now.`; open = null; draw(); focusRow(r.k); flash($(body, `[data-k="${r.k}"]`)); }
    };
    draw();
    return async () => { for (const k of ['gouda', 'loaf']) { await wait(1200); if (touched) return; const r = rows.find(x => x.k === k); r.shelf--; foot.textContent = `Sold at the counter: ${r.name}. ${r.shelf} left on the shelf.`; draw(); flash($(body, `[data-k="${k}"]`)); } };
  };

  T.screens.weigh = el => {
    // g, kg price; units convert what is shown, the sale is always in grams
    const units = { g: [1, 0], oz: [28.3495, 1], slice: [32, 0] }, perKg = 24.6, DISH = 14;
    let grams = 386, tare = true, unit = 'g', added = 0, touched = false;
    el.innerHTML = `
      <div class="tw-win tw-win--dark we" role="group" aria-label="Scale">
        <div class="tw-top"><span class="tw-h">Scale</span><span class="tw-end tw-s we-steady" role="status">${st('ok', 'Steady')}</span></div>
        <div class="we-item tw-row">${pic('gouda')}<span>Farm Gouda<br><span class="tw-2 tw-s">${money(perKg)} a kilo</span></span></div>
        <div class="we-read"><output class="we-num"></output><span class="we-unit tw-2"></span></div>
        <div class="tw-tabs we-tabs">${Object.keys(units).map(u => `<button type="button" data-u="${u}" aria-pressed="${u === unit}">${u}</button>`).join('')}</div>
        <label class="we-cut"><span class="tw-2 tw-s">Cut it smaller or bigger</span><input type="range" min="60" max="900" step="2" value="386" aria-label="Weight in grams"></label>
        <div class="we-foot"><div class="tw-row"><span class="tw-2">Price</span><span class="tw-end tw-big we-price"></span></div>
          <button type="button" class="tw-btn tw-btn--main tw-btn--wide we-add">Add to sale</button>
          <button type="button" class="tw-btn tw-btn--wide we-tare" aria-pressed="true">Dish taken off, 14 g</button></div>
      </div>`;
    const num = $(el, '.we-num'), range = $(el, 'input'), price = () => Math.round(grams / 1000 * perKg * 100) / 100;
    const draw = (g = grams) => {
      const [k, dp] = units[unit]; num.textContent = (g / k).toFixed(dp); $(el, '.we-unit').textContent = unit === 'slice' ? 'slices' : unit;
      $(el, '.we-price').textContent = money(price()); range.style.setProperty('--at', (grams - 60) / 8.4 + '%');
    };
    range.oninput = () => { touched = true; grams = +range.value + (tare ? 0 : DISH); draw(); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; touched = true;
      if (b.dataset.u) { unit = b.dataset.u; $$(el, '[data-u]').forEach(x => x.setAttribute('aria-pressed', x === b)); }
      else if (b.classList.contains('we-tare')) { tare = !tare; grams += tare ? -DISH : DISH; b.setAttribute('aria-pressed', tare); b.textContent = tare ? 'Dish taken off, 14 g' : 'Take off the dish'; }
      else { b.textContent = `Added, ${money(price())}`; clearTimeout(added); added = setTimeout(() => { b.textContent = 'Add to sale'; }, 1600); }
      draw();
    };
    draw();
    return async () => {
      const says = $(el, '.we-steady'); says.innerHTML = st('warn', 'Weighing');
      for (const g of [0, 212, 431, 372, 391, 384, 386]) { if (touched) break; draw(g); await wait(190); }
      draw(); says.innerHTML = st('ok', 'Steady');
    };
  };

  T.screens.park = el => {
    const baskets = [
      { who: 'Red coat, forgot the eggs', at: '10:38', by: 'Frans', lines: [['bread', 1], ['milk', 2], ['apples', 1]] },
      { who: 'Mrs Brandt', at: '10:12', by: 'Clara', lines: [['edam', 1], ['grapes', 2]] },
      { who: 'Man with the dog', at: '09:55', by: 'Judith', lines: [['pretzel', 4]] },
    ];
    let open = -1, next = 0;
    const sum = b => b.lines.reduce((s, [k, n]) => s + goods[k][1] * n, 0), count = b => b.lines.reduce((s, l) => s + l[1], 0);
    el.innerHTML = `<div class="pk" role="group" aria-label="Parked baskets"></div>`;
    const box = $(el, '.pk');
    const draw = () => {
      box.innerHTML = `<div class="tw-win pk-win"><div class="tw-top"><span class="tw-h">Parked</span><span class="tw-end tw-2">${baskets.length}</span></div>
        <ul>${baskets.map((b, i) => `<li><button type="button" class="pk-row" data-i="${i}" aria-expanded="${open === i}"><span class="tw-b">${b.who}</span><span class="tw-r">${money(sum(b))}</span><span class="tw-2 tw-s">${count(b)} items, ${b.by}</span><span class="tw-2 tw-s tw-r">${b.at}</span></button>
          ${open === i ? `<div class="pk-open">${b.lines.map(([k, n]) => `<div class="tw-row">${pic(k)}<span class="tw-one">${goods[k][0].split(',')[0]}</span><span class="tw-end tw-2">${n}</span></div>`).join('')}<button type="button" class="tw-btn tw-btn--main tw-btn--wide pk-go">Pick it up</button></div>` : ''}</li>`).join('') || '<li class="pk-none tw-2">Nobody is waiting.</li>'}</ul>
        <div class="tw-pad tw-ln"><button type="button" class="tw-btn tw-btn--wide pk-park">Park this basket</button><p class="tw-2 tw-s pk-say" role="status">Kept until closing time, 18:00.</p></div></div>`;
    };
    const spare = [['Someone in a hurry', [['loaf', 3], ['gouda', 1]]], ['Tall hat', [['oysters', 1], ['lemon', 2]]], ['Two children', [['pretzel', 2], ['apples', 1]]]];
    el.onclick = e => {
      const row = e.target.closest('.pk-row');
      if (row) { open = open === +row.dataset.i ? -1 : +row.dataset.i; draw(); $(box, `[data-i="${row.dataset.i}"]`).focus({ preventScroll: true }); }
      else if (e.target.closest('.pk-go')) { const [b] = baskets.splice(open, 1); open = -1; draw(); $(box, '.pk-say').textContent = `${b.who.split(',')[0]} is back at the till.`; $(box, '.pk-park').focus({ preventScroll: true }); }
      else if (e.target.closest('.pk-park')) { const [who, lines] = spare[next++ % 3]; baskets.unshift({ who, lines, at: '10:42', by: 'Clara' }); baskets.splice(4); open = -1; draw(); flash($(box, '.pk-row')); $(box, '.pk-say').textContent = 'Parked. Next customer, please.'; $(box, '.pk-park').focus({ preventScroll: true }); }
    };
    draw();
    return async () => { await wait(700); if (open < 0 && baskets.length === 3) { open = 0; draw(); } };
  };

  T.screens.count = el => {
    // One shelf at a time: product, code, what Tillwick expects, what is really there
    const shelf = [['loaf', 'BR-001', 12, 10], ['gouda', 'CH-011', 3, 3], ['walnuts', 'FR-022', 12, 13], ['jug', 'HO-007', 4, 4]];
    let at = 0, n = 7, touched = false; const diffs = [['Striped tulip, stem', -1], ['Pears, four', 2]];
    const word = d => d < 0 ? `${-d} short` : `${d} extra`;
    el.innerHTML = `<div class="ct" role="group" aria-label="Counting the shelves">
      <div class="tw-win ct-list"><div class="tw-top"><span class="tw-h">Differences</span></div><ul aria-live="polite"></ul><p class="tw-2 tw-s ct-done"></p></div>
      <div class="tw-win tw-win--dark ct-dev"></div></div>`;
    const dev = $(el, '.ct-dev'), list = $(el, '.ct-list ul');
    const drawList = () => { list.innerHTML = diffs.map(([name, d]) => `<li class="tw-row"><span class="tw-one">${name}</span><span class="tw-end">${st(d < 0 ? 'bad' : 'warn', word(d))}</span></li>`).join(''); $(el, '.ct-done').textContent = `${44 + at} of 48 products counted`; };
    const draw = () => {
      if (at === shelf.length) { dev.innerHTML = `<div class="tw-pad ct-end"><p class="tw-big">All counted.</p><p class="tw-2">${diffs.length} differences to look at. The rest match.</p><button type="button" class="tw-btn tw-btn--main tw-btn--wide" data-a="again">Count again</button></div>`; return; }
      const [k, id, want] = shelf[at];
      dev.innerHTML = `<div class="ct-top tw-row">${pic(k)}<span>${goods[k][0].split(',')[0]}<br><span class="tw-2 tw-s">${want} expected</span></span></div>
        <div class="ct-n"><button type="button" class="tw-btn" data-a="-1" aria-label="One less">\u2212</button><output class="tw-big">${n}</output><button type="button" class="tw-btn" data-a="1" aria-label="One more">+</button></div>
        <button type="button" class="ct-scan" data-a="scan">${T.bars(id)}<span class="tw-s">${id}, tap to scan</span></button>
        <button type="button" class="tw-btn tw-btn--main tw-btn--wide" data-a="next">${at === shelf.length - 1 ? 'Finish' : 'Next product'}</button>`;
    };
    const set = v => { n = Math.max(0, v); $(dev, 'output').textContent = n; };
    const next = () => { const [k, , want] = shelf[at]; if (n !== want) { diffs.unshift([goods[k][0], n - want]); } at++; n = at < shelf.length ? Math.max(0, shelf[at][3] - 1) : 0; draw(); drawList(); if (diffs.length > 2) flash(list.firstElementChild); };
    el.onclick = e => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; touched = true;
      if (a === 'next') next(); else if (a === 'again') { at = 0; n = 0; diffs.length = 0; draw(); drawList(); } else set(n + (a === 'scan' ? 1 : +a));
      $(dev, `[data-a="${a}"]`)?.focus({ preventScroll: true });
    };
    draw(); drawList();
    return async () => { for (let i = 0; i < 3; i++) { await wait(600); if (touched) return; set(n + 1); const b = $(dev, '.ct-scan'); b.classList.add('is-on'); setTimeout(() => b.classList.remove('is-on'), 220); } await wait(900); if (!touched) next(); };
  };

  T.screens.reorder = el => {
    // product, left, case size, unit cost, cases
    const lines = [['gouda', 2, 6, 5.1, 2], ['edam', 20, 2, 13.8, 0], ['milk', 5, 12, 1.15, 2], ['bread', 4, 8, 2.65, 0]], MIN = 120, days = ['Thu 17 Dec', 'Fri 18 Dec', 'Mon 21 Dec'];
    let day = 1, sent = 0, no = 388, touched = false;
    const cost = l => Math.round(l[2] * l[3] * l[4] * 100) / 100, total = () => lines.reduce((s, l) => s + cost(l), 0);
    el.innerHTML = `<div class="tw-win ro" role="group" aria-label="Order to Noord Dairy">
      <div class="tw-top"><span class="tw-h">Noord Dairy</span><span class="tw-2">Order PO-0${no}</span><span class="tw-end ro-state"></span></div>
      <div class="ro-head tw-s tw-2"><span>Product</span><span>Left</span><span>Cases</span><span class="tw-r">Cost</span></div><div class="ro-body"></div>
      <div class="ro-foot"><div class="ro-min"><div class="ro-bar"><i></i></div><p class="tw-s tw-2" role="status"></p></div>
        <label class="ro-day"><span class="tw-vh">Delivery day</span><select class="tw-in">${days.map((d, i) => `<option ${i === day ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
        <button type="button" class="tw-btn tw-btn--main ro-send"></button></div></div>`;
    $(el, '.ro-body').innerHTML = lines.map((l, i) => `<div class="ro-row" data-i="${i}"><span class="tw-row">${pic(l[0])}<span class="tw-one">${goods[l[0]][0].split(',')[0]}<br><span class="tw-2 tw-s">case of ${l[2]}<span class="ro-each">, ${money(l[3])} each</span></span></span></span><span>${st(l[1] < 6 ? 'warn' : 'ok', l[1])}</span>${step('Cases of ' + goods[l[0]][0], l[4])}<span class="tw-r ro-cost"></span></div>`).join('');
    const draw = () => {
      const t = total(), gap = Math.round((MIN - t) * 100) / 100;
      lines.forEach((l, i) => { const r = $(el, `[data-i="${i}"]`); $(r, 'output').textContent = l[4]; $(r, '.ro-cost').textContent = money(cost(l)); });
      $(el, '.ro-bar i').style.transform = `scaleX(${Math.min(1, t / MIN)})`; $(el, '.ro-min p').textContent = sent ? `Sent 10:42. Arrives ${days[day]}.` : gap > 0 ? `${money(gap)} to go before they deliver.` : 'Over the minimum. They will deliver.';
      const b = $(el, '.ro-send'); b.textContent = sent ? 'Change it' : `Send ${money(t)}`; b.disabled = !sent && gap > 0;
      $(el, '.ro-state').innerHTML = sent ? st('ok', 'Sent') : st('wait', 'Not sent'); $$(el, '.ro-body button, select').forEach(x => { x.disabled = !!sent; });
    };
    el.onclick = e => { const d = e.target.closest('[data-d]'); if (d) { touched = true; const l = lines[d.closest('[data-i]').dataset.i]; l[4] = Math.max(0, Math.min(9, l[4] + +d.dataset.d)); draw(); } else if (e.target.closest('.ro-send')) { touched = true; sent ^= 1; draw(); } };
    $(el, 'select').onchange = e => { touched = true; day = e.target.selectedIndex; draw(); };
    draw();
    return async () => { await wait(900); if (touched) return; lines[3][4] = 1; draw(); flash($(el, '[data-i="3"]')); await wait(900); if (touched) return; lines[1][4] = 1; draw(); flash($(el, '[data-i="1"]')); };
  };
})();
