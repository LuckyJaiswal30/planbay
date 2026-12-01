-- True when this session may read and write data: the account has no authenticator app, or the session
-- passed the code check (aal2). Security definer so it can look at auth.mfa_factors, and it only ever
-- looks at the caller's own factors.
create function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified');
$$;

revoke execute on function public.mfa_satisfied() from public, anon;
grant execute on function public.mfa_satisfied() to authenticated, service_role;

-- A restrictive policy is ANDed with the owner policies, so a password-only session of a two-step account
-- reads and writes nothing, even through the Data API directly.
create function private.require_two_step(t text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  execute format('create policy "Two-step sign-in is completed" on public.%I as restrictive for all to authenticated using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))', t);
end;
$$;

select private.require_two_step(t) from unnest(array['profiles', 'projects', 'tasks', 'blocks', 'events', 'notes', 'links', 'people', 'activity', 'security_events']) as t;

-- New tables get the same protection from own_table().
create or replace function private.own_table(t text)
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
  perform private.require_two_step(t);
end;
$$;

-- Puts has_mfa in every access token, so the proxy knows to ask for the code without a database call.
create function public.custom_access_token(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  claims jsonb := event -> 'claims';
begin
  claims := jsonb_set(claims, '{has_mfa}', to_jsonb(exists (
    select 1 from auth.mfa_factors f where f.user_id = (event ->> 'user_id')::uuid and f.status = 'verified'
  )));
  return jsonb_set(event, '{claims}', claims);
end;
$$;

grant execute on function public.custom_access_token(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token(jsonb) from public, anon, authenticated;
