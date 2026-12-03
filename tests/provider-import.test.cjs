const test=require('node:test'),assert=require('node:assert/strict');
const now=Date.parse('2026-12-04T00:00:00Z');
const product={id:'coles_123',store:'coles',name:'Example Rice 1kg',price:3,currency:'AUD',out_of_stock:false,is_stale:false,updated_at:'2026-12-03T00:00:00Z',url:'https://www.coles.com.au/product/rice-123',image_url:'https://images.whichgrocer.com/product_images/coles_123.jpg',category:'pantry',price_stats:{average_30d:4}};
test('stable IDs and SKU URLs collapse repeated search pages without inventing savings',async()=>{
 const {normalizeProviderProducts}=await import('../tools/provider-import.mjs');
 const r=normalizeProviderProducts([product,{...product},{...product,id:'coles_alias',url:'https://www.coles.com.au/product/123'}],{now});
 assert.equal(r.rows.length,1);assert.equal(r.report.duplicateIds,1);assert.equal(r.report.duplicateUrls,1);assert.equal(r.rows[0].average_30d,4);assert.equal(r.rows[0].original_price,undefined);assert.equal(r.rows[0].source_updated_at,'2026-12-03T00:00:00.000Z');
});
test('existing catalogue matches use retailer SKU and existing IDs are updates',async()=>{
 const {normalizeProviderProducts}=await import('../tools/provider-import.mjs');
 assert.equal(normalizeProviderProducts([product],{now,blockedUrls:[{store:'Coles',url:'https://www.coles.com.au/product/123'}]}).rows.length,0);
 const r=normalizeProviderProducts([product],{now,existing:[{id:product.id,store:'Coles',product_url:product.url}]});assert.equal(r.report.updated,1);assert.equal(r.report.inserted,0);
});
test('stale, future, non-AUD, out-of-stock, invalid URLs and regular ALDI records cannot publish',async()=>{
 const {normalizeProviderProducts}=await import('../tools/provider-import.mjs');
 for(const patch of [{updated_at:'2025-01-01T00:00:00Z'},{updated_at:'2027-01-01T00:00:00Z'},{currency:'USD'},{out_of_stock:true},{url:'https://coles.com.au.evil.test/product/123'},{url:'https://user@www.coles.com.au/product/123'},{price:0},{price:5001},{price:1.001},{id:'coles_'},{store:'aldi',id:'aldi_123'}])assert.equal(normalizeProviderProducts([{...product,...patch}],{now}).rows.length,0,JSON.stringify(patch));
});
test('the same item at different retailers remains two offers and new retailers retain their identity',async()=>{
 const {normalizeProviderProducts}=await import('../tools/provider-import.mjs');
 const wool={...product,id:'woolworths_123',store:'woolworths',url:'https://www.woolworths.com.au/shop/productdetails/123/rice'};
 const office={...product,id:'officeworks_SKU12',store:'officeworks',name:'Laptop 16GB 512GB',url:'https://www.officeworks.com.au/shop/officeworks/p/laptop-sku12',price:999};
 const r=normalizeProviderProducts([product,wool,office],{now});assert.equal(r.rows.length,3);assert.equal(r.rows[2].store,'Officeworks');assert.equal(r.rows[2].category,'Electronics');
});
test('malformed input is bounded and unsafe image domains are omitted',async()=>{
 const {normalizeProviderProducts}=await import('../tools/provider-import.mjs');assert.throws(()=>normalizeProviderProducts(null));assert.throws(()=>normalizeProviderProducts(Array(10001)));assert.equal(normalizeProviderProducts([{...product,image_url:'https://evil.images.whichgrocer.com/product.jpg'}],{now}).rows[0].image_url,null);
});
