-- Browsers an account has signed in from, recognised by an HMAC of a random httpOnly cookie. Only the
-- server (secret key) reads or writes this table.
create table public.known_devices (
  user_id uuid not null references auth.users on delete cascade,
  device_hash text not null check (char_length(device_hash) <= 64),
  label text not null default '' check (char_length(label) <= 80),
  ip text check (char_length(ip) <= 64),
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  primary key (user_id, device_hash)
);

alter table public.known_devices enable row level security;
revoke all on table public.known_devices from anon, authenticated, public;
grant all on table public.known_devices to service_role;

-- Minutes without a click or key press before a browser signs itself out. 0 means never.
alter table public.profiles
  add column idle_lock_min integer not null default 0 check (idle_lock_min in (0, 15, 30, 60, 240));
