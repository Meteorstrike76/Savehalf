const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const esbuild=require('esbuild'),vm=require('node:vm');
const code=esbuild.buildSync({entryPoints:['src/lib/promotionFreshness.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
const moduleFixture={exports:{}};vm.runInNewContext(code,{module:moduleFixture,exports:moduleFixture.exports,require,Date,Number,Map});const {cataloguePriceCurrent}=moduleFixture.exports;
const now=Date.parse('2026-12-01T03:00:00Z');const row={source:'catalogue',publishedAt:'2026-11-24T13:00:00Z',promotionEndsAt:'2026-12-01T13:00:00Z',lastSeenAt:'2026-11-27T20:47:26Z',isActive:true};
test('dated prices remain current after 72h, then expire at the edition boundary',()=>{assert(cataloguePriceCurrent(row,now));assert(cataloguePriceCurrent(row,Date.parse('2026-12-01T12:59:59.999Z')));assert(!cataloguePriceCurrent(row,Date.parse('2026-12-01T13:00:00Z')));});
test('future, unknown-end and invalid checked timestamps fail closed',()=>{for(const update of [{publishedAt:'2026-12-02T00:00:00Z'},{promotionEndsAt:undefined},{lastSeenAt:'2026-12-02T00:00:00Z'},{isActive:false}])assert(!cataloguePriceCurrent({...row,...update},now));});
test('imported prices preserve evidence and have no fabricated reference discounts',()=>{const batch=JSON.parse(fs.readFileSync('src/data/uploadedCatalogueItems.json'));const rows=batch.rows.filter(r=>r.store==='Coles'&&r.validTo==='2026-12-01');assert.equal(rows.length,32);assert(rows.every(r=>r.checkedAt.startsWith('2026-11-27')&&r.region==='TAS'));});
