-- REJOINS : refuse les activités interdites, et permet au modérateur d'en supprimer.
create or replace function public.check_event_content()
returns trigger language plpgsql set search_path = public as $$
declare
  texte text := translate(
    lower(concat_ws(' ', new.title, new.description, new.place_name)),
    'àâäéèêëîïôöùûüç', 'aaaeeeeiioouuuc');
begin
  if texte ~ '\m(pedo(phil|crim|porn)|porn|prostitu|escort|sexuel|sexy|sextape|plan cul|plan sexe|soiree sexe|echangis|libertin|nudes|photos? denudee)'
     or texte ~ '\m(drogue|cannabis|cocaine|ecstasy|mdma|armes? a feu|combats? de (chiens|coqs))'
     or texte ~ '\m(mineure?s?|collegien|lyceen|ados?|adolescente?s?)\M'
     or texte ~ '\m(enfants?|filles?|garcons?) de (moins de )?(1[0-7]|[1-9]) ans\M'
     or texte ~ '\m(argent (facile|rapide)|(faire|fais|gagne|gagner|gagnez) (de l.|beaucoup d.|plein d.|d.)argent|investissements?|investir (de l.argent|dans la crypto)|crypto|bitcoin|trading|revenus? (passifs?|complementaires?)|prets? d.argent)'
  then
    raise exception 'ACTIVITE_INTERDITE';
  end if;
  return new;
end $$;

drop trigger if exists check_event_content on public.events;
create trigger check_event_content
  before insert or update of title, description, place_name on public.events
  for each row execute function public.check_event_content();

drop policy if exists "Le moderateur peut supprimer une activite" on public.events;
create policy "Le moderateur peut supprimer une activite" on public.events
  for delete to authenticated using (public.is_moderator());
