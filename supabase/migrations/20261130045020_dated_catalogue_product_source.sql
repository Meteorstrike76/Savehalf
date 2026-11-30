alter table public.deals drop constraint deals_source_feed_check;
alter table public.deals add constraint deals_source_feed_check check(source_feed in ('direct','scraper','seed','catalogue'));
-- ALDI requires a positive monetary reduction; rounded percentage is not evidence.
create or replace view public.current_deals with (security_invoker=true) as
 SELECT id,
    title,
    original_price,
    discount_price,
    store_category,
    category,
    image_url,
    deal_url,
    published_at,
    source_feed,
    upvotes,
    coupon_code,
    external_id,
    last_seen_at,
    is_active,
    created_at,
    discount_pct,
    observed_region,
    source_url,
    promotion_ends_at,
    unit_basis,
    unit_price,
    search_document,
    offer_conditions
   FROM deals
  WHERE is_active AND source_feed <> 'seed' AND published_at <= now() AND last_seen_at <= now()
    AND (lower(trim(store_category)) <> 'aldi' OR original_price > discount_price)
    AND (promotion_ends_at IS NULL OR promotion_ends_at > now())
    AND (
      (source_feed='catalogue' AND external_id LIKE 'reviewed-catalogue:%'
       AND source_url LIKE 'https://savehalf.vercel.app/catalogue-evidence/%'
       AND promotion_ends_at IS NOT NULL AND promotion_ends_at>published_at)
      OR (source_feed<>'catalogue' AND last_seen_at>now()-interval '72 hours'
          AND (store_category NOT IN ('Coles','Woolworths') OR last_seen_at >= ((date_trunc('day',now() AT TIME ZONE 'Australia/Sydney')-((extract(isodow from now() AT TIME ZONE 'Australia/Sydney')::integer+4)%7)*interval '1 day') AT TIME ZONE 'Australia/Sydney')))
    );
create view public.current_catalogue_identity with(security_invoker=true) as
 select external_id from public.current_deals where source_feed='catalogue';
grant select on public.current_catalogue_identity to anon,authenticated;
