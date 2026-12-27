-- REJOINS : les messages de plus de 30 jours sont effacés chaque nuit, définitivement.
create extension if not exists pg_cron;

select cron.schedule(
  'effacer-vieux-messages',
  '17 3 * * *',
  $$delete from public.messages where created_at < now() - interval '30 days'$$
);
