-- Rate limits live in Postgres so they hold across serverless instances. Bucket names are HMACs made on
-- the server, so no IP address or email is stored. Only the secret key can reach this table.
create table public.rate_limits (
  bucket text primary key check (char_length(bucket) <= 128),
  hits integer not null,
  reset_at timestamptz not null
);

alter table public.rate_limits enable row level security;
revoke all on table public.rate_limits from anon, authenticated, public;
grant all on table public.rate_limits to service_role;

-- Counts a hit and returns how many seconds to wait, or 0 when the bucket is under its limit.
create function public.hit_rate_limit(p_bucket text, p_max integer, p_window_seconds integer)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  r public.rate_limits;
begin
  insert into public.rate_limits as l (bucket, hits, reset_at)
  values (p_bucket, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (bucket) do update
    set hits = case when l.reset_at <= now() then 1 else l.hits + 1 end,
        reset_at = case when l.reset_at <= now() then now() + make_interval(secs => p_window_seconds) else l.reset_at end
  returning * into r;

  return case when r.hits > p_max then greatest(1, ceil(extract(epoch from r.reset_at - now()))::integer) else 0 end;
end;
$$;

revoke execute on function public.hit_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;

-- What happened to an account and from where, shown in Settings → Security.
create table public.security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind ~ '^[a-z_]{1,40}$'),
  ip text check (char_length(ip) <= 64),
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

create index security_events_user_created_idx on public.security_events (user_id, created_at desc);
alter table public.security_events enable row level security;
revoke all on table public.security_events from anon, authenticated, public;
grant select, insert on table public.security_events to authenticated;
grant all on table public.security_events to service_role;
create policy "Owners read" on public.security_events for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners record" on public.security_events for insert to authenticated with check ((select auth.uid()) = user_id);

-- Sign-ups are open to everyone. If a wave of fake accounts ever arrives, the operator can pause them
-- without a deploy: update auth_switches set signups_open = false;
create table public.auth_switches (
  id integer primary key default 1 check (id = 1),
  signups_open boolean not null default true
);

insert into public.auth_switches default values;
alter table public.auth_switches enable row level security;
revoke all on table public.auth_switches from anon, authenticated, public;
grant select on table public.auth_switches to supabase_auth_admin;
grant all on table public.auth_switches to service_role;
create policy "Auth reads the switches" on public.auth_switches for select to supabase_auth_admin using (true);

create function public.before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
begin
  if coalesce((select s.signups_open from public.auth_switches s where s.id = 1), true) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'New sign-ups are paused for now. Try again later.'));
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.before_user_created(jsonb) to supabase_auth_admin;
revoke execute on function public.before_user_created(jsonb) from public, anon, authenticated;
