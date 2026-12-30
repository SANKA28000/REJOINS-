-- REJOINS : date de naissance, pays et code postal, visibles seulement par la personne elle-même.
create table if not exists public.member_details (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_date date not null check (birth_date >= date '1900-01-01'),
  country text not null check (char_length(country) between 2 and 60),
  postal_code text not null check (char_length(postal_code) between 3 and 12)
);

alter table public.member_details enable row level security;

drop policy if exists member_details_own on public.member_details;
create policy member_details_own on public.member_details
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.member_details from anon;
grant select, insert, update on public.member_details to authenticated;

-- 18 ans minimum, vérifié aussi par la base.
create or replace function public.check_adult() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.birth_date > current_date - interval '18 years' then
    raise exception 'MINEUR';
  end if;
  return new;
end $$;

drop trigger if exists member_details_adult on public.member_details;
create trigger member_details_adult before insert or update on public.member_details
  for each row execute function public.check_adult();

select 'DETAILS PRIVES ACTIFS' as resultat;
