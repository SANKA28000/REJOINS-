-- REJOINS : une demande à accepter avant de discuter en privé.
-- Les discussions déjà commencées et les discussions d'activité ne changent pas.
begin;

alter table public.conversations
  add column if not exists requested_by uuid,
  add column if not exists accepted_at timestamptz,
  add column if not exists declined_at timestamptz;

create or replace function public.create_direct_conversation(p_other_user uuid)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_me uuid := auth.uid();
  v_conversation_id uuid;
  v_lock_key text;
begin
  if v_me is null or p_other_user is null or v_me = p_other_user then
    raise exception 'Utilisateurs invalides';
  end if;

  if not exists (select 1 from profiles where id = v_me and role::text = 'member' and is_suspended = false) then
    raise exception 'Compte non autorisé';
  end if;

  if not exists (select 1 from profiles where id = p_other_user and role::text = 'member' and is_suspended = false) then
    raise exception 'Ce membre ne peut pas être contacté';
  end if;

  v_lock_key := least(v_me::text, p_other_user::text) || ':' || greatest(v_me::text, p_other_user::text);
  perform pg_advisory_xact_lock(hashtext(v_lock_key));

  select c.id into v_conversation_id
  from conversations c
  where c.event_id is null
    and exists (select 1 from conversation_members where conversation_id = c.id and user_id = v_me)
    and exists (select 1 from conversation_members where conversation_id = c.id and user_id = p_other_user)
    and (select count(*) from conversation_members where conversation_id = c.id) = 2
  limit 1;

  if v_conversation_id is null then
    insert into conversations (requested_by) values (v_me)
    returning id into v_conversation_id;

    insert into conversation_members (conversation_id, user_id)
    values (v_conversation_id, v_me), (v_conversation_id, p_other_user);
  else
    -- Discussion ouverte mais encore vide : celui qui écrit en premier fait la demande.
    update conversations c set requested_by = v_me
    where c.id = v_conversation_id
      and c.accepted_at is null
      and c.declined_at is null
      and not exists (select 1 from messages m where m.conversation_id = c.id);
  end if;

  return v_conversation_id;
end;
$function$;

create or replace function public.message_checks()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  is_group boolean;
  who text;
  req uuid;
  ok timestamptz;
  refused timestamptz;
begin
  select event_id is not null, requested_by, accepted_at, declined_at
    into is_group, req, ok, refused
    from public.conversations
   where id = new.conversation_id
     for update;

  if not is_group and exists (
    select 1 from public.conversation_members m
     where m.conversation_id = new.conversation_id
       and m.user_id <> new.sender_id
       and public.is_blocked_between(new.sender_id, m.user_id)
  ) then
    raise exception 'Message impossible.';
  end if;

  -- Demande pas encore acceptée : un seul message, celui de la personne qui demande.
  if not is_group and req is not null and ok is null then
    if new.sender_id <> req or refused is not null or exists (
      select 1 from public.messages x
       where x.conversation_id = new.conversation_id and x.id <> new.id
    ) then
      raise exception 'Demande en attente.';
    end if;
  end if;

  select first_name into who
    from public.profiles where id = new.sender_id;

  insert into public.notifications (user_id, kind, title, body)
  select m.user_id, 'message',
         coalesce(nullif(who, ''), 'Un membre')
           || ' vous a envoyé un message', ''
    from public.conversation_members m
   where m.conversation_id = new.conversation_id
     and m.user_id <> new.sender_id
     and not public.is_blocked_between(new.sender_id, m.user_id);

  return new;
end
$function$;

create or replace function public.answer_message_request(p_conversation uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  update conversations set
    accepted_at = case when p_accept then now() end,
    declined_at = case when p_accept then null else now() end
  where id = p_conversation
    and event_id is null
    and accepted_at is null
    and requested_by <> auth.uid()
    and is_conversation_member(id);

  if not found then
    raise exception 'Action impossible.';
  end if;
end;
$function$;

revoke all on function public.answer_message_request(uuid, boolean) from public, anon;
grant execute on function public.answer_message_request(uuid, boolean) to authenticated;

-- Ancienne fonction que l'application n'utilise plus : elle contournerait la demande.
revoke all on function public.start_conversation(uuid) from public, anon, authenticated;

commit;
