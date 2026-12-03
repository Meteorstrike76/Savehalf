import entries from '@/data/currentRetailerOffers.json';

export type RetailerOffer = {
  id: string;
  retailer: string;
  title: string;
  category: 'Food & drink' | 'Groceries' | 'Home & living' | 'Tech' | 'Fashion & beauty';
  priceText: string;
  availability: string;
  terms: string;
  sourceUrl: string;
  checkedAt: string;
  endsOn?: string;
  endsAt?: string;
};

export const retailerOffers: readonly RetailerOffer[] = entries as RetailerOffer[];

function sydneyCalendarDay(now: number) {
  const parts = new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const value = (type: string) => parts.find(part => part.type === type)?.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function currentRetailerOffers(now = Date.now(), offers = retailerOffers) {
  if (!Number.isFinite(now)) return [];
  const today = sydneyCalendarDay(now);
  return offers.filter(offer => {
    const checked = Date.parse(offer.checkedAt);
    // Recheck undated offers sooner. A check is evidence, not a guarantee.
    const maxAge = (offer.endsOn ? 7 : 3) * 86400000;
    return Number.isFinite(checked) && checked <= now && now - checked < maxAge &&
      (offer.endsAt ? now < Date.parse(offer.endsAt) : !offer.endsOn || today <= offer.endsOn);
  });
}
