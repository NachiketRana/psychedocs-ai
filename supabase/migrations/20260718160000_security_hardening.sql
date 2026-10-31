-- Hardening per Supabase security advisors:
-- 1) Pin search_path on all helper/trigger functions.
-- 2) Trigger functions must not be callable through the /rest/v1/rpc API.

alter function public.handle_updated_at() set search_path = public;
alter function public.is_admin() set search_path = public;
alter function public.is_approved_doctor() set search_path = public;
alter function public.has_active_access(uuid) set search_path = public;
alter function public.owns_patient(uuid) set search_path = public;

revoke execute on function public.handle_new_user() from anon, authenticated, public;
revoke execute on function public.grant_access_on_appointment() from anon, authenticated, public;
revoke execute on function public.handle_updated_at() from anon, authenticated, public;
