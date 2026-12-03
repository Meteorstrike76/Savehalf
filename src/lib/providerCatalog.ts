import stores from '../data/providerStores.json';
export const PROVIDER_STORES=stores;
export const ADDITIONAL_PROVIDER_STORES=['Chemist Warehouse','Priceline','Officeworks','JB Hi-Fi','Bing Lee','The Good Guys'] as const;
export type AdditionalProviderStore=typeof ADDITIONAL_PROVIDER_STORES[number];
export function isProviderStore(name:unknown):name is string{return typeof name==='string'&&Object.values(PROVIDER_STORES).some(s=>s.name===name);}
