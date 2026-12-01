-- What pulled the member away from planned work, and roughly what it cost.
create table public.interruptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  at timestamptz not null default now(),
  reason text not null default 'other' check (reason in ('message', 'meeting', 'person', 'bug', 'other')),
  minutes integer not null default 15 check (minutes between 0 and 480),
  block_id uuid references public.blocks on delete set null,
  task_id uuid references public.tasks on delete set null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

select private.own_table('interruptions');
create index interruptions_user_at_idx on public.interruptions (user_id, at);
