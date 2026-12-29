-- Retire PostGIS et l'ancienne fonction inutilisée « disponible près de moi »
-- (alerte Supabase rls_disabled_in_public sur spatial_ref_sys).
-- Tout ou rien : au moindre doute, le script s'arrête sans rien changer.
do $$
declare
  genant text;
begin
  lock table public.availability, public.activities in access exclusive mode;
  if exists (select 1 from public.availability) or exists (select 1 from public.activities) then
    raise exception 'RIEN N A CHANGE : les tables contiennent des données';
  end if;

  select string_agg(n.nspname || '.' || p.proname, ', ') into genant
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname not in ('pg_catalog', 'information_schema')
    and p.proname not in ('set_available', 'nearby_available')
    and not exists (select 1 from pg_depend d
                    where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
    and (p.prosrc ~* '\m(st_[a-z_]+\s*\(|geography|geometry)'
         or (p.prosrc ~* '\m(availability|activities)\M' and p.prosrc ~* '\marea\M'));
  if genant is not null then
    raise exception 'RIEN N A CHANGE : à vérifier : %', genant;
  end if;

  drop function if exists public.set_available(need_kind, double precision, double precision, integer);
  drop function if exists public.nearby_available(double precision, double precision, integer);
  alter table public.availability drop column if exists area;
  alter table public.activities drop column if exists area;
  drop extension if exists postgis;
end $$;

select case when to_regclass('public.spatial_ref_sys') is null
            then 'PROTEGE' else 'ALERTE TOUJOURS PRESENTE' end as resultat,
       (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity) as tables_sans_protection;
