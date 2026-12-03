import {useState} from 'react';
import ProviderProducts from './ProviderProducts';
import type {Watch,WatchProduct} from '@/lib/watchlist';
import type {StoreId} from '@/lib/stores';
const stores=['Officeworks','JB Hi-Fi','Bing Lee','The Good Guys'] as const;
type Store=typeof stores[number];
export default function AdditionalProviderProducts(props:{search:string;stores:StoreId[];category:string;min:string;max:string;half:boolean;onWatch?:(p:WatchProduct)=>void;watches?:Watch[];onHistory?:(p:WatchProduct)=>void}){
 const [selected,setSelected]=useState<Store|'All additional'>('All additional');
 return <section id="additional-provider-products" aria-label="Tech, office and appliance products"><div className="directory-groups" role="group" aria-label="Tech and home retailer selection">{(['All additional',...stores] as const).map(store=><button key={store} aria-pressed={selected===store} onClick={()=>setSelected(store)}>{store}</button>)}</div><ProviderProducts {...props} additionalStores={selected==='All additional'?[...stores]:[selected]}/></section>;
}
