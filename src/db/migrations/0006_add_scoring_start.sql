-- A phone can start a match without a connection, with the rules and line-ups it has loaded.
-- So they can't change from the moment a device takes the scoring lock, not from the first event.
create or replace function private.check_not_started(match_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- Waits for a device that is taking or giving back the lock right now.
  perform from public.matches m where m.id = check_not_started.match_id for update;
  if exists (select from public.scoring_locks l where l.match_id = check_not_started.match_id)
    or exists (select from public.match_events e where e.match_id = check_not_started.match_id)
  then
    raise exception 'The match has started' using errcode = 'PT409', hint = 'match-started';
  end if;
end
$$;
--> statement-breakpoint
-- Gives the lock back before the first ball, for example to correct a line-up. Returns whether
-- this device held it.
create function public.release_scoring_lock(match_id uuid, device_id text) returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  perform from public.matches m where m.id = release_scoring_lock.match_id for update;
  -- Waits for a first event that is being stored right now, and then looks again.
  perform from public.scoring_locks l where l.match_id = release_scoring_lock.match_id for update;
  if exists (select from public.match_events e where e.match_id = release_scoring_lock.match_id) then
    raise exception 'The match has started' using errcode = 'PT409', hint = 'match-started';
  end if;
  delete from public.scoring_locks l
  where l.match_id = release_scoring_lock.match_id
    and l.holder_id = auth.uid() and l.device_id = release_scoring_lock.device_id;
  return found;
end
$$;
--> statement-breakpoint
revoke all on function public.release_scoring_lock from public, anon, authenticated;
--> statement-breakpoint
grant execute on function public.release_scoring_lock to authenticated;
