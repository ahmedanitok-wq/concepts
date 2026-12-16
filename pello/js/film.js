// Draws the whole film on one canvas. Everything follows from the scroll position s (in window heights) and the page position y (px);
// only the flip, the model change, the nod and the sway of the leaves run on time.
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const ramp = (v, a, b) => clamp((v - a) / (b - a)), ease = k => k * k * (3 - 2 * k);
function key(t, s, soft) {                                          // value of a track at s
  if (s <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (s < t[i][0]) { const k = ramp(s, t[i - 1][0], t[i][0]); return lerp(t[i - 1][1], t[i][1], soft ? ease(k) : k); }
  return t[t.length - 1][1];
}

const Film = (() => {
  const cv = document.getElementById('film'), c = cv.getContext('2d', { alpha: false });
  const layer = (w, h) => { const q = document.createElement('canvas'); q.width = w; q.height = h; return q; };
  const cut = layer(900, 900), dc = cut.getContext('2d'), mask = layer(2, 2), mc = mask.getContext('2d');
  const CREAM = '#FFEDD7', DARK = '#1A1411', NODE = '#F08A4B', SANS = '"Hanken Grotesk",sans-serif', SERIF = 'Literata,serif';
  const MARK = new Path2D('M0 0H53A33 33 0 0 1 53 66H29V100H0ZM29 24.07V41.93H53A8.93 8.93 0 0 0 53 24.07ZM95.6 0H171.6V25H124.6V37.5H165.6V62H124.6V75H172.6V100H95.6ZM184.6 0H213.6V74H254.6V100H184.6ZM265.4 0H294.4V74H335.4V100H265.4ZM339.6 50A52.5 52.5 0 1 0 444.6 50A52.5 52.5 0 1 0 339.6 50ZM368.1 50A24 24 0 1 1 416.1 50A24 24 0 1 1 368.1 50Z');
  let W = 1, H = 1, HC = 1, DPR = 1, U = 1, P = false, V = VALUE.l, side = 45, moving = 0, D = { reviews: 1e9, finale: 1e9, finaleEnd: 1e9 };
  const st = { light: 6, flip: 0, grain: 7, nod: -1e9, model: 0, modelFrom: 0, modelMix: 1, modelPos: 6, load: 0, reveal: 0, cream: 0 };     // set by page.js
  const X = n => W / 2 + (n - (P ? 195 : 720)) * U, Y = n => H / 2 + (n - (P ? 422 : 450)) * U;

  // w, h = the visible window; hc = canvas height (taller than h on phones, where the address bar comes and goes); d = page positions in px
  function resize(w, h, hc, d) {
    W = w; H = h; HC = Math.max(h, hc); D = d; P = w / h < .85; V = VALUE[P ? 'p' : 'l'];
    U = P ? Math.min(W / 390, H / 760) : Math.min(W / 1440, H / 810); side = P ? 18 * W / 390 : W * .03125;
    DPR = Math.min(devicePixelRatio || 1, P || W < 1000 ? 1.5 : 2);
    cv.width = mask.width = Math.round(W * DPR); cv.height = mask.height = Math.round(HC * DPR); Frames.setShape(P ? 'p' : 'l');
  }

  // ---- pictures ----
  const PLATE = { l: [1600, 900], p: [721, 1560] };
  function plateRect(zoom = 1, fx = .5, fy = .5) {                  // cover-fitted, centred on the visible window
    const [w, h] = PLATE[Frames.shape], k = Math.max(W / w, (2 * HC - H) / h), rw = w * k, rh = h * k, px = W * fx, py = H * fy;
    return [px - (px - (W - rw) / 2) * zoom, py - (py - (H - rh) / 2) * zoom, rw * zoom, rh * zoom];
  }
  function missing(x, y, w, h, name) {                              // dev only: stands in for a picture that is not there yet
    let q = 0; for (const a of name) q = (q * 31 + a.charCodeAt(0)) % 360;
    c.fillStyle = `hsl(${q} 28% 30%)`; c.fillRect(x, y, w, h); c.fillStyle = '#fff8'; c.font = `500 13px ${SANS}`; c.textAlign = 'left'; c.fillText(name, x + 12, y + h / 2);
  }
  const settle = k => lerp(Math.round(k), k, moving);               // blends while moving, settles on one sharp picture at rest
  function plate(name, pos, alpha = 1, r = plateRect(), blend) {
    if (alpha <= 0) return; const S = Frames.set(name), q = Frames.pair(S, Frames.scaled(S, pos)), base = c.globalAlpha; c.globalAlpha = base * alpha;
    if (S.missing) missing(...r, `${name} ${pos.toFixed(1)}`);
    else if (q) { c.drawImage(q[0], ...r); const k = blend ? q[2] : settle(q[2]); if (q[1] && k > .004) { c.globalAlpha = base * alpha * k; c.drawImage(q[1], ...r); } }
    c.globalAlpha = base;
  }
  function cutout(name, pos, cx, cy, len, alpha = 1, dim = 0) {     // square pictures with a clear background, mixed on their own layer
    if (alpha <= 0 || len < 2) return; const S = Frames.set(name), q = Frames.pair(S, Frames.scaled(S, pos)), x = cx - len / 2, y = cy - len / 2;
    if (S.missing) { c.save(); c.globalAlpha = alpha; c.beginPath(); c.arc(cx, cy, len * .31, 0, 7); c.clip(); missing(x, y, len, len, `${name} ${pos.toFixed(0)}`); c.restore(); return; }
    if (!q) return; const k = q[1] ? settle(q[2]) : 0;
    dc.globalCompositeOperation = 'copy'; dc.globalAlpha = 1 - k; dc.drawImage(q[0], 0, 0, 900, 900);
    if (k > .004) { dc.globalCompositeOperation = 'lighter'; dc.globalAlpha = k; dc.drawImage(q[1], 0, 0, 900, 900); }
    if (dim > 0) { dc.globalCompositeOperation = 'source-atop'; dc.globalAlpha = dim; dc.fillStyle = '#100904'; dc.fillRect(0, 0, 900, 900); }
    c.globalAlpha = alpha; c.drawImage(cut, x, y, len, len); c.globalAlpha = 1;
  }
  function photo(url, x, y, w, h, alpha = 1, zoom = 1) {            // a single picture, cropped to fill the box
    const p = Frames.pic(url); if (alpha <= 0) return; c.globalAlpha = alpha;
    if (p.bmp) { const k = Math.max(w / p.w, h / p.h) * zoom, sw = w / k, sh = h / k; c.drawImage(p.bmp, (p.w - sw) / 2, (p.h - sh) / 2, sw, sh, x, y, w, h); }
    else if (p.missing) missing(x, y, w, h, url.replace('img/', '')); else { c.fillStyle = '#2A1F18'; c.fillRect(x, y, w, h); }
    c.globalAlpha = 1;
  }

  // ---- drawing helpers ----
  function text(str, x, y, size, { font = SANS, weight = 600, align = 'left', alpha = 1, track = -.02 } = {}) {
    if (alpha <= 0) return;
    c.font = `${weight} ${size}px ${font}`; c.letterSpacing = `${size * track}px`; c.textAlign = align; c.fillStyle = CREAM; c.globalAlpha = alpha; c.fillText(str, x, y); c.globalAlpha = 1;
  }
  const widths = {}, fit = (str, w, font = SANS, weight = 600, track = -.02) =>      // font size that makes a line this wide
    w / (widths[str + font] ??= (c.font = `${weight} 100px ${font}`, c.letterSpacing = `${100 * track}px`, c.measureText(str).width / 100));
  function dashes(x1, y1, x2, y2, alpha, p = 1) {
    if (alpha <= 0 || p <= 0) return;
    c.globalAlpha = alpha; c.strokeStyle = CREAM; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x1, y1); c.lineTo(lerp(x1, x2, p), lerp(y1, y2, p)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }
  const ROUND = .5523;                                              // handle length that makes four curves a true circle
  function nodes(x, y, r, { k = ROUND, tall = 1, alpha = 1, handles = 1 } = {}) {
    if (alpha <= 0) return; const a = r, b = r * tall, z = P ? 2.5 : 3;
    c.lineWidth = 1; c.strokeStyle = CREAM; c.globalAlpha = alpha; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(x, y - b);
    c.bezierCurveTo(x + a * k, y - b, x + a, y - b * k, x + a, y); c.bezierCurveTo(x + a, y + b * k, x + a * k, y + b, x, y + b); c.bezierCurveTo(x - a * k, y + b, x - a, y + b * k, x - a, y); c.bezierCurveTo(x - a, y - b * k, x - a * k, y - b, x, y - b); c.stroke();
    if (handles > 0) {
      c.globalAlpha = alpha * handles; c.strokeStyle = c.fillStyle = NODE;
      for (const [px, py, vx, vy] of [[0, -b, a * k, 0], [a, 0, 0, b * k], [0, b, a * k, 0], [-a, 0, 0, b * k]]) {
        c.beginPath(); c.moveTo(x + px - vx, y + py - vy); c.lineTo(x + px + vx, y + py + vy); c.stroke(); c.fillRect(x + px - z, y + py - z, z * 2, z * 2);
        for (const d of [-1, 1]) { c.beginPath(); c.arc(x + px + vx * d, y + py + vy * d, 2, 0, 7); c.fill(); }
      }
    }
    c.setLineDash([]); c.globalAlpha = 1;
  }
  const ink = {};
  function prepare(K) {
    let sum = 0; const l = K.strokes.map(a => { const path = new Path2D(); let len = 0; path.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) { path.lineTo(a[i], a[i + 1]); len += Math.hypot(a[i] - a[i - 2], a[i + 1] - a[i - 1]); } const o = { path, len, from: sum }; sum += len; return o; });
    return { l, sum };
  }
  function sketch(name, cx, cy, w, p, colour, alpha, passes) {      // draws itself stroke after stroke
    const K = window.SKETCHES && SKETCHES[name]; if (!K || p <= 0 || alpha <= 0) return;
    const S = ink[name] ??= prepare(K), k = w / K.w, at = p * S.sum, done = new Path2D(); let tip = null;
    for (const o of S.l) { if (o.from + o.len <= at) done.addPath(o.path); else if (o.from < at) tip = o; }
    c.save(); c.translate(cx - w / 2, cy - K.h * k / 2); c.scale(k, k); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = colour;
    for (const [lw, a] of passes) { c.lineWidth = lw / k; c.globalAlpha = a * alpha; c.setLineDash([]); c.stroke(done); if (tip) { c.setLineDash([at - tip.from, 1e5]); c.stroke(tip.path); } }
    c.restore(); c.globalAlpha = 1;
  }
  function glow(x, y, r, rgb, a) {
    if (a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); for (const [k, v] of [[0, 1], [.35, .52], [.7, .13], [1, 0]]) g.addColorStop(k, `rgba(${rgb},${a * v})`); c.fillStyle = g; c.fillRect(0, 0, W, HC);
  }
  function shade(from, to, a) {
    if (a <= 0) return; const g = c.createLinearGradient(0, from, 0, to); for (const k of [0, .25, .5, .75, 1]) g.addColorStop(k, `rgba(16,9,4,${a * (1 - ease(k))})`); c.fillStyle = g; c.fillRect(0, Math.min(from, to), W, Math.abs(to - from));
  }
  function shades(s) { shade(0, H * key(SHADE.topReach, s, true), key(SHADE.top, s, true)); shade(HC, HC - H * .34, key(SHADE.bottom, s, true)); }

  // ---- scenes ----
  const WIDE = .81;                                                 // the dish fills this much of its square picture (frames 44 and later)
  const zoom = s => key(V.zoom, s, true);
  const dishSide = s => lerp(plateRect(zoom(s))[3] * (P ? .5495 : .76), key(V.dish, s, true) * (P && W / H > .6 ? .86 : 1) * U / WIDE, ease(ramp(s, 1.9, 2.4)));      // locked to the desk picture first, then its own size
  const creamAt = s => ease(Math.max(st.cream, ramp(s, ...AT.cream))), modelY = () => P ? Y(W / H > .6 ? 428 : 452) : Math.min(Y(668), H - 212 * U), modelSize = () => (P ? 330 : H < 500 ? 520 : 600) * U;
  const boxAt = s => { const g = ease(ramp(s, ...AT.boxGrow)), w = lerp(V.box[0], V.box[2], g) * U, h = lerp(V.box[1], V.box[3], g) * U; return [W / 2 - w / 2, Y(V.boxY) - h / 2, w, h]; };
  const reelAt = s => { const q = ramp(s, ...AT.reel) * 6, i = Math.min(5, Math.floor(q)); return i + ease(ramp(q - i, .3, 1)); };
  const deskRect = s => {
    const r = plateRect(lerp(1, 1.26, ease(ramp(s, AT.heat[0], AT.deskOff[1] + .1))), ...V.deskFocus);
    if (P) r[1] -= Math.min(Math.max(0, (r[3] - H) / 2), H * .16) * ease(ramp(s, AT.open[1], AT.open[1] + .6));      // tablets: lift the dish clear of the text panel
    return r;
  };

  function hero(s) {
    const a = 1 - ease(ramp(s, ...AT.plateOff)), r = plateRect(zoom(s));
    if (s < FRAME.drop[0][0]) { plate('light', lerp(st.light, 6, ease(ramp(s, 0, .2))), a, r, true); plate('drop', 0, a * ease(ramp(s, .08, .24)), r); } else plate('drop', key(FRAME.drop, s), a, r);
    shades(s); const [x, yy] = !P ? [W * .8, H / 2] : W / H > .6 ? [W * .56, H * .9] : [W * .69, 150 * U + W * .21];      // a soft dark patch, so the lines of the cutting mat do not run through the text
    c.save(); c.translate(x, yy); c.scale(1, .5); glow(0, 0, P ? 190 * U : W * .23, '16,9,4', .62 * (1 - ramp(s, .2, .6))); c.restore();
  }

  function dishScene(s, now) {                                      // the dish turning, the hand, the dish in the box
    const t = (now - st.nod) / 1000, nod = t < .9 && s > AT.handUp[0] && s < AT.handDown[1] ? Math.sin(t / .9 * Math.PI * 2) * Math.exp(-t * 2.2) : 0;
    const hand = ease(ramp(s, ...AT.handUp)) * (1 - ease(ramp(s, ...AT.handDown))), cx = W / 2, cy = Y(key(V.dishY, s, true)), len = dishSide(s), w = HAND.w * len * WIDE;
    const part = (f, a = 1) => { const p = hand > 0 && a > 0 && Frames.pic(`img/hand-${f}.webp`); if (p && p.bmp) { const h = w * p.h / p.w; c.globalAlpha = a; c.drawImage(p.bmp, cx - w * HAND.x, cy - h * HAND.y + (1 - hand) * H * .72, w, h); c.globalAlpha = 1; } };
    c.save(); if (nod) { c.translate(cx, cy + 520 * U); c.rotate(nod * .035); c.translate(-cx, -cy - 520 * U + nod * 26 * U); }
    part('open'); part('back', ease(ramp(hand, .55, 1))); cutout('dish', key(FRAME.dish, s), cx, cy, len, ease(ramp(s, ...AT.dishOn)), key(SHADE.dish, s)); part('shade', ease(ramp(hand, .8, 1))); part('front'); c.restore();
    if (P && hand > 0) shade(HC, HC - H * .42, .92 * hand);         // phones: the text stands on the sleeve
  }

  function words(s) {                                               // "So advanced," and the phrase that runs behind the dish
    const L = V.label, F = V.phrase, off = 1 - ramp(s, ...AT.phraseOff); if (s < AT.label[0] || off <= 0) return;
    const x = P ? X(L[0]) : side, small = ease(ramp(s, ...AT.phraseSmall)), big = fit('it’s hands-free', W - 2 * side), above = P ? F[2] - 14 - .78 * big / U : L[2], y = lerp(lerp(L[1], above, ease(ramp(s, ...AT.labelUp))), L[3], small);
    text('SO ADVANCED,', x - (1 - ease(ramp(s, ...AT.label))) * 24 * U, Y(y) + V.labelSize * .35 * U, V.labelSize * U, { alpha: .7 * ramp(s, ...AT.label) * off });
    const size = Math.exp(lerp(Math.log(big), Math.log(F[4] * U), small)), go = ease(ramp(s, ...AT.phraseIn));
    text('it’s hands-free', lerp(lerp(W * 1.04, side, go), x, small), Y(lerp(F[2], F[3], small)), size, { alpha: ramp(s, AT.phraseIn[0], AT.phraseIn[0] + .15) * off });
  }

  function coverType(x, y, w, k) {                                  // the magazine cover, set in a 557 x 720 box; k = 1 when it has left
    if (k >= 1) return; const z = w / 557, a = 1 - ease(ramp(k, 0, .6)), o = { font: SERIF, weight: 400, track: 0 }, size = fit('DIRT', 500, SERIF, 400, 0), cap = size * .7;
    const m = P ? 1.36 : 1, t = (str, tx, ty, sz, align = 'left') => text(str, tx, ty, sz < 16 ? sz * m : sz, { ...o, alpha: a, align });
    c.save(); c.translate(x, y); c.scale(z, z); let lx = 28;
    for (let i = 0; i < 4; i++) { text('DIRT'[i], lx, 22 + cap - ease(ramp(k, i * .09, .68 + i * .09)) * (cap + 60), size, o); lx += c.measureText('DIRT'[i]).width; }
    t('Issue no. 00020', 527, 48 + cap, 15, 'right'); t('20', 475, 299, 44, 'center'); ['things you', 'can put in', 'a dish'].forEach((l, i) => t(l, 475, 323 + i * 17 * (P ? 1.1 : 1), P ? 13 : 14, 'center'));
    t('We’re finally', 40, 392, 29); t('Baked!', 92, 440, 52); t('Pello comes out of the kiln...', 40, 476, 15); t('and straight onto a desk.', 40, 476 + 20 * m, 15);
    t('PELLO-1', 527, P ? 587 : 596, 26, 'right'); t('An open-top vessel designed', 527, P ? 612 : 619, 13, 'right'); t('to be found in the dark.', 527, 635, 13, 'right'); t('No 7', 87, 652, 26, 'center');
    c.globalAlpha = a; c.strokeStyle = c.fillStyle = CREAM; c.lineWidth = 1; c.strokeRect(424, 250, 103, 126); c.beginPath(); c.arc(87, 643, 46, 0, 7); c.stroke();
    for (let bx = 380, i = 0; bx < 526; i++) { const bw = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1][i * 7 % 10]; c.fillRect(bx, 652, bw, 32); bx += bw + [2, 1, 2, 3, 1][i % 5]; }
    c.restore(); c.globalAlpha = 1;
  }

  function box(s) {                                                 // selection box, picture reel, magazine cover
    if (s < AT.boxDraw[0] || s > AT.open[1]) return;
    const [x, y, w, h] = boxAt(s), g = V.gap * U, ix = x + g, iy = y + g, iw = w - 2 * g, ih = h - 2 * g, pic = ease(ramp(s, ...AT.picture)), open = ramp(s, ...AT.open), off = 1 - ramp(s, 13.15, 13.45), p = ease(ramp(s, ...AT.boxDraw));
    if (pic > 0) {
      const r = reelAt(s), oh = ease(ramp(open, 0, .55)), cw = lerp(iw, W, ease(ramp(open, .2, 1))), ch = lerp(ih, 2 * HC, oh), cy = lerp(iy + ih / 2, H / 2, oh);
      c.save(); c.beginPath(); c.rect(W / 2 - cw / 2, cy - ch / 2, cw, ch); c.clip(); if (pic < 1) { c.beginPath(); c.arc(W / 2, iy + ih / 2, pic * Math.hypot(iw, ih) / 2, 0, 7); c.clip(); }      // the first picture opens out of the dish, like a lens
      for (let j = Math.floor(r); j <= Math.ceil(r); j++) {
        const dx = (j - r) * iw; if (j < 6) { photo(`img/reel/${j + 1}.webp`, ix + dx, iy, iw, ih, 1, lerp(1.14, 1, pic)); continue; }
        const a = 1 - ramp(s, ...AT.coverType); c.save(); if (dx) { c.beginPath(); c.rect(ix + dx, iy, iw, ih); c.clip(); }      // the cover is the full desk picture seen through the box
        c.translate(dx, 0); plate('desk', key(FRAME.desk, s)); shades(s); c.fillStyle = `rgba(16,9,4,${.16 * a})`; c.fillRect(ix, iy, iw, ih);
        const dim = c.createLinearGradient(ix, 0, ix + iw, 0); [[0, .6], [.42, .56], [.64, .2], [.8, .46], [1, .46]].forEach(([at, v]) => dim.addColorStop(at, `rgba(16,9,4,${v * a})`)); c.fillStyle = dim; c.fillRect(ix, iy, iw, ih);      // keeps the small lines readable on the white cup
        coverType(ix, iy, iw, 1 - a); c.restore();
      }
      c.restore(); if (V.thumb) thumbs(s, r, ix, iy, iw);
    }
    const a = .75 * off; dashes(x, y, x + w, y, a, p); dashes(x + w, y, x + w, y + h, a, p); dashes(x + w, y + h, x, y + h, a, p); dashes(x, y + h, x, y, a, p);
    const ring = p * (1 - ramp(s, ...AT.circleOff)), R = V.ring * U, cy = y + h / 2;
    if (ring > 0) {
      c.globalAlpha = ring * .45; c.strokeStyle = CREAM; c.lineWidth = 1; c.setLineDash([3, 3]); c.beginPath(); c.arc(W / 2, cy, R, -Math.PI / 2, Math.PI * (2 * p - .5)); c.stroke(); c.setLineDash([]); c.globalAlpha = ring * .75; c.beginPath();
      for (const [vx, vy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { c.moveTo(W / 2 + vx * (R - 4), cy + vy * (R - 4)); c.lineTo(W / 2 + vx * (R + 4), cy + vy * (R + 4)); } c.stroke();
    }
    c.globalAlpha = p * off; c.fillStyle = CREAM; c.beginPath(); c.arc(x + w - 20 * U, y + 20 * U, 4.5 * U, 0, 7); c.fill(); c.globalAlpha = 1;
  }
  function thumbs(s, r, ix, iy, iw) {                               // the waiting pictures on a line left and right of the box
    const a = ramp(s, AT.thumbs[0], AT.thumbs[1]) * (1 - ramp(s, AT.thumbs[2], AT.thumbs[3])) * .5; if (a <= 0) return;
    const tw = V.thumb[0] * U, th = V.thumb[1] * U, y = Y(V.thumb[2]), step = tw + V.thumb[3] * U, right = W / 2 + 301 * U, left = W / 2 - 301 * U;
    for (const dir of [1, -1]) {
      c.save(); c.beginPath(); dir > 0 ? c.rect(right, y, W - right, th) : c.rect(0, y, left, th); c.clip();
      for (let j = 0; j < 7; j++) {
        const d = (j - r) * dir, x = dir > 0 ? right + (d - 1) * step : left - tw - (d - 1) * step; if (d <= 0 || x > W || x + tw < 0) continue;
        if (j < 6) { photo(`img/reel/${j + 1}.webp`, x, y, tw, th, a); continue; }
        c.save(); c.beginPath(); c.rect(x, y, tw, th); c.clip(); c.save(); c.translate(x, y); c.scale(tw / iw, tw / iw); c.translate(-ix, -iy); plate('desk', 0); c.restore();
        coverType(x, y, tw, 0); c.globalAlpha = 1 - a; c.fillStyle = DARK; c.fillRect(x, y, tw, th); c.restore();
      }
      c.restore();
    }
  }

  function desk(s) {                                                // the open desk, then the same desk seen by its heat
    const a = 1 - ease(ramp(s, ...AT.deskOff)); if (s <= AT.open[1] || a <= 0) return; const r = deskRect(s), k = ramp(s, ...AT.heat); c.save(); c.globalAlpha = a;
    if (k < 1) plate('desk', key(FRAME.desk, s), 1, r);
    const p = k > 0 && Frames.pic(`img/seq/heat/${Frames.shape}.webp`);
    if (p && p.missing) { c.save(); c.beginPath(); c.rect(0, HC * (1 - k), W, HC); c.clip(); missing(0, 0, W, HC, 'heat'); c.restore(); }
    else if (p && p.bmp && k >= 1) c.drawImage(p.bmp, ...r);
    else if (p && p.bmp) {                                          // wipes in from the bottom up with a soft edge
      const soft = HC * .3, line = lerp(HC, -soft, ease(k)), g = mc.createLinearGradient(0, line, 0, line + soft); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000');
      mc.setTransform(DPR, 0, 0, DPR, 0, 0); mc.globalCompositeOperation = 'copy'; mc.drawImage(p.bmp, ...r); mc.globalCompositeOperation = 'destination-in'; mc.fillStyle = g; mc.fillRect(0, 0, W, HC); c.drawImage(mask, 0, 0, W, HC);
    }
    shades(s); c.restore();
  }

  function drawings(s) {                                            // orange sketches behind feature three
    const go = ramp(s, ...AT.sketches), left = 1 - ramp(s, 20.5, 21); if (go <= 0 || left <= 0) return; const shift = P ? 0 : 227 * U * ease(ramp(s, ...AT.circleHome));
    for (const [n, x, y, w, a, b] of SKETCH.film[P ? 'p' : 'l']) sketch(n, X(x) - shift, Y(y), w * U, ramp(go, a, b), '#E0602A', left * (1 - .75 * ramp(go, b + .08, b + .3)), [[1.1, .7]]);
  }
  const markAt = () => { const w = P ? V.word * W / 390 : W - 2 * side, k = w / 444.6, x = (W - w) / 2; return { x, y: H / 2 - 50 * k, k, ox: x + 392.1 * k, R: 52.5 * k, r: 24 * k }; };
  const dishInDesk = () => plateRect()[3] * (P ? .1533 : .212);     // radius of the dish in the first flipdown picture
  function circles(s) {                                             // drawn circles -> the O of the wordmark -> a round window onto the desk
    if (s < AT.circles[0] || s >= AT.windowOpen[1]) return;
    const on = ease(ramp(s, ...AT.circles)), rd = ease(ramp(s, ...AT.round)), home = ease(ramp(s, ...AT.circleHome)), grow = ease(ramp(s, ...AT.circleGrow)), drop = ease(ramp(s, ...AT.circleDrop)), M = markAt(), L = V.circle, N = V.circleHome, left = 1 - ramp(s, 21.4, 21.7);
    const x = lerp(lerp(lerp(X(L[0]), X(N[0]), home), M.ox, grow), W / 2, drop), y = lerp(lerp(lerp(Y(L[1]), Y(N[1]), home), H / 2, grow), H / 2, drop), R = lerp(lerp(L[2] * U, M.R, grow), dishInDesk(), drop), r = lerp(L[3] * U, M.r, grow);
    const word = ramp(s, ...AT.word) * left; if (word > 0) { c.save(); c.globalAlpha = .12 * word; c.fillStyle = CREAM; c.translate(M.x, M.y); c.scale(M.k, M.k); c.fill(MARK, 'evenodd'); c.restore(); }
    const o = { k: lerp(.9, ROUND, rd), tall: lerp(1.16, 1, rd), alpha: on * .9, handles: left }, faint = .17 * on * left;
    for (const q of [-R, -r, r, R]) { dashes(x + q, 0, x + q, HC, faint); dashes(0, y + q * o.tall, W, y + q * o.tall, faint); }
    const fill = ramp(s, ...AT.windowFill), open = ramp(s, ...AT.windowOpen), hole = lerp(R, Math.hypot(W, HC) * .56, open * open);
    if (fill > 0) { c.save(); c.beginPath(); c.arc(x, y, hole, 0, 7); c.clip(); c.globalAlpha = fill; plate('flipdown', 0); shades(s); c.restore(); }
    nodes(x, y, hole, { ...o, alpha: o.alpha * (1 - ramp(open, 0, .4)) }); nodes(x, y, r, { ...o, alpha: o.alpha * left });
  }
  const flipAt = s => Math.max(st.flip * ramp(s, 23.8, 24.1), ramp(s, ...AT.forcedFlip));      // scrolling on (or back) finishes the flip by itself
  function back(s) {                                                // desk from above, flip, rim, grain
    if (s < AT.windowOpen[1] || s > AT.clayOut[0] - .05) return;
    if (s < 23.8) plate('flipdown', key(FRAME.flipdown, s)); else if (s < FRAME.rim[0][0]) plate('flip', flipAt(s) * 23, 1, plateRect(), st.flip > 0 && st.flip < 1);
    if (s > 25.2 && s < AT.grain[1]) plate('rim', key(FRAME.rim, s), ramp(s, 25.2, FRAME.rim[0][0]));      // the macro dish is rougher and darker, so it fades in over the last flip picture
    if (s > AT.grain[0]) plate('grain', st.grain, ease(ramp(s, ...AT.grain)) * (1 - ramp(s, AT.clayIn[1], AT.clayOut[0] - .05)), plateRect(), true);
    if (s > AT.grain[0] && s < AT.clayOut[0]) { const v = Math.round(st.grain / 11 * 92 * ramp(s, ...AT.grain)); c.globalCompositeOperation = 'color-dodge'; c.fillStyle = `rgb(${v},${v},${v})`; c.fillRect(0, 0, W, HC); c.globalCompositeOperation = 'source-over'; }      // rough clay throws so much shadow that the picture needs more light
    shades(s);
  }

  function leaves(a, now, edge) {                                   // leaf shadows on the cream page, swaying
    if (a <= 0) return; const t = now / 1000; c.save(); c.beginPath(); c.rect(0, 0, W, edge); c.clip(); c.globalCompositeOperation = 'multiply';
    [['leaf-1', W * 1.02, H * .02, Math.max(W * .78, H * .9), .035, .46], ['leaf-2', W * .98, H * .95, Math.max(W * .6, H * .8), .045, .37]].forEach(([n, x, y, w, sway, speed], i) => {
      const p = Frames.pic(`img/${n}.webp`); if (!p.bmp) return; const h = w * p.h / p.w;
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * speed + i * 2) * sway); c.globalAlpha = a * (.8 + .2 * Math.sin(t * .6 + i)); c.drawImage(p.bmp, -w * .86, i ? -h * .7 : -h * .2, w, h); c.restore();
    });
    c.restore(); c.globalAlpha = 1;
  }

  const mix = (a, b, k) => { const n = [a, b].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return n[0].map((v, i) => Math.round(lerp(v, n[1][i], k))); };
  function turnAt(y) {                                              // the dish rolls over and back a whole number of times between the reviews and the finale
    const from = D.reviews - H * .1, to = D.finale - H * .4, turns = Math.max(1, Math.round((to - from) / H * .24)); return 89 + 45 * Math.cos(clamp((y - from) / (to - from)) * turns * Math.PI * 2);
  }
  function page(y, now) {                                           // after the film: cream page, reviews with the turning dish, finale
    const edge = clamp(D.reviews - y, 0, HC); c.fillStyle = CREAM; c.fillRect(0, 0, W, edge); leaves(1, now, edge); if (edge >= HC) return;
    const f = (y - D.finale) / H, night = ease(ramp(f, .3, .8)), gone = ease(ramp(f, .3, .72)), col = mix(MODEL_COLOUR[st.modelFrom], MODEL_COLOUR[st.model], st.modelMix);
    c.save(); c.beginPath(); c.rect(0, edge, W, HC); c.clip(); c.fillStyle = `rgb(${mix(DARK, '#0B0706', night)})`; c.fillRect(0, 0, W, HC); glow(W / 2, edge - H * .12, Math.max(W * .5, H * .75), '168,84,36', .58 * (1 - night));
    if (f < .74) { const cy = H / 2 + Math.max(0, D.reviews - y) - (P && y < D.gallery + H ? Math.max(0, y - D.reviews - H * .06) - 34 * U : 0) + gone * (modelY() + (P ? 20 : 36) * U - H / 2); c.save(); c.translate(W / 2 - 6 * U * gone, cy); c.rotate(-.3 * gone); cutout('dish', f > -.4 ? lerp(134, 117, gone) : turnAt(y), 0, 0, lerp((P ? 250 : 390) * U / WIDE, modelSize() * .537, gone), y < D.gallery + H ? 1 - ramp(y, D.gallery, D.gallery + H * .2) : ramp(f, -1.3, -1.1) * (1 - ramp(f, .68, .74))); c.restore(); }      // on phones it scrolls off with the title, so no review runs over it
    if (f > .3) {
      c.translate(0, -Math.max(0, y - (D.finaleEnd - H))); glow(W / 2, H * .26, Math.max(W * .42, H * .6), col, .2 * night); c.globalCompositeOperation = 'lighter';
      for (const [n, x, yy, w, a, b] of SKETCH.finale[P ? 'p' : 'l']) if (H > 500 || n !== 'turn') sketch(n, X(x), Y(yy), w * U, ramp(ramp(f, .45, 1.5), a, b), `rgb(${col})`, night * (H < 500 ? .5 : 1), [[7, .05], [3.2, .1], [1.15, .42]]);
      c.globalCompositeOperation = 'source-over'; cutout(`model-${st.model + 1}`, st.modelPos, W / 2, modelY(), modelSize(), st.modelPos > 0 ? ramp(f, .66, .72) : 0);      // it takes over from the dish in mid turn
    }
    c.restore();
  }

  function loader() {                                               // green, a circle draws itself, the dish fills it, then it opens onto the desk
    const p = st.load, k = st.reveal, r = (P ? .151 : .209) * plateRect()[3], q = r + 8, x = W / 2, y = H / 2, open = ramp(k, .3, 1);
    c.fillStyle = '#3F5A3C'; c.fillRect(0, 0, W, HC); c.strokeStyle = c.fillStyle = CREAM; c.lineWidth = 1; c.setLineDash([4, 4]); c.beginPath(); c.arc(x, y, q, -Math.PI / 2, Math.PI * (2 * p - .5)); c.stroke(); c.setLineDash([]);
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([vx, vy], i) => {
      if (p <= i * .25) return; const px = x + vx * q, py = y + vy * q, l = Math.min(1, (p - i * .25) * 6) * 46 * U; c.fillRect(px - 4, py - 4, 8, 8);
      c.beginPath(); c.moveTo(px - vy * l, py - vx * l); c.lineTo(px + vy * l, py + vx * l); c.stroke(); for (const d of [-1, 1]) { c.beginPath(); c.arc(px + vy * l * d, py + vx * l * d, 2.5, 0, 7); c.fill(); }
    });
    if (k > 0) { c.save(); c.beginPath(); c.arc(x, y, lerp(r, Math.hypot(W, HC) * .56, open * open * open), 0, 7); c.clip(); c.globalAlpha = ease(ramp(k, 0, .35)); plate('light', 6); c.globalAlpha = open; shades(0); c.restore(); }
  }

  function draw(s, y, now) {
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (st.reveal < 1) return loader(); if (s >= END) return page(y, now);
    const cream = creamAt(s); c.fillStyle = DARK; c.fillRect(0, 0, W, HC); glow(-W * .04, H * 1.02, Math.max(W * .62, H * .85), '176,88,34', s > 29 ? .34 : .62);
    if (s < AT.plateOff[1]) hero(s); if (s < 9.2) words(s); if (s > AT.dishOn[0] && s < AT.picture[1]) dishScene(s, now); box(s); if (s >= 9.2) words(s);
    desk(s); drawings(s); circles(s); back(s);
    if (cream > 0) { c.globalAlpha = cream; c.fillStyle = CREAM; c.fillRect(0, 0, W, HC); c.globalAlpha = 1; leaves(cream, now, HC); }
  }

  // Which pictures are needed around a position, and how many screens away they are.
  const USE = [['light', -1, .3], ['drop', .2, 1.95], ['dish', .5, 8.8], ['desk', 11.2, 18.6], ['flipdown', 21.6, 23.85], ['flip', 23.75, 25.45], ['rim', 25.15, 27.2], ['grain', 26.75, 29.7], ['micro', 26.75, 29]];
  function plan(s, y) {
    const q = s < END ? s : Math.max(END, y / H), out = [];
    const add = (name, pos, a, b) => { const dist = q < a ? a - q : q > b ? (q - b) * 2 : 0; if (dist < 3.2) { const S = Frames.set(name); out.push({ set: S, pos: Frames.scaled(S, pos), dist }); } };
    for (const [n, a, b] of USE) add(n, n === 'light' ? st.light : n === 'flip' ? flipAt(s) * 23 : n === 'grain' || n === 'micro' ? st.grain : key(FRAME[n], s), a, b);
    add('dish', y < D.reviews - H ? 30 : y > D.finale ? 125 : turnAt(y), D.reviews / H - 1, D.finale / H + .75); [0, 1, 2].forEach(i => add('model-' + (i + 1), i === st.model ? st.modelPos : 0, D.finale / H + (i === st.model ? .5 : .7), D.finaleEnd / H));
    return out;
  }
  const ready = (s, y) => plan(s, y).every(({ set: S, dist }) => dist > 0 || S.missing || S.f.some(f => f.bmp));
  const PICS = [[2.5, 8, ['hand-open', 'hand-back', 'hand-shade', 'hand-front']], [6.5, 14, ['reel/1', 'reel/2', 'reel/3', 'reel/4', 'reel/5', 'reel/6']], [13.5, 18.6, ['heat']], [28, 99, ['leaf-1', 'leaf-2']]];
  const preload = s => PICS.forEach(([a, b, l]) => s > a && s < b && l.forEach(n => Frames.pic(`img/${n === 'heat' ? 'seq/heat/' + Frames.shape : n}.webp`)));

  function underside(s) {                                           // where the typed message sits: set, position in it, opacity
    if (s < AT.windowFill[0] || s >= 25.2) return null; return s < 23.8 ? ['flipdown', key(FRAME.flipdown, s), ramp(s, ...AT.windowFill)] : ['flip', flipAt(s) * 23, 1];
  }
  return { st, resize, draw, plan, ready, preload, plateRect, flipAt, underside, settle, fit, creamAt, setMoving: v => { moving = v; }, get dims() { return { W, H, P, U, side }; } };
})();
