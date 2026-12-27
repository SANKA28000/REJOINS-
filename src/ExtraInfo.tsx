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

type Props = {
  styles: any;
  year: string;
  setYear: (value: string) => void;
  gender: string;
  setGender: (value: string) => void;
};

// Champs placés dans la carte « Qui es-tu ? » : enregistrés avec le reste du profil.
export function ExtraFields({ styles, year, setYear, gender, setGender }: Props) {
  return (
    <View>
      <Text style={styles.fieldLabel}>Année de naissance (facultatif)</Text>
      <TextInput style={styles.input} value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} placeholder="Ex. 1987" placeholderTextColor="#85849A" />
      <Text style={styles.fieldLabel}>Sexe (facultatif)</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        {[['Femme', 'Femme'], ['Homme', 'Homme'], ['', 'Ne pas dire']].map(([value, label]) => {
          const on = gender === value;
          return (
            <TouchableOpacity key={label} onPress={() => setGender(value)}
              style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: '#7657E8', backgroundColor: on ? '#7657E8' : '#FFFFFF', alignItems: 'center' }}>
              <Text style={{ color: on ? '#FFFFFF' : '#211A3D', fontWeight: '700', fontSize: 15 }}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
