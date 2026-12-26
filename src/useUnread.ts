import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './lib/supabaseClient';

export type Unread = { conversationId: string; title: string; count: number };

// "since" : rien d'antérieur n'est signalé. "seen" : dernier message lu par discussion.
type ReadState = { since: string; seen: Record<string, string> };

const keyFor = (userId: string) => `rejoins-lus-${userId}`;

function load(userId: string): ReadState {
  try {
    const saved = JSON.parse(window.localStorage.getItem(keyFor(userId)) || 'null');
    if (saved?.since && saved?.seen) return saved;
  } catch {}
  const fresh = { since: new Date().toISOString(), seen: {} };
  save(userId, fresh);
  return fresh;
}

function save(userId: string, state: ReadState) {
  try {
    window.localStorage.setItem(keyFor(userId), JSON.stringify(state));
  } catch {}
}

async function markRead(userId: string, conversationId: string) {
  const { data } = await supabase
    .from('messages')
    .select('created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .limit(1);
  if (!data?.length) return;
  const state = load(userId);
  state.seen[conversationId] = data[0].created_at;
  save(userId, state);
}

// Liste des discussions qui contiennent des messages non lus.
export default function useUnread(
  userId: string | undefined,
  openConversationId: string | null,
  blockedIds: string[],
) {
  const [unread, setUnread] = useState<Unread[]>([]);
  const openRef = useRef(openConversationId);
  openRef.current = openConversationId;
  const blockedRef = useRef(blockedIds);
  blockedRef.current = blockedIds;

  const refresh = useCallback(async () => {
    if (!userId) {
      setUnread([]);
      return;
    }
    const state = load(userId);
    // La base ne renvoie que les messages des discussions dont on est membre.
    const { data, error } = await supabase
      .from('messages')
      .select('conversation_id, sender_id, created_at')
      .neq('sender_id', userId)
      .gt('created_at', state.since)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error || !data) return;

    const found = new Map<string, { count: number; sender: string }>();
    for (const message of data) {
      const id = message.conversation_id;
      if (id === openRef.current || blockedRef.current.includes(message.sender_id)) continue;
      const seen = state.seen[id];
      if (seen && Date.parse(message.created_at) <= Date.parse(seen)) continue;
      const entry = found.get(id);
      if (entry) entry.count += 1;
      else found.set(id, { count: 1, sender: message.sender_id });
    }
    if (!found.size) {
      setUnread([]);
      return;
    }

    const { data: conversations } = await supabase
      .from('conversations')
      .select('id, event_id')
      .in('id', Array.from(found.keys()));
    const eventIds = (conversations || []).map((c: any) => c.event_id).filter(Boolean);
    const { data: events } = eventIds.length
      ? await supabase.from('events').select('id, title').in('id', eventIds)
      : { data: [] as any[] };
    const { data: members } = await supabase.rpc('list_active_members');

    setUnread(
      (conversations || []).map((conversation: any) => {
        const entry = found.get(conversation.id)!;
        const event = (events || []).find((e: any) => e.id === conversation.event_id);
        const member = ((members || []) as any[]).find((m) => m.member_id === entry.sender);
        const name = member ? [member.first_name, member.last_name].filter(Boolean).join(' ') : '';
        return {
          conversationId: conversation.id,
          title: conversation.event_id ? event?.title || 'Discussion d’activité' : name || 'Membre REJOINS',
          count: entry.count,
        };
      }),
    );
  }, [userId]);

  // Vérifie au démarrage, toutes les 20 secondes et au retour dans l'application.
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 20000);
    const onVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') refresh();
    };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  // Une discussion ouverte est lue, à l'ouverture comme à la fermeture.
  useEffect(() => {
    if (!userId || !openConversationId) return;
    setUnread((current) => current.filter((item) => item.conversationId !== openConversationId));
    markRead(userId, openConversationId);
    return () => {
      markRead(userId, openConversationId).then(refresh);
    };
  }, [userId, openConversationId, refresh]);

  return unread;
}
