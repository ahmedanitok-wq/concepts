// Every scent, size and price in the shop comes from here. All invented.
// room: [x, y, width, height] on the 12 x 8 floor plan. doors: [x, y, 'h' or 'v'] gaps in the walls.
const SIZES = [10, 50, 100];
const FAMILIES = ['Green', 'Floral', 'Woody'];
const SCENTS = [
  { id: 'glasshouse', name: 'Glasshouse', family: 'Green', price: { 10: 34, 50: 112, 100: 168 }, room: [0, 0, 3, 5],
    line: 'Tomato leaves, warm glass and wet soil.',
    text: 'You open the door in April and the air is already summer. Glasshouse starts sharp and green, like a tomato stem you have just snapped. It dries down to damp earth and old wooden staging.',
    notes: { top: ['Tomato leaf', 'Bergamot'], heart: ['Fig leaf', 'Geranium'], base: ['Vetiver', 'Wet soil'] },
    wear: 'Lasts about five hours. Stays close to the skin.', related: ['larder', 'library'], paper: '#C6CEB6', ink: '#2A1A12' },
  { id: 'larder', name: 'Cold Larder', family: 'Green', price: { 10: 34, 50: 112, 100: 168 }, room: [0, 5, 3, 3],
    line: 'Quince and bay leaf on a stone shelf.',
    text: 'The larder faces north and never warms up. Quinces sit on the slab until Christmas and scent the whole passage. This one is crisp and a little bitter, with cool stone underneath.',
    notes: { top: ['Quince', 'Lemon balm'], heart: ['Bay leaf', 'Green apple'], base: ['Cold stone', 'Oakmoss'] },
    wear: 'Lasts about five hours. Good in hot weather.', related: ['glasshouse', 'linen'], paper: '#E2DCBC', ink: '#2A1A12' },
  { id: 'linen', name: 'Linen Room', family: 'Floral', price: { 10: 32, 50: 105, 100: 158 }, room: [3, 4, 4, 4],
    line: 'Ironed sheets, dried iris and soap.',
    text: 'Sheets come off the line, get ironed, and go on the shelf with a bag of iris root between them. Linen Room is the quietest of the six. People will think you just smell clean.',
    notes: { top: ['Ironed cotton', 'Pear'], heart: ['Iris', 'White lilac'], base: ['White musk', 'Sandalwood'] },
    wear: 'Lasts about six hours. Soft enough for work.', related: ['larder', 'music'], paper: '#F3F2EE', ink: '#2A1A12' },
  { id: 'music', name: 'Music Room', family: 'Floral', price: { 10: 38, 50: 126, 100: 189 }, room: [7, 0, 5, 5],
    line: 'A dark rose left on top of the piano.',
    text: 'Someone cut the roses on Sunday and forgot them. By Thursday they smell of honey, pepper and polish. Music Room is a deep rose with beeswax under it, and no sugar.',
    notes: { top: ['Pink pepper', 'Raspberry leaf'], heart: ['Damask rose', 'Peony'], base: ['Beeswax', 'Amber'] },
    wear: 'Lasts about eight hours. One spray is enough.', related: ['linen', 'bootroom'], paper: '#D8BDB3', ink: '#2A1A12' },
  { id: 'library', name: 'Library', family: 'Woody', price: { 10: 38, 50: 126, 100: 189 }, room: [3, 0, 4, 4],
    line: 'Cedar shelves, black tea and old paper.',
    text: 'It rains, the lamp is on, and the tea has gone cold beside you. Library opens with bitter orange and strong black tea. Give it an hour and you get cedar, tobacco and the inside of an old book.',
    notes: { top: ['Black tea', 'Bitter orange'], heart: ['Cedar', 'Tobacco leaf'], base: ['Old paper', 'Vanilla pod'] },
    wear: 'Lasts about eight hours. Best from October.', related: ['music', 'glasshouse'], paper: '#C79E6C', ink: '#2A1A12' },
  { id: 'bootroom', name: 'Boot Room', family: 'Woody', price: { 10: 38, 50: 126, 100: 189 }, room: [7, 5, 5, 3],
    line: 'Wet leather, oak and a fire two rooms away.',
    text: 'Coats dripping on their hooks, mud on the flags, and smoke coming through from the next room. Boot Room is the darkest scent we make. It is dry, smoky and very good on wool.',
    notes: { top: ['Juniper', 'Cold air'], heart: ['Leather', 'Birch smoke'], base: ['Oak', 'Moss'] },
    wear: 'Lasts about nine hours. Clings to coats and scarves.', related: ['music', 'linen'], paper: '#4A4034', ink: '#EDE9E0' },
];
// Free Unsplash photos, all put through the same walnut and limewash treatment
const PHOTOS = {
  glasshouse: ['1772907952251-09e722aafa6a', 'Christopher Stites', 'z2XL3K7aPWs', 'A path between plant beds in an old greenhouse'],
  larder: ['1794138803882-9d1a95c0673d', 'Mencu Lavinia', 'wy_ZKT_9g5w', 'Quinces in low light'],
  linen: ['1634665810235-011d663754e7', 'Kateryna Hliznitsova', '2NDtPNiLcD0', 'Folds in a linen sheet'],
  music: ['1778683910903-566104988350', 'Katya Azimova', 'TnIpkrxS1NM', 'An open peony against a dark background'],
  library: ['1722977735215-d28f2ac6efba', 'Pavlo Semeniuk', 'nrkUGm7azfU', 'Old books stacked on a shelf'],
  bootroom: ['1563433337461-5b65f0834f3a', 'rupixen', 'XWb9XxtMucY', 'Laces on a brown leather shoe'],
  doorway: ['1776707743499-fc4d71697299', 'Aleksandrs Zeltisevs', 'veg29QxFKXI', 'A doorway in a stone wall'],
  pour: ['1610547939489-73202bc6afda', 'Fulvio Ciccolo', 'Pmkq0yZ80-4', 'Hands pouring oil from a brown bottle'],
};
const photo = (key, sizes = '50vw') => {
  const [id, by, link, alt] = PHOTOS[key];
  const url = w => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&sat=-70&duotone=2E1C14,DDE2E0&duotone-alpha=55`;
  return `<figure class="photo fade"><img src="${url(1200)}" srcset="${[600, 1200, 2000].map(w => url(w) + ' ' + w + 'w').join(', ')}" sizes="${sizes}" alt="${alt}" loading="lazy"><figcaption>Photo: <a href="https://unsplash.com/photos/${link}">${by}</a></figcaption></figure>`;
};
const scent = id => SCENTS.find(s => s.id === id);
const money = n => '£' + n.toLocaleString('en-GB');
// The floor plan as line art, with one room filled in if asked
const planSVG = (on, w = .09) => `<svg viewBox="-.1 -.1 12.2 8.2" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="${w}">${
  SCENTS.map(s => `<rect x="${s.room[0]}" y="${s.room[1]}" width="${s.room[2]}" height="${s.room[3]}"${s.id === on ? ' fill="currentColor"' : ''}/>`).join('')}</g></svg>`;

if (typeof module !== 'undefined') { // node data.js checks the data
  const a = require('assert');
  a.equal(SCENTS.reduce((t, s) => t + s.room[2] * s.room[3], 0), 96, 'rooms must fill the plan');
  const nextDoor = ([x, y, w, h], [X, Y, W, H]) => {
    const ox = Math.min(x + w, X + W) - Math.max(x, X), oy = Math.min(y + h, Y + H) - Math.max(y, Y);
    return (ox === 0 && oy > 0) || (oy === 0 && ox > 0);
  };
  for (const s of SCENTS) {
    a(FAMILIES.includes(s.family)); a(SIZES.every(z => s.price[z] > 0)); a(s.price[10] < s.price[50] && s.price[50] < s.price[100]);
    a.equal(s.related.length, 2); a(s.related.every(r => nextDoor(s.room, scent(r).room)), s.id + ': related rooms must share a wall');
  }
  console.log('data ok');
}
