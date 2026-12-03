import {useEffect} from 'react';
import {trackSiteEvent,flushPendingSiteEvents} from '@/lib/siteEvents';
export default function SiteActivity(){useEffect(()=>{
 const click=(e:MouseEvent)=>{const el=e.target instanceof Element?e.target.closest('button,a'):null;if(!el)return;
  const retailer=el.closest('[data-activity-retailer]')?.getAttribute('data-activity-retailer');if(retailer&&el.tagName==='A')trackSiteEvent('catalogue_open','retailer',retailer);
  const product=el.closest('[data-activity-product]')?.getAttribute('data-activity-product');
  if(product){const event=el.classList.contains('heart')?'save':el.classList.contains('list-add')?'list':el.textContent?.trim()==='Compare'?'compare':null;if(event)trackSiteEvent(event,'product',product);}
  const label=el.getAttribute('aria-label')||el.textContent?.trim()||'';
  const map:Record<string,string>={'Sydney eats':'eats','Open watchlist':'watchlist','Open shopping list':'list','Open Deal Radar':'radar','Plan my week Seven dinners. Your budget. One shopping list.':'meal'};
  if(map[label])trackSiteEvent('feature','feature',map[label]);
 };
 const flush=()=>{if(document.hidden)void flushPendingSiteEvents();};
 document.addEventListener('click',click);document.addEventListener('visibilitychange',flush);window.addEventListener('pagehide',flushPendingSiteEvents);
 if(typeof IntersectionObserver==='undefined')return()=>{document.removeEventListener('click',click);document.removeEventListener('visibilitychange',flush);window.removeEventListener('pagehide',flushPendingSiteEvents);};
 const observed=new WeakSet<Element>(),timers=new Map<Element,ReturnType<typeof setTimeout>>();
 const observer=new IntersectionObserver(entries=>{for(const entry of entries){const old=timers.get(entry.target);if(old)clearTimeout(old);timers.delete(entry.target);if(entry.isIntersecting&&entry.intersectionRatio>=0.5){timers.set(entry.target,setTimeout(()=>{const id=entry.target.getAttribute('data-activity-product'),retailer=entry.target.getAttribute('data-activity-retailer');if(entry.target.isConnected){if(id)trackSiteEvent('impression','product',id);else if(retailer)trackSiteEvent('catalogue_impression','retailer',retailer);}timers.delete(entry.target);},1000));}}},{threshold:0.5});
 const scan=()=>document.querySelectorAll('[data-activity-product],[data-activity-retailer]').forEach(el=>{if(!observed.has(el)){observed.add(el);observer.observe(el);}});
 scan();const mutations=new MutationObserver(scan);mutations.observe(document.body,{childList:true,subtree:true});
 return()=>{document.removeEventListener('click',click);document.removeEventListener('visibilitychange',flush);window.removeEventListener('pagehide',flushPendingSiteEvents);observer.disconnect();mutations.disconnect();timers.forEach(clearTimeout);};
 },[]);return null;}
