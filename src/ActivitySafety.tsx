import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

const REASONS = ['Danger pour un mineur', 'Activité illégale', 'Argent demandé ou arnaque', 'Contenu inapproprié'];
const moderatorChecks: Record<string, PromiseLike<boolean>> = {};

type Props = {
  styles: any;
  userId: string;
  event: { id: string; title: string; creator_id: string };
  onRemoved: () => void;
};

// Signalement d'une activité, et suppression par le modérateur (protégée par les règles Supabase).
export default function ActivitySafety({ styles, userId, event, onRemoved }: Props) {
  const [isModerator, setIsModerator] = useState(false);
  const [step, setStep] = useState<'' | 'report' | 'remove'>('');
  const [note, setNote] = useState('');

  useEffect(() => {
    let active = true;
    moderatorChecks[userId] ??= supabase.rpc('is_moderator').then(({ data }) => data === true);
    moderatorChecks[userId].then((value) => { if (active) setIsModerator(value); });
    return () => { active = false; };
  }, [userId]);

  async function report(reason: string) {
    setStep('');
    const { error } = await supabase
      .from('member_reports')
      .insert({ reported_id: event.creator_id, reason: `Activité « ${event.title} » : ${reason}` });
    setNote(error ? 'Le signalement n’a pas pu être envoyé. Réessaie.' : 'Merci, ton signalement a été envoyé. En cas de danger, appelle le 17.');
  }

  async function remove() {
    const { data, error } = await supabase.from('events').delete().eq('id', event.id).select('id');
    if (error || !data?.length) {
      setNote('Impossible de supprimer cette activité.');
      return;
    }
    onRemoved();
  }

  return (
    <View style={{ marginTop: 6, alignItems: 'center' }}>
      {step === 'report' ? (
        <View style={{ alignSelf: 'stretch' }}>
          <Text style={styles.eventInfo}>Pourquoi signales-tu cette activité ?</Text>
          {REASONS.map((reason) => (
            <TouchableOpacity key={reason} style={styles.secondaryButton} onPress={() => report(reason)}>
              <Text style={styles.secondaryButtonText}>{reason}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity onPress={() => setStep('')}><Text style={styles.muted}>Annuler</Text></TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={{ paddingVertical: 10 }} onPress={() => setStep('report')}>
          <Text style={styles.muted}>🚩 Signaler cette activité</Text>
        </TouchableOpacity>
      )}
      {isModerator ? (
        <TouchableOpacity style={{ paddingVertical: 10 }} onPress={() => (step === 'remove' ? remove() : setStep('remove'))}>
          <Text style={{ color: '#B91C1C', fontWeight: '700' }}>
            {step === 'remove' ? 'Confirmer la suppression' : '🗑️ Supprimer (modérateur)'}
          </Text>
        </TouchableOpacity>
      ) : null}
      {note ? <Text style={styles.message}>{note}</Text> : null}
    </View>
  );
}
