-- REJOINS : chaque nouveau membre est validé par un modérateur.
-- Les membres déjà inscrits restent validés.
begin;

alter table public.profiles
  add column if not exists approved boolean not null default true,
  add column if not exists refused_at timestamptz;
alter table public.profiles alter column approved set default false;

-- Personne ne peut se valider soi-même.
create or replace function public.approval_guard()
returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if auth.uid() is not null and not public.is_moderator() then
    if tg_op = 'INSERT' then
      new.approved := false;
    elsif new.approved is distinct from old.approved
       or new.refused_at is distinct from old.refused_at then
      raise exception 'Ces champs sont gérés par la modération.';
    end if;
  end if;
  return new;
end $function$;

drop trigger if exists approval_guard on public.profiles;
create trigger approval_guard before insert or update on public.profiles
  for each row execute function public.approval_guard();

-- En attente : pas de message, pas d'activité, pas d'inscription à une activité.
create or replace function public.require_approval()
returns trigger language plpgsql security definer set search_path to 'public'
as $function$
begin
  if auth.uid() is not null and not public.is_moderator()
     and not exists (select 1 from public.profiles where id = auth.uid() and approved) then
    raise exception 'Compte en attente de validation.';
  end if;
  return new;
end $function$;

drop trigger if exists require_approval on public.messages;
create trigger require_approval before insert on public.messages
  for each row execute function public.require_approval();
drop trigger if exists require_approval on public.events;
create trigger require_approval before insert on public.events
  for each row execute function public.require_approval();
drop trigger if exists require_approval on public.event_members;
create trigger require_approval before insert on public.event_members
  for each row execute function public.require_approval();

-- La liste des membres n'affiche que les membres validés.
create or replace function public.list_active_members()
returns table(member_id uuid, first_name text, last_name text, city text, bio text, avatar_url text, interests text, is_verified boolean)
language sql security definer set search_path to 'public'
as $function$
  select p.id, p.first_name, p.last_name, p.city, p.bio, p.avatar_url, p.interests, p.is_verified
  from public.profiles p
  where auth.uid() is not null
    and p.id <> auth.uid()
    and p.role::text = 'member'
    and p.is_suspended = false
    and p.approved
  order by p.first_name;
$function$;

create or replace function public.list_pending_members()
returns table(member_id uuid, first_name text, last_name text, city text, bio text, avatar_url text)
language sql security definer set search_path to 'public'
as $function$
  select p.id, p.first_name, p.last_name, p.city, p.bio, p.avatar_url
  from public.profiles p
  where public.is_moderator()
    and not p.approved
    and p.refused_at is null
    and coalesce(p.avatar_url, '') <> ''
    and coalesce(p.bio, '') <> '';
$function$;

create or replace function public.review_member(p_member uuid, p_accept boolean)
returns void language plpgsql security definer set search_path to 'public'
as $function$
begin
  if not public.is_moderator() then
    raise exception 'Réservé à la modération.';
  end if;
  update public.profiles
     set approved = p_accept, refused_at = case when p_accept then null else now() end
   where id = p_member;
end $function$;

revoke all on function public.list_pending_members() from public, anon;
revoke all on function public.review_member(uuid, boolean) from public, anon;
grant execute on function public.list_pending_members() to authenticated;
grant execute on function public.review_member(uuid, boolean) to authenticated;

commit;
