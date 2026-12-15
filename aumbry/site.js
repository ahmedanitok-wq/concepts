// Header, footer, menu, bag and fades. Loaded on every page after data.js.
const $ = (q, el = document) => el.querySelector(q);
const bottle = (id, shot = 'front', sizes = '33vw', eager) =>
  `<img src="img/${shot}-${id}.webp" srcset="img/${shot}-${id}-600.webp 600w, img/${shot}-${id}.webp 1400w" sizes="${sizes}" width="1600" height="2000" alt="${shot === 'front' ? scent(id).name + ', an arched glass bottle with a walnut cap' : ''}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
const card = (s, sizes) => `<a class="card fade" href="product.html?scent=${s.id}" data-family="${s.family}">
  <span class="shots" style="view-transition-name:b-${s.id}">${bottle(s.id, 'front', sizes)}${bottle(s.id, 'angle', sizes)}</span>
  <span class="row"><strong>${s.name}</strong><span>from ${money(s.price[10])}</span></span><span class="soft">${s.line}</span></a>`;

const noteRows = n => [['Top', n.top], ['Heart', n.heart], ['Base', n.base]].map(([k, [a, b]]) => `<dt>${k}</dt><dd>${a}, ${b.toLowerCase()}</dd>`).join('');

// ---------- header, menu, footer
const page = document.body.dataset.page;
const link = (href, text, key) => `<a href="${href}"${page === key ? ' aria-current="page"' : ''}>${text}</a>`;
document.body.insertAdjacentHTML('afterbegin', `<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="mark" href="index.html">Aumbry</a>
  <nav aria-label="Main">${link('shop.html', 'Shop', 'shop')}${link('about.html', 'About', 'about')}</nav>
  <button class="menu-open" aria-haspopup="dialog">Menu</button>
  <button class="bag-open" aria-haspopup="dialog">Bag <span class="count"></span></button></header>`);
document.body.insertAdjacentHTML('beforeend', `
<footer><div><p class="concept">Concept project</p><p>Aumbry, its six perfumes and all prices are made up. Nothing here is for sale.</p></div>
  <nav aria-label="Footer">${link('index.html', 'Home', 'home')}${link('shop.html', 'Shop', 'shop')}${link('about.html', 'About', 'about')}</nav>
  <p class="soft">Bottles modelled and rendered for this project. Photos from Unsplash: ${
  Object.values(PHOTOS).map(([, by, l]) => `<a href="https://unsplash.com/photos/${l}">${by}</a>`).join(', ')}.</p></footer>
<dialog class="menu" aria-label="Menu"><div class="bar"><span class="mark">Aumbry</span><button data-close autofocus>Close</button></div>
  <nav aria-label="Phone menu">${link('shop.html', 'All six scents', 'shop')}${SCENTS.map(s => `<a href="product.html?scent=${s.id}">${s.name}</a>`).join('')}${link('about.html', 'About', 'about')}</nav></dialog>
<dialog class="bag" aria-labelledby="bag-title"><div class="bar"><h2 id="bag-title" tabindex="-1">Your bag</h2><button data-close>Close</button></div>
  <div class="bag-body"></div></dialog>`);
const menu = $('dialog.menu'), bag = $('dialog.bag'), body = $('.bag-body');
for (const d of [menu, bag]) d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
$('.menu-open').onclick = () => menu.showModal();
$('.bag-open').onclick = () => openBag();
matchMedia('(min-width: 761px)').addEventListener('change', e => e.matches && menu.close());
addEventListener('scroll', () => $('.top').classList.toggle('scrolled', scrollY > 40), { passive: true });

// ---------- bag: { "library-50": 2 }, kept in this browser
const KEY = 'aumbry-bag', MAX = 10;
let store; // used when the browser blocks storage
function read() {
  let raw = {};
  try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { raw = store || {}; }
  // drop anything that is not a real scent, size and amount
  return Object.fromEntries(Object.entries(raw).filter(([k, n]) => {
    const [id, ml] = k.split('-'); return scent(id)?.price[ml] && Number.isInteger(n) && n > 0 && n <= MAX;
  }));
}
function save(items) {
  store = items;
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: the bag lasts for this page only */ }
  draw();
}
const bagTotal = items => Object.entries(items).reduce((t, [k, n]) => { const [id, ml] = k.split('-'); return t + scent(id).price[ml] * n; }, 0);
function draw() {
  const items = read(), keys = Object.keys(items), n = keys.reduce((t, k) => t + items[k], 0);
  $('.count').textContent = n ? n : ''; $('.bag-open').setAttribute('aria-label', `Bag, ${n} ${n === 1 ? 'item' : 'items'}`);
  body.innerHTML = keys.length ? `<ul>${keys.map(k => {
    const [id, ml] = k.split('-'), s = scent(id);
    return `<li><a href="product.html?scent=${id}" tabindex="-1" aria-hidden="true"><img src="img/front-${id}-600.webp" alt="" width="600" height="750"></a>
      <div><a class="name" href="product.html?scent=${id}">${s.name}</a><span class="soft">${ml} ml</span>
      <div class="qty"><button data-k="${k}" data-d="-1" aria-label="One less ${s.name}, ${ml} ml"${items[k] === 1 ? ' disabled' : ''}>−</button><span aria-label="Quantity">${items[k]}</span><button data-k="${k}" data-d="1" aria-label="One more ${s.name}, ${ml} ml"${items[k] === MAX ? ' disabled' : ''}>+</button></div></div>
      <div class="end"><span class="price">${money(s.price[ml] * items[k])}</span><button class="text" data-k="${k}" data-d="0" aria-label="Remove ${s.name}, ${ml} ml">Remove</button></div></li>`;
  }).join('')}</ul><div class="sum"><p class="total"><span>Total</span><span>${money(bagTotal(items))}</span></p>
    <button class="buy" data-checkout>Check out</button><p class="note" role="status"></p></div>`
    : `<div class="empty"><p>Nothing in here yet.</p><a class="button" href="shop.html">See the six scents</a></div>`;
}
body.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if ('checkout' in b.dataset) { $('.note', body).textContent = 'This shop is a concept. No order was placed and no payment was taken.'; return; }
  const { k, d } = b.dataset, items = read();
  if (d === '0') delete items[k]; else items[k] = Math.min(MAX, Math.max(1, (items[k] || 0) + +d));
  save(items);
  // redrawing drops focus, so put it back where the person was
  (d === '0' ? $('#bag-title') : $(`button[data-k="${k}"][data-d="${d}"]:not(:disabled)`, body) || $(`button[data-k="${k}"]:not(:disabled)`, body)).focus();
});
function openBag() { draw(); bag.showModal(); $('#bag-title').focus(); }
function addToBag(id, ml) { const items = read(), k = `${id}-${ml}`; items[k] = Math.min(MAX, (items[k] || 0) + 1); save(items); openBag(); }
addEventListener('storage', e => e.key === KEY && draw());
addEventListener('pageshow', draw);

// ---------- gentle fade for images as they come into view
function fades() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.fade:not(.in)').forEach(el => io.observe(el));
}
