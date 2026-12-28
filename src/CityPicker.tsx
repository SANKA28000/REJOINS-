import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

type Town = { name: string; postcode: string; context: string };

type Props = {
  styles: any;
  area: string | null; // null : ma ville ; '' : toute la France
  homeCity: string;
  onChoose: (area: string | null, query: string | null) => Promise<boolean>;
};

// Choix de l'endroit pour les sorties DATAtourisme.
export default function CityPicker({ styles, area, homeCity, onChoose }: Props) {
  const [city, setCity] = useState('');
  const [note, setNote] = useState('');

  const [towns, setTowns] = useState<Town[]>([]);
  const [picked, setPicked] = useState('');

  // Propose des villes pendant la saisie (base officielle des adresses).
  useEffect(() => {
    const query = city.trim();
    if (query.length < 2 || query === picked) {
      setTowns([]);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(query)}&type=municipality&autocomplete=1&limit=5`
        );
        const data = await response.json();
        if (active) {
          const found: Town[] = (data.features || []).map((feature: any) => ({
            name: feature.properties.city || feature.properties.name,
            postcode: feature.properties.postcode || '',
            context: feature.properties.context || '',
          }));
          // Pas d'arrondissements quand la ville entière est déjà proposée.
          const names = found.map((town) => town.name);
          setTowns(found.filter((town) => {
            const whole = town.name.replace(/ \d+(er|e) Arrondissement$/, '');
            return whole === town.name || !names.includes(whole);
          }));
        }
      } catch {
        if (active) setTowns([]);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [city, picked]);

  function pick(town: Town) {
    setCity(town.name);
    setPicked(town.name);
    setTowns([]);
    choose(town.name, `${town.name} ${town.postcode}`.trim());
  }

  async function choose(value: string | null, query = value) {
    (globalThis as any).document?.activeElement?.blur?.(); // ferme le clavier
    setNote('Recherche des sorties…');
    const found = await onChoose(value, query);
    setNote(found ? '' : 'Aucune sortie à afficher. Essaie une autre ville ou la catégorie « Toutes ».');
  }

  function search() {
    if (!city.trim()) return;
    if (towns[0]) return pick(towns[0]);
    setPicked(city.trim());
    setTowns([]);
    choose(city.trim());
  }

  const chip = (label: string, on: boolean, value: string | null) => (
    <TouchableOpacity onPress={() => { setCity(''); setPicked(''); choose(value); }}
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
      {towns.map((town) => (
        <TouchableOpacity key={`${town.name}-${town.postcode}`} onPress={() => pick(town)}
          style={{ paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: '#A697E6', borderRadius: 12, backgroundColor: '#FFFFFF', marginTop: 6 }}>
          <Text style={{ color: '#211A3D', fontWeight: '800', fontSize: 16 }}>📍 {town.name} {town.postcode}</Text>
          <Text style={{ color: '#514C6B', fontSize: 13 }}>{town.context}</Text>
        </TouchableOpacity>
      ))}
      {note ? <Text style={styles.muted}>{note}</Text> : null}
      {area ? <Text style={styles.muted}>Sorties autour de {area} (30 km)</Text> : null}
    </View>
  );
}
