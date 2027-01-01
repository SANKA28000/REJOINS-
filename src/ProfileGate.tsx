import React, { useState } from 'react';
import { SafeAreaView, ScrollView, Text, TextInput, TouchableOpacity } from 'react-native';
import { supabase } from './lib/supabaseClient';
import { KEYBOARD } from './keyboard';
import { ExtraFields, NO_DETAILS, checkDetails, saveDetails } from './ExtraInfo';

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

// Prénom, ville, présentation, date de naissance, code postal, pays et sexe sont demandés à l’inscription.
export default function ProfileGate({ styles, userId, profile, onDone, onSignOut }: Props) {
  const [firstName, setFirstName] = useState(profile.first_name || '');
  const [city, setCity] = useState(profile.city || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [details, setDetails] = useState(NO_DETAILS);
  const [gender, setGender] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const values = { first_name: firstName.trim(), city: city.trim(), bio: bio.trim() };
    if (!isProfileComplete(values)) {
      setError('Remplis le prénom, la ville et la présentation.');
      return;
    }
    const checked = checkDetails(details, gender);
    if ('error' in checked) {
      setError(checked.error);
      return;
    }
    setSaving(true);
    setError('');
    // La partie privée d’abord : tant qu’elle manque, cet écran reste affiché.
    let failed = !(await saveDetails(userId, checked.row));
    if (!failed) {
      const { error: saveError } = await supabase.from('profiles')
        .update({ ...values, birth_year: Number(checked.row.birth_date.slice(0, 4)), gender })
        .eq('id', userId);
      failed = !!saveError;
    }
    setSaving(false);
    if (failed) setError('Impossible d’enregistrer. Vérifie ta connexion et réessaie.');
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
        <ExtraFields styles={styles} city={city} details={details} setDetails={setDetails} gender={gender} setGender={setGender} />
        <Text style={styles.capacityText}>Quelques mots sur toi</Text>
        <TextInput {...KEYBOARD} style={styles.input} value={bio} onChangeText={setBio} multiline placeholder="Ce que tu aimes faire…" placeholderTextColor="#85849A" />
        {error ? <Text style={[styles.message, { color: '#B91C1C', backgroundColor: '#FEE2E2', borderWidth: 2, borderColor: '#DC2626', fontWeight: '900', fontSize: 18, textAlign: 'center' }]}>⚠️ {error}</Text> : null}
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
