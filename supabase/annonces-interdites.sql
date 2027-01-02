-- REJOINS : refuse les annonces (recherche de service, vente, location, emploi).
create or replace function public.check_event_annonce()
returns trigger language plpgsql set search_path = public as $$
declare
  texte text := translate(lower(concat_ws(' ', new.title, new.description)),
    'àâäéèêëîïôöùûüçÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaeeeeiioouuucaaaeeeeiioouuuc');
  metiers text := '(coiffeu(r|se)|plombier|electricien|peintre|macon|jardinier|femme de menage|menage|baby.?sitter|nounou|mecanicien|demenageur|estheticienne|masseu(r|se))';
begin
  if texte ~ ('\m(cherche|recherche|cherchons|recherchons|besoin d.une?)\M.{0,25}\m' || metiers || '\M')
     or texte ~ ('\m' || metiers || '\M.{0,20}\ma domicile\M')
     or texte ~ '\m(coiffure|massage|menage) a domicile\M'
     or texte ~ '\m(je vends|a vendre|a louer|sur devis|mes tarifs|mes services|mes prestations)\M'
     or texte ~ '\m(cherche|recherche)\M.{0,15}\m(travail|emploi|job|logement|appartement|colocation)\M'
  then
    raise exception 'ACTIVITE_INTERDITE';
  end if;
  return new;
end $$;

drop trigger if exists check_event_annonce on public.events;
create trigger check_event_annonce
  before insert or update of title, description on public.events
  for each row execute function public.check_event_annonce();

select 'ANNONCES BLOQUEES' as resultat;
