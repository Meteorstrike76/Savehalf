const assert=require('node:assert/strict');
const {JSDOM,VirtualConsole}=require('jsdom');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const waitFor=require('./wait-for.cjs');
const root=path.join(__dirname,'..');
const html=readFileSync(path.join(root,'dist/index.html'),'utf8');
const script=html.match(/src="\/([^" ]+\.js)"/)[1];
const built=require('./production-bundle.cjs')(root,script);
const product={id:'11111111-1111-4111-8111-111111111111',title:'Fixture Headphones',store_category:'Big W',category:'Electronics',discount_price:10,original_price:20,discount_pct:50,is_active:true,source_feed:'scraper',last_seen_at:new Date().toISOString(),published_at:new Date().toISOString(),image_url:null,deal_url:'https://www.bigw.com.au/product/test/p/123'};
function boot(url='https://savehalf.vercel.app/?utm_source=private-value',dnt=false){
 const calls=[];
 const dom=new JSDOM(html,{url, runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:new VirtualConsole(),beforeParse(w){
  w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};
  Object.assign(w,{Headers,Request,Response,AbortSignal,fetch:async(input,init)=>{
   const endpoint=new URL(String(input));
   let data=[];
   if(endpoint.pathname.endsWith('/current_deals'))data=[product];
   if(endpoint.pathname.endsWith('/rpc/record_site_events')){
    calls.push({events:JSON.parse(init.body).p_events,keepalive:init.keepalive,referrerPolicy:init.referrerPolicy,credentials:init.credentials,auth:new Headers(init.headers).get('Authorization')});
    data=true;
   }
   return new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json','Content-Range':'0-0/0'}});
  }});
  if(dnt)Object.defineProperty(w.navigator,'doNotTrack',{value:'1'});
 }});
 dom.window.eval(built);
 const doc=dom.window.document;
 const button=label=>[...doc.querySelectorAll('button')].find(el=>el.textContent.trim()===label);
 return {dom,doc,calls,button};
}
(async()=>{
 const s=boot();
 try{
  await waitFor(()=>s.button('Share anonymous counts')&&s.button('No thanks'),'both public privacy choices');
  assert.equal(s.calls.length,0);
  s.button('Share anonymous counts').click();
  await waitFor(()=>s.calls.some(batch=>batch.events.some(e=>e.event==='page_view')),'opted-in page view');
  await waitFor(()=>!s.button('Share anonymous counts'),'consent prompt dismissed');
  await waitFor(()=>s.doc.querySelector('[aria-label="View Fixture Headphones"]'),'collected product');
  s.doc.querySelector('[aria-label="View Fixture Headphones"]').click();
  await waitFor(()=>s.doc.querySelector('[data-modal-title="Product details"] a[href*="bigw.com.au"]'),'product retailer link');
  const link=s.doc.querySelector('[data-modal-title="Product details"] a[href*="bigw.com.au"]');
  link.addEventListener('click',e=>e.preventDefault());
  link.click();
  await waitFor(()=>s.calls.some(batch=>batch.events.some(e=>e.event==='product_view'&&e.entity===product.id)),'opted-in product view');
  assert(s.calls.some(batch=>batch.events.some(e=>e.event==='outbound_click'&&e.entity===product.id)));
  for(const batch of s.calls){assert.equal(batch.keepalive,true);assert.equal(batch.referrerPolicy,'no-referrer');assert.equal(batch.credentials,'omit');assert.equal(batch.auth,'Bearer savehalf-ci-public-fixture');}
  assert(!JSON.stringify(s.calls).includes('private-value'));
 }finally{await new Promise(resolve=>setTimeout(resolve,100));s.dom.window.close();}
 const declined=boot();
 try{
  await waitFor(()=>declined.button('No thanks'),'decline choice');
  declined.button('No thanks').click();
  declined.dom.window.dispatchEvent(new declined.dom.window.Event('pagehide'));
  assert.equal(declined.calls.length,0);
  assert.equal(declined.dom.window.localStorage.getItem('savehalf-activity-consent-v1'),'no');
 }finally{await new Promise(resolve=>setTimeout(resolve,100));declined.dom.window.close();}
 for(const [url,dnt] of [['https://savehalf.vercel.app/?token_hash=private',false],['https://savehalf.vercel.app/',true],['https://savehalf.vercel.app/admin',false]]){
  const excluded=boot(url,dnt);
  try{await waitFor(()=>excluded.doc.querySelector('input[type="checkbox"]'),'site rendered');assert(!excluded.button('Share anonymous counts'));assert.equal(excluded.calls.length,0);}
  finally{await new Promise(resolve=>setTimeout(resolve,100));excluded.dom.window.close();}
 }
 console.log('PASS: consent choices, immediate public page event, product and retailer click payloads, keepalive, and auth/admin/privacy exclusions.');
})().catch(error=>{console.error(error);process.exitCode=1;});
