-- archived_at: exists, nullable, and only the owner can set it (RLS).
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(5);

select has_column('public', 'exercises', 'archived_at', 'exercises.archived_at exists');
select col_is_null('public', 'exercises', 'archived_at', 'archived_at is nullable (null = active)');

insert into auth.users (id, email, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'anna@example.com', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com',  'authenticated', 'authenticated');
insert into public.exercises (user_id, id, name)
values
  ('11111111-1111-1111-1111-111111111111', 'rudern', 'Rudern Anna'),
  ('22222222-2222-2222-2222-222222222222', 'rudern', 'Rudern Ben');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

update public.exercises set archived_at = now() where id = 'rudern';
select isnt((select archived_at from public.exercises where id = 'rudern'), null, 'Anna can archive her exercise');
update public.exercises set archived_at = null where id = 'rudern';
select is((select archived_at from public.exercises where id = 'rudern'), null, 'Anna can restore her exercise');

update public.exercises set archived_at = now() where user_id = '22222222-2222-2222-2222-222222222222';
reset role;
select is((select archived_at from public.exercises where user_id = '22222222-2222-2222-2222-222222222222'), null,
  'Anna cannot archive Ben''s exercise');

select * from finish();
rollback;
