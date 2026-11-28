-- Minute buckets reuse the existing validated, quota-limited aggregate ingestion.
create table admin_private.event_minutes(
 minute timestamptz not null,event text not null,dimension text not null,entity text not null,store text not null,
 total integer not null,last_received_at timestamptz not null,
 primary key(minute,event,dimension,entity,store)
);
alter table admin_private.event_minutes enable row level security;
revoke all on admin_private.event_minutes from public,anon,authenticated;
create function admin_private.capture_event_minute() returns trigger language plpgsql security definer set search_path='' as $$
declare amount integer; received timestamptz:=clock_timestamp();
begin
 if new.day<>(received at time zone 'Australia/Sydney')::date then return new;end if;
 amount:=case when tg_op='INSERT' then new.total else new.total-old.total end;
 if amount<=0 then return new;end if;
 insert into admin_private.event_minutes(minute,event,dimension,entity,store,total,last_received_at)
 values(date_trunc('minute',received),new.event,new.dimension,new.entity,new.store,amount,received)
 on conflict on constraint event_minutes_pkey do update set total=admin_private.event_minutes.total+excluded.total,last_received_at=excluded.last_received_at;
 delete from admin_private.event_minutes where minute<received-interval '60 minutes';
 return new;
end$$;
revoke all on function admin_private.capture_event_minute() from public,anon,authenticated;
create trigger capture_event_minute after insert or update on admin_private.events for each row execute function admin_private.capture_event_minute();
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
  ev:=e->>'event';dim:=e->>'dimension';entity:=left(coalesce(e->>'entity',''),80);st:='';
  if ev in ('catalogue_impression','catalogue_open') then
   if dim<>'retailer' or not exists(select 1 from admin_private.sources where retailer=entity) then continue;end if;st:=entity;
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
create function admin_private.activity_live() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare enabled boolean; used integer; database_bytes bigint;
begin
 if admin_private.role() is null then raise exception 'Administrator MFA required' using errcode='42501';end if;
 enabled:=coalesce((select value='true'::jsonb from admin_private.settings where key='analytics'),false);
 used:=coalesce((select events from admin_private.limits where day=(now() at time zone 'Australia/Sydney')::date),0);
 database_bytes:=pg_database_size(current_database());
 return jsonb_build_object(
 'enabled',enabled,'ingestion_status',case when not enabled then 'paused' when database_bytes>52428800 then 'database_limit' when used>=5000 then 'daily_limit' else 'ready' end,
 'events_today',used,'daily_cap',5000,'generated_at',now(),
 'last_received_at',(select max(last_received_at) from admin_private.event_minutes),
 'events_5m',coalesce((select sum(total) from admin_private.event_minutes where minute>=date_trunc('minute',now())-interval '4 minutes'),0),
 'events_30m',coalesce((select sum(total) from admin_private.event_minutes where minute>=date_trunc('minute',now())-interval '29 minutes'),0),
 'buckets',(select jsonb_agg(jsonb_build_object('minute',b,'total',coalesce(c.total,0)) order by b) from generate_series(date_trunc('minute',now())-interval '29 minutes',date_trunc('minute',now()),interval '1 minute')b left join (select minute,sum(total)total from admin_private.event_minutes group by minute)c on c.minute=b),
 'recent',coalesce((select jsonb_agg(r order by r.last_received_at desc,r.event,r.entity) from (
 select e.event,e.dimension,e.entity,e.store,d.title,sum(e.total)total,max(e.last_received_at)last_received_at from admin_private.event_minutes e left join public.deals d on e.dimension='product' and d.id::text=e.entity where e.minute>=date_trunc('minute',now())-interval '4 minutes' group by e.event,e.dimension,e.entity,e.store,d.title order by max(e.last_received_at) desc,e.event,e.entity limit 30)r),'[]'::jsonb));
end$$;
revoke all on function admin_private.activity_live() from public,anon;
grant execute on function admin_private.activity_live() to authenticated;
create function public.admin_activity_live() returns jsonb language sql stable security invoker set search_path='' as $$select admin_private.activity_live()$$;
revoke all on function public.admin_activity_live() from public,anon;
grant execute on function public.admin_activity_live() to authenticated;
