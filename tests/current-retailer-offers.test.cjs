const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const esbuild = require('esbuild');
const { runInNewContext } = require('node:vm');

const m = {exports:{}};
runInNewContext(esbuild.buildSync({
  entryPoints:['src/lib/retailerOffers.ts'], bundle:true, write:false, format:'cjs', platform:'node',
  alias:{'@':process.cwd()+'/src'},
}).outputFiles[0].text, {module:m,exports:m.exports,Date,Intl});
const current = m.exports.currentRetailerOffers;
const rows = JSON.parse(fs.readFileSync('src/data/currentRetailerOffers.json','utf8'));
const fixture = {id:'fixture', retailer:'Test retailer', checkedAt:'2026-12-03T00:00:00Z'};
const at = Date.parse;

test('release entries are unique and include a retailer link and eligibility', () => {
  assert(rows.length > 0);
  assert.equal(new Set(rows.map(row=>row.id)).size, rows.length);
  for (const row of rows) {
    assert.equal(new URL(row.sourceUrl).protocol, 'https:');
    assert(row.title && row.retailer && row.priceText && row.availability && row.terms);
    assert(Number.isFinite(at(row.checkedAt)));
    if (row.endsOn) assert.match(row.endsOn, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(current(at(row.checkedAt), [row]).length, 1);
  }
});

test('a dated offer stays visible to Sydney midnight and expires automatically', () => {
  const dated = {...fixture, endsOn:'2026-12-06'};
  assert.equal(current(at('2026-12-06T23:59:59+11:00'),[dated]).length, 1);
  assert.equal(current(at('2026-12-07T00:00:00+11:00'),[dated]).length, 0);
});

test('undated offers need a fresh check within three days; dated offers within seven', () => {
  const dated = {...fixture, endsOn:'2027-01-01'};
  assert.equal(current(at('2026-12-02T23:59:59Z'),[fixture,dated]).length, 0);
  assert.equal(current(at('2026-12-06T00:00:00Z'),[fixture,dated]).length, 1);
  assert.equal(current(at('2026-12-10T00:00:00Z'),[fixture,dated]).length, 0);
});

test('published AEST cutoff is applied even while Sydney is a day ahead', () => {
  const dated = {...fixture, endsOn:'2026-12-06', endsAt:'2026-12-07T00:00:00+10:00'};
  assert.equal(current(at('2026-12-07T00:30:00+11:00'),[dated]).length, 1);
  assert.equal(current(at('2026-12-07T01:00:00+11:00'),[dated]).length, 0);
});
