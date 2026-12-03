import {productLink} from '@/lib/productLinks';
export default function RetailerProductLink({store,title,url,onClick}:{store:string;title:string;url?:string|null;onClick?:()=>void}){
 const link=productLink(store,title,url);
 return <a href={link.url} onClick={onClick} target="_blank" rel="noopener noreferrer" aria-label={`${link.kind==='product'?'Visit product at':'Search'} ${store} for ${title}${link.variant?' · '+link.variant+' variant':''} (opens in a new tab)`}>{link.kind==='product'?`Visit ${store}`:`Search ${store}`}{link.variant?' · '+link.variant:''}{link.kind==='web-search'?' · web search':''}</a>;
}
