-- Shared cache of extracted timetables (Level 1) + User Auth & Personalized Study Profiles.
-- Run once in Supabase → SQL Editor when using Supabase Postgres in production.

create table if not exists public.timetable_cache (
  hash         text primary key,
  result       jsonb       not null,
  hits         integer     not null default 0,
  created_at   timestamptz not null default now(),
  last_hit_at  timestamptz not null default now()
);

alter table public.timetable_cache enable row level security;
revoke all on public.timetable_cache from anon, authenticated;

create or replace function public.bump_timetable_hit(h text) returns void
language sql security definer set search_path = public as $$
  update public.timetable_cache set hits = hits + 1, last_hit_at = now() where hash = h;
$$;
revoke all on function public.bump_timetable_hit(text) from public, anon, authenticated;

-- User accounts (includes billing/subscription fields ready for future payment gateway integration)
create table if not exists public.app_users (
  id                   text primary key,
  email                text not null unique,
  name                 text not null,
  password_hash        text not null,
  plan_tier            text not null default 'free' check (plan_tier in ('free', 'pro')),
  subscription_status  text not null default 'inactive' check (subscription_status in ('inactive', 'trialing', 'active', 'past_due', 'canceled')),
  billing_customer_id  text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

alter table public.app_users enable row level security;
revoke all on public.app_users from anon, authenticated;

-- Authenticated sessions (token_hash is SHA-256 of cookie token)
create table if not exists public.app_sessions (
  token_hash  text primary key,
  user_id     text not null references public.app_users(id) on delete cascade,
  expires_at  timestamptz not null,
  created_at  timestamptz not null default now()
);
create index if not exists app_sessions_user_id_idx on public.app_sessions(user_id);

alter table public.app_sessions enable row level security;
revoke all on public.app_sessions from anon, authenticated;

-- Per-user personalized schedules, timetable drafts, availability settings, and UI preferences
create table if not exists public.study_profiles (
  user_id       text primary key references public.app_users(id) on delete cascade,
  draft_json    jsonb not null default '{}'::jsonb,
  doc_json      jsonb,
  settings_json jsonb not null default '{}'::jsonb,
  updated_at    timestamptz not null default now()
);

alter table public.study_profiles enable row level security;
revoke all on public.study_profiles from anon, authenticated;
