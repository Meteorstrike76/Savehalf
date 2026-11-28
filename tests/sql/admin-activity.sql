-- Run as database owner; all fixtures and claims are rolled back.
begin;
do $$
declare owner_id uuid; r jsonb; today date:=(now() at time zone 'Australia/Sydney')::date;
begin
 if has_function_privilege('anon','public.admin_activity_report(date,date,text,text)','EXECUTE') then raise exception 'Anonymous report access';end if;
 if has_table_privilege('authenticated','admin_private.events','SELECT') then raise exception 'Direct event access';end if;
 select a.user_id into strict owner_id from public.site_administrators a join auth.users u on u.id=a.user_id where u.email_confirmed_at is not null limit 1;
 perform set_config('request.jwt.claims','{}',true);
 begin perform public.admin_activity_report(today,today);raise exception 'Missing identity accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub','11111111-1111-4111-8111-111111111111','aal','aal2')::text,true);
 begin perform public.admin_activity_report(today,today);raise exception 'Non-admin accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'aal','aal1')::text,true);
 begin perform public.admin_activity_report(today,today);raise exception 'Missing MFA accepted';exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'aal','aal2')::text,true);
 r:=public.admin_activity_report(today,today);
 if jsonb_typeof(r->'rows')<>'array' or jsonb_typeof(r->'lifecycle')<>'object' or jsonb_typeof(r->'runs')<>'array' then raise exception 'Invalid report shape';end if;
 begin perform public.admin_activity_report(today+1,today);raise exception 'Invalid range accepted';exception when raise_exception then if sqlerrm='Invalid range accepted' then raise;end if;end;
 insert into admin_private.events(day,event,dimension,entity,store,total) values(today,'product_view','product','activity-test-a','activity-fixture',7),(today,'search','feature','activity-test-b','activity-fixture',3);
 r:=public.admin_activity_report(today,today,'activity-fixture','product_view');
 if (r->'metrics'->>'product_view')::int<>7 or (r->>'groups')::int<>1 or (r->'daily'->0->>'total')::int<>7 then raise exception 'Filtered aggregation inaccurate';end if;
 r:=public.admin_activity_report(today,today,'activity-fixture','');
 if (r->>'groups')::int<>2 or (r->'daily'->0->>'total')::int<>10 then raise exception 'Combined aggregation inaccurate';end if;
 insert into admin_private.events(day,event,dimension,entity,store,total) select today,'impression','product','cap-'||n,'activity-cap-fixture',1 from generate_series(1,2001)n;
 r:=public.admin_activity_report(today,today,'activity-cap-fixture','');
 if (r->>'groups')::int<>2001 or jsonb_array_length(r->'rows')<>2000 or (r->'metrics'->>'impression')::int<>2001 then raise exception 'Capped report must preserve full totals';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',owner_id,'aal','aal2')::text,true);
end$$;
set local role authenticated;
select jsonb_typeof(public.admin_activity_report((now() at time zone 'Australia/Sydney')::date,(now() at time zone 'Australia/Sydney')::date)->'rows')='array' as authenticated_mfa_report_passed;
rollback;
