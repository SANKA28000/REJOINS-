import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';

type Message = { conversation_id: string; sender_id: string; created_at: string };

// Accusés de lecture : enregistre jusqu'où j'ai lu et indique si mes messages ont été vus.
export default function useReads(conversationId: string | null, userId: string | undefined, messages: Message[]) {
  const [reads, setReads] = useState<{ id: string; times: number[] } | null>(null);

  // Date (donnée par le serveur) du dernier message affiché dans la discussion ouverte.
  const last = messages.reduce(
    (max, m) => (m.conversation_id === conversationId && m.created_at > max ? m.created_at : max),
    '',
  );

  useEffect(() => {
    if (!conversationId || !userId || !last) return;
    const page = (globalThis as any).document;
    const mark = () => {
      if (page && page.visibilityState !== 'visible') return;
      supabase
        .from('conversation_reads')
        .upsert({ conversation_id: conversationId, user_id: userId, read_at: last })
        .then(() => {});
    };
    mark();
    page?.addEventListener('visibilitychange', mark);
    return () => page?.removeEventListener('visibilitychange', mark);
  }, [conversationId, userId, last]);

  useEffect(() => {
    setReads(null);
    if (!conversationId || !userId) return;
    let alive = true;
    const load = async () => {
      const { data, error } = await supabase
        .from('conversation_reads')
        .select('read_at')
        .eq('conversation_id', conversationId)
        .neq('user_id', userId);
      // Tant que la table n'existe pas, on n'affiche rien.
      if (alive && !error) setReads({ id: conversationId, times: (data || []).map((r: any) => Date.parse(r.read_at)) });
    };
    load();
    const timer = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [conversationId, userId]);

  if (!reads || reads.id !== conversationId) return null;
  return (createdAt: string, direct: boolean) => {
    const seen = reads.times.filter((time) => time >= Date.parse(createdAt)).length;
    if (!seen) return ' · ✓ Envoyé';
    return direct ? ' · ✅ Vu' : ` · ✅ Vu par ${seen}`;
  };
}
