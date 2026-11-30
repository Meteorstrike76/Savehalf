import {useId} from 'react';
import {uploadedCatalogueItems} from '@/lib/uploadedCatalogues';
import sizes from '@/data/catalogueImageSizes.json';
import {useState} from 'react';
import ProductIllustration from './ProductIllustration';
export default function ProductImage({title,imageUrl,sample=false}:{title:string;imageUrl:string|null;sample?:boolean}){
 const item=imageUrl?.startsWith('https://savehalf.vercel.app/catalogue-evidence/')?uploadedCatalogueItems.find(p=>p.name===title.replace(/ \(per kg\)$/,'')&&'https://savehalf.vercel.app'+p.evidence===imageUrl):undefined;
 if(item&&item.box[2]-item.box[0]<1&&item.box[3]-item.box[1]<1)return <CatalogueCrop item={item}/>;
 if(item)return <ImageState key="catalogue-illustration" title={title} source={null} sample={sample}/>;
 const source=imageUrl&&/^https:\/\//i.test(imageUrl)?imageUrl:null;
 return <ImageState key={source??'missing'} title={title} source={source} sample={sample}/>;
}
function ImageState({title,source,sample}:{title:string;source:string|null;sample:boolean}){
 const [failed,setFailed]=useState(false);const [loaded,setLoaded]=useState(false);const fallback=!source||failed;
 return <div className="product-photo">
 {(!loaded||fallback)&&<div className="product-photo-fallback"><ProductIllustration title={title}/>{fallback&&!sample&&<span className="product-photo-label">Image unavailable</span>}</div>}
 {source&&!failed&&<img src={source} alt={title} loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}
 </div>;
}

function CatalogueCrop({item}:{item:(typeof uploadedCatalogueItems)[number]}){const id=useId().replace(/:/g,'');const [w,h]=((sizes as Record<string,number[]>)[item.evidence]||[1050,1728]);const [x0,y0,x1,y1]=item.box;return <div className="product-photo"><svg role="img" aria-label={item.name} viewBox={`${x0*w} ${y0*h} ${(x1-x0)*w} ${(y1-y0)*h}`} preserveAspectRatio="xMidYMid meet" style={{width:'90%',height:'90%'}}><defs><clipPath id={id} clipPathUnits="userSpaceOnUse"><rect x={x0*w} y={y0*h} width={(x1-x0)*w} height={(y1-y0)*h}/></clipPath></defs><image href={item.evidence} width={w} height={h} clipPath={`url(#${id})`}/></svg></div>;}
