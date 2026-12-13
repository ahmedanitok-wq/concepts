// Run: node sites/accounting/_test.js   Checks the estimate at every slider position. Not part of the page.
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').match(/<script id="sum-rules">([\s\S]*?)<\/script>/)[1];
const {estimate, PLANS} = new Function(src + ';return {estimate, PLANS}')();
for (let i = 20000; i <= 150000; i += 1000) for (let o = 0, last = -1; o <= 100; o += 5) {
  const r = estimate(i, o), at = `$${i}, ${o}%`;
  assert(Number.isFinite(r.quarter) && r.quarter >= last, at + ': more own work never means less tax'); last = r.quarter;
  assert(Math.abs(r.quarter - i * o / 100 * .3 / 4) <= 25.01, at + ': within $25 of the stated rule');
  assert(r.envelopes >= 4 && r.envelopes <= 30 && r.tax < r.envelopes, at + ': envelopes fit the table');
  assert((r.tax === 0) === (o === 0), at + ': an orange envelope whenever there is tax');
  assert(PLANS[r.plan], at + ': a service fits');
}
for (const [i, o] of [[20000, 0], [40000, 20], [96000, 75], [150000, 100]]) console.log(`$${i}, ${o}% own work:`, estimate(i, o), PLANS[estimate(i, o).plan].name);
console.log('every slider position passes');
