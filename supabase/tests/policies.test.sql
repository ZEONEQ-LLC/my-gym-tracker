-- Policy shape: every own-rows policy compares user_id with a sub-select of
-- auth.uid(), so it is evaluated once per query. Behaviour is proven in
-- rls.test.sql; this file guards the form. Rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(3);

select is(
  (select count(*)::int from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'exercises', 'history_entries')),
  12, 'all 12 own-rows policies exist');

select is(
  (select count(*)::int from pg_policies
    where schemaname = 'public'
      and coalesce(qual, '') ~ 'auth\.uid\(\)' and coalesce(qual, '') !~* 'select auth\.uid\(\)'),
  0, 'no USING expression calls auth.uid() per row');

select is(
  (select count(*)::int from pg_policies
    where schemaname = 'public'
      and coalesce(with_check, '') ~ 'auth\.uid\(\)' and coalesce(with_check, '') !~* 'select auth\.uid\(\)'),
  0, 'no WITH CHECK expression calls auth.uid() per row');

select * from finish();
rollback;
