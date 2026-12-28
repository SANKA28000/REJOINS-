-- REJOINS : chacun peut supprimer ses propres messages (sauf un message signalé, gardé comme preuve).
create or replace function public.delete_my_message(p_message_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from reports where message_id = p_message_id) then
    raise exception 'MESSAGE_SIGNALE';
  end if;
  delete from messages where id = p_message_id and sender_id = auth.uid();
  if not found then
    raise exception 'Action non autorisée';
  end if;
end $$;

revoke all on function public.delete_my_message(uuid) from public, anon;
grant execute on function public.delete_my_message(uuid) to authenticated;
