-- What happens to unfinished blocks from earlier days: ask first, move them on their own, or leave them.
alter table public.profiles
  add column rollover text not null default 'ask' check (rollover in ('ask', 'auto', 'off'));
