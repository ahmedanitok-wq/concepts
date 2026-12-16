// Loads the picture sets in film order, keeps a small window of them decoded and lets the rest go.
const Frames = (() => {
  const LOCAL = location.protocol === 'file:', sets = {}, pics = {}; let shape = 'l', loading = 0, decoding = 0, fresh = false;

  // Over http the file is kept as a blob, so it decodes off the main thread; from a double-clicked file only <img> works.
  const load = url => LOCAL
    ? new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; })
    : fetch(url).then(r => r.ok ? r.blob() : Promise.reject(r.status));

  function set(name) {
    const c = COUNT[name], k = c.s ? 's' : shape, key = name + k;
    return sets[key] ??= { name, k, n: c[k], last: (c.s || c.l) - 1, missing: false, f: Array.from({ length: c[k] }, () => ({ st: 0, src: null, bmp: null })) };
  }
  const scaled = (S, pos) => Math.min(S.n - 1, Math.max(0, pos * (S.n - 1) / S.last));       // positions are always counted in laptop pictures

  function fetchOne(S, i) {
    const f = S.f[i]; f.st = 1; loading++;
    load(`img/seq/${S.name}/${S.k}/${String(i).padStart(3, '0')}.webp`).then(b => { f.src = b; f.st = 2; }, () => { f.st = 3; S.missing = S.f.every(x => x.st === 3); }).finally(() => loading--);
  }

  // plan: [{ set, pos, dist }], dist = screens until the set is needed (0 = on screen now)
  function pump(plan) {
    if (loading < 8) {
      const todo = [];
      for (const { set: S, pos, dist } of plan) if (!S.missing) S.f.forEach((f, i) => f.st || todo.push([dist + (i % 4 && i !== S.n - 1 && Math.abs(i - pos) > 1 ? 1.5 : 0) + Math.abs(i - pos) / S.n * .6, S, i]));
      todo.sort((a, b) => a[0] - b[0]); todo.slice(0, 8 - loading).forEach(t => fetchOne(t[1], t[2]));
    }
    const want = [], keep = new Set();
    for (const { set: S, pos, dist } of plan) {
      if (dist > 1.2) continue; const r = dist ? 3 : S.k === 's' ? 11 : 8, near = S.f.some((f, i) => f.bmp && Math.abs(i - pos) <= r + 5);
      S.f.forEach((f, i) => { const d = Math.abs(i - pos); if (d <= r + 5 || !near) keep.add(f); if (f.st === 2 && !f.bmp && !f.busy && (d <= r || !near)) want.push([d + dist * 4, f]); });
    }
    for (const k in sets) for (const f of sets[k].f) if (f.bmp && !keep.has(f)) { f.bmp.close(); f.bmp = null; }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, f] of want) {
      if (decoding >= 4) break; decoding++; f.busy = true;
      createImageBitmap(f.src).then(b => { f.bmp = b; fresh = true; }, () => { f.st = 3; }).finally(() => { f.busy = false; decoding--; });
    }
  }

  // The two decoded neighbours of a position and how far it is between them; the nearest one alone while the set is still loading.
  function pair(S, pos) {
    const i = Math.min(S.n - 1, Math.floor(pos + 1e-6)), k = pos - i, a = S.f[i].bmp, b = S.f[i + 1]?.bmp;
    if (a && (k < .01 || !b)) return [a, null, 0, i]; if (a && b) return [a, b, k, i];
    for (let d = 1; d < S.n; d++) { const q = S.f[i + d]?.bmp, o = S.f[i - d]?.bmp; if (q) return [q, null, 0, i + d]; if (o) return [o, null, 0, i - d]; }
    return null;
  }

  function pic(url) {                                                                          // single pictures (reel, hand, heat)
    return pics[url] ??= (() => { const p = { bmp: null, missing: false, w: 0, h: 0 }; load(url).then(createImageBitmap).then(b => { p.bmp = b; p.w = b.width; p.h = b.height; fresh = true; }, () => { p.missing = fresh = true; }); return p; })();
  }
  return { set, scaled, pump, pair, pic, load, setShape: v => { shape = v; }, get shape() { return shape; }, takeFresh: () => { const f = fresh; fresh = false; return f; } };
})();
