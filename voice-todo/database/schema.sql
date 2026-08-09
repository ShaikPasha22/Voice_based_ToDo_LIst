-- =====================================================================
-- Voice Todo — Supabase / PostgreSQL schema
-- Paste this into the Supabase SQL editor (Project → SQL Editor → New query)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------
do $$ begin
  create type task_status as enum ('pending', 'in_progress', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type task_priority as enum ('low', 'medium', 'high', 'urgent');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- 2. Tasks table
-- ---------------------------------------------------------------------
create table if not exists public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null check (char_length(trim(title)) > 0),
  description   text,
  status        task_status not null default 'pending',
  priority      task_priority not null default 'medium',
  category      text,
  due_date      date,
  due_time      time,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  completed_at  timestamptz
);

-- ---------------------------------------------------------------------
-- 3. Indexes for common queries
-- ---------------------------------------------------------------------
create index if not exists idx_tasks_user_id            on public.tasks (user_id);
create index if not exists idx_tasks_user_status         on public.tasks (user_id, status);
create index if not exists idx_tasks_user_due_date       on public.tasks (user_id, due_date);
create index if not exists idx_tasks_user_created_at     on public.tasks (user_id, created_at desc);
create extension if not exists pg_trgm;

-- simple search-by-title support
create index if not exists idx_tasks_title_trgm          on public.tasks using gin (title gin_trgm_ops);

-- ---------------------------------------------------------------------
-- 4. updated_at trigger
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row
  execute function public.set_updated_at();

-- Automatically stamp completed_at when status transitions to/from 'completed'
create or replace function public.set_completed_at()
returns trigger as $$
begin
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.completed_at = now();
  elsif new.status <> 'completed' then
    new.completed_at = null;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_tasks_completed_at on public.tasks;
create trigger trg_tasks_completed_at
  before update on public.tasks
  for each row
  execute function public.set_completed_at();

-- ---------------------------------------------------------------------
-- 5. Row Level Security — users may only touch their own rows
-- ---------------------------------------------------------------------
alter table public.tasks enable row level security;

drop policy if exists "select own tasks" on public.tasks;
create policy "select own tasks"
  on public.tasks for select
  using (auth.uid() = user_id);

drop policy if exists "insert own tasks" on public.tasks;
create policy "insert own tasks"
  on public.tasks for insert
  with check (auth.uid() = user_id);

drop policy if exists "update own tasks" on public.tasks;
create policy "update own tasks"
  on public.tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "delete own tasks" on public.tasks;
create policy "delete own tasks"
  on public.tasks for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------
-- 6. Realtime — add table to the supabase_realtime publication
-- ---------------------------------------------------------------------
alter publication supabase_realtime add table public.tasks;

-- ---------------------------------------------------------------------
-- 7. (Optional) profiles table, in case Name is wanted beyond auth metadata
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "select own profile" on public.profiles;
create policy "select own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "upsert own profile" on public.profiles;
create policy "upsert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "update own profile" on public.profiles;
create policy "update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name)
  values (new.id, new.raw_user_meta_data ->> 'name');
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();
