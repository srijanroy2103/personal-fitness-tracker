-- Optional Free-Tier Supabase Schema for Personal Fitness Tracker Cloud Sync
-- Run this in your Supabase SQL Editor if you want cross-device sync.

create table if not exists public.fitness_settings (
  profile_id text primary key,
  start_date date not null,
  starting_weight_kg numeric(5,2) not null default 87.0,
  target_weight_kg numeric(5,2) not null default 78.0,
  daily_water_goal_l numeric(4,2) not null default 3.0,
  sleep_goal_hrs numeric(4,2) not null default 7.5,
  preferred_time text not null default 'morning',
  updated_at timestamptz not null default now()
);

create table if not exists public.fitness_daily_logs (
  profile_id text not null,
  day integer not null check (day >= 1 and day <= 98),
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (profile_id, day)
);

create table if not exists public.fitness_measurements (
  profile_id text not null,
  checkpoint_id text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (profile_id, checkpoint_id)
);

-- Enable Row Level Security (customize policies for your Supabase Auth setup)
alter table public.fitness_settings enable row level security;
alter table public.fitness_daily_logs enable row level security;
alter table public.fitness_measurements enable row level security;

-- Example policy for authenticated single-user sync (or adjust to auth.uid()::text = profile_id)
create policy "Allow owner access settings"
  on public.fitness_settings for all
  using (true)
  with check (true);

create policy "Allow owner access daily logs"
  on public.fitness_daily_logs for all
  using (true)
  with check (true);

create policy "Allow owner access measurements"
  on public.fitness_measurements for all
  using (true)
  with check (true);
