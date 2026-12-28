import React, { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

type Props = {
  styles: any;
  area: string | null; // null : ma ville ; '' : toute la France
  homeCity: string;
  onChoose: (area: string | null) => Promise<boolean>;
};

// Choix de l'endroit pour les sorties DATAtourisme.
export default function CityPicker({ styles, area, homeCity, onChoose }: Props) {
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');

  async function choose(value: string | null) {
    (globalThis as any).document?.activeElement?.blur?.(); // ferme le clavier
    setNote('Recherche des sorties…');
    const found = await onChoose(value);
    setNote(found ? '' : 'Aucune sortie à afficher. Essaie une autre ville ou la catégorie « Toutes ».');
  }

  function search() {
    if (!city.trim()) return;
    choose(city.trim());
    setCity('');
  }

  const chip = (label: string, on: boolean, value: string | null) => (
    <TouchableOpacity onPress={() => choose(value)}
      style={{ flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: '#D9772B', backgroundColor: on ? '#D9772B' : '#FFFFFF', alignItems: 'center' }}>
      <Text style={{ color: on ? '#FFFFFF' : '#211A3D', fontWeight: '800', fontSize: 15 }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ marginTop: 10, marginBottom: 6 }}>
      <Text style={styles.fieldLabel}>Où chercher les sorties ?</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
        {chip(`🏠 ${homeCity || 'Ma ville'}`, area === null, null)}
        {chip('🇫🇷 Toute la France', area === '', '')}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          style={[styles.input, { flex: 1, marginBottom: 0 }]}
          value={city}
          onChangeText={setCity}
          onSubmitEditing={search}
          returnKeyType="search"
          placeholder="Une autre ville…"
          placeholderTextColor="#85849A"
        />
        <TouchableOpacity onPress={search} style={{ backgroundColor: '#7657E8', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Voir</Text>
        </TouchableOpacity>
      </View>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
      {area ? <Text style={styles.muted}>Sorties autour de {area} (30 km)</Text> : null}
    </View>
  );
}
