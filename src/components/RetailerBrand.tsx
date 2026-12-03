import {useState} from 'react';
import logos from '@/data/retailerLogos.json';
export default function RetailerBrand({store}:{store:string}){
 const [failed,setFailed]=useState(false);
 const item=(logos as Record<string,{image?:string}>)[store];
 return <span className="store-label retailer-brand">{item?.image&&!failed?<img src={item.image} alt="" width="28" height="28" loading="lazy" decoding="async" onError={()=>setFailed(true)}/>:<span className="retailer-brand-initial" aria-hidden="true" data-initials={store.split(/\s+/).map(s=>s[0]).join('').slice(0,2).toUpperCase()}/>}<span>{store==='Aldi'?'ALDI':store}</span></span>;
}
