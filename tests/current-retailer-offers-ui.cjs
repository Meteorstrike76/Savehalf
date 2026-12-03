const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { JSDOM } = require('jsdom');
const waitFor = require('./wait-for.cjs');

const root = join(__dirname, '..');
const html = readFileSync(join(root, 'dist/index.html'), 'utf8');
const script = html.match(/src="\/([^" ]+\.js)"/)[1];
const rows = require('../src/data/currentRetailerOffers.json');
const checked = Math.max(...rows.map(row => Date.parse(row.checkedAt))) + 60000;
const dom = new JSDOM(html, {
  url: 'https://savehalf.vercel.app/#current-retailer-offers',
  runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.Date = class extends Date {
      constructor(...args) { super(...(args.length ? args : [checked])); }
      static now() { return checked; }
    };
    Object.assign(w, {Headers, Request, Response, fetch: async () =>
      new Response('[]',{headers:{'Content-Type':'application/json','Content-Range':'0-0/0'}})});
  },
});
dom.window.eval(require('./production-bundle.cjs')(root, script));
const doc = dom.window.document;
(async () => {
  await waitFor(()=>doc.querySelector('#current-retailer-offers'),'current retailer offers loaded');
  const block = doc.querySelector('#current-retailer-offers');
  assert(block);
  await waitFor(()=>doc.querySelector('#current-retailer-offers details')?.open, 'anchor expands offers');
  assert.equal(block.querySelectorAll('article').length, rows.length);
  const first = block.querySelector('article');
  assert(first.textContent.includes(rows[0].priceText));
  assert.equal(first.querySelector('a').href, rows[0].sourceUrl);
  assert.equal(first.querySelector('svg').getAttribute('aria-hidden'), 'true');
  assert(block.textContent.includes('separate from verified product price reductions'));
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>dom.window.close());
