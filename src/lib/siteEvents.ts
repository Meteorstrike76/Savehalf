import {supabase,isConfigured} from './supabase';
import {analyticsAllowed} from './analytics';
type SiteEvent={event:string;dimension:string;entity:string};
const queue:SiteEvent[]=[];const recent=new Map<string,number>();let timer:ReturnType<typeof setTimeout>|undefined;let paused=false;
const consentKey='savehalf-activity-consent-v1';
export function activityChoice(): 'yes'|'no'|'unset'|'unavailable' {
 try{const value=localStorage.getItem(consentKey);return value==='yes'||value==='no'?value:'unset';}
 catch{return 'unavailable';}
}
export const activityConsent=()=>activityChoice()==='yes';
export function setActivityConsent(value:boolean){try{localStorage.setItem(consentKey,value?'yes':'no');}catch{/* Restricted storage means no collection. */}if(!value){queue.length=0;recent.clear();}window.dispatchEvent(new Event('savehalf-activity-consent'));if(value&&activityConsent())void flushSiteEvents();}
export function pauseActivity(value:boolean){paused=value;if(value)queue.length=0;}
const publicQueryKeys=new Set(['browse','product','utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content']);
export function activityPageAllowed(){
 const {origin,pathname,search,hash}=window.location;
 if(pathname!=='/'||!isConfigured||
    !analyticsAllowed(origin+pathname+search+hash,navigator.doNotTrack,(navigator as Navigator&{globalPrivacyControl?:boolean}).globalPrivacyControl))return false;
 const authParam=/^(?:access_token|refresh_token|provider_token|provider_refresh_token|token_hash|code|error|error_code|error_description|type)$/i;
 const hashParams=new URLSearchParams(hash.slice(1));
 if([...hashParams.keys()].some(key=>authParam.test(key)))return false;
 // The payload contains only event, dimension and entity, never the URL or filters.
 return [...new URLSearchParams(search).keys()].every(key=>publicQueryKeys.has(key));
}
function canTrack(allowHidden=false){return !paused&&activityConsent()&&(allowHidden||!document.hidden)&&activityPageAllowed();}
export function trackSiteEvent(event:string,dimension:string,entity:string){
 if(!canTrack())return;
 if(!/^[a-z_]{2,30}$/.test(event)||!['page','section','product','feature','category','retailer'].includes(dimension)||entity.length>80)return;
 const key=[event,dimension,entity].join(':');const now=Date.now();if(now-(recent.get(key)||0)<(event==='impression'||event==='catalogue_impression'?300000:1000))return;
 if(queue.length>=20){
  const exposure=(name:string)=>name==='impression'||name==='catalogue_impression';
  const firstExposure=exposure(event)?-1:queue.findIndex(item=>exposure(item.event));
  if(firstExposure<0)return;
  queue.splice(firstExposure,1);
 }
 if(recent.size>500)recent.clear();recent.set(key,now);queue.push({event,dimension,entity});
 if(event==='outbound_click'||event==='catalogue_open')void flushSiteEvents();
 if(!timer)timer=setTimeout(()=>{timer=undefined;void flushSiteEvents();},5000);
}
async function sendBatch(events:SiteEvent[],retry=false){if(!canTrack(true))return;try{const result=await supabase.rpc('record_site_events',{p_events:events}).abortSignal(AbortSignal.timeout(5000));if(!result.error&&result.data===false&&!retry&&canTrack(true))setTimeout(()=>void sendBatch(events,true),750);}catch{/* A failed response is not retried: it could already have been accepted. */}}
async function flushSiteEvents(){if(!canTrack(true)){queue.length=0;return;}const events=queue.splice(0,20);if(events.length)await sendBatch(events);}
export function flushPendingSiteEvents(){return flushSiteEvents();}
