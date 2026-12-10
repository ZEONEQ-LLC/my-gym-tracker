-- «Konto löschen» (audit finding 13): a signed-in user deletes their own
-- account. Deleting the auth.users row cascades to profiles, exercises,
-- history_entries (all `on delete cascade`) and to the user's sessions,
-- refresh tokens and identities in the auth schema.
--
-- security definer: the function runs as its owner, because `authenticated`
-- has no rights on auth.users. It only ever deletes the row of auth.uid(), so
-- the caller cannot name another user. search_path is empty so nothing can be
-- shadowed; every name is schema-qualified.
--
-- Exception to "no security definer functions in public": PostgREST only
-- exposes `public`, and the alternative (a server route with the service-role
-- key) is the bigger risk. Approved by the owner on 10.12.2026.
--
-- Idempotent: safe to run again in the SQL editor.

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;

-- Supabase grants execute on new functions to anon and authenticated by
-- default; only signed-in users may call this one.
revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
