-- REJOINS : messages vocaux. Le son est rangé dans la base : il disparaît avec son message
-- (30 jours, suppression par l'auteur, activité ou compte supprimé).
create table if not exists public.voice_notes (
  message_id uuid primary key references public.messages(id) on delete cascade,
  sender_id uuid not null default auth.uid(),
  mime text not null check (mime like 'audio/%'),
  data text not null check (length(data) <= 2000000)
);
alter table public.voice_notes enable row level security;
revoke all on public.voice_notes from anon, authenticated;
grant select, insert on public.voice_notes to authenticated;

-- On n'écoute que les vocaux des messages que l'on a le droit de lire.
drop policy if exists voice_read on public.voice_notes;
create policy voice_read on public.voice_notes for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id));

drop policy if exists voice_add on public.voice_notes;
create policy voice_add on public.voice_notes for insert to authenticated
  with check (sender_id = auth.uid() and exists (
    select 1 from public.messages m where m.id = message_id and m.sender_id = auth.uid()));

-- Message et son enregistrés ensemble, avec les mêmes règles qu'un message écrit.
create or replace function public.send_voice(p_conversation uuid, p_mime text, p_data text)
returns uuid language plpgsql security invoker set search_path = public as $$
declare
  nouveau uuid;
begin
  insert into messages (conversation_id, sender_id, body)
  values (p_conversation, auth.uid(), '🎤 Message vocal')
  returning id into nouveau;
  insert into voice_notes (message_id, mime, data) values (nouveau, p_mime, p_data);
  return nouveau;
end $$;

revoke all on function public.send_voice(uuid, text, text) from public, anon;
grant execute on function public.send_voice(uuid, text, text) to authenticated;
