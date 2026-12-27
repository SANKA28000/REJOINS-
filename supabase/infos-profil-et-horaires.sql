-- REJOINS : heure de fin des activités, année de naissance et sexe (facultatifs).
alter table public.events add column if not exists ends_at timestamptz;

alter table public.profiles
  add column if not exists birth_year integer check (birth_year between 1900 and 2100),
  add column if not exists gender text check (gender in ('Femme', 'Homme'));
