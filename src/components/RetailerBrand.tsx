import {useState} from 'react';
import logos from '@/data/retailerLogos.json';
export default function RetailerBrand({store}:{store:string}){
 const [failedSource,setFailedSource]=useState('');
 const item=(logos as Record<string,{image?:string;shape?:string;background?:string}>)[store],src=item?.image;
 return <span className="store-label retailer-brand" data-shape={item?.shape||'symbol'}>{src&&failedSource!==src?<img src={src} alt="" width={item.shape==='wordmark'?56:28} height="28" loading="lazy" decoding="async" style={item.background?{background:item.background}:undefined} onError={()=>setFailedSource(src)}/>:<span className="retailer-brand-initial" aria-hidden="true" data-initials={store.split(/\s+/).map(s=>s[0]).join('').slice(0,2).toUpperCase()}/>}<span>{store==='Aldi'?'ALDI':store}</span></span>;
}
