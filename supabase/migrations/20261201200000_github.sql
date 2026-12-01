-- One webhook per account. Members can see it exists but never read its secret back.
create table public.github_hooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users on delete cascade,
  secret text not null check (char_length(secret) between 32 and 128),
  last_event text check (char_length(last_event) <= 200),
  last_delivery_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.github_hooks enable row level security;
revoke all on table public.github_hooks from anon, authenticated, public;
grant select (id, user_id, last_event, last_delivery_at, created_at) on table public.github_hooks to authenticated;
grant insert (secret) on table public.github_hooks to authenticated;
grant delete on table public.github_hooks to authenticated;
grant all on table public.github_hooks to service_role;
create policy "Owners read" on public.github_hooks for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owners add" on public.github_hooks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owners remove" on public.github_hooks for delete to authenticated using ((select auth.uid()) = user_id);
select private.require_two_step('github_hooks');

-- Delivery ids seen, so a replayed delivery is ignored.
create table public.github_deliveries (
  id text primary key check (char_length(id) <= 64),
  hook_id uuid not null references public.github_hooks on delete cascade,
  received_at timestamptz not null default now()
);

alter table public.github_deliveries enable row level security;
revoke all on table public.github_deliveries from anon, authenticated, public;
grant all on table public.github_deliveries to service_role;
