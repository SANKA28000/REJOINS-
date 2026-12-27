-- REJOINS : suppression des activités passées (90 jours) et suppression par le modérateur.
create extension if not exists pg_cron;

-- Même ordre que « Annuler mon activité » : participants, discussion, puis activité.
create or replace function public.remove_event(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  delete from event_members where event_id = p_id;
  delete from conversations where event_id = p_id;
  delete from events where id = p_id;
end $$;
revoke all on function public.remove_event(uuid) from public, anon, authenticated;

create or replace function public.moderator_delete_event(p_event_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not coalesce(public.is_moderator(), false) then
    raise exception 'Action non autorisée';
  end if;
  perform public.remove_event(p_event_id);
end $$;
revoke all on function public.moderator_delete_event(uuid) from public, anon;
grant execute on function public.moderator_delete_event(uuid) to authenticated;

-- Chaque nuit : les activités terminées depuis plus de 90 jours sont effacées.
select cron.schedule(
  'effacer-vieilles-activites',
  '37 3 * * *',
  $$select public.remove_event(id) from public.events
    where coalesce(ends_at, starts_at + interval '3 hours') < now() - interval '90 days'$$
);
