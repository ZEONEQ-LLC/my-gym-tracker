-- profiles.avatar: exists, nullable without default, format-checked, and only
-- the owner can set it (RLS).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(15);

select has_column('public', 'profiles', 'avatar', 'profiles.avatar exists');
select col_type_is('public', 'profiles', 'avatar', 'text', 'avatar is text');
select col_is_null('public', 'profiles', 'avatar', 'avatar is nullable (null = no avatar)');
select col_hasnt_default('public', 'profiles', 'avatar', 'avatar has no default');

-- handle_new_user creates the profiles.
insert into auth.users (id, email, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'anna@example.com', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  'authenticated', 'authenticated');

select is((select avatar from public.profiles where user_id = '11111111-1111-1111-1111-111111111111'), null,
  'a new profile starts without avatar');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok($$ update public.profiles set avatar = 'velo' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  'Anna can set a catalogue key');
select is((select avatar from public.profiles where user_id = '11111111-1111-1111-1111-111111111111'), 'velo',
  'the key is stored');

select throws_ok($$ update public.profiles set avatar = 'Velo' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'upper case is rejected');
select throws_ok($$ update public.profiles set avatar = '' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'an empty string is rejected');
select throws_ok($$ update public.profiles set avatar = '<b>' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'markup is rejected');
select throws_ok($$ update public.profiles set avatar = 'a' where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'a single character is rejected');
select throws_ok($$ update public.profiles set avatar = repeat('a', 33) where user_id = '11111111-1111-1111-1111-111111111111' $$,
  '23514', null, 'more than 32 characters is rejected');

update public.profiles set avatar = null where user_id = '11111111-1111-1111-1111-111111111111';
select is((select avatar from public.profiles where user_id = '11111111-1111-1111-1111-111111111111'), null,
  'Anna can clear her avatar');

-- The app writes with an upsert: Anna cannot use it on Ben's row either.
select throws_ok($$ insert into public.profiles (user_id, avatar) values ('22222222-2222-2222-2222-222222222222', 'velo')
  on conflict (user_id) do update set avatar = excluded.avatar $$,
  '42501', null, 'Anna cannot upsert Ben''s avatar');
update public.profiles set avatar = 'velo' where user_id = '22222222-2222-2222-2222-222222222222';
reset role;
select is((select avatar from public.profiles where user_id = '22222222-2222-2222-2222-222222222222'), null,
  'Anna cannot set Ben''s avatar');

select * from finish();
rollback;
