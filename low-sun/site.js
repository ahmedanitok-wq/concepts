// Reveal on scroll. Anything already on screen when the page opens is shown at once, so page changes never flash.
const waiting = document.querySelectorAll('[data-r]');
const seen = new IntersectionObserver(list => list.forEach(x => {
  if (x.isIntersecting) { x.target.classList.add('in'); seen.unobserve(x.target); }
}), { rootMargin: '0px 0px -8% 0px' });
const showNow = () => waiting.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in', 'now'); });
showNow();
addEventListener('pagereveal', showNow);
waiting.forEach(el => seen.observe(el));

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const change = fn => document.startViewTransition && !calm.matches ? document.startViewTransition(fn) : fn();

// Phone menu
const menu = document.querySelector('.menu');
document.querySelector('.menu-open').onclick = () => menu.showModal();
document.querySelector('.menu-close').onclick = () => menu.close();
matchMedia('(min-width: 701px)').onchange = e => e.matches && menu.close();

// Project filter. The choice is kept in the address, so Back returns to it.
const buttons = [...document.querySelectorAll('[data-filter]')];
if (buttons.length) {
  const apply = type => {
    const b = buttons.find(x => x.dataset.filter === type) || buttons[0], cards = [...document.querySelectorAll('.grid .card')];
    buttons.forEach(x => x.setAttribute('aria-pressed', x === b));
    cards.forEach(c => { c.hidden = b !== buttons[0] && c.dataset.type !== b.dataset.filter; if (!c.hidden) c.classList.add('in', 'now'); });
    document.querySelector('#count').textContent = `${cards.filter(c => !c.hidden).length} houses shown`;
  };
  if (location.hash) apply(location.hash.slice(1));
  buttons.forEach(b => b.onclick = () => {
    history.replaceState(null, '', b === buttons[0] ? location.pathname : '#' + b.dataset.filter);
    change(() => apply(b.dataset.filter));
  });
}

// Contact form. Nothing leaves the page.
const form = document.querySelector('#form'), thanks = document.querySelector('#thanks');
if (form) {
  form.onsubmit = e => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    thanks.querySelector('span').textContent = name && ', ' + name;
    form.reset(); form.hidden = true; thanks.hidden = false; thanks.focus();
  };
  document.querySelector('#again').onclick = () => { thanks.hidden = true; form.hidden = false; form.elements.name.focus(); };
}
