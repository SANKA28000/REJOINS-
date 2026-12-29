-- REJOINS : refuse aussi les activités qui appellent à la violence.
create or replace function public.check_event_respect()
returns trigger language plpgsql set search_path = public as $$
declare
  brut text := concat_ws(' ', new.title, new.description, new.place_name);
  texte text := translate(lower(brut), 'àâäéèêëîïôöùûüçÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaeeeeiioouuucaaaeeeeiioouuuc');
begin
  if public.propos_interdits(brut)
     or texte ~ ('\m(bagarres?|bagarrer|baston|bastonner|castagne|tabasser|tabassage|lyncher|emeutes?|caillass)'
              || '|\m(se|nous|vous) (battre|taper)\M'
              || '|casser la (gueule|figure)|\mreglement de comptes?|\mguerre (des|de|entre) (quartiers|bandes|cites)'
              || '|\m(agresser|poignarder|tuer|assassiner)\M')
  then
    raise exception 'ACTIVITE_INTERDITE';
  end if;
  return new;
end $$;
