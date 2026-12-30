-- Setting up a match (FR-MS). Once it has events, they describe the match, so what they were
-- based on can't change any more.

create function private.check_not_started(match_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- Waits for a first event that is being stored right now.
  perform from public.scoring_locks l where l.match_id = check_not_started.match_id for update;
  if exists (select from public.match_events e where e.match_id = check_not_started.match_id) then
    raise exception 'The match has started' using errcode = 'PT409', hint = 'match-started';
  end if;
end
$$;
--> statement-breakpoint
create function private.keep_started_match() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.check_not_started(old.id);
  return new;
end
$$;
--> statement-breakpoint
create trigger keep_started_match before update on public.matches
  for each row
  when ((old.team_id, old.rules, old.toss) is distinct from (new.team_id, new.rules, new.toss))
  execute function private.keep_started_match();
--> statement-breakpoint
-- Creates a match, or changes it when it has an id, together with both line-ups. Returns its id.
-- "away" holds names, or null for players whose name isn't known yet.
create function public.save_match(
  match_id uuid, club_id uuid, details jsonb, home uuid[], away text[]
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  saved uuid;
  input public.matches := jsonb_populate_record(null::public.matches, details);
begin
  if save_match.club_id not in (select private.my_clubs('scorer')) then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  if save_match.match_id is null then
    insert into public.matches
      (club_id, team_id, opponent_name, starts_at, ground, competition, visibility, rules)
    values
      (save_match.club_id, input.team_id, input.opponent_name, input.starts_at, input.ground,
       input.competition, input.visibility, input.rules)
    returning id into saved;
  else
    select m.id into saved from public.matches m
    where m.id = save_match.match_id and m.club_id = save_match.club_id
    for update;
    if saved is null then
      raise exception 'No such match' using errcode = 'PT404', hint = 'match';
    end if;
    perform private.check_not_started(saved);
    update public.matches m
    set team_id = input.team_id, opponent_name = input.opponent_name, starts_at = input.starts_at,
      ground = input.ground, competition = input.competition, visibility = input.visibility,
      rules = input.rules
    where m.id = saved;
    delete from public.match_players p where p.match_id = saved;
  end if;

  insert into public.match_players (match_id, club_id, side, player_id, "position")
  select saved, save_match.club_id, 'home', p.id, p.place
  from unnest(home) with ordinality p (id, place);

  insert into public.match_players (match_id, club_id, side, opponent_name, "position")
  select saved, save_match.club_id, 'away', p.name, p.place
  from unnest(away) with ordinality p (name, place);
  return saved;
end
$$;
--> statement-breakpoint
revoke all on function private.check_not_started, private.keep_started_match, public.save_match
  from public, anon, authenticated;
--> statement-breakpoint
grant execute on function public.save_match to authenticated;
