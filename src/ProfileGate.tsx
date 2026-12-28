import React, { useState } from 'react';
import { SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity } from 'react-native';
import { supabase } from './lib/supabaseClient';
import { KEYBOARD } from './keyboard';

export type GateProfile = { first_name: string | null; city: string | null; bio: string | null };

export const isProfileComplete = (p: GateProfile | null) =>
  !!p?.first_name?.trim() && !!p?.city?.trim() && !!p?.bio?.trim();

type Props = {
  styles: any;
  userId: string;
  profile: GateProfile;
  onDone: () => void;
  onSignOut: () => void;
};

// Prénom, ville et présentation sont obligatoires pour utiliser REJOINS.
export default function ProfileGate({ styles, userId, profile, onDone, onSignOut }: Props) {
  const [firstName, setFirstName] = useState(profile.first_name || '');
  const [city, setCity] = useState(profile.city || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const values = { first_name: firstName.trim(), city: city.trim(), bio: bio.trim() };
    if (!isProfileComplete(values)) {
      setError('Remplis les trois cases pour continuer.');
      return;
    }
    setSaving(true);
    setError('');
    const { error: saveError } = await supabase.from('profiles').update(values).eq('id', userId);
    setSaving(false);
    if (saveError) setError('Impossible d’enregistrer. Vérifie ta connexion et réessaie.');
    else onDone();
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentInner} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Présente-toi</Text>
        <Text style={styles.subtitle}>Les autres membres doivent savoir avec qui ils sortent.</Text>
        <Text style={styles.capacityText}>Prénom</Text>
        <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />
        <Text style={styles.capacityText}>Ville</Text>
        <TextInput {...KEYBOARD} style={styles.input} value={city} onChangeText={setCity} />
        <Text style={styles.capacityText}>Quelques mots sur toi</Text>
        <TextInput {...KEYBOARD} style={styles.input} value={bio} onChangeText={setBio} multiline placeholder="Ce que tu aimes faire…" placeholderTextColor="#85849A" />
        {error ? <Text style={styles.message}>{error}</Text> : null}
        <TouchableOpacity style={styles.primaryButton} onPress={save} disabled={saving}>
          <Text style={styles.primaryButtonText}>{saving ? 'Patiente…' : 'Continuer'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onSignOut}>
          <Text style={[styles.muted, { textAlign: 'center' }]}>Me déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
