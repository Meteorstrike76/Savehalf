import type {WatchProduct} from './watchlist';
import type {UploadedCatalogueItem} from './uploadedCatalogues';
export type ProviderProduct={id:string;store:string;title:string;price:number;average_30d:number|null;product_url:string;image_url:string|null;source_updated_at:string;retrieved_at:string};
export function catalogueWatch(p:UploadedCatalogueItem):WatchProduct {
 return {id:'catalogue-ad:'+p.id,title:p.name,store:p.store,category:'Groceries',discountPrice:p.price,originalPrice:null,discountPct:0,imageUrl:p.imageUrl||null,dealUrl:p.productUrl||p.evidence,publishedAt:p.checkedAt,lastSeenAt:p.checkedAt,couponCode:null,isActive:true,source:'catalogue-ad',catalogueEntry:p};
}
export function providerWatch(p:ProviderProduct):WatchProduct {
 return {id:'provider:'+p.id,externalId:p.id,title:p.title,store:p.store,category:'Groceries',discountPrice:Number(p.price),originalPrice:null,discountPct:0,imageUrl:p.image_url,dealUrl:p.product_url,publishedAt:p.source_updated_at,lastSeenAt:p.source_updated_at,retrievedAt:p.retrieved_at,couponCode:null,isActive:true,source:'provider'};
}
