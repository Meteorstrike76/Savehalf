create function admin_private.activity_operations(p_from date,p_to date,p_store text default '') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare today date:=(now() at time zone 'Australia/Sydney')::date;
begin
 if admin_private.role() is null then raise exception 'Administrator MFA required' using errcode='42501';end if;
 if p_from is null or p_to is null or p_from<today-90 or p_to>today or p_to<p_from or p_store is null or length(p_store)>80 then raise exception 'Choose a valid range within 90 days';end if;
 return jsonb_build_object(
 'runs',coalesce((select jsonb_agg(r order by r.at desc,r.id desc) from (select id,store,at,status,rows,requests,body_bytes from public.collection_audit where at>=p_from::timestamp at time zone 'Australia/Sydney' and at<(p_to+1)::timestamp at time zone 'Australia/Sydney' and (p_store='' or store=p_store) order by at desc,id desc limit 50)r),'[]'::jsonb),
 'lifecycle',coalesce((select jsonb_object_agg(state,total) from (
 select state,count(*) as total from (
 select case when d.promotion_ends_at<=now() then 'Expired' when d.published_at>now() then 'Scheduled' when not d.is_active then 'Inactive' when exists(select 1 from public.current_deals c where c.id=d.id) then 'Publicly eligible' else 'Other retained' end as state
 from public.deals d where p_store='' or d.store_category=p_store)s group by state)g),'{}'::jsonb));
end$$;
revoke all on function admin_private.activity_operations(date,date,text) from public,anon;
grant execute on function admin_private.activity_operations(date,date,text) to authenticated;
create or replace function public.admin_activity_report(p_from date,p_to date,p_store text default '',p_event text default '') returns jsonb language sql stable security invoker set search_path='' as $$
 select admin_private.activity_report(p_from,p_to,p_store,p_event) || admin_private.activity_operations(p_from,p_to,p_store);
$$;
