import {useCallback,useEffect,useRef,useState} from 'react';
import {DEAL_COLUMNS,isConfigured,supabase,toDeal} from '@/lib/supabase';
import {uploadedCatalogueItems,uploadedCatalogueCurrent} from '@/lib/uploadedCatalogues';
import {catalogueWatch,providerWatch,type ProviderProduct} from '@/lib/listingWatch';
import {recordObservations} from '@/lib/priceEvidence';
import {WATCH_KEY,WATCH_LIMIT,readWatches,reconcileWatches,freshPrice,type Watch,type WatchProduct} from '@/lib/watchlist';
export function useWatchlist(open:boolean){
 const [watches,setWatches]=useState<Watch[]>(readWatches),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const current=useRef(watches),inFlight=useRef(false),nextRead=useRef(0),epoch=useRef(0);
 useEffect(()=>{current.current=watches;try{localStorage.setItem(WATCH_KEY,JSON.stringify(watches));}catch{setNotice('Watchlist storage is unavailable. Your watches will last for this visit.');}},[watches]);
 const refresh=useCallback(async()=>{
  if(inFlight.current||Date.now()<nextRead.current)return;
  const snapshot=current.current,version=epoch.current;
  inFlight.current=true;nextRead.current=Date.now()+5*60000;setBusy(true);
  const catalogue=uploadedCatalogueItems.filter(p=>uploadedCatalogueCurrent(p)).map(catalogueWatch);
  const ids=snapshot.filter(w=>!['sample','seed'].includes(w.deal.source||'')&&/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(w.deal.id)).map(w=>w.deal.id).slice(0,WATCH_LIMIT);
  const providerIds=snapshot.filter(w=>w.deal.source==='provider').map(w=>w.deal.externalId!).filter(Boolean).slice(0,WATCH_LIMIT);
  let failed=false;const latest:WatchProduct[]=[...catalogue];const checked=new Set(['catalogue-ad']);
  try{
   if(isConfigured&&ids.length){try{const {data,error}=await supabase.from('current_deals').select(DEAL_COLUMNS).in('id',ids).eq('is_active',true).neq('source_feed','seed').limit(WATCH_LIMIT).abortSignal(AbortSignal.timeout(12000));if(error)throw error;latest.push(...(data??[]).map(toDeal));checked.add('canonical');}catch{failed=true;}}
   if(isConfigured&&providerIds.length){try{const {data,error}=await supabase.from('provider_products').select('id,store,title,price,average_30d,product_url,image_url,source_updated_at,retrieved_at').in('id',providerIds).limit(WATCH_LIMIT).abortSignal(AbortSignal.timeout(12000));if(error)throw error;latest.push(...((data||[]) as ProviderProduct[]).map(providerWatch));checked.add('provider');}catch{failed=true;}}
   if(version===epoch.current){try{recordObservations(latest.filter(p=>snapshot.some(w=>w.deal.id===p.id)));}catch{/* Optional local history unavailable. */}setWatches(prev=>prev.map(w=>checked.has(w.deal.source==='provider'?'provider':w.deal.source==='catalogue-ad'?'catalogue-ad':'canonical')?reconcileWatches([w],latest)[0]:{...w,status:w.status==='sample'?'sample':'unchecked'}));setNotice(failed?'Some sources could not be refreshed. Unverified prices are retained without confirming changes.':'Compared with saved source observations. Check stock and price at the retailer.');}
  }finally{inFlight.current=false;setBusy(false);}
 },[]);
 useEffect(()=>{if(open)void refresh();},[open,refresh]);
 const toggle=(deal:WatchProduct)=>{epoch.current++;if(current.current.some(w=>w.deal.id===deal.id)){setWatches(p=>p.filter(w=>w.deal.id!==deal.id));return 'removed';}if(current.current.length>=WATCH_LIMIT)return 'full';nextRead.current=0;try{recordObservations([deal]);}catch{/* Optional storage. */}setWatches(p=>[...p,{deal,target:'',previousPrice:null,status:deal.source==='sample'?'sample':freshPrice(deal)?'fresh':'unchecked'}]);return 'added';};
 return {watches,notice,busy,refresh,toggle,setTarget:(id:string,target:string)=>setWatches(p=>p.map(w=>w.deal.id===id?{...w,target}:w))};
}
