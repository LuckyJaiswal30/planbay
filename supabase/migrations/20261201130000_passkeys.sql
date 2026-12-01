-- Passkeys added from a fully signed-in session. Only these can stand in for the two-step code.
create table public.trusted_passkeys (
  passkey_id uuid primary key references auth.webauthn_credentials (id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.trusted_passkeys enable row level security;
revoke all on table public.trusted_passkeys from anon, authenticated, public;
grant select on table public.trusted_passkeys to authenticated;
grant all on table public.trusted_passkeys to service_role;
create policy "Owners see which passkeys are trusted" on public.trusted_passkeys for select to authenticated using ((select auth.uid()) = user_id);

-- Sessions that began with a trusted passkey and a user-verified gesture (Touch ID, Face ID or a PIN).
create table public.passkey_sessions (
  session_id uuid primary key references auth.sessions (id) on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.passkey_sessions enable row level security;
revoke all on table public.passkey_sessions from anon, authenticated, public;
grant all on table public.passkey_sessions to service_role;
grant select on table public.passkey_sessions to supabase_auth_admin;
create policy "Auth reads passkey sessions" on public.passkey_sessions for select to supabase_auth_admin using (true);

create function public.trust_passkey(p_user uuid, p_passkey uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.trusted_passkeys (passkey_id, user_id)
  select c.id, c.user_id from auth.webauthn_credentials c where c.id = p_passkey and c.user_id = p_user
  on conflict (passkey_id) do nothing;
  return exists (select 1 from public.trusted_passkeys t where t.passkey_id = p_passkey and t.user_id = p_user);
end;
$$;

-- p_credential is the credential id as base64url, straight from the browser's response.
create function public.mark_passkey_session(p_user uuid, p_session uuid, p_credential text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  raw bytea := decode(rpad(translate(p_credential, '-_', '+/'), ((length(p_credential) + 3) / 4) * 4, '='), 'base64');
begin
  if not exists (
    select 1 from public.trusted_passkeys t join auth.webauthn_credentials c on c.id = t.passkey_id
    where c.user_id = p_user and c.credential_id = raw
  ) or not exists (select 1 from auth.sessions s where s.id = p_session and s.user_id = p_user) then
    return false;
  end if;
  insert into public.passkey_sessions (session_id, user_id) values (p_session, p_user) on conflict (session_id) do nothing;
  return true;
end;
$$;

revoke execute on function public.trust_passkey(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.mark_passkey_session(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.trust_passkey(uuid, uuid) to service_role;
grant execute on function public.mark_passkey_session(uuid, uuid, text) to service_role;

create or replace function public.custom_access_token(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  claims jsonb := event -> 'claims';
  uid uuid := (event ->> 'user_id')::uuid;
begin
  claims := jsonb_set(claims, '{has_mfa}', to_jsonb(exists (select 1 from auth.mfa_factors f where f.user_id = uid and f.status = 'verified')));
  claims := jsonb_set(claims, '{passkey_verified}', to_jsonb(exists (
    select 1 from public.passkey_sessions p where p.session_id = nullif(claims ->> 'session_id', '')::uuid and p.user_id = uid
  )));
  return jsonb_set(event, '{claims}', claims);
end;
$$;

create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      or coalesce((select auth.jwt() ->> 'passkey_verified'), 'false') = 'true'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = (select auth.uid()) and f.status = 'verified');
$$;
