'use strict';
// Workshop: the developer screens
(() => {
  const T = window.TW, { goods, money, st, wait, flash } = T;
  const $ = (el, s) => el.querySelector(s), $$ = (el, s) => [...el.querySelectorAll(s)], esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const c = (k, s) => `<span class="c-${k}">${s}</span>`;

  T.screens.query = el => {
    // field, value, how deep it sits
    const F = [['title', 'Old Edam'], ['price', '24.00'], ['stock', 20], ['runsOut', '2027-01-04'], ['shelf', 'Cold room'], ['lastSoldTo', { name: 'Anna Visser', at: '10:37' }]];
    let on = new Set(['title', 'stock', 'lastSoldTo']), shown = null, busy = false, touched = false;
    el.innerHTML = `<div class="tw-win tw-win--dark qy" role="group" aria-label="Query tester"><div class="tw-top"><span class="qy-url">https://<b>sandbox</b>.tillwick.example/2026-12</span><button type="button" class="tw-btn tw-btn--main tw-end" data-run>Run</button></div>
      <div class="qy-in"><pre class="qy-q">${c('k', 'query')} {\n  ${c('f', 'product')}(${c('a', 'code')}: ${c('s', '"edam"')}) {\n${F.map(([f]) => `<button type="button" data-f="${f}">    <i></i><span>${f === 'lastSoldTo' ? `${c('f', f)} { ${c('f', 'name')} ${c('f', 'at')} }` : c('f', f)}</span></button>`).join('')}  }\n}</pre><div class="qy-r" role="status"></div></div></div>`;
    const out = $(el, '.qy-r'), val = v => typeof v === 'number' ? c('n', v) : c('s', `"${v}"`);
    const draw = () => {
      $$(el, '[data-f]').forEach(b => b.setAttribute('aria-pressed', on.has(b.dataset.f)));
      if (!shown) { out.innerHTML = '<p class="tw-2">Press Run.</p>'; return; }
      const same = [...on].sort().join() === [...shown.f].sort().join(), L = F.filter(([f]) => shown.f.has(f));
      out.innerHTML = `<pre>{\n  ${c('a', '"product"')}: {${L.map(([f, v]) => `\n    ${c('a', `"${f}"`)}: ${typeof v === 'object' ? `{\n      ${Object.entries(v).map(([k, x]) => `${c('a', `"${k}"`)}: ${val(x)}`).join(',\n      ')}\n    }` : val(v)}`).join(',')}\n  }\n}</pre><p class="tw-s">${same ? st('ok', `200, ${shown.ms} ms, cost ${shown.f.size + 1}`) : st('warn', 'You changed the question. Run it again.')}</p>`;
    };
    const run = async () => { if (busy || !on.size) return; busy = true; out.innerHTML = '<p class="tw-2">Asking</p>'; await wait(260); shown = { f: new Set(on), ms: 18 + on.size * 4 }; busy = false; draw(); };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; touched = true; if (b.dataset.f) { if (!on.delete(b.dataset.f)) on.add(b.dataset.f); if (!on.size) on.add(b.dataset.f); draw(); } else run(); };
    draw();
    return async () => { await wait(800); if (touched) return; run(); await wait(1700); if (touched) return; on.add('price'); draw(); await wait(700); if (!touched) run(); };
  };

  T.screens.webhook = el => {
    const gaps = ['', 'after 10 s', 'after 1 min', 'after 10 min', 'after 1 h'], at = ['10:37:02', '10:37:12', '10:38:12', '10:48:12', '11:48:12'], all = [['order.paid', 10486], ['order.paid', 10485], ['stock.low', 'bread'], ['order.paid', 10484]];
    let up = false, tries = 1, done = false, timer, touched = false;
    el.innerHTML = `<div class="tw-win tw-win--dark wh" role="group" aria-label="Webhook log"><div class="tw-top"><span class="tw-h">Deliveries</span><label class="tw-end wh-sw"><span>Your server is <b></b></span><input type="checkbox" role="switch"></label></div>
      <div class="wh-in"><ul class="wh-list tw-s">${all.map(([n, id], i) => `<li class="${i ? '' : 'is-on'}"><span>${n}</span><span class="tw-2">${id}</span></li>`).join('')}</ul><div class="wh-log"><p class="wh-ev">order.paid <span class="tw-2">10486, $32.30</span></p><ol></ol><div class="wh-foot tw-row"><button type="button" class="tw-btn">Replay</button><span class="tw-s tw-2" role="status"></span></div></div></div></div>`;
    const sw = $(el, 'input'), say = $(el, '[role=status]');
    const draw = () => {
      $(el, '.wh-sw b').textContent = up ? 'up' : 'down'; sw.checked = up;
      $$(el, '.wh-list li').forEach((li, i) => li.classList.toggle('is-bad', !i && !done));
      $(el, '.wh ol').innerHTML = Array.from({ length: tries }, (_, i) => { const ok = done && i === tries - 1; return `<li><span class="tw-2">${at[i]}</span>${st(ok ? 'ok' : 'bad', ok ? '200 OK' : i % 2 ? '504 Timed out' : '503 No answer')}<span class="tw-2 tw-s tw-end">${gaps[i]}</span></li>`; }).join('') + (done || tries === 5 ? '' : `<li class="wh-next"><span class="tw-2">${at[tries]}</span>${st('wait', 'Waiting')}<span class="tw-2 tw-s tw-end">${gaps[tries]}</span></li>`);
      say.textContent = done ? 'In order. Nothing was lost.' : 'Later events wait behind this one.';
    };
    // Time runs faster here: a real hour takes a second and a half.
    const next = () => { clearTimeout(timer); if (done) return; timer = setTimeout(() => { if (up) done = true; tries = Math.min(5, tries + 1); draw(); flash($(el, `ol li:nth-child(${tries})`)); if (!done && tries < 5) next(); }, T.reduced ? 0 : 1300); };
    sw.onchange = () => { touched = true; up = sw.checked; draw(); if (!done) { if (tries === 5 && up) tries = 4; next(); } };
    $(el, '.tw-btn').onclick = () => { touched = true; done = false; tries = 1; draw(); next(); };
    draw();
    return async () => { next(); await wait(3100); if (touched) return; up = true; draw(); };
  };

  T.screens.boxapp = el => {
    const label = ['Feed the cat', 'Ring the bell', 'Call Clara'], paint = [['pink', '#D3246C'], ['leaf', '#3E6B3A'], ['delft', '#2C4F7C'], ['cheese', '#C98A12']];
    let l = 0, p = 0, n = 3, taps = 0, touched = false;
    el.innerHTML = '<div class="bx" role="group" aria-label="An app for the Box"><div class="tw-win tw-win--dark bx-code"><div class="tw-top"><span class="tw-2">cat.js</span></div><pre></pre></div><div class="bx-till"><div class="bx-scr"></div></div></div>';
    const v = (k, s) => `<button type="button" data-v="${k}" aria-label="Change ${s}">${s}</button>`;
    const draw = () => {
      $(el, 'pre').innerHTML = [`${c('k', 'import')} { tile, print, saved } ${c('k', 'from')} ${c('s', '"@tillwick/box"')}`, '', `${c('k', 'const')} fed = saved(${c('s', '"fed"')}, ${c('n', 0)})`, '', `${c('f', 'tile')}({`, `  text: ${v('l', `"${label[l]}"`)},`, `  colour: ${v('p', `"${paint[p][0]}"`)},`, `  line: () =&gt; ${c('s', '`${fed.value} of ')}${v('n', n)}${c('s', '`')},`, `  ${c('f', 'tap')}() {`, `    fed.value++`, `    ${c('k', 'if')} (fed.value === ${c('n', n)}) ${c('f', 'print')}(${c('s', '"That is enough."')})`, '  }', '})'].map((s, i) => `<span class="bx-ln"><i>${i + 1}</i>${s}</span>`).join('');
      $(el, '.bx-scr').innerHTML = `<div class="bx-tiles">${['Sale', 'Price check', 'Drawer'].map(t => `<span>${t}</span>`).join('')}<button type="button" class="bx-app" style="background:${paint[p][1]}"><b>${label[l]}</b><span>${taps} of ${n}</span></button></div>${taps >= n ? '<p class="bx-slip tw-in-up">That is enough.</p>' : ''}`;
    };
    el.onclick = e => { const b = e.target.closest('button'); if (!b) return; touched = true; const k = b.dataset.v; if (k === 'l') l = (l + 1) % 3; else if (k === 'p') p = (p + 1) % 4; else if (k === 'n') n = n % 5 + 1; else taps = taps >= n ? 0 : taps + 1; if (k) taps = Math.min(taps, n); draw(); $(el, k ? `[data-v="${k}"]` : '.bx-app').focus({ preventScroll: true }); };
    draw();
    return async () => { for (const f of [() => p = 1, () => p = 2, () => taps = 1]) { await wait(900); if (touched) return; f(); draw(); } };
  };

  T.screens.cli = el => {
    const reply = {
      'orders --late': ['10485  Rachel Ros     oysters    two days', '10471  The Pie House  apples     one day', c('2', '2 late. Rachel knows. The Pie House will ring.')],
      'stock edam': ['Old Edam, half wheel    20', 'Runs out                Mon 4 Jan', c('2', 'Sooner if Anna comes in twice.')],
      'customer difficult': ['Mr. Hendrik Pruim', 'Orders 41, returns 39', c('2', 'Says the cheese was looking at him.')],
      help: ['orders --late', 'stock <product>', 'customer difficult', 'clear'],
    };
    let hist = [], at = 0, touched = false, typing = false;
    el.innerHTML = `<div class="tw-win tw-win--dark tm" role="group" aria-label="Terminal"><div class="tw-top"><span class="tw-2">halfpeel, sandbox</span></div><div class="tm-out" role="log" tabindex="0" aria-label="Output"></div><form class="tm-in"><span>$<span class="tm-w"> tillwick</span></span><input aria-label="Command" autocomplete="off" autocapitalize="off" spellcheck="false"></form><div class="tm-try">${Object.keys(reply).map(k => `<button type="button">${k}</button>`).join('')}</div></div>`;
    const out = $(el, '.tm-out'), inp = $(el, 'input'), add = s => { out.insertAdjacentHTML('beforeend', `<p>${s}</p>`); out.scrollTop = out.scrollHeight; };
    let line = Promise.resolve(); const run = cmd => line = line.then(() => exec(cmd)); // one command at a time
    const exec = async cmd => {
      cmd = cmd.trim().replace(/^tillwick\s+/, '').toLowerCase(); if (!cmd) return; hist.push(cmd); at = hist.length;
      if (cmd === 'clear') { out.innerHTML = ''; return; }
      add(`${c('p', '$')} tillwick ${esc(cmd)}`); const [a, b] = cmd.split(/\s+/);
      const r = reply[cmd] || (a === 'stock' && goods[b] ? [`${goods[b][0].padEnd(24)}${money(goods[b][1])}`, c('2', 'Plenty.')] : a === 'stock' ? [c('e', `Nobody sells "${esc(b || 'nothing')}" here.`), `Try ${c('s', 'stock gouda')}`] : a === 'shop' ? [c('2', 'One shop is enough for today.')] : [c('e', `"${esc(a)}" is not a command.`), `Try ${c('s', 'help')}`]);
      for (const s of r) { await wait(60); add(s === esc(s) || s.includes('c-') ? s : esc(s)); }
    };
    $(el, 'form').onsubmit = e => { e.preventDefault(); touched = true; const v = inp.value; inp.value = ''; run(v); };
    inp.onfocus = () => { touched = true; if (typing) { typing = false; inp.value = ''; } };
    inp.onkeydown = e => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (d && hist.length) { e.preventDefault(); at = Math.max(0, Math.min(hist.length, at + d)); inp.value = hist[at] || ''; } };
    $(el, '.tm-try').onclick = e => { const b = e.target.closest('button'); if (b && e.detail < 2) { touched = true; run(b.textContent); } };
    const made = () => { add(`${c('p', '$')} tillwick shop create --sample halfpeel`); };
    const steps = ['Shelves         16 products', 'Customers       120, one of them difficult', 'Orders          200, two of them late', `${c('o', 'Ready.')} halfpeel.tillwick.example`];
    return async () => {
      if (!touched) { typing = true; const s = 'shop create --sample halfpeel'; for (let i = 1; i <= s.length && typing; i++) { inp.value = s.slice(0, i); await wait(38); } if (typing) { await wait(260); if (typing) inp.value = ''; } typing = false; }
      await (line = line.then(async () => { made(); for (const s of steps) { await wait(280); add(s); } }));
      await wait(900); if (!touched) run('customer difficult');
    };
  };
})();
