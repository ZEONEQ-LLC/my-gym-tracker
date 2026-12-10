-- RLS policies: evaluate auth.uid() once per query instead of once per row
-- (Supabase Postgres best practices, security-rls-performance). Same rules as
-- the baseline: every user reads and writes only rows with their own user_id.
--
-- `alter policy` changes the expressions in place, so there is no moment
-- without a policy, and running the script again changes nothing.

begin;

-- profiles
alter policy "profiles_select_own" on public.profiles using ((select auth.uid()) = user_id);
alter policy "profiles_insert_own" on public.profiles with check ((select auth.uid()) = user_id);
alter policy "profiles_update_own" on public.profiles using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "profiles_delete_own" on public.profiles using ((select auth.uid()) = user_id);

-- exercises
alter policy "exercises_select_own" on public.exercises using ((select auth.uid()) = user_id);
alter policy "exercises_insert_own" on public.exercises with check ((select auth.uid()) = user_id);
alter policy "exercises_update_own" on public.exercises using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "exercises_delete_own" on public.exercises using ((select auth.uid()) = user_id);

-- history_entries
alter policy "history_select_own" on public.history_entries using ((select auth.uid()) = user_id);
alter policy "history_insert_own" on public.history_entries with check ((select auth.uid()) = user_id);
alter policy "history_update_own" on public.history_entries using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "history_delete_own" on public.history_entries using ((select auth.uid()) = user_id);

commit;
