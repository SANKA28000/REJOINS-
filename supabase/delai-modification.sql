-- 15 minutes d'attente entre deux modifications d'une activité.
alter table public.events add column if not exists edited_at timestamptz;

create or replace function public.limit_event_edits()
returns trigger language plpgsql set search_path = public as $$
declare
  other_change boolean;
  end_change boolean;
  left_min integer;
begin
  new.edited_at := old.edited_at;
  other_change := (new.title, new.description, new.starts_at, new.place_name, new.max_participants)
    is distinct from (old.title, old.description, old.starts_at, old.place_name, old.max_participants);
  end_change := new.ends_at is distinct from old.ends_at;

  -- Clôturer, rouvrir, etc. : aucune attente.
  if not other_change and not end_change then return new; end if;
  if not other_change then
    -- Heure de fin ajoutée juste après la création, ou envoyée avec la modification en cours.
    if old.edited_at is null and old.ends_at is null then return new; end if;
    if old.edited_at > now() - interval '30 seconds' then return new; end if;
  end if;

  if old.edited_at > now() - interval '15 minutes' then
    left_min := ceil(extract(epoch from (old.edited_at + interval '15 minutes' - now())) / 60);
    raise exception 'ATTENDRE:%', left_min;
  end if;
  new.edited_at := now();
  return new;
end $$;

drop trigger if exists limit_event_edits on public.events;
create trigger limit_event_edits before update on public.events
  for each row execute function public.limit_event_edits();

select 'DELAI ACTIF' as resultat;
