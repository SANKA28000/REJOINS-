-- REJOINS : l'organisateur peut clôturer les inscriptions de son activité.
alter table public.events add column if not exists closed boolean not null default false;

create or replace function public.block_closed_event()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from events where id = new.event_id and closed and creator_id <> new.user_id) then
    raise exception 'INSCRIPTIONS_CLOSES';
  end if;
  return new;
end $$;

drop trigger if exists block_closed_event on public.event_members;
create trigger block_closed_event
  before insert on public.event_members
  for each row execute function public.block_closed_event();
