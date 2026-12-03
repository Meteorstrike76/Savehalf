-- Existing provider cache only; keep RLS, expiry and service-only writes unchanged.
alter table public.provider_products drop constraint provider_products_store_check;
alter table public.provider_products add constraint provider_products_store_check
 check(store in ('Coles','Woolworths','Big W','Kmart','Chemist Warehouse','Priceline','Officeworks','JB Hi-Fi','Bing Lee','The Good Guys'));
-- Stable provider IDs already have a primary key; prevent duplicate retailer URLs too.
create unique index provider_products_store_url_key on public.provider_products(store,product_url);
