-- Whether the bell reminds the member to write a weekly review from Friday afternoon.
alter table public.profiles add column review_reminder boolean not null default true;
