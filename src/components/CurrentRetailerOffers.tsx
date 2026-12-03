import { useEffect, useState } from 'react';
import { ArrowUpRight, Coffee, Laptop, Shirt, ShoppingBasket, Sofa } from 'lucide-react';
import { catalogueDate } from '@/lib/browseUx';
import { currentRetailerOffers, type RetailerOffer } from '@/lib/retailerOffers';

const icons = {
  'Food & drink': Coffee, Groceries: ShoppingBasket, 'Home & living': Sofa,
  Tech: Laptop, 'Fashion & beauty': Shirt,
} satisfies Record<RetailerOffer['category'], typeof Coffee>;

export default function CurrentRetailerOffers({ now }: { now: number }) {
  const [expanded, setExpanded] = useState(() => window.location.hash === '#current-retailer-offers');
  useEffect(() => {
    const reveal = () => {
      if (window.location.hash === '#current-retailer-offers') setExpanded(true);
    };
    reveal();
    window.addEventListener('hashchange', reveal);
    return () => window.removeEventListener('hashchange', reveal);
  }, []);
  const offers = currentRetailerOffers(now);
  if (!offers.length) return null;
  return <section id="current-retailer-offers" aria-labelledby="current-retailer-offers-title" className="current-retailer-offers">
    <span className="eyebrow">FROM RETAILER WEBSITES</span>
    <h2 id="current-retailer-offers-title">Current retailer offers</h2>
    <p>Retailer-advertised prices and promotions, separate from verified product price reductions. Check your store, stock and final price.</p>
    <details open={expanded} onToggle={event=>setExpanded(event.currentTarget.open)} className="browse-explainer"><summary>Browse {offers.length} current offers</summary>
    {expanded && <div className="direct-offer-grid">
      {offers.map(offer => {
        const Icon = icons[offer.category];
        const checked = new Date(offer.checkedAt).toLocaleDateString('en-AU', {timeZone:'Australia/Sydney',day:'numeric',month:'short',year:'numeric'});
        return <article key={offer.id} className="direct-offer-card">
          <div className="direct-offer-card-top"><span><Icon size={17} aria-hidden="true"/> {offer.retailer}</span><span>{offer.category}</span></div>
          <h3>{offer.title}</h3>
          <strong>{offer.priceText}</strong>
          <p>{offer.availability}. {offer.terms}</p>
          <small>Source checked {checked}{offer.endsOn ? ` · Ends ${catalogueDate(offer.endsOn)}` : ' · No published end date'}</small>
          <div><a href={offer.sourceUrl} target="_blank" rel="noopener noreferrer">Check retailer offer<span className="sr-only">: {offer.title} (opens in a new tab)</span> <ArrowUpRight size={14} aria-hidden="true"/></a></div>
        </article>;
      })}
    </div>}
    </details>
  </section>;
}
