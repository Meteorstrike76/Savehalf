import {uploadedCatalogueItems} from './uploadedCatalogues';
export function reviewedCatalogue(externalId?:string){return externalId?.startsWith('reviewed-catalogue:')?uploadedCatalogueItems.find(p=>'reviewed-catalogue:'+p.id===externalId):undefined;}
