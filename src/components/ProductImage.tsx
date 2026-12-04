import {useId,useState} from 'react';
import {uploadedCatalogueItems,type UploadedCatalogueItem} from '@/lib/uploadedCatalogues';
import sizes from '@/data/catalogueImageSizes.json';
import ProductIllustration from './ProductIllustration';

type VisualProps = {title:string;category?:string;store?:string;sample?:boolean};
function Fallback({title,category,store,sample=false,label='Image unavailable'}:VisualProps&{label?:string}) {
 return <div className="product-photo-fallback"><ProductIllustration title={title} category={category} store={store}/>{!sample&&<span className="product-photo-label">{label}</span>}</div>;
}

export default function ProductImage({imageUrl,externalId,...props}:VisualProps&{imageUrl:string|null;externalId?:string|null}){
 const reviewed=externalId?.startsWith('reviewed-catalogue:')?uploadedCatalogueItems.find(p=>p.id===externalId.slice('reviewed-catalogue:'.length)):undefined;
 if(reviewed)return <CatalogueProductVisual key={reviewed.id} item={reviewed}/>;
 const evidence = imageUrl?.match(/^(?:https:\/\/savehalf\.vercel\.app)?(\/catalogue-evidence\/\d{4}-\d{2}-\d{2}\/page-\d+\.jpg)$/)?.[1];
 if(evidence){
  const item=uploadedCatalogueItems.find(p=>p.name===props.title.replace(/ \(per kg\)$/,'')&&p.evidence===evidence);
  return item?<CatalogueProductVisual key={item.id} item={item}/>:<ImageState key="uncropped-evidence" {...props} source={null}/>;
 }
 const source=imageUrl&&/^https:\/\//i.test(imageUrl)?imageUrl:null;
 return <ImageState key={source??'missing'} {...props} source={source}/>;
}
function ImageState({source,...props}:VisualProps&{source:string|null}){
 const [failed,setFailed]=useState(false);const [loaded,setLoaded]=useState(false);const fallback=!source||failed;
 return <div className="product-photo">
 {(!loaded||fallback)&&<Fallback {...props} sample={!fallback||props.sample}/>}
 {source&&!failed&&<img src={source} alt={props.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" style={{opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}
 </div>;
}

export function CatalogueProductVisual({item}:{item:UploadedCatalogueItem}){
 const id=useId().replace(/:/g,'');
 const [failed,setFailed]=useState(false);
 const [w,h]=((sizes as Record<string,number[]>)[item.evidence]||(sizes as Record<string,number[]>)[`page-${item.page}.jpg`])||[0,0];
 const [x0,y0,x1,y1]=item.box||[];
 const crop= w>0&&h>0&&x0>=0&&y0>=0&&x1<=1&&y1<=1&&x1>x0&&y1>y0&&(x1-x0<1||y1-y0<1);
 if(item.sourceKind==='web')return <ImageState title={item.name} store={item.store} source={item.imageUrl||null}/>;
 return <div className="product-photo">{crop&&!failed?
 <svg role="img" aria-label={`Catalogue image: ${item.name}`} viewBox={`${x0*w} ${y0*h} ${(x1-x0)*w} ${(y1-y0)*h}`} preserveAspectRatio="xMidYMid meet" style={{width:'90%',height:'90%'}}><defs><clipPath id={id} clipPathUnits="userSpaceOnUse"><rect x={x0*w} y={y0*h} width={(x1-x0)*w} height={(y1-y0)*h}/></clipPath></defs><image href={item.evidence} width={w} height={h} clipPath={`url(#${id})`} onError={()=>setFailed(true)}/></svg>
 :<Fallback title={item.name} store={item.store} label={failed?'Catalogue image unavailable':'Product illustration'}/>}</div>;
}
