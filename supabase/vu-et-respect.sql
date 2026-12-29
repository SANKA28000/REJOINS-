-- REJOINS : « Vu » sur les messages, et refus des propos haineux, racistes ou politiques.

-- 1) Accusés de lecture : jusqu'où chacun a lu chaque discussion.
create table if not exists public.conversation_reads (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  read_at timestamptz not null,
  primary key (conversation_id, user_id)
);
alter table public.conversation_reads enable row level security;
revoke all on public.conversation_reads from anon, authenticated;
grant select, insert, update on public.conversation_reads to authenticated;

-- On ne voit les lectures que des discussions dont on peut lire les messages.
drop policy if exists "Voir les lectures de mes discussions" on public.conversation_reads;
create policy "Voir les lectures de mes discussions" on public.conversation_reads
  for select to authenticated using (
    user_id = auth.uid()
    or exists (select 1 from public.messages m where m.conversation_id = conversation_reads.conversation_id));
drop policy if exists "Noter ma lecture" on public.conversation_reads;
create policy "Noter ma lecture" on public.conversation_reads
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (select 1 from public.messages m where m.conversation_id = conversation_reads.conversation_id));
drop policy if exists "Modifier ma lecture" on public.conversation_reads;
create policy "Modifier ma lecture" on public.conversation_reads
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 2) Filtre des propos haineux, racistes et politiques.
create or replace function public.propos_interdits(texte text)
returns boolean language sql immutable set search_path = public as $$
  select translate(lower(coalesce(texte, '')), 'àâäéèêëîïôöùûüçÀÂÄÉÈÊËÎÏÔÖÙÛÜÇ', 'aaaeeeeiioouuucaaaeeeeiioouuuc')
    ~ ('\m(negres?|negro|negresse|bougnoules?|bicots?|youpins?|chinetoques?|bamboulas?)\M'
    || '|\msales? (noir|noire|arabe|blanc|blanche|juif|juive|chinois|musulman|chretien|race|pd|pede|gouine)s?\M'
    || '|\mracis(me|te)s?\M|\mantisemit|\mmort aux |retourne[zr]? (dans|chez) (ton|votre) pays'
    || '|\mheil hitler|\m(neo-?)?nazis?\M|\msuprematie'
    || '|\m(politique(?! de confidentialite)s?|politiciens?|elections?|presidentielles?|voter pour|macron|le pen|bardella|melenchon|zemmour)\M'
    || '|\mextreme (droite|gauche)|\mrassemblement national|\mfrance insoumise')
$$;

create or replace function public.check_message_respect()
returns trigger language plpgsql set search_path = public as $$
begin
  if public.propos_interdits(new.body) then
    raise exception 'MESSAGE_INTERDIT';
  end if;
  return new;
end $$;

drop trigger if exists check_message_respect on public.messages;
create trigger check_message_respect
  before insert or update of body on public.messages
  for each row execute function public.check_message_respect();

create or replace function public.check_event_respect()
returns trigger language plpgsql set search_path = public as $$
begin
  if public.propos_interdits(concat_ws(' ', new.title, new.description, new.place_name)) then
    raise exception 'ACTIVITE_INTERDITE';
  end if;
  return new;
end $$;

drop trigger if exists check_event_respect on public.events;
create trigger check_event_respect
  before insert or update of title, description, place_name on public.events
  for each row execute function public.check_event_respect();

-- 3) Vérification (lecture seule) : qui a le droit de voir les discussions et les messages.
select tablename, policyname, cmd, qual
from pg_policies
where schemaname = 'public' and tablename in ('messages', 'conversations')
order by tablename, cmd;
