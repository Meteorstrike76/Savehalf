import {useEffect,useRef,useState} from 'react';
import {cachedRead,clearReadCache} from '@/lib/readCache';
import {isConfigured,supabase} from '@/lib/supabase';
export function usePublishedCatalogues(){
 const previous=useRef<string|null>(null);
 const [ids,setIds]=useState<Set<string>|null>(null);
 useEffect(()=>{if(!isConfigured)return;let active=true;
 const refresh=()=>{if(document.hidden)return;void cachedRead('catalogue-identities:'+Math.floor(Date.now()/30000),async()=>{const r=await supabase.from('current_catalogue_identity').select('external_id').limit(1000).abortSignal(AbortSignal.timeout(10000));if(r.error||!Array.isArray(r.data)||r.data.length>=1000)throw Error('Catalogue identities unavailable');return new Set<string>(r.data.map((r:{external_id:string})=>r.external_id));},30000).then(next=>{if(active)setIds(next);}).catch(()=>{if(active)setIds(null);});};
 refresh();const timer=setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);return()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);};},[]);
 const key=ids?[...ids].sort().join('|'):null;
 useEffect(()=>{if(key===null)return;if(previous.current!==null&&previous.current!==key){clearReadCache();window.dispatchEvent(new Event('savehalf-catalogue-window'));}previous.current=key;},[key]);
 return isConfigured?ids:new Set<string>();
}
