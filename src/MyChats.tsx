import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';
import MembersIcon from './MembersIcon';

type Chat = { done: boolean; id: string; title: string; kind: string; when: string; color: string; last: string; date: string };
type Props = { styles: any; userId: string; blockedIds: string[]; onOpen: (conversationId: string) => void };

const PRIVATE = '🔒 Message privé';
const COLORS = ['#7657E8', '#E11D48', '#0284C7', '#16A34A', '#EA580C', '#DB2777', '#0F766E', '#CA8A04', '#7C2D12', '#1E3A8A', '#84CC16', '#111827'];

// Une couleur par discussion, différente des autres et gardée en mémoire sur l'appareil.
function giveColors(chats: Chat[]) {
  let saved: Record<string, string> = {};
  try {
    saved = JSON.parse(localStorage.getItem('rejoinsChatColors') || '{}') || {};
  } catch {
    saved = {};
  }
  const used = COLORS.map((color) => chats.filter((chat) => saved[chat.id] === color).length);
  [...chats]
    .sort((a, b) => a.id.localeCompare(b.id))
    .forEach((chat) => {
      if (!COLORS.includes(saved[chat.id])) {
        const free = used.indexOf(Math.min(...used));
        saved[chat.id] = COLORS[free];
        used[free] += 1;
      }
      chat.color = saved[chat.id];
    });
  try {
    localStorage.setItem('rejoinsChatColors', JSON.stringify(saved));
  } catch {
    // Sans mémoire disponible, les couleurs sont simplement redistribuées.
  }
  return chats;
}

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
    ? await supabase.from('events').select('id, title, starts_at, ends_at').in('id', eventIds)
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
      let kind = PRIVATE;
      let when = '';
      let done = false;
      if (conversation.event_id) {
        const event = (events.data || []).find((e: any) => e.id === conversation.event_id);
        title = event?.title || 'Discussion d’activité';
        kind = 'Discussion d’une activité';
        if (event?.starts_at) {
          const start = Date.parse(event.starts_at);
          // Sans heure de fin, une activité compte comme finie trois heures après son début.
          const end = event.ends_at ? Date.parse(event.ends_at) : start + 3 * 60 * 60 * 1000;
          const state = Date.now() > end ? '⚫ Terminée' : Date.now() >= start ? '🟠 En cours' : '🟢 À venir';
          done = Date.now() > end;
          when = `🗓️ ${new Date(start).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${state}`;
        }
      } else {
        const other = (others.data || []).find((row: any) => row.conversation_id === conversation.id);
        if (other && blockedIds.includes(other.user_id)) return null;
        const member = ((names.data || []) as any[]).find((m) => m.member_id === other?.user_id);
        title = member ? [member.first_name, member.last_name].filter(Boolean).join(' ') : 'Membre REJOINS';
      }
      return {
        id: conversation.id,
        title,
        done,
        kind,
        when,
        color: COLORS[0],
        last: `${message.sender_id === userId ? 'Toi : ' : ''}${message.body}`,
        date: message.created_at,
      };
    }),
  );
  return giveColors(chats.filter(Boolean) as Chat[]).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export default function MyChats({ styles, userId, blockedIds, onOpen }: Props) {
  const [chats, setChats] = useState<Chat[] | null>(null);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [all, setAll] = useState(false);
  const [old, setOld] = useState(false);
  const [view, setView] = useState<'activites' | 'prives'>('activites');
  // Les discussions d'activités et les messages privés sont rangés séparément.
  const privates = (chats || []).filter((chat) => chat.kind === PRIVATE);
  const activities = (chats || []).filter((chat) => chat.kind !== PRIVATE);
  const shown = view === 'prives' ? privates : activities;
  const current = shown.filter((chat) => !chat.done);
  const finished = shown.filter((chat) => chat.done);

  function tabButton(value: 'activites' | 'prives', label: string) {
    const active = view === value;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => { setView(value); setAll(false); setOld(false); }}
        style={{ flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 6, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: '#7657E8', backgroundColor: active ? '#7657E8' : '#FFFFFF' }}
      >
        {value === 'activites' ? <MembersIcon size={18} light={active} /> : null}
        <Text style={{ color: active ? '#FFFFFF' : '#4C28A0', fontSize: 16, fontWeight: '900' }}>{label}</Text>
      </TouchableOpacity>
    );
  }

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

  function renderChat(chat: Chat) {
    // « date · état » sur deux lignes distinctes, plus faciles à lire.
    const [day, state] = chat.when.split(' · ');
    return (
      <TouchableOpacity key={chat.id} onPress={() => onOpen(chat.id)} style={[styles.eventCard, { padding: 14, marginBottom: 12, borderLeftWidth: 9, borderLeftColor: chat.color }]}>
        <Text style={{ color: '#514C6B', fontSize: 14, fontWeight: '700', marginBottom: 4 }}>{chat.kind}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {chat.kind === PRIVATE ? null : <MembersIcon size={22} />}
          <Text style={{ color: '#211A3D', fontWeight: '900', fontSize: 21, flexShrink: 1 }}>{chat.title}</Text>
        </View>
        {day ? <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '700', marginTop: 8 }}>{day}</Text> : null}
        {state ? <Text style={{ color: '#211A3D', fontSize: 16, fontWeight: '800', marginTop: 4 }}>{state}</Text> : null}
        <View style={{ backgroundColor: '#F1EEFC', borderRadius: 12, padding: 10, marginTop: 10 }}>
          <Text numberOfLines={3} style={{ color: '#211A3D', fontSize: 17, lineHeight: 23 }}>{chat.last}</Text>
        </View>
        <Text style={{ color: '#514C6B', fontSize: 14, marginTop: 6, textAlign: 'right' }}>
          Dernier message : {new Date(chat.date).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={{ marginBottom: 12 }}>
      <TouchableOpacity style={styles.secondaryButton} onPress={toggle}>
        <Text style={styles.secondaryButtonText}>{open ? '✕ Fermer mes discussions' : '💬 Mes discussions'}</Text>
      </TouchableOpacity>
      {open && note ? <Text style={styles.muted}>{note}</Text> : null}
      {open && !note && chats?.length === 0 ? <Text style={styles.muted}>Aucune discussion pour le moment.</Text> : null}
      {open && !note
        ? (
          <View>
            {chats?.length ? (
              <View style={{ flexDirection: 'row', gap: 8, marginVertical: 8 }}>
                {tabButton('activites', `Activités (${activities.length})`)}
                {tabButton('prives', `🔒 Privés (${privates.length})`)}
              </View>
            ) : null}
            {chats?.length && !shown.length ? <Text style={styles.muted}>Aucune discussion ici pour le moment.</Text> : null}
            {(all ? current : current.slice(0, 5)).map(renderChat)}
            {current.length > 5 ? (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setAll(!all)}>
                <Text style={styles.secondaryButtonText}>{all ? 'Réduire' : current.length === 6 ? 'Voir 1 autre discussion' : `Voir les ${current.length - 5} autres`}</Text>
              </TouchableOpacity>
            ) : null}
            {finished.length ? (
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setOld(!old)}>
                <Text style={styles.secondaryButtonText}>⚫ Activités terminées ({finished.length}) {old ? '▲' : '▼'}</Text>
              </TouchableOpacity>
            ) : null}
            {old ? finished.map(renderChat) : null}
          </View>
        )
        : null}
    </View>
  );
}
