import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

// Âge approximatif à partir de l'année de naissance, et sexe. Les deux sont facultatifs.
export const describeExtra = (birthYear?: number | null, gender?: string | null) =>
  [birthYear ? `environ ${new Date().getFullYear() - birthYear} ans` : '', gender || '']
    .filter(Boolean)
    .join(' · ');

export function ExtraLine({ styles, memberId }: { styles: any; memberId: string }) {
  const [text, setText] = useState('');
  useEffect(() => {
    let active = true;
    setText('');
    supabase.from('profiles').select('birth_year, gender').eq('id', memberId).maybeSingle()
      .then(({ data }) => { if (active && data) setText(describeExtra(data.birth_year, data.gender)); });
    return () => { active = false; };
  }, [memberId]);
  return text ? <Text style={styles.eventInfo}>{text}</Text> : null;
}

export function ExtraFields({ styles, userId }: { styles: any; userId: string }) {
  const [year, setYear] = useState('');
  const [gender, setGender] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    supabase.from('profiles').select('birth_year, gender').eq('id', userId).maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setYear(data.birth_year ? String(data.birth_year) : '');
        setGender(data.gender);
      });
  }, [userId]);

  async function save() {
    const value = year.trim() ? Number(year) : null;
    const now = new Date().getFullYear();
    if (value !== null && (!Number.isInteger(value) || value < 1900 || now - value < 18)) {
      setNote('Vérifie l’année : il faut avoir au moins 18 ans.');
      return;
    }
    const { error } = await supabase.from('profiles').update({ birth_year: value, gender }).eq('id', userId);
    setNote(error ? 'Impossible d’enregistrer pour le moment.' : 'Enregistré ✅');
  }

  return (
    <View style={[styles.eventCard, { padding: 16 }]}>
      <Text style={styles.heading}>🎂 Âge et sexe</Text>
      <Text style={styles.fieldLabel}>Année de naissance (facultatif)</Text>
      <TextInput style={styles.input} value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} placeholder="Ex. 1987" placeholderTextColor="#85849A" />
      <Text style={styles.fieldLabel}>Sexe (facultatif)</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        {[['Femme', 'Femme'], ['Homme', 'Homme'], ['', 'Ne pas dire']].map(([value, label]) => {
          const on = (gender || '') === value;
          return (
            <TouchableOpacity key={label} onPress={() => setGender(value || null)}
              style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: '#7657E8', backgroundColor: on ? '#7657E8' : '#FFFFFF', alignItems: 'center' }}>
              <Text style={{ color: on ? '#FFFFFF' : '#211A3D', fontWeight: '700', fontSize: 15 }}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {note ? <Text style={styles.message}>{note}</Text> : null}
      <TouchableOpacity style={styles.primaryButton} onPress={save}>
        <Text style={styles.primaryButtonText}>Enregistrer l’âge et le sexe</Text>
      </TouchableOpacity>
    </View>
  );
}
