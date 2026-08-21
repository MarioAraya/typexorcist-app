-- Run this once in Supabase SQL Editor (project → SQL Editor → New query).
-- One row per user per localStorage key ("progress", "boxes", etc.), value as jsonb.

create table if not exists user_state (
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table user_state enable row level security;

create policy "select own state" on user_state
  for select using (auth.uid() = user_id);

create policy "insert own state" on user_state
  for insert with check (auth.uid() = user_id);

create policy "update own state" on user_state
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "delete own state" on user_state
  for delete using (auth.uid() = user_id);
