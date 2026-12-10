-- RLS tests: every user sees and changes only their own rows.
-- Runs in CI via `supabase test db` against a local stack built from
-- supabase/migrations. Everything happens inside one transaction and is
-- rolled back. Users are made up (example.com).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(28);

-- ---------------------------------------------------------------------------
-- Setup as superuser: two users, the signup trigger creates their profiles.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'anna@example.com', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  'authenticated', 'authenticated');

select is(
  (select count(*)::int from public.profiles
    where user_id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')),
  2, 'signup trigger creates one profile per user');

insert into public.exercises (user_id, id, name)
values
  ('11111111-1111-1111-1111-111111111111', 'bankdruecken', 'Bankdrücken Anna'),
  ('22222222-2222-2222-2222-222222222222', 'bankdruecken', 'Bankdrücken Ben');

insert into public.history_entries (user_id, id, exercise_id, date)
values
  ('11111111-1111-1111-1111-111111111111', 'e1', 'bankdruecken', '2026-01-01'),
  ('22222222-2222-2222-2222-222222222222', 'e1', 'bankdruecken', '2026-01-01');

-- RLS is on for every table.
select ok((select relrowsecurity from pg_class where oid = 'public.profiles'::regclass), 'RLS on profiles');
select ok((select relrowsecurity from pg_class where oid = 'public.exercises'::regclass), 'RLS on exercises');
select ok((select relrowsecurity from pg_class where oid = 'public.history_entries'::regclass), 'RLS on history_entries');

-- ---------------------------------------------------------------------------
-- As Anna.
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is((select count(*)::int from public.profiles), 1, 'Anna sees only her profile');
select is((select count(*)::int from public.exercises), 1, 'Anna sees only her exercises');
select is((select name from public.exercises), 'Bankdrücken Anna', 'Anna sees her own exercise');
select is((select count(*)::int from public.history_entries), 1, 'Anna sees only her history');

-- Writes to Ben's rows affect nothing.
update public.profiles set name = 'gehackt' where user_id = '22222222-2222-2222-2222-222222222222';
update public.exercises set name = 'gehackt' where user_id = '22222222-2222-2222-2222-222222222222';
update public.history_entries set note = 'gehackt' where user_id = '22222222-2222-2222-2222-222222222222';
delete from public.history_entries where user_id = '22222222-2222-2222-2222-222222222222';
delete from public.exercises where user_id = '22222222-2222-2222-2222-222222222222';
delete from public.profiles where user_id = '22222222-2222-2222-2222-222222222222';

-- Inserting rows for Ben is rejected.
select throws_ok(
  $$ insert into public.exercises (user_id, id, name) values ('22222222-2222-2222-2222-222222222222', 'x', 'x') $$,
  '42501', null, 'Anna cannot insert an exercise for Ben');
select throws_ok(
  $$ insert into public.history_entries (user_id, id, exercise_id, date) values ('22222222-2222-2222-2222-222222222222', 'e9', 'bankdruecken', '2026-01-02') $$,
  '42501', null, 'Anna cannot insert history for Ben');
select throws_ok(
  $$ insert into public.profiles (user_id) values ('22222222-2222-2222-2222-222222222222') $$,
  '42501', null, 'Anna cannot insert a profile for Ben');

-- Moving her own row to Ben is rejected (WITH CHECK).
select throws_ok(
  $$ update public.exercises set user_id = '22222222-2222-2222-2222-222222222222' where id = 'bankdruecken' $$,
  '42501', null, 'Anna cannot hand her exercise over to Ben');
select throws_ok(
  $$ update public.profiles set user_id = '22222222-2222-2222-2222-222222222222' $$,
  '42501', null, 'Anna cannot hand her profile over to Ben');

-- Her own rows work normally.
select lives_ok(
  $$ insert into public.exercises (user_id, id, name) values ('11111111-1111-1111-1111-111111111111', 'kniebeuge', 'Kniebeuge') $$,
  'Anna can insert her own exercise');
select lives_ok(
  $$ insert into public.history_entries (user_id, id, exercise_id, date) values ('11111111-1111-1111-1111-111111111111', 'e2', 'kniebeuge', '2026-01-02') $$,
  'Anna can log her own training');
select lives_ok(
  $$ update public.profiles set name = 'Anna' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  'Anna can update her profile');
select is((select name from public.profiles), 'Anna', 'Anna''s profile update persisted');

-- ---------------------------------------------------------------------------
-- Anonymous visitors see nothing.
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.profiles), 0, 'anon sees no profiles');
select is((select count(*)::int from public.exercises), 0, 'anon sees no exercises');
select is((select count(*)::int from public.history_entries), 0, 'anon sees no history');
select throws_ok(
  $$ insert into public.exercises (user_id, id, name) values ('11111111-1111-1111-1111-111111111111', 'y', 'y') $$,
  '42501', null, 'anon cannot insert');

-- ---------------------------------------------------------------------------
-- Back as superuser: Ben's rows are untouched.
-- ---------------------------------------------------------------------------
reset role;

select is((select name from public.profiles where user_id = '22222222-2222-2222-2222-222222222222'), '',
  'Ben''s profile was not changed by Anna');
select is((select name from public.exercises where user_id = '22222222-2222-2222-2222-222222222222'), 'Bankdrücken Ben',
  'Ben''s exercise was not changed by Anna');
select is((select note from public.history_entries where user_id = '22222222-2222-2222-2222-222222222222'), '',
  'Ben''s history was not changed by Anna');
select is((select count(*)::int from public.history_entries where user_id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s history was not deleted by Anna');
select is((select count(*)::int from public.exercises where user_id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s exercise was not deleted by Anna');
select is((select count(*)::int from public.profiles where user_id = '22222222-2222-2222-2222-222222222222'), 1,
  'Ben''s profile was not deleted by Anna');

-- Deleting a user cascades to all their rows.
delete from auth.users where id = '22222222-2222-2222-2222-222222222222';
select is((select count(*)::int from public.exercises where user_id = '22222222-2222-2222-2222-222222222222'), 0,
  'deleting a user removes their exercises and history');

select * from finish();
rollback;
