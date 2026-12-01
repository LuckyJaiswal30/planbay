alter table public.profiles
  add column storage_quota bigint not null default 524288000 check (storage_quota between 0 and 1073741824),
  add column vault_salt text check (vault_salt ~ '^[A-Za-z0-9+/]{22}==$'),
  add column vault_check text check (char_length(vault_check) between 40 and 200);

-- Members can't raise their own quota: only the server role may change it.
revoke update (storage_quota) on public.profiles from authenticated;

create table public.files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 255),
  path text not null check (char_length(path) <= 600),
  size bigint not null default 0 check (size >= 0),
  mime text not null default '' check (char_length(mime) <= 200),
  project_id uuid references public.projects on delete set null,
  version integer not null default 1 check (version >= 1),
  encrypted boolean not null default false,
  iv text check (iv ~ '^[A-Za-z0-9+/]{16}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (encrypted = (iv is not null))
);

select private.own_table('files');

-- Uploads go straight from the browser into a private bucket, one folder per account. Anything that
-- could run in a browser (HTML, SVG, scripts) is only accepted as plain bytes.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('files', 'files', false, 52428800, array[
  'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif',
  'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'application/json',
  'application/zip', 'application/gzip', 'application/x-tar', 'audio/*', 'video/*',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream'
]);

create function private.storage_used(uid uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o
  where o.bucket_id = 'files' and (storage.foldername(o.name))[1] = uid::text;
$$;

-- What the caller has stored, for Settings. It only ever reports on the caller's own folder.
create function public.my_storage()
returns table (used bigint, quota bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select private.storage_used((select auth.uid())), (select p.storage_quota from public.profiles p where p.id = (select auth.uid()));
$$;

revoke execute on function public.my_storage() from public, anon;
grant execute on function public.my_storage() to authenticated;
-- The quota policy runs as the member, so it may call storage_used() and nothing else in private.
grant usage on schema private to authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.storage_used(uuid) to authenticated;

create policy "Owners read their files" on storage.objects for select to authenticated
using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners upload their files" on storage.objects for insert to authenticated
with check (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners delete their files" on storage.objects for delete to authenticated
using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Two-step sign-in is completed" on storage.objects as restrictive for all to authenticated
using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()));

create policy "Uploads stay under the storage quota" on storage.objects as restrictive for insert to authenticated
with check (bucket_id <> 'files' or private.storage_used((select auth.uid())) < (select p.storage_quota from public.profiles p where p.id = (select auth.uid())));

-- A file row must point into the owner's folder at an upload that exists. Its size is read from Storage,
-- so a file can't claim to be smaller than it is, and the account must stay under its quota.
create function private.check_file_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actual bigint;
  used bigint;
  quota bigint;
begin
  if (storage.foldername(new.path))[1] is distinct from new.user_id::text then
    raise exception 'Files must be stored in your own folder.' using errcode = '42501';
  end if;
  select (o.metadata ->> 'size')::bigint into actual from storage.objects o where o.bucket_id = 'files' and o.name = new.path;
  if actual is null then
    raise exception 'The upload for % has not finished.', new.name using errcode = 'P0002';
  end if;
  new.size := actual;
  select p.storage_quota into quota from public.profiles p where p.id = new.user_id;
  select coalesce(sum(f.size), 0) into used from public.files f where f.user_id = new.user_id and f.id <> new.id;
  if used + actual > coalesce(quota, 0) then
    raise exception 'This file would take you past your % MB storage limit.', coalesce(quota, 0) / 1048576 using errcode = '53400';
  end if;
  return new;
end;
$$;

create trigger check_file_row before insert or update of path, size, user_id on public.files for each row execute function private.check_file_row();
