const test=require('node:test'),assert=require('node:assert/strict'),esbuild=require('esbuild');
function load(file){const output=esbuild.buildSync({entryPoints:[file],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;const module={exports:{}};new Function('module','exports','require',output)(module,module.exports,require);return module.exports;}
const {priceRange,sydneyDay}=load('src/lib/priceRange.ts');
test('date ranges include Sydney end days, order observations and do not fill gaps',()=>{
 const first={at:Date.parse('2026-12-02T13:00:00Z'),price:8},last={at:Date.parse('2026-12-03T12:59:59Z'),price:6};
 assert.equal(sydneyDay(first.at),'2026-12-03');
 const range=priceRange([last,first,{at:Date.parse('2026-12-03T13:00:00Z'),price:1}],'2026-12-03','2026-12-03');
 assert.deepEqual(range.rows,[first,last]);assert.equal(range.change,-2);assert.equal(range.percent,-25);assert.equal(range.lowest,6);
});
test('invalid, empty, reversed and single-point ranges cannot claim a price change',()=>{
 const point={at:Date.parse('2024-11-18T12:00:00Z'),price:4.75};
 for(const [from,to] of [['2024-02-30','2024-03-01'],['','2024-01-01'],['2024-12-01','2024-01-01']])assert.equal(priceRange([point],from,to).valid,false);
 assert.equal(priceRange([point],'2025-01-01','2025-12-31').lowest,null);
 assert.equal(priceRange([point],'2024-11-18','2024-11-18').change,null);
});
test('open archive sample has exact SKU/store provenance and real dated numeric observations',()=>{
 const data=require('../src/data/openPriceHistory.json');assert.equal(data.licenseId,'CC0-1.0');assert.equal(data.archiveStore,'1002');assert.equal(Object.keys(data.products).length,8);
 assert(data.archives.every(a=>a.bytes<=524288&&/^[a-f0-9]{64}$/.test(a.sha256)&&a.url.startsWith(data.source)));
 assert(Object.values(data.products).every(points=>points.length>=2&&points.every(p=>Number.isFinite(p.price)&&p.price>0&&new Date(p.at).getUTCFullYear()===2024)));
 assert(data.products['253791'].some(p=>p.archive==='2024-11-18'&&p.price===4.75));
});
test('catalogue watches persist additional retailers, expire and never confuse source namespaces',()=>{
 const {readWatches,freshPrice,reconcileWatches}=load('src/lib/watchlist.ts');
 const {catalogueWatch,providerWatch}=load('src/lib/listingWatch.ts');
 const item=require('../src/data/uploadedCatalogueItems.json').rows.find(p=>p.store==='FoodWorks'&&p.validTo);
 assert(item);const deal=catalogueWatch(item),now=Date.parse(item.checkedAt)+1000;
 assert.equal(deal.store,'FoodWorks');assert(freshPrice(deal,now));assert(!freshPrice(deal,Date.parse(item.validTo+'T23:59:59Z')+86400000));
 global.localStorage={getItem:()=>JSON.stringify([{deal,target:'10',status:'fresh'}])};assert.equal(readWatches().length,1);assert.equal(readWatches()[0].status,'unchecked');
 const provider=providerWatch({id:item.id,store:'Coles',title:item.name,price:1,average_30d:null,product_url:'https://www.coles.com.au/',image_url:null,source_updated_at:new Date().toISOString(),retrieved_at:new Date().toISOString()});
 assert.notEqual(provider.id,deal.id);assert.equal(reconcileWatches([{deal,target:'',status:'unchecked'}],[provider])[0].status,'unavailable');
});
