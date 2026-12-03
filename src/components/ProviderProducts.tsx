import FoodNutrition from './FoodNutrition';
import type {AdditionalProviderStore} from '@/lib/providerCatalog';
import {providerWatch,type ProviderProduct} from '@/lib/listingWatch';
import type {WatchProduct,Watch} from '@/lib/watchlist';
import {useEffect,useState} from 'react';
import {ArrowUpRight} from 'lucide-react';
import {supabase,isConfigured} from '@/lib/supabase';
import {providerFresh} from '@/lib/providerFreshness';
import {cachedRead} from '@/lib/readCache';
import ProductImage from './ProductImage';
import RetailerBrand from './RetailerBrand';
import type {StoreId} from '@/lib/stores';
type Product=ProviderProduct;
const columns='id,store,title,price,average_30d,product_url,image_url,source_updated_at,retrieved_at';
const money=(n:number)=>new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'}).format(n);
export default function ProviderProducts({search,stores,category,min,max,half,pharmacy=false,pharmacyStores,additionalStores,onWatch,watches=[],onHistory}:{search:string;stores:StoreId[];category:string;min:string;max:string;half:boolean;pharmacy?:boolean;pharmacyStores?:('Chemist Warehouse'|'Priceline')[];additionalStores?:AdditionalProviderStore[];onWatch?:(p:WatchProduct)=>void;watches?:Watch[];onHistory?:(p:WatchProduct)=>void}){
 const [rows,setRows]=useState<Product[]>([]),[total,setTotal]=useState(0),[offset,setOffset]=useState(0),[busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
 const [now,setNow]=useState(Date.now);
 useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden)setNow(Date.now());},60000);const visible=()=>{if(!document.hidden)setNow(Date.now());};document.addEventListener('visibilitychange',visible);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);};},[]);
 const visibleRows=rows.filter(p=>providerFresh(p,now));
 const selected=additionalStores??(pharmacy?(pharmacyStores??['Chemist Warehouse','Priceline']):stores.filter(s=>['Coles','Woolworths','Big W','Kmart'].includes(s))),key=selected.join('|');
 const filters=JSON.stringify({search,key,category,min,max,half});
 const [previous,setPrevious]=useState(filters);
 // Reset pagination before a changed filter can request a later page.
 if(previous!==filters){setPrevious(filters);setOffset(0);setRows([]);}
 useEffect(()=>{let active=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  if(!isConfigured||!key||half){setRows([]);setTotal(0);setBusy(false);clearTimeout(timer);return;}
  setBusy(true);setFailed(false);
  const query=async()=>{let q=supabase.from('provider_products').select(columns,{count:'exact'}).in('store',key.split('|')).order('price').order('id').range(offset,offset+11);
   const term=search.trim().replace(/[%_,()]/g,' ').slice(0,60);if(term)q=q.ilike('title',`%${term}%`);if(category!=='All')q=q.eq('category',category);if(min)q=q.gte('price',Number(min));if(max)q=q.lte('price',Number(max));
   const {data,count,error}=await q.abortSignal(controller.signal);if(error)throw error;return {rows:(data||[]) as Product[],count:count||0};};
  const debounce=setTimeout(()=>{cachedRead('provider-products:'+filters+':'+offset,query,120000).then(r=>{if(active){setRows(r.rows);setTotal(r.count);}}).catch(()=>{if(active){setFailed(true);setRows([]);setTotal(0);}}).finally(()=>{clearTimeout(timer);if(active)setBusy(false);});},search?250:0);
  return()=>{active=false;clearTimeout(debounce);clearTimeout(timer);controller.abort();};
 },[filters,offset,key,half,search,category,min,max]);
 if(!isConfigured||!key)return null;
 return <section className={pharmacy?"pharmacy-products retailer-offers":additionalStores?"additional-provider-products retailer-offers":"provider-products retailer-offers"} aria-label={pharmacy?"Pharmacy catalogue products":additionalStores?"Additional retailer catalogue products":"WhichGrocer product listings"}><div className="section-head"><div><div className="eyebrow">{pharmacy||additionalStores?selected.join(" · ").toUpperCase():"COLES · WOOLWORTHS · BIG W · KMART"}</div><h2>{pharmacy?"Pharmacy price finds.":additionalStores?"More retailer products.":"More product listings."}</h2></div><span className="data-pill">Dated catalogue snapshots</span></div>
 <p>{pharmacy&&"These pharmacy listings have their own retailer coverage; the search, category and price filters above still apply. This is price discovery, not medical advice. "}Product data by <a href="https://www.whichgrocer.com/" target="_blank" rel="noopener noreferrer">WhichGrocer</a>. These are catalogue prices, not a local shelf or stock guarantee. Savings below compare with the provider’s 30-day average, not a retailer “was” price or weekly half-price promotion. Check the source date and retailer before buying. Device watches retain dated source observations separately from collected product history and account favourites.</p>
 {half?<p className="meal-notice">Provider average-price comparisons are excluded from the half-price filter because they do not establish a retailer half-price offer.</p>:<><p role="status">{busy?'Loading provider products…':failed?'Provider product snapshots could not be loaded.':`${total} matching provider products · ${visibleRows.length} shown on this page`}</p>{rows.length>visibleRows.length&&<p role="status">Some snapshots expired while this page was open. Reload to check for a newer saved snapshot; reloading does not trigger collection.</p>}<div className="product-grid">{visibleRows.map(p=>{const average=Number(p.average_30d),price=Number(p.price),saving=average>price?Math.floor((1-price/average)*100):0;return <article data-activity-retailer={p.store} className="product-card" key={p.id}><div className="product-image"><ProductImage title={p.title} imageUrl={p.image_url} store={p.store}/><span className="image-caption">PROVIDER CATALOGUE</span></div><div className="product-body"><RetailerBrand store={p.store}/><h3>{p.title}</h3><div className="prices"><strong>{money(price)}</strong></div>{saving>0&&<p>{saving}% below provider 30-day average of {money(average)}</p>}<FoodNutrition title={p.title}/><p className="saving">Source updated {new Date(p.source_updated_at).toLocaleDateString('en-AU',{timeZone:'Australia/Sydney'})}</p><small>Retrieved {new Date(p.retrieved_at).toLocaleDateString('en-AU',{timeZone:'Australia/Sydney'})} · AU catalogue · confirm conditions</small><div className="card-actions"><div className="product-tracking">{onWatch&&<button aria-pressed={watches.some(w=>w.deal.id==='provider:'+p.id)} onClick={()=>onWatch(providerWatch(p))}>{watches.some(w=>w.deal.id==='provider:'+p.id)?'Watching price':'Watch price'}</button>}{onHistory&&<button onClick={()=>onHistory(providerWatch(p))}>Price chart</button>}</div><a href={p.product_url} target="_blank" rel="noopener noreferrer">Check at {p.store} <ArrowUpRight size={15}/></a></div></div></article>;})}</div>{!busy&&!failed&&!visibleRows.length&&<p>{pharmacy?'No current pharmacy snapshots match this retailer and these filters. Fresh provider imports are required before expired prices can reappear.':'No recent provider products match these filters. Try fewer stores or a broader search.'} Saved snapshots disappear after 72 hours without a new retrieval; refreshing this page does not collect new prices. {!pharmacy&&'Target is not supported by this provider connection.'}</p>}<div className="filter-tools">{offset>0&&<button disabled={busy} onClick={()=>setOffset(n=>Math.max(0,n-12))}>Previous provider products</button>}{offset+12<total&&<button disabled={busy} onClick={()=>setOffset(n=>n+12)}>Next 12 provider products</button>}</div></>}
 </section>;
}
