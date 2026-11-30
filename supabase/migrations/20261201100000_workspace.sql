-- Nothing in public is ever reachable without a signed-in session, including tables added later.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke execute on functions from anon, public;

create schema private;
revoke all on schema private from public, anon, authenticated;

create function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Every table that belongs to one account goes through here: row level security so only the owner
-- reads and writes its rows, an index on user_id and an updated_at that keeps itself current.
create function private.own_table(t text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  execute format('alter table public.%I enable row level security', t);
  execute format('revoke all on table public.%I from anon, public', t);
  execute format('grant select, insert, update, delete on table public.%I to authenticated, service_role', t);
  execute format('create index %1$s_user_id_idx on public.%1$I (user_id)', t);
  execute format('create trigger touch_updated_at before update on public.%I for each row execute function private.touch_updated_at()', t);
  execute format('create policy "Owners read" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
  execute format('create policy "Owners add" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
  execute format('create policy "Owners change" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  execute format('create policy "Owners remove" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
end;
$$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  title text not null default '' check (char_length(title) <= 120),
  workspace_name text not null default 'Shipdeck' check (char_length(workspace_name) between 1 and 60),
  focus_goal_hours integer not null default 20 check (focus_goal_hours between 1 and 100),
  day_start integer not null default 480 check (day_start between 0 and 1380),
  day_end integer not null default 1320 check (day_end between 60 and 1440),
  week_start integer not null default 1 check (week_start in (0, 1)),
  density text not null default 'comfortable' check (density in ('comfortable', 'compact')),
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (day_end > day_start)
);

alter table public.profiles enable row level security;
revoke all on table public.profiles from anon, public;
grant select, insert, update on table public.profiles to authenticated;
grant all on table public.profiles to service_role;
create trigger touch_updated_at before update on public.profiles for each row execute function private.touch_updated_at();
create policy "Owners read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "Owners add" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "Owners change" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create function private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger create_profile after insert on auth.users for each row execute function private.create_profile();

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  key text not null check (key ~ '^[A-Z][A-Z0-9]{1,5}$'),
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  status text not null default 'active' check (status in ('idea', 'active', 'paused', 'shipped')),
  stage integer not null default 0 check (stage between 0 and 4),
  progress integer not null default 0 check (progress between 0 and 100),
  repo_url text check (repo_url ~* '^https?://\S+$'),
  live_url text check (live_url ~* '^https?://\S+$'),
  tags text[] not null default '{}',
  due date,
  sort double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  project_id uuid references public.projects on delete set null,
  number integer not null default 0 check (number >= 0),
  title text not null check (char_length(title) between 1 and 300),
  notes text not null default '' check (char_length(notes) <= 20000),
  status text not null default 'todo' check (status in ('backlog', 'todo', 'doing', 'review', 'done')),
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high', 'urgent')),
  due date,
  estimate_min integer check (estimate_min between 0 and 10000),
  labels text[] not null default '{}',
  done_at timestamptz,
  sort double precision not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  start_min integer not null check (start_min between 0 and 1439),
  dur_min integer not null check (dur_min between 5 and 1440),
  kind text not null default 'focus' check (kind in ('focus', 'meeting', 'learning', 'admin', 'break', 'personal')),
  title text not null check (char_length(title) between 1 and 200),
  status text not null default 'planned' check (status in ('planned', 'tentative', 'done', 'skipped')),
  project_id uuid references public.projects on delete set null,
  task_id uuid references public.tasks on delete set null,
  after_id uuid references public.blocks on delete set null,
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_min + dur_min <= 1440)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  date date not null,
  start_min integer check (start_min between 0 and 1439),
  title text not null check (char_length(title) between 1 and 200),
  kind text not null default 'meeting' check (kind in ('meeting', 'deadline', 'release', 'personal', 'reminder')),
  project_id uuid references public.projects on delete set null,
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null default '' check (char_length(title) <= 200),
  body text not null default '' check (char_length(body) <= 100000),
  project_id uuid references public.projects on delete set null,
  pinned boolean not null default false,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  url text not null check (url ~* '^https?://\S+$' and char_length(url) <= 2000),
  description text not null default '' check (char_length(description) <= 2000),
  project_id uuid references public.projects on delete set null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  role text not null default '' check (char_length(role) <= 120),
  company text not null default '' check (char_length(company) <= 120),
  email text not null default '' check (char_length(email) <= 320),
  url text not null default '' check (url = '' or url ~* '^https?://\S+$'),
  notes text not null default '' check (char_length(notes) <= 10000),
  tags text[] not null default '{}',
  last_contacted date,
  next_follow_up date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Links in the notification feed may only point inside the app.
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null default 'info' check (char_length(kind) <= 40),
  text text not null check (char_length(text) between 1 and 500),
  href text check (href ~ '^/([^/\\]|$)'),
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

select private.own_table(t) from unnest(array['projects', 'tasks', 'blocks', 'events', 'notes', 'links', 'people', 'activity']) as t;

create index tasks_project_id_idx on public.tasks (project_id);
create index blocks_user_date_idx on public.blocks (user_id, date);
create index events_user_date_idx on public.events (user_id, date);
create index activity_user_created_idx on public.activity (user_id, created_at desc);
