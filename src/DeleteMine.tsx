import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import AutoInput from './AutoInput';
import { supabase } from './lib/supabaseClient';

type Props = {
  messageId: string;
  body: string;
  canEdit: boolean;
  onEdited: (body: string) => void;
  onDeleted: () => void;
};

// Actions sur mes propres messages : modifier (texte) ou supprimer (deux appuis).
export default function MessageActions({ messageId, body, canEdit, onEdited, onDeleted }: Props) {
  const [confirm, setConfirm] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const explain = (error: { message: string }) =>
    setNote(error.message.includes('MESSAGE_INTERDIT')
      ? 'Refusé : propos haineux, racistes ou politiques interdits.'
      : error.message.includes('MESSAGE_SIGNALE')
      ? 'Message signalé : il ne peut plus être changé.'
      : 'Impossible pour le moment. Réessaie.');

  async function remove() {
    if (!confirm) {
      setConfirm(true);
      setNote('');
      return;
    }
    setConfirm(false);
    const { error } = await supabase.rpc('delete_my_message', { p_message_id: messageId });
    if (error) return explain(error);
    onDeleted();
  }

  async function save() {
    if (!draft?.trim()) return;
    const { data, error } = await supabase.rpc('edit_my_message', { p_message_id: messageId, p_body: draft });
    if (error) return explain(error);
    setDraft(null);
    setNote('');
    onEdited(data);
  }

  const link = (label: string, onPress: () => void, color: string) => (
    <TouchableOpacity onPress={onPress} style={{ paddingTop: 6, paddingBottom: 2, paddingLeft: 16 }}>
      <Text style={{ color, fontSize: 13, fontWeight: '700' }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View>
      {draft !== null ? (
        <View>
          <AutoInput
            value={draft}
            onChangeText={setDraft}
            multiline
            style={{ minWidth: 220, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#7657E8', borderRadius: 10, padding: 10, marginTop: 6, fontSize: 16, color: '#211A3D' }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            {link('✕ Annuler', () => { setDraft(null); setNote(''); }, '#514C6B')}
            {link('✅ Enregistrer', save, '#5B3DD1')}
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          {canEdit ? link('✏️ Modifier', () => { setConfirm(false); setNote(''); setDraft(body.replace(/ \(modifié\)$/, '')); }, '#5B3DD1') : null}
          {link(confirm ? 'Confirmer la suppression ?' : '🗑️ Supprimer', remove, '#B91C1C')}
        </View>
      )}
      {note ? <Text style={{ color: '#B91C1C', fontSize: 13, marginTop: 4 }}>{note}</Text> : null}
    </View>
  );
}
