-- Shared cache of extracted timetables (Level 1). Run once in Supabase → SQL Editor.
-- Stores ONLY the extracted exam rows, keyed by the SHA-256 of the upload. Never the file, never a user.

create table if not exists public.timetable_cache (
  hash         text primary key,
  result       jsonb       not null,
  hits         integer     not null default 0,
  created_at   timestamptz not null default now(),
  last_hit_at  timestamptz not null default now()
);

-- Lock it down: only the server's service-role key (which bypasses RLS) can read or write.
alter table public.timetable_cache enable row level security;
revoke all on public.timetable_cache from anon, authenticated;

create or replace function public.bump_timetable_hit(h text) returns void
language sql security definer set search_path = public as $$
  update public.timetable_cache set hits = hits + 1, last_hit_at = now() where hash = h;
$$;
revoke all on function public.bump_timetable_hit(text) from public, anon, authenticated;
