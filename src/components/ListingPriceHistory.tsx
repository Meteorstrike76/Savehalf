import {readObservations} from '@/lib/priceEvidence';
import type {WatchProduct} from '@/lib/watchlist';
import PriceRangeChart from './PriceRangeChart';
export default function ListingPriceHistory({product}:{product:WatchProduct}){
 const points=readObservations().filter(p=>p.id===product.id&&p.title===product.title&&p.store===product.store&&Date.parse(p.at)>=Date.now()-90*86400000).map(p=>({at:Date.parse(p.at),price:p.price}));
 return <><h3>{product.title}</h3><p>{product.store} · Observations retained on this device, up to 90 days. Watching and checking a product records its source date once. Reopening the panel does not create new dated prices.</p><PriceRangeChart key={product.id+':'+points.length} points={points}/></>;
}
