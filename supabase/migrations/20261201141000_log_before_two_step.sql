-- Sign-ins are logged before the two-step check happens, so only reading the security log needs it.
drop policy "Two-step sign-in is completed" on public.security_events;
create policy "Two-step sign-in is completed" on public.security_events as restrictive for select to authenticated using ((select public.mfa_satisfied()));
