const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),esbuild=require('esbuild');
const batch=require('../src/data/webSaleItems.json');
const m={exports:{}};vm.runInNewContext(esbuild.buildSync({entryPoints:['src/lib/uploadedCatalogues.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text,{module:m,exports:m.exports,require,Date,Number,Intl,URL});
const current=m.exports.uploadedCatalogueCurrent;
test('420 new sale observations have five retailers, source links and target categories',()=>{
 assert.equal(batch.rows.length,420);assert(m.exports.uploadedCatalogueItems.filter(p=>p.sourceKind==='web').every(p=>p.unit==='advertised'));assert.equal(new Set(batch.rows.map(p=>p.id)).size,420);assert(new Set(batch.rows.map(p=>p.name.toLowerCase())).size>=300);
 assert.equal(new Set(batch.rows.map(p=>p.store)).size,5);assert(!batch.rows.some(p=>/aldi/i.test(p.store)));
 assert(batch.rows.filter(p=>p.bucket==='ice cream').length>=5);assert(batch.rows.filter(p=>p.bucket==='toothpaste').length>=5);assert(batch.rows.filter(p=>/shampoo/i.test(p.name)).length>=5);
 assert.equal(batch.rejected.already_in_live_provider_feed,100);assert.equal(batch.rejected.duplicate_in_batch,2);
 for(const p of batch.rows){assert(current(p,Date.parse(batch.checkedAt)+1000),p.name);assert(!('page' in p)&&!('box' in p),'web data must not invent PDF evidence');if(p.referencePrice!==null)assert(p.referencePrice>p.price);assert(p.evidence.startsWith('https://'));}
});
test('web observations respect start/end dates and expire unknown-end prices after 24 hours',()=>{
 const known=batch.rows.find(p=>p.validTo),unknown=batch.rows.find(p=>p.validTo===null);
 assert(current(known,Date.parse('2026-12-08T23:59:59+11:00')));assert(!current(known,Date.parse('2026-12-09T00:00:00+11:00')));
 assert(!current(known,Date.parse(known.checkedAt)-1));assert(current(unknown,Date.parse(unknown.checkedAt)+86399999));assert(!current(unknown,Date.parse(unknown.checkedAt)+86400000));
 assert(!current({...known,validFrom:'2027-01-01'},Date.parse(batch.checkedAt)+1000));
});
test('web source, direct retailer URLs and comparison prices fail closed on invalid data',()=>{
 const p=batch.rows.find(p=>p.productUrl),now=Date.parse(batch.checkedAt)+1000;
 for(const change of [{evidence:'javascript:alert(1)'},{evidence:'https://unrelated.example/item'},{productUrl:'https://unrelated.example/item'},{imageUrl:'http://images.example/item.jpg'},{price:NaN},{price:0},{referencePrice:p.price},{referencePrice:p.price-1}])assert(!current({...p,...change},now));
});
