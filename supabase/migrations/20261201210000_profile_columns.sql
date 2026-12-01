-- A column-level revoke does nothing while the table-level grant exists, so members could still set
-- storage_quota themselves. Grant only the columns members may change instead. New member settings
-- must be added to this list.
revoke insert, update on table public.profiles from authenticated;
grant insert (id) on table public.profiles to authenticated;
grant update (
  full_name, title, workspace_name, focus_goal_hours, day_start, day_end, week_start, density, onboarded,
  idle_lock_min, vault_salt, vault_check, rollover, review_reminder
) on table public.profiles to authenticated;
