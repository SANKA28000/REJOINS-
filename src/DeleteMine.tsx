import React, { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import { supabase } from './lib/supabaseClient';

// Deux appuis pour éviter une suppression par erreur.
export default function DeleteMine({ messageId, onDeleted }: { messageId: string; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [note, setNote] = useState('');

  async function press() {
    if (!confirm) {
      setConfirm(true);
      setNote('');
      return;
    }
    setConfirm(false);
    const { error } = await supabase.rpc('delete_my_message', { p_message_id: messageId });
    if (error) {
      setNote(error.message.includes('MESSAGE_SIGNALE')
        ? 'Message signalé : il ne peut pas être supprimé.'
        : 'Suppression impossible. Réessaie.');
      return;
    }
    onDeleted();
  }

  return (
    <TouchableOpacity onPress={press} accessibilityLabel="Supprimer mon message" style={{ alignSelf: 'flex-end', paddingTop: 6, paddingBottom: 2, paddingLeft: 16 }}>
      <Text style={{ color: '#B91C1C', fontSize: 13, fontWeight: confirm ? '800' : '600' }}>
        {note || (confirm ? 'Confirmer la suppression ?' : '🗑️ Supprimer')}
      </Text>
    </TouchableOpacity>
  );
}
