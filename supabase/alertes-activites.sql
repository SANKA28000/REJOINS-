-- REJOINS : mémorise les alertes d'activité déjà envoyées (une seule par activité).
create table if not exists public.activity_alerts (
  event_id uuid primary key references public.events(id) on delete cascade,
  sent_at timestamptz not null default now()
);
-- Aucune règle : seuls les serveurs (la fonction notify-activity) peuvent lire et écrire.
alter table public.activity_alerts enable row level security;
revoke all on public.activity_alerts from anon, authenticated;
grant select, insert on public.activity_alerts to service_role;
