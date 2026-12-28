import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

type Chat = { id: string; title: string; last: string; date: string };
type Props = { styles: any; userId: string; blockedIds: string[]; onOpen: (conversationId: string) => void };

// Toutes les discussions qui contiennent des messages, la plus récente en premier.
async function loadChats(userId: string, blockedIds: string[]): Promise<Chat[]> {
  const mine = await supabase.from('conversation_members').select('conversation_id').eq('user_id', userId);
  if (mine.error) throw mine.error;
  const ids = (mine.data || []).map((row: any) => row.conversation_id);
  if (!ids.length) return [];

  const [conversations, others, names] = await Promise.all([
    supabase.from('conversations').select('id, event_id').in('id', ids),
    supabase.from('conversation_members').select('conversation_id, user_id').in('conversation_id', ids).neq('user_id', userId),
    supabase.rpc('list_active_members'),
  ]);
  if (conversations.error) throw conversations.error;
  const eventIds = (conversations.data || []).map((c: any) => c.event_id).filter(Boolean);
  const events = eventIds.length
    ? await supabase.from('events').select('id, title').in('id', eventIds)
    : { data: [] as any[] };

  const chats = await Promise.all(
    (conversations.data || []).map(async (conversation: any) => {
      const { data } = await supabase
        .from('messages')
        .select('sender_id, body, created_at')
        .eq('conversation_id', conversation.id)
        .order('created_at', { ascending: false })
        .limit(1);
      const message = data?.[0];
      if (!message) return null;
      let title: string;
      if (conversation.event_id) {
        const event = (events.data || []).find((e: any) => e.id === conversation.event_id);
        title = `👥 ${event?.title || 'Discussion d’activité'}`;
      } else {
        const other = (others.data || []).find((row: any) => row.conversation_id === conversation.id);
        if (other && blockedIds.includes(other.user_id)) return null;
        const member = ((names.data || []) as any[]).find((m) => m.member_id === other?.user_id);
        title = member ? [member.first_name, member.last_name].filter(Boolean).join(' ') : 'Membre REJOINS';
      }
      return {
        id: conversation.id,
        title,
        last: `${message.sender_id === userId ? 'Toi : ' : ''}${message.body}`,
        date: message.created_at,
      };
    }),
  );
  return (chats.filter(Boolean) as Chat[]).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export default function MyChats({ styles, userId, blockedIds, onOpen }: Props) {
  const [chats, setChats] = useState<Chat[] | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setNote('Chargement…');
    try {
      setChats(await loadChats(userId, blockedIds));
      setNote('');
    } catch {
      setNote('Impossible de charger les discussions. Réessaie.');
    }
  }

  return (
    <View style={{ marginBottom: 12 }}>
      <TouchableOpacity style={styles.secondaryButton} onPress={toggle}>
        <Text style={styles.secondaryButtonText}>{open ? '✕ Fermer mes discussions' : '💬 Mes discussions'}</Text>
      </TouchableOpacity>
      {open && note ? <Text style={styles.muted}>{note}</Text> : null}
      {open && !note && chats?.length === 0 ? <Text style={styles.muted}>Aucune discussion pour le moment.</Text> : null}
      {open && !note
        ? (chats || []).map((chat) => (
            <TouchableOpacity key={chat.id} onPress={() => onOpen(chat.id)} style={[styles.eventCard, { padding: 14, marginBottom: 8 }]}>
              <Text style={{ color: '#211A3D', fontWeight: '800', fontSize: 17 }}>{chat.title}</Text>
              <Text numberOfLines={1} style={{ color: '#514C6B', fontSize: 15, marginTop: 4 }}>{chat.last}</Text>
              <Text style={{ color: '#514C6B', fontSize: 13, marginTop: 4, textAlign: 'right' }}>
                {new Date(chat.date).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </Text>
            </TouchableOpacity>
          ))
        : null}
    </View>
  );
}
