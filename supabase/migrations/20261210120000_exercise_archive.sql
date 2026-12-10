-- Archive exercises instead of deleting them (backlog «Übung archivieren»).
-- archived_at null = active. Archived exercises are hidden from the list and
-- can be restored; their history keeps counting in Verlauf and Statistik.
-- Idempotent: safe to run again in the Supabase SQL editor.
alter table public.exercises
  add column if not exists archived_at timestamptz;
