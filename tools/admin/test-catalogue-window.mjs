import {PGlite} from '@electric-sql/pglite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new PGlite();
await db.exec(`create role anon;create role authenticated;create table public.deals(id uuid default gen_random_uuid(),title text,original_price numeric,discount_price numeric,store_category text,category text,image_url text,deal_url text,published_at timestamptz default now(),source_feed text constraint deals_source_feed_check check(source_feed in ('direct','scraper','seed')),upvotes int,coupon_code text,external_id text,last_seen_at timestamptz,is_active boolean default true,created_at timestamptz default now(),discount_pct int default 0,observed_region text,source_url text,promotion_ends_at timestamptz,unit_basis text,unit_price numeric,search_document tsvector,offer_conditions text);alter table public.deals enable row level security;create policy read_rows on public.deals for select using(true);grant select on public.deals to anon,authenticated;`);
await db.exec(readFileSync(new URL('../../supabase/migrations/20261130045020_dated_catalogue_product_source.sql',import.meta.url),'utf8'));
await db.exec(`grant select on public.current_deals to anon,authenticated;
insert into public.deals(title,store_category,discount_price,source_feed,external_id,published_at,last_seen_at,promotion_ends_at,source_url) values
('Dated catalogue','Coles',4.5,'catalogue','reviewed-catalogue:valid',now()-interval '10 days',now()-interval '7 days',now()+interval '1 hour','https://savehalf.vercel.app/catalogue-evidence/2026-11-27/page-1.jpg'),
('Future catalogue','Coles',4.5,'catalogue','reviewed-catalogue:future',now()+interval '1 hour',now()-interval '1 day',now()+interval '2 days','https://savehalf.vercel.app/catalogue-evidence/2026-11-27/page-1.jpg'),
('Expired catalogue','Coles',4.5,'catalogue','reviewed-catalogue:expired',now()-interval '2 days',now()-interval '1 day',now()-interval '1 second','https://savehalf.vercel.app/catalogue-evidence/2026-11-27/page-1.jpg'),
('Regular ALDI','Aldi',4.5,'catalogue','reviewed-catalogue:aldi',now()-interval '2 days',now()-interval '1 day',now()+interval '1 day','https://savehalf.vercel.app/catalogue-evidence/2026-11-27/page-1.jpg'),
('Stale source','Coles',4.5,'direct','old-direct',now()-interval '10 days',now()-interval '7 days',null,'https://example.test/product');`);
assert.deepEqual((await db.query('select title from public.current_deals')).rows,[{title:'Dated catalogue'}]);
await db.exec('set role anon');assert.equal((await db.query('select count(*)::int n from public.current_catalogue_identity')).rows[0].n,1);await db.exec('reset role');
await db.exec("update public.deals set promotion_ends_at=now()-interval '1 millisecond' where external_id='reviewed-catalogue:valid'");assert.equal((await db.query('select count(*)::int n from public.current_deals')).rows[0].n,0);
await db.close();console.log('PASS catalogue start/end, dated-window freshness, stale direct prices, ALDI exclusion and anonymous read');
