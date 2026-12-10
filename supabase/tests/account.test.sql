-- «Konto löschen»: a user deletes only their own account and all its rows.
-- Same setup as rls.test.sql; everything is rolled back. Made-up users.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(16);

insert into auth.users (id, email, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'anna@example.com', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  'authenticated', 'authenticated');

insert into public.exercises (user_id, id, name)
values
  ('11111111-1111-1111-1111-111111111111', 'bankdruecken', 'Bankdrücken Anna'),
  ('22222222-2222-2222-2222-222222222222', 'bankdruecken', 'Bankdrücken Ben');

insert into public.history_entries (user_id, id, exercise_id, date)
values
  ('11111111-1111-1111-1111-111111111111', 'e1', 'bankdruecken', '2026-01-01'),
  ('22222222-2222-2222-2222-222222222222', 'e1', 'bankdruecken', '2026-01-01');

select function_privs_are('public', 'delete_own_account', array[]::text[], 'anon', array[]::text[],
  'anon may not execute delete_own_account');

select function_privs_are('public', 'delete_own_account', array[]::text[], 'authenticated', array['EXECUTE'],
  'signed-in users may execute delete_own_account');

-- The auth rows of a user go with it (checked on the foreign keys, so the test
-- does not depend on the column set of the local auth version).
select ok(exists(select 1 from pg_constraint where contype = 'f' and confdeltype = 'c'
    and conrelid = 'auth.sessions'::regclass and confrelid = 'auth.users'::regclass),
  'sessions are deleted with the user');
select ok(exists(select 1 from pg_constraint where contype = 'f' and confdeltype = 'c'
    and conrelid = 'auth.identities'::regclass and confrelid = 'auth.users'::regclass),
  'identities are deleted with the user');
select ok(exists(select 1 from pg_constraint where contype = 'f' and confdeltype = 'c'
    and conrelid = 'auth.refresh_tokens'::regclass and confrelid = 'auth.sessions'::regclass),
  'refresh tokens are deleted with their session');

-- Signed out: no execute right.
set local role anon;
select throws_ok($$ select public.delete_own_account() $$, '42501', null,
  'anon cannot delete an account');
reset role;

-- Authenticated role without a user id: refused.
set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$ select public.delete_own_account() $$, '28000', null,
  'no user id, no deletion');

-- Anna deletes her account.
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok($$ select public.delete_own_account() $$, 'Anna deletes her own account');
reset role;

select is((select count(*)::int from auth.users where id = '11111111-1111-1111-1111-111111111111'), 0,
  'Anna''s auth user is gone');
select is((select count(*)::int from public.profiles where user_id = '11111111-1111-1111-1111-111111111111'), 0,
  'Anna''s profile is gone');
select is((select count(*)::int from public.exercises where user_id = '11111111-1111-1111-1111-111111111111'), 0,
  'Anna''s exercises are gone');
select is((select count(*)::int from public.history_entries where user_id = '11111111-1111-1111-1111-111111111111'), 0,
  'Anna''s trainings are gone');

select is((select count(*)::int from auth.users where id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s auth user is untouched');
select is((select count(*)::int from public.profiles where user_id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s profile is untouched');
select is((select count(*)::int from public.exercises where user_id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s exercise is untouched');
select is((select count(*)::int from public.history_entries where user_id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s training is untouched');

select * from finish();
rollback;
