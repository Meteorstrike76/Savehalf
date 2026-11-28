create or replace function admin_private.record_events(p_events jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare e jsonb; ev text; dim text; entity text; st text; amount int:=0;
begin
 if coalesce((select value from admin_private.settings where key='analytics'),'false'::jsonb)<>'true'::jsonb or p_events is null or jsonb_typeof(p_events)<>'array' then return false;end if;
 if jsonb_array_length(p_events)>20 or pg_column_size(p_events)>8000 or pg_database_size(current_database())>52428800 then return false;end if;
 perform pg_advisory_xact_lock(7351933);
 insert into admin_private.limits(day) values((now() at time zone 'Australia/Sydney')::date) on conflict do nothing;
 if (select events from admin_private.limits where day=(now() at time zone 'Australia/Sydney')::date)+jsonb_array_length(p_events)>5000 then return false;end if;
 if exists(select 1 from admin_private.limits where day=(now() at time zone 'Australia/Sydney')::date and last_batch>now()-interval '200 milliseconds') then return false;end if;
 for e in select * from jsonb_array_elements(p_events) loop
  if jsonb_typeof(e) is distinct from 'object' or e->>'event' is null or e->>'dimension' is null or e->>'entity' is null then continue;end if;
  ev:=e->>'event';dim:=e->>'dimension';entity:=left(e->>'entity',80);st:='';
  if ev in ('catalogue_impression','catalogue_open') then
   if dim is distinct from 'retailer' or not exists(select 1 from admin_private.sources where retailer=entity) then continue;end if;st:=entity;
  elsif ev in ('product_view','outbound_click','impression','save','list','compare') then
   if entity !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then continue;end if;
   select store_category into st from public.deals where id=entity::uuid and source_feed<>'seed';if not found then continue;end if;dim:='product';
  elsif ev in ('page_view','section_view','feature','search','zero_results') then
   if dim not in ('page','section','feature','category') or entity not in ('home','guides','deals','catalogue','saved','eats','watchlist','list','compare','meal','radar','suggest','search','Groceries','Electronics','Home & Living','Fashion','Clearance','All') then continue;end if;
  else continue;end if;
  insert into admin_private.events(day,event,dimension,entity,store) values((now() at time zone 'Australia/Sydney')::date,ev,dim,entity,coalesce(st,'')) on conflict on constraint events_pkey do update set total=admin_private.events.total+1;
  amount:=amount+1;
 end loop;
 update admin_private.limits set events=events+amount,last_batch=now() where day=(now() at time zone 'Australia/Sydney')::date;
 delete from admin_private.events where day<(now() at time zone 'Australia/Sydney')::date-90;delete from admin_private.limits where day<(now() at time zone 'Australia/Sydney')::date-90;
 return true;
end$$;
