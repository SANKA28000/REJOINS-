-- REJOINS : un membre récupère une copie de SES données (droit d'accès RGPD).
create or replace function public.export_my_data()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  moi uuid := auth.uid();
  resultat jsonb;
  lignes jsonb;
  c record;
begin
  if moi is null then
    raise exception 'Connexion requise';
  end if;

  select jsonb_build_object('email', u.email, 'compte_cree_le', u.created_at, 'export_du', now())
    into resultat from auth.users u where u.id = moi;

  -- Toutes les tables de l'application, uniquement les lignes qui appartiennent au membre.
  -- Les signalements faits CONTRE lui ne sont pas inclus (protection des autres membres).
  for c in
    select col.table_name, col.column_name
      from information_schema.columns col
      join information_schema.tables t
        on t.table_schema = col.table_schema and t.table_name = col.table_name
     where col.table_schema = 'public' and t.table_type = 'BASE TABLE' and col.udt_name = 'uuid'
       and (col.column_name in ('user_id','creator_id','sender_id','reporter_id','blocker_id','host_id','requester_id','created_by')
            or (col.column_name = 'id' and col.table_name in ('profiles','profile_private')))
  loop
    execute format(
      'select jsonb_agg(to_jsonb(x) - ''p256dh'' - ''auth'') from public.%I x where x.%I = $1',
      c.table_name, c.column_name) into lignes using moi;
    if lignes is not null then
      resultat := jsonb_set(resultat, array[c.table_name], coalesce(resultat -> c.table_name, '[]'::jsonb) || lignes);
    end if;
  end loop;

  return resultat;
end $$;

revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
