-- Who may do what. Nothing is allowed unless a grant and a policy below say so (ADR-0007).

create schema private;
--> statement-breakpoint
grant usage on schema private to anon, authenticated;
--> statement-breakpoint
-- The clubs where the signed-in user has this role or a stronger one: admin, scorer, member.
create function private.my_clubs(weakest_role public.club_role) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select club_id from public.memberships
  where user_id = (select auth.uid()) and role <= weakest_role
$$;
--> statement-breakpoint
revoke all on function private.my_clubs from public;
--> statement-breakpoint
grant execute on function private.my_clubs to anon, authenticated;
--> statement-breakpoint
-- Start from nothing, whatever the defaults of the project are.
revoke all on all tables in schema public from anon, authenticated, service_role;
--> statement-breakpoint
grant select, insert, update, delete on all tables in schema public to service_role;
--> statement-breakpoint
-- Match events are append-only for everyone, the server included (DR-01).
revoke update, delete on public.match_events from service_role;
--> statement-breakpoint
alter table public.clubs enable row level security;
--> statement-breakpoint
alter table public.memberships enable row level security;
--> statement-breakpoint
alter table public.invitations enable row level security;
--> statement-breakpoint
alter table public.teams enable row level security;
--> statement-breakpoint
alter table public.players enable row level security;
--> statement-breakpoint
alter table public.matches enable row level security;
--> statement-breakpoint
alter table public.match_players enable row level security;
--> statement-breakpoint
alter table public.match_events enable row level security;
--> statement-breakpoint
alter table public.scoring_locks enable row level security;
--> statement-breakpoint
alter table public.reports enable row level security;
--> statement-breakpoint
-- Clubs. Created by the product owner during the pilot (FR-AC-06).
grant select on public.clubs to authenticated;
--> statement-breakpoint
grant update (name, short_name, grounds, default_language, default_visibility) on public.clubs to authenticated;
--> statement-breakpoint
create policy "members read their club" on public.clubs for select to authenticated
  using (id in (select private.my_clubs('member')));
--> statement-breakpoint
create policy "admins update their club" on public.clubs for update to authenticated
  using (id in (select private.my_clubs('admin')));
--> statement-breakpoint
-- Memberships. Added only by the server, when an invitation is accepted.
grant select, delete, update (role) on public.memberships to authenticated;
--> statement-breakpoint
create policy "users read their own memberships, admins their club's" on public.memberships
  for select to authenticated
  using (user_id = (select auth.uid()) or club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
create policy "admins change roles" on public.memberships for update to authenticated
  using (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
create policy "users leave, admins remove members" on public.memberships for delete to authenticated
  using (user_id = (select auth.uid()) or club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
-- A club always keeps an admin (FR-CL-06). Locking the club makes two admins who leave at the
-- same moment wait for each other.
create function private.keep_an_admin() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform from public.clubs where id = old.club_id for update;
  if found and not exists (
    select from public.memberships where club_id = old.club_id and role = 'admin'
  ) then
    raise exception 'A club needs at least one admin' using errcode = 'PT409', hint = 'last-admin';
  end if;
  return null;
end
$$;
--> statement-breakpoint
create trigger keep_an_admin after update or delete on public.memberships
  for each row when (old.role = 'admin') execute function private.keep_an_admin();
--> statement-breakpoint
-- Invitations. The token hash can be written, but never read back.
grant select (id, club_id, email, role, invited_by, created_at, expires_at, accepted_at, revoked_at),
  insert (club_id, email, role, token_hash), update (revoked_at)
  on public.invitations to authenticated;
--> statement-breakpoint
create policy "admins read invitations" on public.invitations for select to authenticated
  using (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
create policy "admins invite" on public.invitations for insert to authenticated
  with check (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
create policy "admins revoke invitations" on public.invitations for update to authenticated
  using (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
-- Teams and players. Archived, never deleted, because old matches refer to them.
grant select, insert (club_id, name), update (name, archived_at) on public.teams to authenticated;
--> statement-breakpoint
create policy "members read teams" on public.teams for select to authenticated
  using (club_id in (select private.my_clubs('member')));
--> statement-breakpoint
create policy "admins add teams" on public.teams for insert to authenticated
  with check (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
create policy "admins update teams" on public.teams for update to authenticated
  using (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
-- Consent has no grant: it goes through set_name_consent().
grant select,
  insert (club_id, user_id, display_name, initials, shirt_number, batting_hand, bowling_style, adult_confirmed),
  update (user_id, display_name, initials, shirt_number, batting_hand, bowling_style, archived_at)
  on public.players to authenticated;
--> statement-breakpoint
create policy "members read players" on public.players for select to authenticated
  using (club_id in (select private.my_clubs('member')));
--> statement-breakpoint
create policy "admins add players" on public.players for insert to authenticated
  with check (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
create policy "admins update players" on public.players for update to authenticated
  using (club_id in (select private.my_clubs('admin')));
--> statement-breakpoint
-- Only a member of the club can be linked to a player. Written here because Drizzle can't
-- describe a foreign key that empties one of its columns.
alter table public.players add constraint players_user_is_member
  foreign key (club_id, user_id) references public.memberships (club_id, user_id)
  on delete set null (user_id);
--> statement-breakpoint
-- Records whether a player's name may be public, and who said so (FR-CL-04, FR-CL-05).
create function public.set_name_consent(player_id uuid, consent boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.players
  set public_name_consent = consent, consent_changed_at = now(), consent_recorded_by = auth.uid()
  where id = player_id
    and (user_id = auth.uid() or club_id in (select private.my_clubs('admin')));
  if not found then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
end
$$;
--> statement-breakpoint
-- Matches. Public ones can be read by everyone.
grant select on public.matches to anon, authenticated;
--> statement-breakpoint
grant
  insert (club_id, team_id, opponent_name, starts_at, ground, competition, visibility, rules, toss),
  update (team_id, opponent_name, starts_at, ground, competition, visibility, rules, toss, status)
  on public.matches to authenticated;
--> statement-breakpoint
create policy "everyone reads public matches, members their club's" on public.matches
  for select to anon, authenticated
  using (visibility = 'public' or club_id in (select private.my_clubs('member')));
--> statement-breakpoint
create policy "scorers create matches" on public.matches for insert to authenticated
  with check (club_id in (select private.my_clubs('scorer')));
--> statement-breakpoint
create policy "scorers update matches" on public.matches for update to authenticated
  using (club_id in (select private.my_clubs('scorer')));
--> statement-breakpoint
-- Line-ups hold names, so the public gets them only through match_lineup().
grant select, delete, insert (match_id, club_id, side, player_id, opponent_name, position),
  update (opponent_name, position)
  on public.match_players to authenticated;
--> statement-breakpoint
create policy "members read line-ups" on public.match_players for select to authenticated
  using (club_id in (select private.my_clubs('member')));
--> statement-breakpoint
create policy "scorers add players to a match" on public.match_players for insert to authenticated
  with check (club_id in (select private.my_clubs('scorer')));
--> statement-breakpoint
create policy "scorers rename and reorder" on public.match_players for update to authenticated
  using (club_id in (select private.my_clubs('scorer')));
--> statement-breakpoint
-- Once a match has events, they may refer to anyone in the line-up.
create policy "scorers remove players before the match" on public.match_players
  for delete to authenticated
  using (
    club_id in (select private.my_clubs('scorer'))
    and not exists (select from public.match_events e where e.match_id = match_players.match_id)
  );
--> statement-breakpoint
-- The line-up as the viewer may see it. The name is empty without consent, unless the viewer is
-- a member of the club. Opposition players were never asked, so they count as "no consent".
create function public.match_lineup(match_id uuid)
returns table (id uuid, side public.side, "position" smallint, name text, initials text, shirt_number smallint)
language sql stable security definer set search_path = ''
as $$
  select
    mp.id, mp.side, mp."position",
    case when viewer.is_member or p.public_name_consent then coalesce(p.display_name, mp.opponent_name) end,
    coalesce(p.initials, upper(regexp_replace(mp.opponent_name, '(\S)\S*\s*', '\1', 'g'))),
    p.shirt_number
  from public.matches m
  cross join lateral (
    select m.club_id in (select private.my_clubs('member')) as is_member
  ) viewer
  join public.match_players mp on mp.match_id = m.id
  left join public.players p on p.id = mp.player_id
  where m.id = match_lineup.match_id and (m.visibility = 'public' or viewer.is_member)
  order by mp.side, mp."position"
$$;
--> statement-breakpoint
-- The names of the club and its team, for people who can see the match but not the club.
create function public.match_club(match_id uuid)
returns table (club_name text, club_short_name text, team_name text)
language sql stable security definer set search_path = ''
as $$
  select c.name, c.short_name, t.name
  from public.matches m
  join public.clubs c on c.id = m.club_id
  join public.teams t on t.id = m.team_id
  where m.id = match_club.match_id
    and (m.visibility = 'public' or m.club_id in (select private.my_clubs('member')))
$$;
--> statement-breakpoint
-- Match events. Who recorded them, and on which device, stays private.
grant select (id, match_id, sequence, type, version, payload, client_created_at, received_at)
  on public.match_events to anon, authenticated;
--> statement-breakpoint
grant insert (id, match_id, sequence, type, version, payload, device_id, client_created_at)
  on public.match_events to authenticated;
--> statement-breakpoint
create policy "events are as visible as their match" on public.match_events
  for select to anon, authenticated
  using (exists (select from public.matches m where m.id = match_id));
--> statement-breakpoint
create policy "scorers add events" on public.match_events for insert to authenticated
  with check (
    exists (
      select from public.matches m
      where m.id = match_id and m.club_id in (select private.my_clubs('scorer'))
    )
  );
--> statement-breakpoint
-- Only the device with the scoring lock adds events, and only the next one (FR-SC-12, DR-05).
-- This is a trigger and not a policy because it has to wait for a handover that is under way,
-- and then look again. A policy would still see the old lock.
create function private.check_next_event() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  lock public.scoring_locks;
  expected integer;
begin
  if not exists (
    select from public.matches
    where id = new.match_id and club_id in (select private.my_clubs('scorer'))
  ) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  select * into lock from public.scoring_locks where match_id = new.match_id for update;
  if not found or lock.holder_id <> auth.uid() or lock.device_id <> new.device_id then
    raise exception 'Another device is scoring this match' using errcode = 'PT409', hint = 'lock';
  end if;

  -- Sent again after a lost answer: the insert skips it with "on conflict do nothing".
  if exists (select from public.match_events where id = new.id and match_id = new.match_id) then
    return new;
  end if;

  select coalesce(max(sequence), 0) + 1 into expected
  from public.match_events where match_id = new.match_id;
  if new.sequence <> expected then
    raise exception 'Event is out of order'
      using errcode = 'PT409', hint = 'sequence', detail = expected::text;
  end if;
  return new;
end
$$;
--> statement-breakpoint
create trigger check_next_event before insert on public.match_events
  for each row execute function private.check_next_event();
--> statement-breakpoint
-- The scoring lock. Members can see who is scoring.
grant select on public.scoring_locks to authenticated;
--> statement-breakpoint
create policy "members see who is scoring" on public.scoring_locks for select to authenticated
  using (
    exists (
      select from public.matches m
      where m.id = match_id and m.club_id in (select private.my_clubs('member'))
    )
  );
--> statement-breakpoint
-- Makes this device the one that scores. It must have every event already, so a handover can't
-- lose any. It doesn't need the old device, whose battery may be flat (US-9).
create function public.take_scoring_lock(match_id uuid, device_id text, last_sequence integer)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  latest integer;
begin
  perform from public.matches m
  where m.id = take_scoring_lock.match_id and m.club_id in (select private.my_clubs('scorer'))
  for update;
  if not found then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  -- Waits for events that are being stored right now.
  perform from public.scoring_locks l where l.match_id = take_scoring_lock.match_id for update;

  select coalesce(max(e.sequence), 0) into latest
  from public.match_events e where e.match_id = take_scoring_lock.match_id;
  if last_sequence <> latest then
    raise exception 'This device does not have all events'
      using errcode = 'PT409', hint = 'sequence', detail = latest::text;
  end if;

  insert into public.scoring_locks as l (match_id, holder_id, device_id)
  values (take_scoring_lock.match_id, auth.uid(), take_scoring_lock.device_id)
  on conflict on constraint scoring_locks_pkey
  do update set holder_id = excluded.holder_id, device_id = excluded.device_id, acquired_at = now();
end
$$;
--> statement-breakpoint
-- Reports. Written only by the server.
grant select on public.reports to anon, authenticated;
--> statement-breakpoint
create policy "reports are as visible as their match" on public.reports
  for select to anon, authenticated
  using (exists (select from public.matches m where m.id = match_id));
--> statement-breakpoint
-- Postgres lets everyone call new functions, so close them and open the ones that are needed.
revoke all on function
  private.keep_an_admin, private.check_next_event, public.set_name_consent, public.match_lineup,
  public.match_club, public.take_scoring_lock
  from public, anon, authenticated;
--> statement-breakpoint
grant execute on function public.match_lineup, public.match_club to anon, authenticated;
--> statement-breakpoint
grant execute on function public.set_name_consent, public.take_scoring_lock to authenticated;
