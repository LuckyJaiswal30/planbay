-- The very next step on a task, so coming back to it takes seconds.
alter table public.tasks
  add column resume_note text not null default '' check (char_length(resume_note) <= 500),
  add column resume_at timestamptz;
