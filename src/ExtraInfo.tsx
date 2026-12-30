import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

// Date de naissance, pays et code postal : table privée, lisible seulement par la personne.
export type Details = { birth: string; country: string; postal: string };
export const NO_DETAILS: Details = { birth: '', country: 'France', postal: '' };

export async function loadDetails(userId: string): Promise<Details> {
  const { data } = await supabase.from('member_details').select('birth_date, country, postal_code').eq('user_id', userId).maybeSingle();
  if (!data) return NO_DETAILS;
  const [y, m, d] = String(data.birth_date).split('-');
  return { birth: `${d}/${m}/${y}`, country: data.country, postal: data.postal_code };
}

export async function saveDetails(userId: string, row: { birth_date: string; country: string; postal_code: string }) {
  const { error } = await supabase.from('member_details').upsert({ user_id: userId, ...row }, { onConflict: 'user_id' });
  return !error;
}

// Ajoute les « / » tout seul pendant la saisie : 02051983 devient 02/05/1983.
const formatBirth = (value: string) => {
  const n = value.replace(/\D/g, '').slice(0, 8);
  return [n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/');
};

export function checkDetails(details: Details, gender: string) {
  const [d, m, y] = details.birth.split('/').map(Number);
  const date = new Date(y, m - 1, d);
  if (details.birth.length !== 10 || y < 1900 || date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d)
    return { error: 'Écris ta date de naissance complète, par exemple 02/05/1983.' };
  if (new Date(y + 18, m - 1, d) > new Date()) return { error: 'Il faut avoir au moins 18 ans.' };
  const country = details.country.trim();
  if (country.length < 2) return { error: 'Indique ton pays.' };
  const postal = details.postal.trim();
  const french = country.toLowerCase() === 'france';
  if (french ? !/^\d{5}$/.test(postal) : postal.length < 3)
    return { error: french ? 'Le code postal doit avoir 5 chiffres.' : 'Indique ton code postal.' };
  if (!gender) return { error: 'Choisis ton sexe : Femme ou Homme.' };
  const two = (value: number) => String(value).padStart(2, '0');
  return { row: { birth_date: `${y}-${two(m)}-${two(d)}`, country, postal_code: postal } };
}

// Âge approximatif à partir de l'année de naissance, et sexe.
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
  details: Details;
  setDetails: (value: Details) => void;
  gender: string;
  setGender: (value: string) => void;
};

// Champs placés dans la carte « Qui es-tu ? » : enregistrés avec le reste du profil.
export function ExtraFields({ styles, details, setDetails, gender, setGender }: Props) {
  return (
    <View>
      <Text style={styles.fieldLabel}>Date de naissance</Text>
      <TextInput style={styles.input} value={details.birth} onChangeText={(v) => setDetails({ ...details, birth: formatBirth(v) })} keyboardType="number-pad" maxLength={10} placeholder="JJ/MM/AAAA" placeholderTextColor="#85849A" />
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
          <Text style={styles.fieldLabel}>Code postal</Text>
          <TextInput style={styles.input} value={details.postal} onChangeText={(v) => setDetails({ ...details, postal: v })} maxLength={12} placeholder="Ex. 28600" placeholderTextColor="#85849A" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.fieldLabel}>Pays</Text>
          <TextInput style={styles.input} value={details.country} onChangeText={(v) => setDetails({ ...details, country: v })} maxLength={60} placeholder="Pays" placeholderTextColor="#85849A" />
        </View>
      </View>
      <Text style={{ color: '#5B5678', fontSize: 13, marginBottom: 10 }}>🔒 Date de naissance et code postal restent privés.</Text>
      <Text style={styles.fieldLabel}>Sexe</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        {[['Femme', 'Femme'], ['Homme', 'Homme']].map(([value, label]) => {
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
