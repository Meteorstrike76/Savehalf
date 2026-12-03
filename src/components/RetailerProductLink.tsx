import {productLink} from '@/lib/productLinks';
export default function RetailerProductLink({store,title,url}:{store:string;title:string;url?:string|null}){
 const link=productLink(store,title,url);
 return <a href={link.url} target="_blank" rel="noopener noreferrer" aria-label={`${link.kind==='product'?'Visit product at':'Search'} ${store} for ${title} (opens in a new tab)`}>{link.kind==='product'?`Visit ${store}`:`Search ${store}`}{link.kind==='web-search'?' · web search':''}</a>;
}
