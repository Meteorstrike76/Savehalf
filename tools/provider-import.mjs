import stores from '../src/data/providerStores.json' with {type:'json'};
export function retailerProductKey(store,value){
 try{const url=new URL(value);let id;
 if(store==='Coles')id=url.pathname.match(/\/product\/(?:.*-)?(\d+)\/?$/)?.[1];
 else if(store==='Woolworths')id=url.pathname.match(/\/productdetails\/(\d+)/)?.[1];
 else if(store==='Big W')id=url.pathname.match(/\/p\/(\d+)/)?.[1];
 else if(store==='Kmart')id=url.pathname.match(/-(\d+)\/?$/)?.[1];
 else if(store==='Chemist Warehouse')id=url.pathname.match(/\/buy\/(\d+)/)?.[1];
 else if(store==='Priceline')id=url.pathname.match(/\/product\/(\d+)/)?.[1];
 return id?store+'|sku:'+id:store+'|url:'+url.origin.toLowerCase()+url.pathname.replace(/\/$/,'')+url.search;
 }catch{return null;}
}
// Pure, bounded normalisation. No provider calls, DB writes, credentials or invented was-prices.
export function normalizeProviderProducts(input,{now=Date.now(),existing=[],blockedUrls=[]}={}){
 if(!Array.isArray(input)||input.length>10000)throw Error('Expected at most 10,000 fetched records');
 const report={received:input.length,duplicateIds:0,duplicateUrls:0,existingCatalogueMatches:0,stale:0,invalid:0,unsupported:0,inserted:0,updated:0};
 const byId=new Map(),blocked=new Set(blockedUrls.map(p=>retailerProductKey(p.store,p.url))),existingById=new Map(existing.map(p=>[p.id,p]));
 const urlOwners=new Map(existing.map(p=>[retailerProductKey(p.store,p.product_url),p.id]));
 const hostAllowed=(value,domain)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(u.hostname===domain||u.hostname.endsWith('.'+domain))&&(!u.port||u.port==='443');}catch{return false;}};
 for(const p of input){
  const store=stores[p?.store];if(!store){report.unsupported++;continue;}
  const timestamp=Date.parse(p.updated_at||'');
  if(p.is_stale===true||!Number.isFinite(timestamp)||timestamp>now||now-timestamp>=7*86400000){report.stale++;continue;}
  if(p.out_of_stock!==false||p.currency!=='AUD'||typeof p.id!=='string'||!p.id.startsWith(p.store+'_')||p.id.length>120||p.id.length<=p.store.length+1||typeof p.name!=='string'||p.name.trim().length<3||p.name.length>200||typeof p.price!=='number'||!Number.isFinite(p.price)||p.price<=0||p.price>5000||Math.abs(p.price*100-Math.round(p.price*100))>0.000001||!hostAllowed(p.url,store.domain)){report.invalid++;continue;}
  const old=byId.get(p.id);if(old){report.duplicateIds++;if(Date.parse(old.updated_at)>=timestamp)continue;}
  byId.set(p.id,p);
 }
 const rows=[];
 for(const p of byId.values()){
  const store=stores[p.store].name,url=new URL(p.url).href,urlKey=retailerProductKey(store,url);
  if(blocked.has(urlKey)){report.existingCatalogueMatches++;continue;}
  if(urlOwners.has(urlKey)&&urlOwners.get(urlKey)!==p.id){report.duplicateUrls++;continue;}
  urlOwners.set(urlKey,p.id);
  const category=['coles','woolworths','chemist_warehouse','priceline'].includes(p.store)?(['household'].includes(p.category)?'Home & Living':'Groceries'):/\b(shirt|dress|socks|trousers|pants|underwear|hoodie|skirt)\b/i.test(p.name)?'Fashion':/\b(laptop|computer|printer|headphone|television|smartphone|tablet|monitor|earbud|phone|usb|charger)\b/i.test(p.name)?'Electronics':'Home & Living';
  const average=p.price_stats?.average_30d;
  rows.push({id:p.id,store,title:p.name.trim(),price:p.price,average_30d:typeof average==='number'&&Number.isFinite(average)&&average>0?average:null,product_url:url,image_url:typeof p.image_url==='string'&&p.image_url.startsWith('https://images.whichgrocer.com/')&&hostAllowed(p.image_url,'images.whichgrocer.com')?p.image_url:null,category,source_updated_at:new Date(p.updated_at).toISOString(),retrieved_at:new Date(now).toISOString()});
  if(existingById.has(p.id))report.updated++;else report.inserted++;
 }
 return {rows,report};
}
