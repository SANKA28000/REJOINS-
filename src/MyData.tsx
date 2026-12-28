import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

const FILE_NAME = 'mes-donnees-rejoins.json';

// En deux temps : sur iPhone, l'enregistrement doit suivre directement un appui.
export default function MyData({ styles }: { styles: any }) {
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function prepare() {
    setBusy(true);
    setNote('');
    const { data, error } = await supabase.rpc('export_my_data');
    setBusy(false);
    if (error || !data) {
      setNote('Impossible de préparer le fichier. Écris à sankarejoins28@gmail.com.');
      return;
    }
    setContent(JSON.stringify(data, null, 2));
  }

  async function save() {
    const web: any = globalThis;
    const file = new web.File([content], FILE_NAME, { type: 'application/json' });
    if (web.navigator?.canShare?.({ files: [file] })) {
      try {
        await web.navigator.share({ files: [file] });
        return;
      } catch (error: any) {
        if (error?.name === 'AbortError') return;
      }
    }
    const url = web.URL.createObjectURL(file);
    const link = web.document.createElement('a');
    link.href = url;
    link.download = FILE_NAME;
    web.document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => web.URL.revokeObjectURL(url), 1000);
  }

  return (
    <View>
      <TouchableOpacity style={styles.secondaryButton} disabled={busy} onPress={content ? save : prepare}>
        <Text style={styles.secondaryButtonText}>
          {busy ? 'Préparation…' : content ? '💾 Enregistrer mon fichier' : '📥 Télécharger mes données'}
        </Text>
      </TouchableOpacity>
      {content ? <Text style={styles.muted}>Ton fichier est prêt. Appuie sur « Enregistrer mon fichier », puis choisis « Enregistrer dans Fichiers ». Il contient des informations personnelles : garde-le pour toi.</Text> : null}
      {note ? <Text style={styles.message}>{note}</Text> : null}
    </View>
  );
}
