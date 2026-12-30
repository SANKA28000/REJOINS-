-- Présence après une activité, badge « Membre fiable » et alerte absences.
create table if not exists public.event_attendance (
  event_id uuid not null,  -- sans lien : l'historique reste quand l'activité est effacée
  member_id uuid not null references auth.users(id) on delete cascade,
  present boolean not null,
  marked_at timestamptz not null default now(),
  primary key (event_id, member_id)
);
alter table public.event_attendance enable row level security;
revoke all on public.event_attendance from anon, authenticated;

-- Mes activités terminées depuis moins de 7 jours, pas encore pointées.
create or replace function public.attendance_todo()
returns table(event_id uuid, title text, member_id uuid, first_name text)
language sql stable security definer set search_path = public as $$
  select e.id, e.title::text, m.user_id, p.first_name::text
  from events e
  join event_members m on m.event_id = e.id and m.user_id <> e.creator_id
  join profiles p on p.id = m.user_id
  where e.creator_id = auth.uid()
    and coalesce(e.ends_at, e.starts_at + interval '3 hours') between now() - interval '7 days' and now()
    and not exists (select 1 from event_attendance a where a.event_id = e.id)
  order by e.starts_at, p.first_name
$$;

create or replace function public.mark_attendance(p_event_id uuid, p_absent uuid[])
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from events e where e.id = p_event_id and e.creator_id = auth.uid()
      and coalesce(e.ends_at, e.starts_at + interval '3 hours') between now() - interval '7 days' and now())
  then raise exception 'Action non autorisée'; end if;
  if exists (select 1 from event_attendance where event_id = p_event_id) then return; end if;
  if not exists (select 1 from event_members where event_id = p_event_id and user_id <> auth.uid()) then return; end if;

  insert into event_attendance (event_id, member_id, present)
  select p_event_id, m.user_id, not (m.user_id = any(coalesce(p_absent, '{}')))
  from (select user_id from event_members where event_id = p_event_id
        union select auth.uid()) m;
end $$;

-- « Membre fiable » : au moins 3 présences et aucune absence sur 6 mois.
create or replace function public.reliable_members()
returns table(member_id uuid)
language sql stable security definer set search_path = public as $$
  select a.member_id from event_attendance a
  where auth.uid() is not null and a.marked_at > now() - interval '6 months'
  group by a.member_id
  having count(*) filter (where a.present) >= 3 and count(*) filter (where not a.present) = 0
$$;

-- Modérateur seulement : membres absents 3 fois ou plus sur 6 mois.
create or replace function public.absence_alerts()
returns table(member_id uuid, first_name text, absences bigint)
language sql stable security definer set search_path = public as $$
  select a.member_id, p.first_name::text, count(*)
  from event_attendance a join profiles p on p.id = a.member_id
  where coalesce(public.is_moderator(), false) and not a.present
    and a.marked_at > now() - interval '6 months'
  group by a.member_id, p.first_name
  having count(*) >= 3
  order by 3 desc
$$;

revoke all on function public.attendance_todo(), public.mark_attendance(uuid, uuid[]),
  public.reliable_members(), public.absence_alerts() from public, anon;
grant execute on function public.attendance_todo(), public.mark_attendance(uuid, uuid[]),
  public.reliable_members(), public.absence_alerts() to authenticated;

select 'PRESENCE ACTIVE' as resultat;
