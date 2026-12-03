const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const code=require('esbuild').transformSync(fs.readFileSync('src/lib/siteEvents.ts','utf8'),{loader:'ts',format:'cjs'}).code;
function setup({consent=false,dnt=false,path='/',reply={data:true}}={}){const m={exports:{}},calls=[],timers=[],storage=new Map(consent?[['savehalf-activity-consent-v1','yes']]:[]);const context={module:m,exports:m.exports,require:name=>name.includes('supabase')?{isConfigured:true,supabase:{rpc:(name,args)=>{calls.push({name,args});return {abortSignal:async()=>reply};}}}:{analyticsAllowed:(_url,d)=>!d},Date,Map,Event,AbortSignal,URLSearchParams,document:{hidden:false},navigator:{doNotTrack:dnt?'1':null},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},window:{location:{origin:'https://savehalf.vercel.app',pathname:path,search:'',hash:''},dispatchEvent:()=>{}},setTimeout:fn=>{timers.push(fn);return 1;}};vm.runInNewContext(code,context);return {api:m.exports,calls,timers,context};}
test('visitor opt-in is required and DNT/admin routes suppress events',()=>{for(const options of [{},{consent:true,dnt:true},{consent:true,path:'/admin'}]){const s=setup(options);s.api.trackSiteEvent('page_view','page','home');s.timers.forEach(f=>f());assert.equal(s.calls.length,0);}});
test('batched event has only event/dimension/entity and is deduplicated',()=>{const s=setup({consent:true});s.api.trackSiteEvent('product_view','product','11111111-1111-4111-8111-111111111111');s.api.trackSiteEvent('product_view','product','11111111-1111-4111-8111-111111111111');s.timers.forEach(f=>f());assert.equal(s.calls.length,1);const e=s.calls[0].args.p_events;assert.equal(e.length,1);assert.deepEqual(Object.keys(e[0]).sort(),['dimension','entity','event']);});
test('declining consent or opening administration clears pending events',()=>{for(const disable of [s=>s.api.setActivityConsent(false),s=>s.api.pauseActivity(true)]){const s=setup({consent:true});s.api.trackSiteEvent('page_view','page','home');disable(s);s.timers.forEach(f=>f());assert.equal(s.calls.length,0);}});

test('queued batches recheck route and privacy signals before sending',()=>{for(const change of [s=>s.context.window.location.pathname='/admin',s=>s.context.navigator.doNotTrack='1',s=>s.context.window.location.search='?code=private']){const s=setup({consent:true});s.api.trackSiteEvent('page_view','page','home');change(s);s.timers.forEach(f=>f());assert.equal(s.calls.length,0);}});

test('catalogue events use a retailer dimension and exposure is deduplicated',async()=>{const s=setup({consent:true});s.api.trackSiteEvent('catalogue_impression','retailer','IGA');s.api.trackSiteEvent('catalogue_impression','retailer','IGA');s.api.trackSiteEvent('catalogue_open','retailer','IGA');s.timers[0]();await new Promise(setImmediate);assert.equal(s.calls[0].args.p_events.length,2);assert.equal(s.calls[0].args.p_events[0].dimension,'retailer');});
test('explicitly rejected batches retry once; consent withdrawal cancels the retry',async()=>{for(const withdraw of [false,true]){const s=setup({consent:true,reply:{data:false}});s.api.trackSiteEvent('page_view','page','home');s.timers[0]();await new Promise(setImmediate);assert.equal(s.timers.length,2);if(withdraw)s.api.setActivityConsent(false);s.timers[1]();await new Promise(setImmediate);assert.equal(s.calls.length,withdraw?1:2);assert.equal(s.timers.length,2);}});
test('transport errors do not retry potentially accepted batches',async()=>{const s=setup({consent:true,reply:{error:{message:'network error'}}});s.api.trackSiteEvent('page_view','page','home');s.timers[0]();await new Promise(setImmediate);assert.equal(s.calls.length,1);assert.equal(s.timers.length,1);});

test('foreground interactions can flush after tab handoff without collecting new hidden activity',async()=>{const s=setup({consent:true});s.api.trackSiteEvent('page_view','page','home');s.context.document.hidden=true;s.api.trackSiteEvent('section_view','section','catalogue');await s.api.flushPendingSiteEvents();assert.equal(s.calls.length,1);assert.equal(s.calls[0].args.p_events.length,1);assert.equal(s.calls[0].args.p_events[0].event,'page_view');});


test('opted-in public deal links record only events, while private and auth URLs are refused',async()=>{
 const good=setup({consent:true});
 good.context.window.location.search='?product=11111111-1111-4111-8111-111111111111&browse=private-search&utm_source=private-ref';
 good.api.trackSiteEvent('page_view','page','home');
 await good.api.flushPendingSiteEvents();
 assert.equal(good.calls.length,1);
 assert.equal(JSON.stringify(good.calls[0].args),'{"p_events":[{"event":"page_view","dimension":"page","entity":"home"}]}');
 for(const [search,hash] of [['?code=private',''],['?token_hash=private',''],['?unexpected=private',''],['','#refresh_token=private'],['','#type=recovery']]){
  const s=setup({consent:true});
  s.context.window.location.search=search;s.context.window.location.hash=hash;
  s.api.trackSiteEvent('page_view','page','home');
  await s.api.flushPendingSiteEvents();
  assert.equal(s.calls.length,0);
 }
});

test('clicks replace exposure in a full queue instead of being silently dropped',async()=>{
 const s=setup({consent:true});
 for(let i=0;i<20;i++)s.api.trackSiteEvent('impression','product',String(i));
 s.api.trackSiteEvent('product_view','product','new-product');
 await s.api.flushPendingSiteEvents();
 assert.equal(s.calls[0].args.p_events.length,20);
 assert.equal(s.calls[0].args.p_events[19].event,'product_view');
});

test('new consent flushes the waiting visit immediately',async()=>{
 const s=setup();
 s.context.window.dispatchEvent=()=>s.api.trackSiteEvent('page_view','page','home');
 s.api.setActivityConsent(true);
 await new Promise(setImmediate);
 assert.equal(s.calls.length,1);
 assert.equal(s.calls[0].args.p_events[0].event,'page_view');
});
