CREATE OR REPLACE FUNCTION public.resolve_marketing_audience(p_audience_type text, p_list_id uuid)
RETURNS TABLE(user_id uuid, email text)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
begin
  if p_audience_type = 'list' and p_list_id is not null then
    return query select m.user_id, p.email from public.marketing_list_members m join public.profiles p on p.id = m.user_id where m.list_id = p_list_id;
  elsif p_audience_type = 'buyers' then
    return query select distinct s.user_id, p.email from public.subscriptions s join public.profiles p on p.id = s.user_id where s.status = 'active' and s.plan <> 'free';
  elsif p_audience_type = 'non_buyers' then
    return query select p.id, p.email from public.profiles p where not exists (select 1 from public.subscriptions s where s.user_id = p.id and s.status = 'active' and s.plan <> 'free');
  elsif p_audience_type = 'onboarding_incomplete' then
    return query select p.id, p.email from public.profiles p
      where not exists (select 1 from public.subscriptions s where s.user_id = p.id and s.status = 'active' and s.plan <> 'free')
        and not exists (select 1 from public.intake_sessions i where i.user_id = p.id and i.status = 'completed');
  elsif p_audience_type = 'grace' then
    return query select g.user_id, p.email from public.grace_periods g join public.profiles p on p.id = g.user_id where g.status = 'active' and g.ends_at > now();
  elsif p_audience_type = 'grace_ending' then
    return query select g.user_id, p.email from public.grace_periods g join public.profiles p on p.id = g.user_id where g.status = 'active' and g.ends_at > now() and g.ends_at <= now() + interval '3 days';
  elsif p_audience_type = 'active' then
    return query select distinct p.id, p.email from public.profiles p join public.daily_activity d on d.user_id = p.id where d.activity_date >= (current_date - interval '7 days');
  elsif p_audience_type = 'inactive' then
    return query select p.id, p.email from public.profiles p where not exists (select 1 from public.daily_activity d where d.user_id = p.id and d.activity_date >= (current_date - interval '14 days'));
  else
    return query select p.id, p.email from public.profiles p;
  end if;
end;
$function$;