-- Run once in Supabase Dashboard → SQL Editor if login loops after signup.
-- Fixes auth users that exist without profile/patient rows.

-- 1) Backfill missing rows for existing accounts
insert into public.profiles (id, full_name, role)
select u.id,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  'patient'
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

insert into public.patients (user_id, display_name)
select u.id,
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1))
from auth.users u
left join public.patients pt on pt.user_id = u.id
where pt.id is null;

-- 2) Self-healing RPC for future edge cases (called automatically on login)
create or replace function public.ensure_user_profile()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  display text;
begin
  if uid is null then
    return;
  end if;

  select coalesce(
    (select raw_user_meta_data ->> 'full_name' from auth.users where id = uid),
    split_part((select email from auth.users where id = uid), '@', 1),
    'User'
  ) into display;

  insert into public.profiles (id, full_name, role)
  values (uid, display, 'patient')
  on conflict (id) do nothing;

  insert into public.patients (user_id, display_name)
  values (uid, display)
  on conflict (user_id) do nothing;
end;
$$;

revoke all on function public.ensure_user_profile() from public;
grant execute on function public.ensure_user_profile() to authenticated;
