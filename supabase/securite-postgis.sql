-- REJOINS : alerte Supabase « rls_disabled_in_public » sur la table spatial_ref_sys.
-- Cette table appartient à l'extension PostGIS (cartographie) et ne contient aucune donnée des membres.
-- On retire PostGIS seulement si rien ne l'utilise ; sinon tout s'arrête sans rien changer.
do $$
declare utilise text;
begin
  select string_agg(n.nspname || '.' || p.proname, ', ') into utilise
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname not in ('pg_catalog', 'information_schema', 'extensions', 'topology', 'tiger', 'tiger_data')
    and not exists (select 1 from pg_depend d
                    where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
    and p.prosrc ~* '\m(st_[a-z_]+\s*\(|geography|geometry)';
  if utilise is not null then
    raise exception 'RIEN N A CHANGE : PostGIS est utilisé par : %', utilise;
  end if;
end $$;

-- Sans « cascade » : si une colonne ou une règle en dépend, la suppression est refusée.
drop extension if exists postgis;

select case when to_regclass('public.spatial_ref_sys') is null
       then 'PROTEGE' else 'ALERTE TOUJOURS PRESENTE' end as resultat,
  (select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity) as tables_non_protegees;
