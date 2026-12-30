-- Joining a club. An invitation needs both its secret link and the invited email address.

create function private.hash_token(token text) returns text
language sql immutable set search_path = ''
as $$
  select encode(sha256(convert_to(token, 'UTF8')), 'hex')
$$;
--> statement-breakpoint
create function private.my_email() returns text
language sql stable security definer set search_path = ''
as $$
  select lower(u.email) from auth.users u where u.id = (select auth.uid())
$$;
--> statement-breakpoint
-- What a link offers, also before signing in. It never says which address was invited.
create function public.read_invitation(token text)
returns table (club_name text, role public.club_role, is_for_me boolean)
language sql stable security definer set search_path = ''
as $$
  select c.name, i.role, coalesce(i.email = private.my_email(), false)
  from public.invitations i
  join public.clubs c on c.id = i.club_id
  where i.token_hash = private.hash_token(read_invitation.token)
    and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()
$$;
--> statement-breakpoint
-- Joins the club and returns its id. Safe to repeat after a lost answer. People who are already
-- in the club keep their role.
create function public.accept_invitation(token text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  invitation public.invitations;
  is_member boolean;
begin
  if auth.uid() is null then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  select * into invitation from public.invitations i
  where i.token_hash = private.hash_token(accept_invitation.token)
  for update;

  is_member := exists (
    select from public.memberships m
    where m.club_id = invitation.club_id and m.user_id = auth.uid()
  );
  if invitation.accepted_at is not null and is_member then
    return invitation.club_id;
  end if;
  if invitation.id is null or invitation.accepted_at is not null
    or invitation.revoked_at is not null or invitation.expires_at <= now() then
    raise exception 'Invitation is not open' using errcode = 'PT404', hint = 'invitation';
  end if;
  if invitation.email is distinct from private.my_email() then
    raise exception 'Invitation is for someone else' using errcode = 'PT403', hint = 'other-address';
  end if;

  insert into public.memberships (club_id, user_id, role, invited_by)
  values (invitation.club_id, auth.uid(), invitation.role, invitation.invited_by)
  on conflict do nothing;
  update public.invitations set accepted_at = now() where id = invitation.id;
  return invitation.club_id;
end
$$;
--> statement-breakpoint
-- The members with their email addresses, for admins of the club only.
create function public.club_members(club_id uuid)
returns table (user_id uuid, email text, role public.club_role, joined_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select m.user_id, lower(u.email), m.role, m.joined_at
  from public.memberships m
  join auth.users u on u.id = m.user_id
  where m.club_id = club_members.club_id
    and m.club_id in (select private.my_clubs('admin'))
  order by m.role, u.email
$$;
--> statement-breakpoint
-- Creates a club and invites its first admin. Only for the product owner, in the SQL editor of
-- the project (FR-AC-06). Returns the path of the invitation link.
create function private.create_club(name text, short_name text, admin_email text) returns text
language plpgsql set search_path = ''
as $$
declare
  new_club uuid;
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  insert into public.clubs (name, short_name)
  values (create_club.name, create_club.short_name)
  returning id into new_club;
  insert into public.invitations (club_id, email, role, token_hash)
  values (new_club, lower(trim(admin_email)), 'admin', private.hash_token(token));
  return '/invitation?token=' || token;
end
$$;
--> statement-breakpoint
revoke all on function
  private.hash_token, private.my_email, private.create_club, public.read_invitation,
  public.accept_invitation, public.club_members
  from public, anon, authenticated, service_role;
--> statement-breakpoint
grant execute on function public.read_invitation to anon, authenticated;
--> statement-breakpoint
grant execute on function public.accept_invitation, public.club_members to authenticated;
