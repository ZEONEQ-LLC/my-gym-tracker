-- Profile avatar: key of a pictogram from the app's catalogue
-- (lib/domain/avatars.ts). null = no avatar. The check only enforces the key
-- format, so new avatars need no migration; unknown keys fall back in the app.
-- No new policy: the existing profiles policies (own row only) cover the column.
-- Idempotent: safe to run again in the Supabase SQL editor.
begin;

alter table public.profiles
  add column if not exists avatar text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_avatar_format'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_avatar_format
      check (avatar ~ '^[a-z][a-z0-9-]{1,31}$');
  end if;
end $$;

comment on column public.profiles.avatar is
  'Avatar key from the app catalogue; null = none. Format-checked only.';

-- PostgREST sees the new column at once (otherwise saves fail with PGRST204
-- until its schema cache reloads).
notify pgrst, 'reload schema';

commit;
