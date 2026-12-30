-- 3 activités créées par membre au maximum sur 24 heures (le modérateur n'est pas limité).
-- Un journal à part : supprimer une activité puis la recréer ne remet pas le compteur à zéro.
create table if not exists public.event_creations (
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.event_creations enable row level security;
revoke all on public.event_creations from anon, authenticated;

create or replace function public.limit_event_creations()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or coalesce(public.is_moderator(), false) then return new; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if (select count(*) from public.event_creations
      where user_id = auth.uid() and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'TROP_ACTIVITES';
  end if;
  insert into public.event_creations (user_id) values (auth.uid());
  delete from public.event_creations where user_id = auth.uid() and created_at < now() - interval '24 hours';
  return new;
end $$;

drop trigger if exists limit_event_creations on public.events;
create trigger limit_event_creations before insert on public.events
  for each row execute function public.limit_event_creations();

select 'LIMITE ACTIVE' as resultat;
