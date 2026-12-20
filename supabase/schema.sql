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

-- RLS policies only filter rows; the "authenticated" role still needs base
-- table privileges (we unchecked "Automatically expose new tables" on
-- project creation, so this has to be granted explicitly).
grant select, insert, update, delete on public.user_state to authenticated;

-- Self-service account deletion (Configuración → "Borrar mi cuenta").
-- security definer lets the signed-in user delete their own auth.users row;
-- user_state rows go with it via "on delete cascade".
create or replace function public.delete_account()
returns void
language sql
security definer
set search_path = public
as $$
  delete from auth.users where id = auth.uid();
$$;

revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
