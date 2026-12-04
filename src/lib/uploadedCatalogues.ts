import batch from '../data/uploadedCatalogueItems.json';
import webSales from '../data/webSaleItems.json';
type Common={bucket?:string;priceLabel?:string;edition?:string;endDateBasis?:string;startDateBasis?:string;conditionEvidence?:string;sourceKind?:string;sourceLabel?:string;referencePrice?:number|null;referenceLabel?:string|null;imageUrl?:string|null;productUrl?:string|null};
type WebSale=(typeof webSales.rows)[number]&{page?:undefined;box?:undefined};
export type UploadedCatalogueItem = ((typeof batch.rows)[number]|WebSale)&Common;
export const uploadedCatalogueItems:UploadedCatalogueItem[] = [...batch.rows,...webSales.rows.map(p=>({...p,unit:'advertised'}))];
function webSourceValid(row:UploadedCatalogueItem){
 if(row.sourceKind!=='web')return true;
 if(!Number.isFinite(row.price)||row.price<=0||row.price>5000||row.referencePrice!=null&&(!Number.isFinite(row.referencePrice)||row.referencePrice<=row.price))return false;
 try{
  const source=new URL(row.evidence);
  if(source.protocol!=='https:'||source.username||source.password||!['www.promocodes.com.au','www.priceline.com.au','au-catalogues.com','www.grocerywise.com.au'].includes(source.hostname))return false;
  if(row.imageUrl){const image=new URL(row.imageUrl);if(image.protocol!=='https:'||image.username||image.password)return false;}
  if(row.productUrl){const target=new URL(row.productUrl);const domains:Record<string,string>={Coles:'www.coles.com.au',Woolworths:'www.woolworths.com.au',Priceline:'www.priceline.com.au','Chemist Warehouse':'www.chemistwarehouse.com.au',IGA:'www.iga.com.au'};if(target.protocol!=='https:'||target.hostname!==domains[row.store]||target.username||target.password)return false;}
 }catch{return false;}
 return true;
}
function validDay(value:unknown):value is string {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const parsed=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===value;
}
export function uploadedCatalogueCurrent(row:UploadedCatalogueItem,now=Date.now()) {
 if(!webSourceValid(row))return false;
 const checked=Date.parse(row.checkedAt);
 if(row.store.toLowerCase()==='aldi'||(row.evidence.startsWith('/catalogue-evidence/2026-11-19/')&&(row.page??0)>=15&&(row.page??0)<=21)||!Number.isFinite(now)||!Number.isFinite(checked)||checked>now||!validDay(row.validFrom))return false;
 if(row.validTo!==null&&(!validDay(row.validTo)||row.validTo<row.validFrom))return false;
 // Date-only advertisements run through the entire end day in the edition's zone.
 // Unverified/national editions use the site's disclosed Sydney timezone.
 const zones:Record<string,string>={NSW:'Australia/Sydney',ACT:'Australia/Sydney',VIC:'Australia/Melbourne',TAS:'Australia/Hobart',QLD:'Australia/Brisbane',SA:'Australia/Adelaide',NT:'Australia/Darwin',WA:'Australia/Perth'};
 const zone=zones[row.region]||'Australia/Sydney';
 const parts=new Intl.DateTimeFormat('en-AU',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now));
 const part=(type:string)=>parts.find(p=>p.type===type)!.value;
 const today=`${part('year')}-${part('month')}-${part('day')}`;
 if(today<row.validFrom)return false;
 return row.validTo?today<=row.validTo:now-checked<24*3600000;
}

// A price-sorted single source should not hide the other catalogue retailers.
export function diverseCatalogueRows(rows:UploadedCatalogueItem[]) {
 const groups=Array.from(new Set(rows.map(p=>p.store))).sort((a,b)=>a==='IGA'?-1:b==='IGA'?1:a.localeCompare(b)).map(s=>rows.filter(p=>p.store===s));
 const result:UploadedCatalogueItem[]=[];
 for(let i=0;i<Math.max(0,...groups.map(g=>g.length));i++)for(const group of groups)if(group[i])result.push(group[i]);
 return result;
}
