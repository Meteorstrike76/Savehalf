-- Read-only aggregates; existing consent, collection budgets and retention remain in force.
create function admin_private.activity_report(p_from date, p_to date, p_store text default '', p_event text default '')
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb; today date:=(now() at time zone 'Australia/Sydney')::date;
begin
 if admin_private.role() is null then raise exception 'Administrator MFA required' using errcode='42501';end if;
 if p_from is null or p_to is null or p_from<today-90 or p_to>today or p_to<p_from or p_store is null or p_event is null or length(p_store)>80 or length(p_event)>30 then raise exception 'Choose a valid range within 90 days';end if;
 with filtered as materialized (
  select e.* from admin_private.events e where e.day between p_from and p_to and (p_store='' or e.store=p_store) and (p_event='' or e.event=p_event)
 ), grouped as materialized (
  select e.event,e.dimension,e.entity,e.store,sum(e.total) as total from filtered e group by e.event,e.dimension,e.entity,e.store
 ), ranked as (
  select g.*,d.title,coalesce(d.category,case when g.dimension='category' then g.entity end) as category from grouped g left join public.deals d on g.dimension='product' and d.id::text=g.entity order by g.total desc,g.event,g.entity,g.store limit 2000
 ) select jsonb_build_object(
  'rows',coalesce((select jsonb_agg(r) from ranked r),'[]'::jsonb),
  'groups',(select count(*) from grouped),
  'daily',coalesce((select jsonb_agg(d order by d.day) from (select day,sum(total) as total from filtered group by day)d),'[]'::jsonb),
  'metrics',coalesce((select jsonb_object_agg(event,total) from (select event,sum(total) as total from filtered group by event)m),'{}'::jsonb),
  'retailers',coalesce((select jsonb_agg(store order by store) from (select distinct store from admin_private.events where day between p_from and p_to and store<>'')s),'[]'::jsonb),
  'audit',coalesce((select jsonb_agg(a order by a.created_at desc,a.id desc) from (select id,action,target,created_at from admin_private.audit where created_at >= p_from::timestamp at time zone 'Australia/Sydney' and created_at < (p_to+1)::timestamp at time zone 'Australia/Sydney' order by created_at desc,id desc limit 50)a),'[]'::jsonb),
  'sources',coalesce((select jsonb_agg(s order by s.retailer) from (select a.retailer,a.paused,c.status,c.last_success_at,c.saved from admin_private.sources a left join public.collection_status c on c.store=a.retailer where p_store='' or a.retailer=p_store)s),'[]'::jsonb),
  'enabled',(select value from admin_private.settings where key='analytics'),
  'events_today',coalesce((select events from admin_private.limits where day=today),0),
  'daily_cap',5000,'generated_at',now()
 ) into result;
 return result;
end$$;
revoke all on function admin_private.activity_report(date,date,text,text) from public,anon;
grant execute on function admin_private.activity_report(date,date,text,text) to authenticated;
create function public.admin_activity_report(p_from date,p_to date,p_store text default '',p_event text default '') returns jsonb language sql stable security invoker set search_path='' as $$
 select admin_private.activity_report(p_from,p_to,p_store,p_event);
$$;
revoke all on function public.admin_activity_report(date,date,text,text) from public,anon;
grant execute on function public.admin_activity_report(date,date,text,text) to authenticated;
