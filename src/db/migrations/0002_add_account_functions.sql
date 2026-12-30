-- Everything stored about the signed-in user, as one document (FR-AC-05).
create function public.export_my_data() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'account', (
      select jsonb_build_object('email', u.email, 'createdAt', u.created_at, 'lastSignInAt', u.last_sign_in_at)
      from auth.users u where u.id = auth.uid()
    ),
    'memberships', (
      select coalesce(jsonb_agg(jsonb_build_object('club', c.name, 'role', m.role, 'joinedAt', m.joined_at)), '[]')
      from public.memberships m join public.clubs c on c.id = m.club_id
      where m.user_id = auth.uid()
    ),
    'players', (
      select coalesce(jsonb_agg(to_jsonb(p) - 'user_id' - 'consent_recorded_by'), '[]')
      from public.players p where p.user_id = auth.uid()
    ),
    'invitations', (
      select coalesce(jsonb_agg(jsonb_build_object('club', c.name, 'role', i.role, 'createdAt', i.created_at)), '[]')
      from public.invitations i join public.clubs c on c.id = i.club_id
      where i.email = (select lower(u.email) from auth.users u where u.id = auth.uid())
    ),
    'scoredMatches', (
      select coalesce(jsonb_agg(distinct e.match_id), '[]')
      from public.match_events e where e.created_by = auth.uid()
    )
  )
$$;
--> statement-breakpoint
-- Deletes the signed-in user. Memberships go with them; matches they scored stay, without a name.
create function public.delete_my_account() returns void
language sql security definer set search_path = ''
as $$
  delete from auth.users where id = auth.uid()
$$;
--> statement-breakpoint
revoke all on function public.export_my_data, public.delete_my_account from public, anon, authenticated;
--> statement-breakpoint
grant execute on function public.export_my_data, public.delete_my_account to authenticated;
