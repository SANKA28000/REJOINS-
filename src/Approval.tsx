import React, { useEffect, useState } from 'react';
import { Image, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

// Écran d'un nouveau membre qui n'est pas encore validé.
export function PendingScreen({ styles, refused, onCheck, onSignOut }: {
  styles: any; refused: boolean; onCheck: () => void; onSignOut: () => void;
}) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentInner}>
        <Text style={styles.heading}>{refused ? 'Inscription non acceptée' : '⏳ Inscription en attente'}</Text>
        <Text style={styles.subtitle}>
          {refused
            ? 'Ton inscription n’a pas été acceptée. Pour en parler, écris à sankarejoins28@gmail.com.'
            : 'Un modérateur vérifie ta photo et ton profil. Reviens un peu plus tard.'}
        </Text>
        <TouchableOpacity style={styles.primaryButton} onPress={onCheck}>
          <Text style={styles.primaryButtonText}>🔄 Vérifier à nouveau</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onSignOut}>
          <Text style={[styles.muted, { textAlign: 'center' }]}>Me déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

type Pending = { member_id: string; first_name: string | null; last_name: string | null; city: string | null; bio: string | null; avatar_url: string | null };

// Liste des inscriptions à valider : vide (donc invisible) pour les autres membres.
export function ModerationQueue({ styles }: { styles: any }) {
  const [list, setList] = useState<Pending[]>([]);
  const [error, setError] = useState('');

  async function load() {
    const { data } = await supabase.rpc('list_pending_members');
    setList((data || []) as Pending[]);
  }

  useEffect(() => { load(); }, []);

  async function review(member: Pending, accept: boolean) {
    if (!accept && typeof window !== 'undefined' && !window.confirm(`Refuser ${member.first_name || 'cette personne'} ?`)) return;
    setError('');
    const { error: problem } = await supabase.rpc('review_member', { p_member: member.member_id, p_accept: accept });
    if (problem) setError('Impossible d’enregistrer. Réessaie.');
    await load();
  }

  if (!list.length) return null;

  return (
    <View style={[styles.eventCard, { padding: 16, marginBottom: 16 }]}>
      <Text style={styles.heading}>🛂 Inscriptions à valider ({list.length})</Text>
      {error ? <Text style={styles.message}>{error}</Text> : null}
      {list.map((member) => (
        <View key={member.member_id} style={{ alignItems: 'center', marginBottom: 20 }}>
          {member.avatar_url ? (
            <Image source={{ uri: member.avatar_url }} style={{ width: 140, height: 140, borderRadius: 70 }} />
          ) : null}
          <Text style={[styles.heading, { marginTop: 10, marginBottom: 0 }]}>
            {[member.first_name, member.last_name].filter(Boolean).join(' ')}
          </Text>
          {member.city ? <Text style={styles.eventInfo}>📍 {member.city}</Text> : null}
          {member.bio ? <Text style={[styles.eventInfo, { textAlign: 'center' }]}>{member.bio}</Text> : null}
          <TouchableOpacity style={[styles.primaryButton, { alignSelf: 'stretch' }]} onPress={() => review(member, true)}>
            <Text style={styles.primaryButtonText}>✅ Accepter</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.secondaryButton, { alignSelf: 'stretch' }]} onPress={() => review(member, false)}>
            <Text style={styles.secondaryButtonText}>✖️ Refuser</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}
