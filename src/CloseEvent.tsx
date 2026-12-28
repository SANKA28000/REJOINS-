import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

type Props = { styles: any; event: { id: string; closed?: boolean }; onChanged: () => void };

// L'organisateur ferme (ou rouvre) les inscriptions, même si l'activité n'est pas complète.
export default function CloseEvent({ styles, event, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function toggle() {
    setBusy(true);
    setNote('');
    const { data, error } = await supabase
      .from('events')
      .update({ closed: !event.closed })
      .eq('id', event.id)
      .select('id');
    setBusy(false);
    if (error || !data?.length) {
      setNote('Impossible pour le moment. Réessaie.');
      return;
    }
    onChanged();
  }

  return (
    <View>
      <TouchableOpacity style={[styles.secondaryButton, { paddingVertical: 10, paddingHorizontal: 6, marginTop: 6, marginBottom: 0 }]} onPress={toggle} disabled={busy}>
        <Text style={styles.secondaryButtonText}>
          {event.closed ? '🔓 Rouvrir' : '🔒 Clôturer'}
        </Text>
      </TouchableOpacity>
      {note ? <Text style={styles.message}>{note}</Text> : null}
    </View>
  );
}
