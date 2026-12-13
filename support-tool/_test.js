// node sites/support-tool/_test.js  (checks the sorting rules inside index.html)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/index.html', 'utf8').match(/<script id="sorter">([\s\S]*?)<\/script>/)[1];
const { sort, TRAYS } = new Function(src + ';return {sort,TRAYS}')();
const cases = [
  ['I was charged twice for order 20391 today', 'Payments', 'Urgent'],
  ['my card keeps getting declined', 'Payments', 'Soon'],
  ['can you send me an invoice? no rush', 'Payments', 'Can wait'],
  ['WHERE IS MY ORDER!!! still waiting', 'Deliveries', 'Urgent'],
  ['where is my package', 'Deliveries', 'Soon'],
  ['Do you deliver to Norway?', 'Deliveries', 'Can wait'],
  ['I never received my order', 'Deliveries', 'Soon'],
  ['the mug arrived broken', 'Returns', 'Soon'],
  ['these shoes dont fit, can I return them', 'Returns', 'Soon'],
  ['you sent the wrong size and I want a refund', 'Returns', 'Soon'],
  ['i cant log in', 'Sign-in', 'Soon'],
  ['I forgot my password', 'Sign-in', 'Soon'],
  ['someone has hacked my account', 'Sign-in', 'Urgent'],
  ['the app crashes when I open it', 'Faults', 'Soon'],
  ['your website is down', 'Faults', 'Soon'],
  ['the export returns an error', 'Faults', 'Soon'],
  ['the heater started smoking', 'Faults', 'Urgent'],
  ['the charger smells burnt, no rush', 'Faults', 'Urgent'],
  ['I want to cancel my subscription', 'Cancellations', 'Soon'],
  ['cancel my order please', 'Cancellations', 'Soon'],
  ['Not urgent, but please delete my account', 'Cancellations', 'Can wait'],
  ['thank you for the quick delivery, I love it', 'Everything else', 'Can wait'],
  ['what time do you close on Sunday', 'Everything else', 'Can wait'],
  ['how much is it for 20 people', 'Everything else', 'Can wait'],
  ['can I get a discount if we buy 40? no rush', 'Everything else', 'Can wait'],
  ['my discount code does not work', 'Payments', 'Soon'],
  ['order 20391 never arrived', 'Deliveries', 'Soon'],
  ['this is the worst company ever', 'Everything else', 'Soon'],
  ['asdfgh jkl qwerty', 'Everything else', 'Can wait'],
  ['🍕🍕🍕', 'Everything else', 'Can wait'],
  ['Hola, mi pedido no ha llegado', 'Everything else', 'Can wait'],
  ['hello', 'Everything else', 'Can wait'],
  ['my dog ate the instructions', 'Everything else', 'Soon'],
  ['I want to kill myself', 'Everything else', 'Urgent'],
];
let bad = 0;
for (const [t, tray, urg] of cases) {
  const r = sort(t);
  if (r.name !== tray || r.urgency !== urg) { bad++; console.log('WRONG', JSON.stringify(t), '->', r.name, r.urgency, '| wanted', tray, urg); }
}
TRAYS.forEach((t, i) => { const r = sort(t[2]); if (r.tray !== i) bad++; console.log(`${t[0]} -> ${r.name} / ${r.urgency}: ${r.reply}`); });
for (const t of ['', '   ', '\n\n']) assert.equal(sort(t), null);
for (const t of ['(', '\\', '$', '<b>hi</b>', '!!!!', 'a'.repeat(1e5), 'refund '.repeat(5000), '%s\0 ', null, undefined, 12]) assert.ok(sort(t).reply);
assert.match(sort('can I get a discount if we buy 40?').reply, /clear price/);
assert.equal(sort('Hi').sure, false); // a bare greeting must not flash a tray open while typing
// marks must sit on the real words, even with curly quotes
const s = 'I can’t log in'; assert.deepEqual(sort(s).marks.map(([a, b]) => s.slice(a, b)), ['log in']);
assert.match(sort('I was charged twice for order 20391, $84 each. Thanks, Dana').reply, /^Hi Dana,.*order 20391.*\$84/);
assert.match(sort('Please refund my order. Thanks').reply, /^Hello,/);
assert.equal(bad, 0, bad + ' wrong'); console.log('all good');
