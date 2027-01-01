import React, { createElement, useEffect, useRef, useState } from 'react';
import { Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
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

// Sur le web, la date de naissance se choisit dans le calendrier du téléphone.
function BirthPicker({ styles, value, onChange }: { styles: any; value: string; onChange: (v: string) => void }) {
  if (Platform.OS !== 'web') {
    return <TextInput style={styles.input} value={value} onChangeText={(v) => onChange(formatBirth(v))} keyboardType="number-pad" maxLength={10} placeholder="JJ/MM/AAAA" placeholderTextColor="#85849A" />;
  }
  const [d, m, y] = value.split('/');
  const today = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return createElement('input', {
    type: 'date',
    'aria-label': 'Date de naissance',
    value: y ? `${y}-${m}-${d}` : '',
    min: '1900-01-01',
    max: `${today.getFullYear() - 18}-${two(today.getMonth() + 1)}-${two(today.getDate())}`,
    onChange: (e: any) => {
      const [year, month, day] = String(e.target.value).split('-');
      onChange(day ? `${day}/${month}/${year}` : '');
    },
    style: {
      backgroundColor: '#FFFFFF', color: '#211A3D', border: '2px solid #6D57C9',
      borderRadius: 13, padding: 8, fontSize: 17, marginBottom: 4,
      width: '100%', maxWidth: '100%', minWidth: 0, display: 'block', boxSizing: 'border-box',
      // Sans cela, l'iPhone fait dépasser la case de date.
      WebkitAppearance: 'none', appearance: 'none', textAlign: 'center', colorScheme: 'light', minHeight: 46,
    },
  });
}

const sameName = (value: string) =>
  value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Code postal d'une ville française (service public geo.api.gouv.fr). Rien si la ville en a plusieurs.
export async function findPostalCode(city: string) {
  try {
    const response = await fetch(`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(city)}&fields=nom,codesPostaux&boost=population&limit=5`);
    const towns: { nom: string; codesPostaux: string[] }[] = await response.json();
    const town = towns.find((item) => sameName(item.nom) === sameName(city));
    return town?.codesPostaux?.length === 1 ? town.codesPostaux[0] : '';
  } catch {
    return '';
  }
}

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
  city: string;
  details: Details;
  setDetails: React.Dispatch<React.SetStateAction<Details>>;
  gender: string;
  setGender: (value: string) => void;
};

// Champs placés dans la carte « Qui es-tu ? » : enregistrés avec le reste du profil.
export function ExtraFields({ styles, city, details, setDetails, gender, setGender }: Props) {
  const filled = useRef(''); // code postal rempli automatiquement
  const typedFor = useRef<string | null>(null); // ville pour laquelle la personne a écrit elle-même
  const empty = !details.postal;
  useEffect(() => {
    const town = city.trim();
    if (town.length < 2 || details.country.trim().toLowerCase() !== 'france' || typedFor.current === town) return;
    let active = true;
    const timer = setTimeout(async () => {
      const code = await findPostalCode(town);
      if (!active) return;
      // On ne remplace jamais un code écrit ou déjà enregistré : seulement une case vide ou remplie ici.
      setDetails((current) => {
        if (current.postal && current.postal !== filled.current) return current;
        filled.current = code;
        return { ...current, postal: code };
      });
    }, 700);
    return () => { active = false; clearTimeout(timer); };
  }, [city, details.country, empty]);
  return (
    <View>
      <Text style={styles.fieldLabel}>Date de naissance</Text>
      <BirthPicker styles={styles} value={details.birth} onChange={(birth) => setDetails((current) => ({ ...current, birth }))} />
      <Text style={{ color: '#5B5678', fontSize: 13, marginBottom: 10 }}>📅 Touche la case pour ouvrir le calendrier.</Text>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
          <Text style={styles.fieldLabel}>Code postal</Text>
          <TextInput style={styles.input} value={details.postal} onChangeText={(v) => { typedFor.current = city.trim(); filled.current = ''; setDetails({ ...details, postal: v }); }} maxLength={12} placeholder="Ex. 28600" placeholderTextColor="#85849A" />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.fieldLabel}>Pays</Text>
          <TextInput style={[styles.input, details.country.trim().length < 2 && { borderWidth: 3, borderColor: '#DC2626', backgroundColor: '#FEE2E2' }]} value={details.country} onChangeText={(v) => setDetails({ ...details, country: v })} maxLength={60} placeholder="Pays" placeholderTextColor="#85849A" />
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
