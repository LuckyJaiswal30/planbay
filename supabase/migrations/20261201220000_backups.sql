-- Written once a day by the cron job so a free project never looks idle long enough to be paused.
create table public.heartbeat (
  id integer primary key default 1 check (id = 1),
  beat_at timestamptz not null default now()
);

insert into public.heartbeat default values;
alter table public.heartbeat enable row level security;
revoke all on table public.heartbeat from anon, authenticated, public;
grant all on table public.heartbeat to service_role;

-- When each account was last backed up, so every run picks up the ones that waited longest.
alter table public.profiles add column backed_up_at timestamptz;
create index profiles_backed_up_at_idx on public.profiles (backed_up_at nulls first);

-- Daily JSON backups, one folder per account. Only the server writes them; members can read their own.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('backups', 'backups', false, 52428800, array['application/json']);

create policy "Owners read their backups" on storage.objects for select to authenticated
using (bucket_id = 'backups' and (storage.foldername(name))[1] = (select auth.uid())::text);
