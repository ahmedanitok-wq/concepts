// The two product films: numbered pictures drawn on a canvas, the scroll position picks the picture.
// film/a 000-095, film/b 000-059 (1600x1000); film/a-p 000-047, film/b-p 000-029 (800x900); film/a.webp and film/b.webp are the last frame as a still.
'use strict';
(() => {
  const T = window.TW, COUNT = { a: 96, b: 60, 'a-p': 48, 'b-p': 30 }, AHEAD = 9, BEHIND = 4;
  const name = i => String(i).padStart(3, '0');

  document.querySelectorAll('.film').forEach(el => {
    const pin = el.querySelector('.pin'), sheet = pin.querySelector('.sheet'), canvas = pin.querySelector('canvas'), ctx = canvas.getContext('2d');
    const caps = [...el.querySelectorAll('.say')], panel = el.nextElementSibling;
    let dir, n, raw, maps, asked, shown, lastCur = 0, still, dead, started = false, painted = false, cap = 0, on, edge;

    const reset = () => {
      maps && maps.forEach(b => b.close());
      dir = el.dataset.film + (matchMedia('(max-aspect-ratio: 1/1)').matches ? '-p' : ''); n = COUNT[dir];
      raw = []; maps = new Map(); asked = new Set(); shown = null; still = null; dead = false; started = false;
      canvas.width = dir.endsWith('-p') ? 800 : 1600; canvas.height = dir.endsWith('-p') ? 900 : 1000;
    };
    const draw = pic => {
      if (pic === shown) return;
      shown = pic; ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = pic.naturalWidth || pic.width, h = pic.naturalHeight || pic.height, k = Math.min(canvas.width / w, canvas.height / h);
      ctx.drawImage(pic, (canvas.width - w * k) / 2, canvas.height - h * k, w * k, h * k);
    };
    const get = (src, ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; };
    // As raw data the browser decodes a frame beside the page, so scrolling stays smooth; a page opened by double click may not fetch.
    const grab = (src, ok, no) => location.protocol === 'file:' ? get(src, ok, no) : fetch(src).then(r => r.ok ? r.blob() : Promise.reject()).then(ok).catch(no);
    // Rough first (every 8th picture), then the gaps, so a fast scroll always has something close by.
    const start = () => {
      started = true; const mine = dir;
      get(`film/${dir.endsWith('-p') ? `${dir}/${name(n - 1)}` : dir}.webp`, i => { if (mine === dir) { still = i; if (T.reduced || !maps.size) draw(i); } }, () => {});
      if (T.reduced) return;
      const order = [...new Set([8, 4, 2, 1].flatMap(s => Array.from({ length: Math.ceil(n / s) }, (_, i) => i * s)))];
      const next = () => {
        if (!order.length || dead || mine !== dir) return;
        const i = order.shift(); grab(`film/${dir}/${name(i)}.webp`, img => { if (mine === dir) raw[i] = img; next(); }, () => { if (!raw.length) dead = true; next(); });
      };
      next(); setTimeout(() => { for (let k = 0; k < 5; k++) next(); }, 400); // one first: if the folder is empty, stop there
    };
    // Keep decoded pictures only around the current one.
    const want = i => {
      if (i < 0 || i >= n || !raw[i] || maps.has(i) || asked.has(i)) return;
      const mine = raw; asked.add(i);
      createImageBitmap(raw[i]).then(b => { if (mine !== raw) return b.close(); asked.delete(i); maps.set(i, b); }, () => {});
    };
    const pick = p => {
      const cur = Math.round(p * (n - 1)), way = cur < lastCur ? -1 : 1; lastCur = cur;
      for (let k = 0; k <= AHEAD; k++) { want(cur + way * k); if (k <= BEHIND) want(cur - way * k); }
      if (!maps.size) { want(Math.round(cur / 8) * 8); return; }
      let best = -1; maps.forEach((b, i) => { if (best < 0 || Math.abs(i - cur) < Math.abs(best - cur)) best = i; });
      maps.forEach((b, i) => { if (i !== best && Math.abs(i - cur) > AHEAD + BEHIND) { maps.delete(i); b.close(); } });
      draw(maps.get(best));
    };

    if (T.reduced) pin.classList.add('edge');
    reset(); addEventListener('resize', () => { const d = el.dataset.film + (matchMedia('(max-aspect-ratio: 1/1)').matches ? '-p' : ''); if (d !== dir) reset(); });
    T.onFrame.push(y => {
      const d = el.at - y; if (Number.isNaN(d)) return;
      if (!painted && d < T.vh * 2.5) { painted = true; T.load(sheet); }
      if (!started && d < T.vh * 2 && y < el.at + el.scrub + T.vh * 2) start();
      if (T.reduced) return;
      const covered = panel.classList.contains('wide') || !T.big, now = d < T.vh + T.torn && !(covered && y > el.at + el.scrub + T.vh + T.torn);
      if (on !== now) { on = now; pin.style.visibility = now ? '' : 'hidden'; }
      if (!now) return;
      const back = sheet.querySelector('.l'); if (back) back.style.transform = `translate3d(0,${(-Math.max(0, d) * .9).toFixed(2)}px,0)`; // the backdrop stands still while the edge uncovers it
      if (edge !== d > -2) pin.classList.toggle('edge', edge = d > -2);
      // Begins while the sheet is still rising, ends a little before the next panel arrives and holds there.
      const p = Math.min(1, Math.max(0, (T.vh * .45 - d) / (T.vh * .45 + el.scrub * .94)));
      pick(p);
      const q = -d / el.scrub; let c = 0; caps.forEach((k, i) => { if (q >= +k.dataset.at) c = i; });
      if (c !== cap) { cap = c; caps.forEach((k, i) => { k.classList.toggle('on', i === c); k.classList.toggle('past', i < c); }); }
    });
  });
})();
