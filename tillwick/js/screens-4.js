'use strict';
// Trade, Ledger, Rota
(() => {
  const T = window.TW, { goods, money, pic, icon, st, step, wait, flash } = T;
  const $ = (el, s) => el.querySelector(s), $$ = (el, s) => [...el.querySelectorAll(s)];
  const cents = n => Math.round(n * 100) / 100, first = k => goods[k][0].split(',')[0], plain = n => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  T.screens.pricelist = el => {
    // name, percent off, lines with their own price
    const who = [['Shelf price', 0, {}], ['Cafe Roemer', 18, { roemer: 16.5 }], ['The Pie House', 12, { apples: 2.4 }]], items = ['gouda', 'grapes', 'apples', 'walnuts', 'milk', 'roemer'];
    let w = 0, touched = false;
    el.innerHTML = `<div class="tw-win pl" role="group" aria-label="Price lists"><div class="tw-top"><div class="tw-tabs">${who.map(([n], i) => `<button type="button" data-w="${i}">${n}</button>`).join('')}</div><label class="tw-end tw-row pl-pc"><span class="tw-2">Less</span><input class="tw-in" type="number" min="0" max="60" step="1" inputmode="numeric" aria-label="Percent off"><span>%</span></label></div>
      <table><thead class="tw-2 tw-s"><tr><th>Product</th><th>Shelf</th><th class="pl-who"></th><th>They save</th></tr></thead><tbody></tbody></table><p class="pl-foot tw-2 tw-s" role="status"></p></div>`;
    const inp = $(el, 'input');
    const draw = () => {
      const [n, off, own] = who[w];
      $$(el, '[data-w]').forEach((b, i) => b.setAttribute('aria-pressed', i === w)); $(el, '.pl-pc').classList.toggle('is-off', !w); inp.disabled = !w; if (+inp.value !== off) inp.value = off; $(el, '.pl-who').textContent = w ? n : 'Everyone';
      $(el, 'tbody').innerHTML = items.map(k => { const full = goods[k][1], p = own[k] ?? cents(full * (1 - off / 100)); return `<tr><td><span class="tw-row">${pic(k)}<span class="tw-one">${goods[k][0]}</span></span></td><td class="tw-2">${plain(full)}</td><td class="pl-p">${plain(p)}${own[k] ? '<span class="tw-s pl-own">own price</span>' : ''}</td><td class="tw-2">${p < full ? plain(cents(full - p)) : '0.00'}</td></tr>`; }).join('');
      $(el, '.pl-foot').textContent = w ? `${n} sees these prices when they sign in. One line keeps its own price.` : 'What everybody sees at the counter and online.';
    };
    const glow = () => $$(el, '.pl-p').forEach((c, i) => setTimeout(flash, i * 45, c));
    inp.oninput = () => { touched = true; who[w][1] = Math.max(0, Math.min(60, Math.round(+inp.value) || 0)); draw(); };
    el.onclick = e => { const b = e.target.closest('[data-w]'); if (b) { touched = true; w = +b.dataset.w; draw(); glow(); } };
    draw();
    return async () => { await wait(1200); if (!touched) { w = 1; draw(); glow(); } };
  };

  T.screens.account = el => {
    const lines = [['gouda', 24, 7.79], ['grapes', 20, 3.44], ['milk', 30, 2.13]], total = cents(lines.reduce((s, l) => s + l[1] * l[2], 0)), older = 412.4, limit = 1500;
    let paid = false, touched = false;
    el.innerHTML = `<div class="ac" role="group" aria-label="Invoice on account"><div class="ac-inv"><div class="tw-row ac-h"><span class="ac-logo">Halfpeel</span><span class="tw-end tw-r">INV-0931<br><span class="tw-2">2 December 2026</span></span></div><p>Cafe Roemer<br><span class="tw-2">6 Quay Street, Oldgate</span></p>
        <table><thead class="tw-2"><tr><th>For</th><th>Qty</th><th>Each</th><th>Amount</th></tr></thead><tbody>${lines.map(([k, n, p]) => `<tr><td>${first(k)}</td><td>${n}</td><td>${plain(p)}</td><td>${plain(cents(n * p))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">To pay by 1 January</td><td>${money(total)}</td></tr></tfoot></table><p class="ac-stamp" aria-hidden="true">Paid</p></div>
      <div class="tw-win ac-win"><div class="tw-pad"><p class="tw-2 tw-s">Cafe Roemer owes</p><p class="tw-big ac-owes"></p><div class="ac-bar"><i></i></div><p class="tw-2 tw-s ac-left"></p></div><ul class="ac-rem"></ul><div class="tw-pad"><button type="button" class="tw-btn tw-btn--main tw-btn--wide"></button></div></div></div>`;
    const b = $(el, 'button');
    const draw = () => {
      const owes = cents(older + (paid ? 0 : total));
      $(el, '.ac').classList.toggle('is-paid', paid); $(el, '.ac-owes').textContent = money(owes); $(el, '.ac-bar i').style.transform = `scaleX(${owes / limit})`; $(el, '.ac-left').textContent = `${money(limit - owes)} left of ${money(limit).slice(0, -3)}`;
      $(el, '.ac-rem').innerHTML = (paid ? [['16 Dec', 'Paid by bank, thank you sent', 'ok'], ['1 Jan', 'Reminders stopped', 'idle']] : [['28 Dec', 'A short note', 'wait'], ['1 Jan', 'Due today', 'wait'], ['8 Jan', 'A slightly longer note', 'wait']]).map(([d, t, k]) => `<li><span class="tw-2">${d}</span>${st(k, t)}</li>`).join('');
      b.textContent = paid ? 'Undo' : 'Record payment';
    };
    b.onclick = () => { touched = true; paid = !paid; draw(); };
    draw();
    return async () => { await wait(1700); if (!touched) { paid = true; draw(); } };
  };

  T.screens.week = el => {
    // day, takings, refunds, fees, wages, sales, best sellers
    const D = [['Mon', 7], ['Tue', 8, 642.1, 0, 9.12, 148, 29, 'bread', 'milk'], ['Wed', 9, 718.4, 22, 10.4, 148, 31, 'bread', 'grapes'], ['Thu', 10, 803.25, 14, 11.86, 186, 34, 'gouda', 'bread'], ['Fri', 11, 1284.6, 28, 19.74, 232, 55, 'edam', 'bread'], ['Sat', 12, 1612.9, 9.5, 24.61, 264, 68, 'edam', 'tulip'], ['Sun', 13, 534.75, 0, 7.88, 96, 24, 'oysters', 'lemon']];
    const past = { 'Last week': [0, 598.2, 744.9, 760.15, 1196.3, 1488.05, 581.4], 'Last year': [0, 511.3, 566.8, 689.2, 1040.75, 1377.6, 498.1] }, full = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
    const tot = i => cents(D.reduce((s, d) => s + (d[i] || 0), 0)), left = d => cents(d[2] - d[3] - d[4] - d[5]), TOP = 1900, rows = [['Takings', d => d[2], 2], ['Refunds', d => -d[3], 3], ['Fees', d => -d[4], 4], ['Wages', d => -d[5], 5], ['Left over', left]];
    const num = n => n === 0 ? '0.00' : (n < 0 ? '−' : '') + plain(Math.abs(n)), allLeft = cents(D.slice(1).reduce((s, d) => s + left(d), 0));
    let day = 4, cmp = 'Last week', touched = false;
    el.innerHTML = `<div class="tw-win wk" role="group" aria-label="The week, 7 to 13 December"><div class="wk-top"><div><p class="tw-2 tw-s">Left over, 7 to 13 December</p><p class="wk-num">${money(allLeft)}</p></div><div class="tw-end wk-cmp"><div class="tw-tabs">${Object.keys(past).map(k => `<button type="button" data-c="${k}">${k}</button>`).join('')}</div><p class="tw-s tw-2" role="status"></p></div></div>
      <div class="wk-grid"><div class="wk-key tw-2 tw-s"><span><i class="k1"></i>Takings</span><span><i class="k2"></i><span class="wk-kn"></span></span></div>${D.map((d, i) => `<button type="button" class="wk-day" data-i="${i}" ${d[2] ? '' : 'disabled'} aria-label="${full[d[0]]} ${d[1]} December, ${d[2] ? `takings ${money(d[2])}` : 'closed'}"><span class="wk-col">${d[2] ? `<span class="wk-val">${Math.round(d[2]).toLocaleString('en-US')}</span><i class="wk-bar" style="height:${d[2] / TOP * 100}%"></i><i class="wk-was"></i>` : '<span class="wk-shut">Closed</span>'}</span><span class="wk-d">${d[0]} ${d[1]}</span></button>`).join('')}</div>
      <table class="wk-tab"><thead class="tw-vh"><tr><th>Line</th>${D.map(d => `<th>${full[d[0]]}</th>`).join('')}<th>Week</th></tr></thead><tbody>${rows.map(([n, f, i]) => `<tr><th scope="row">${n}</th>${D.map((d, j) => `<td data-j="${j}">${d[2] ? num(f(d)) : ''}</td>`).join('')}<td class="wk-sum">${num(i ? (i === 2 ? 1 : -1) * tot(i) : allLeft)}</td></tr>`).join('')}</tbody></table><div class="wk-foot" aria-live="polite"></div></div>`;
    const draw = () => {
      const d = D[day], was = past[cmp], diff = cents(tot(2) - was.reduce((a, b) => a + b, 0));
      $$(el, '[data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cmp)); $(el, '.wk-kn').textContent = cmp; $(el, '.wk-cmp [role=status]').textContent = `Takings are ${money(Math.abs(diff))} ${diff < 0 ? 'lower' : 'higher'}`;
      $$(el, '.wk-day').forEach((b, i) => { b.setAttribute('aria-pressed', i === day); const m = $(b, '.wk-was'); if (m) { m.style.bottom = was[i] / TOP * 100 + '%'; $(b, '.wk-val').style.bottom = `calc(${Math.max(was[i], D[i][2]) / TOP * 100}% + .3rem)`; } });
      $$(el, '[data-j]').forEach(c => c.classList.toggle('is-on', +c.dataset.j === day));
      $(el, '.wk-foot').innerHTML = `<span class="tw-b">${full[d[0]]}</span><span class="tw-2">${d[6]} sales, ${money(d[2] / d[6])} each</span><span class="tw-row tw-end"><span class="tw-2">Best sellers</span>${pic(d[7])}${pic(d[8])}<span class="wk-best">${first(d[7])}, ${first(d[8]).toLowerCase()}</span></span>`;
    };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; touched = true; if (b.dataset.c) cmp = b.dataset.c; else day = +b.dataset.i; draw(); };
    // Arrow keys walk along the week
    $(el, '.wk-grid').onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!s) return; const n = day + s; if (n < 1 || n > 6) return; e.preventDefault(); touched = true; day = n; draw(); $(el, `[data-i="${n}"]`).focus({ preventScroll: true }); };
    draw();
    return async () => { await wait(1500); if (touched) return; day = 5; draw(); };
  };

  T.screens.close = el => {
    const K = [[50, 2], [20, 9], [10, 7], [5, 8], [1, 14], [.25, 24], [.1, 3], [.05, 1]].map(([v, n]) => ({ v, n })), due = 412.35; let done = false, touched = false;
    el.innerHTML = `<div class="tw-win cl" role="group" aria-label="Count the drawer"><div class="cl-in"><div class="cl-rows">${K.map((k, i) => `<div class="cl-row" data-i="${i}"><span class="cl-v">${k.v >= 1 ? '$' + k.v : Math.round(k.v * 100) + '¢'}</span>${step(`How many ${k.v >= 1 ? '$' + k.v + ' notes' : Math.round(k.v * 100) + ' cent coins'}`, k.n)}<span class="tw-r tw-2 cl-s"></span></div>`).join('')}</div>
      <div class="cl-side"><p class="tw-2 tw-s">Counted</p><p class="cl-num"></p><p class="tw-2 tw-s">Should be ${money(due)}</p><p class="cl-diff" role="status"></p><label class="tw-2 tw-s">Note<input class="tw-in" placeholder="Anything odd today" maxlength="60" autocomplete="off"></label><button type="button" class="tw-btn tw-btn--main tw-btn--wide" data-a="close">Close the day</button></div></div></div>`;
    const sum = () => cents(K.reduce((s, k) => s + k.v * k.n, 0));
    const draw = () => {
      const d = cents(sum() - due); K.forEach((k, i) => { const r = $(el, `[data-i="${i}"]`); $(r, 'output').textContent = k.n; $(r, '.cl-s').textContent = plain(k.v * k.n); $(r, '[data-d="-1"]').disabled = !k.n; });
      $(el, '.cl-num').textContent = money(sum()); $(el, '.cl-diff').innerHTML = done ? st('ok', 'Closed by Clara, 18:04') : d === 0 ? st('ok', 'Right to the cent') : st(Math.abs(d) < 5 ? 'warn' : 'bad', `${money(Math.abs(d))} ${d < 0 ? 'short' : 'over'}`);
      $(el, '.cl-rows').inert = done; $(el, '.cl').classList.toggle('is-done', done); $(el, '[data-a]').textContent = done ? 'Open it again' : 'Close the day';
    };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; touched = true; if (b.dataset.a) done = !done; else { const k = K[b.closest('[data-i]').dataset.i]; k.n = Math.max(0, k.n + +b.dataset.d); } draw(); };
    draw();
    return async () => { for (let i = 0; i < 2; i++) { await wait(950); if (touched) return; K[4].n++; draw(); flash($(el, '[data-i="4"]')); } };
  };

  T.screens.payout = el => {
    // Card sales of Saturday 12 December, made with a fixed seed so they are the same every time. Fee: 1.9% and ten cents.
    let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, keys = Object.keys(goods);
    const S = Array.from({ length: 52 }, (_, i) => { const n = 1 + Math.floor(rnd() * 3), ks = Array.from({ length: n }, () => keys[Math.floor(rnd() * keys.length)]), m = Math.round(i * 9.9 + rnd() * 8), amt = cents(ks.reduce((s, k) => s + goods[k][1], 0) * 1.06); return { t: `${String(9 + Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`, no: 2071 + i, k: ks[0], more: n - 1, amt, fee: cents(amt * .019 + .1) }; });
    const R = { t: '15:12', no: 2048, k: 'jug', more: 0, amt: -40.28, fee: 0 }, gross = cents(S.reduce((s, x) => s + x.amt, 0)), fees = cents(S.reduce((s, x) => s + x.fee, 0)), net = cents(gross - fees + R.amt);
    let tab = 'Sales', q = '', open = false, touched = false;
    el.innerHTML = `<div class="py" role="group" aria-label="Bank deposit"><div class="py-bank"><p class="py-bh">Account ending 0417</p><ul>${[['16 Dec', 'Noord Dairy, order 118', -137.6], ['15 Dec', 'Tillwick', net], ['14 Dec', 'Quay Street Electric', -212.4], ['11 Dec', 'Tillwick', 741.18], ['10 Dec', 'Swan Post', -48.95]].map(([d, n, a], i) => i === 1 ? `<li><button type="button" class="py-dep" aria-expanded="false"><span>${d}</span><span>${n}</span><span>+${plain(a)}</span></button></li>` : `<li class="py-o"><span>${d}</span><span>${n}</span><span>${a < 0 ? '−' : '+'}${plain(Math.abs(a))}</span></li>`).join('')}</ul></div>
      <div class="tw-win py-win"><div class="tw-top"><div class="tw-tabs">${['Sales', 'Refunds', 'Fees'].map(t => `<button type="button" data-t="${t}">${t}</button>`).join('')}</div><input class="tw-in py-q tw-end" placeholder="Find an amount" inputmode="decimal" aria-label="Find an amount" autocomplete="off"></div><ul class="py-list" tabindex="0" aria-label="Lines in this deposit"></ul><dl class="py-sum">${[['52 sales', gross], ['1 refund', R.amt], ['Fees', -fees]].map(([a, b]) => `<div class="tw-2"><dt>${a}</dt><dd>${money(b)}</dd></div>`).join('')}<div class="tw-b"><dt>In the bank</dt><dd>${money(net)}</dd></div></dl></div></div>`;
    const dep = $(el, '.py-dep');
    const draw = () => {
      const all = tab === 'Refunds' ? [R] : S, hit = all.filter(x => !q || plain(Math.abs(tab === 'Fees' ? x.fee : x.amt)).startsWith(q));
      $(el, '.py').classList.toggle('is-open', open); $(el, '.py-win').inert = !open; dep.setAttribute('aria-expanded', open); $$(el, '[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
      $(el, '.py-list').innerHTML = hit.map(x => `<li><span class="tw-2">${x.t}</span><span class="tw-one">${first(x.k)}${x.more ? ` and ${x.more} more` : ''}</span><span class="tw-2 tw-s">${x.no}</span><span class="tw-r">${tab === 'Fees' ? money(-x.fee) : money(x.amt)}</span></li>`).join('') || `<li class="py-no tw-2">Nothing for ${q.replace(/[<&]/g, '')}. Try ${plain(all[6 % all.length].amt)}.</li>`;
    };
    dep.onclick = () => { touched = true; open = !open; draw(); };
    $(el, '.py-win').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { touched = true; tab = b.dataset.t; draw(); } };
    $(el, '.py-q').oninput = e => { touched = true; q = e.target.value.replace(/[$,\s]/g, ''); draw(); };
    draw();
    return async () => { await wait(900); if (!touched) { open = true; draw(); } };
  };

  T.screens.rota = el => {
    const days = ['Mon 14', 'Tue 15', 'Wed 16', 'Thu 17', 'Fri 18', 'Sat 19', 'Sun 20'], P = { Clara: ['', '9-18', '9-14', '', '9-18', '9-18', ''], Floris: ['', '12-18', '', '9-18', '12-18', 'off', '9-15'], Judith: ['', '', '9-18', '13-18', '', '', '10-18'], Frans: ['', '14-18', '14-18', '14-18', '14-18', '14-18', ''], Rachel: ['', '', '', '', '9-13', '', '9-18'] };
    const len = s => /\d/.test(s) ? s.split('-').reduce((a, b) => b - a) : 0, hours = n => P[n].reduce((s, x) => s + len(x), 0);
    let who = null, open = false, touched = false;
    el.innerHTML = '<div class="tw-win ro2" role="group" aria-label="Rota, 14 to 20 December"></div>';
    const box = $(el, '.ro2'), free = { Judith: 'Free all day. Can close.', Rachel: 'Free all day. Cannot close alone.' };
    const draw = () => {
      box.innerHTML = `<div class="tw-top"><span class="tw-h">14 to 20 December</span><span class="tw-end" role="status">${who ? st('ok', 'Everything is covered') : st('pink', 'One gap, Saturday')}</span></div>
        <div class="r2-scroll"><table><thead class="tw-2 tw-s"><tr><th></th>${days.map((d, i) => `<th class="${i === 2 ? 'is-now' : ''}">${d}</th>`).join('')}</tr></thead><tbody>${Object.entries(P).map(([n, w]) => `<tr><th scope="row">${n}<br><span class="tw-2 tw-s">${hours(n)} hours</span></th>${w.map((s, i) => `<td>${s === 'off' ? '<span class="r2-off">Day off</span>' : s ? `<span class="r2-s ${who === n && i === 5 ? 'is-new' : ''}">${s.replace('-', ' to ')}</span>` : i ? '' : '<span class="r2-shut"></span>'}</td>`).join('')}</tr>`).join('')}
        <tr class="r2-need"><th scope="row">Till 2</th>${days.map((_, i) => `<td>${i === 5 ? (who ? '' : `<button type="button" class="r2-gap" data-a="gap" aria-expanded="${open}">13 to 18</button>`) : ''}</td>`).join('')}</tr></tbody></table></div>
        ${who ? `<div class="r2-foot"><p>${who} has been told.</p><button type="button" class="tw-btn" data-a="undo">Undo</button></div>` : open ? `<div class="r2-foot r2-pick tw-in-up">${Object.entries(free).map(([n, why]) => `<div><p><b>${n}</b>, ${hours(n)} hours so far<br><span class="tw-2 tw-s">${why}</span></p><button type="button" class="tw-btn ${n === 'Judith' ? 'tw-btn--main' : ''}" data-n="${n}">Ask ${n}</button></div>`).join('')}</div>` : '<div class="r2-foot"><p class="tw-2">Click the gap to see who is free.</p></div>'}`;
    };
    const fill = n => { who = n; P[n][5] = '13-18'; open = false; draw(); };
    el.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; touched = true;
      if (b.dataset.n) fill(b.dataset.n); else if (b.dataset.a === 'undo') { P[who][5] = ''; who = null; open = true; draw(); } else { open = !open; draw(); }
      (open || !who ? $(box, '[data-n]') || $(box, '[data-a]') : $(box, '[data-a]'))?.focus({ preventScroll: true });
    };
    draw();
    return async () => { await wait(1200); if (touched) return; open = true; draw(); await wait(1900); if (!touched) fill('Judith'); };
  };

  T.screens.swap = el => {
    let a = 0, touched = false; // 0 asked, 1 accepted, 2 declined
    el.innerHTML = `<div class="sw" role="group" aria-label="Shift swap"><div class="sw-note"><p class="sw-from">Floris, to Judith</p><p class="sw-msg">Could you take my Thursday? It is the 24th and I have a train to catch. I can do your Tuesday.</p><p class="sw-ans" role="status"></p></div>
      <div class="tw-win sw-win"><table><thead class="tw-2 tw-s"><tr><th></th><th>Tue 22 Dec</th><th>Thu 24 Dec</th></tr></thead><tbody><tr><th scope="row">Floris</th><td></td><td></td></tr><tr><th scope="row">Judith</th><td></td><td></td></tr></tbody></table><p class="tw-2 tw-s sw-info"></p><div class="sw-do"></div></div></div>`;
    const cells = $$(el, 'tbody td'), box = t => t ? `<span class="r2-s">${t}</span>` : '<span class="tw-2">Off</span>';
    const draw = () => {
      const s = a === 1, now = s ? ['9 to 18', '', '', '9 to 15'] : ['', '9 to 15', '9 to 18', ''];
      cells.forEach((c, i) => { c.innerHTML = box(now[i]); if (s) $(c, '.r2-s')?.classList.add('is-new'); });
      $(el, '.sw-info').textContent = s ? 'Floris 30 hours, Judith 25. Nobody is over.' : 'The shop is covered either way.'; $(el, '.sw-ans').textContent = ['', 'Yes. Bring me back some gingerbread.', 'Sorry, I have the same train.'][a];
      $(el, '.sw-do').innerHTML = a ? `<button type="button" class="tw-btn tw-btn--wide" data-a="0">Undo</button>` : '<button type="button" class="tw-btn" data-a="2">Not this time</button><button type="button" class="tw-btn tw-btn--main" data-a="1">Accept</button>';
    };
    el.onclick = e => { const b = e.target.closest('[data-a]'); if (b) { touched = true; a = +b.dataset.a; draw(); $(el, '[data-a]').focus({ preventScroll: true }); } };
    draw();
    return async () => { await wait(1900); if (!touched) { a = 1; draw(); } };
  };
})();
