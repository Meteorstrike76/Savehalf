import verified from '@/data/verifiedProductLinks.json';
const normalise=(title:string)=>title.replace(/\s*\(per kg\)$/i,'').replace(/\s+/g,' ').trim().toLowerCase();
const verifiedLinks=new Map(verified.map(p=>[p.store+'|'+normalise(p.title),p]));
const domains:Record<string,string>={Coles:'coles.com.au',Woolworths:'woolworths.com.au',Aldi:'aldi.com.au','Big W':'bigw.com.au',Kmart:'kmart.com.au',Target:'target.com.au','Best & Less':'bestandless.com.au',FoodWorks:'foodworks.com.au','Supercheap Auto':'supercheapauto.com.au','The Good Guys':'thegoodguys.com.au',Officeworks:'officeworks.com.au',Priceline:'priceline.com.au','Chemist Warehouse':'chemistwarehouse.com.au',IGA:'iga.com.au',IKEA:'ikea.com','JB Hi-Fi':'jbhifi.com.au','Bing Lee':'binglee.com.au'};
export function productLink(store:string,title:string,direct?:string|null):{url:string;kind:'product'|'search'|'web-search';variant?:string|null}{
 if(direct){try{const u=new URL(direct);if(domains[store]&&(u.hostname===domains[store]||u.hostname.endsWith('.'+domains[store]))&&u.protocol==='https:'&&!u.username&&!u.password&&!u.pathname.startsWith('/catalogue-evidence/')&&!['savehalf.vercel.app','savehalf-au.vercel.app'].includes(u.hostname))return {url:u.href,kind:'product' as const};}catch{/* Use an explicit search when no usable retailer link was supplied. */}}
 const matched=verifiedLinks.get(store+'|'+normalise(title));
 if(matched)return {url:matched.url,kind:'product',variant:matched.variant};
 const query=title.replace(/\s*· member price|\s*—.*$/g,'').trim();
 if(store==='Coles')return {url:'https://www.coles.com.au/search/products?'+new URLSearchParams({q:query}),kind:'search' as const};
 return {url:'https://www.google.com/search?'+new URLSearchParams({q:(domains[store]?'site:'+domains[store]+' ':store+' ')+query}),kind:'web-search' as const};
}
