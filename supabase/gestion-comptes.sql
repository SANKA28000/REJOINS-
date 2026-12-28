-- REJOINS : liste des comptes, réservée au modérateur.
create or replace function public.moderator_list_accounts()
returns table (
  id uuid, first_name text, last_name text, email text, avatar_url text,
  created_at timestamptz, last_sign_in_at timestamptz, status text
)
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_moderator(), false) then
    raise exception 'Action non autorisée';
  end if;
  return query
    select u.id, p.first_name::text, p.last_name::text, u.email::text, p.avatar_url::text,
           u.created_at, u.last_sign_in_at,
           case when p.refused_at is not null then 'Refusé'
                when coalesce(p.approved, false) then 'Accepté'
                else 'En attente' end
      from auth.users u
      left join public.profiles p on p.id = u.id
     order by u.created_at desc;
end $$;

revoke all on function public.moderator_list_accounts() from public, anon;
grant execute on function public.moderator_list_accounts() to authenticated;
