import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

type Town = { name: string; postcode: string; context: string };

type Props = {
  styles: any;
  area: string | null; // null : ma ville ; '' : toute la France
  homeCity: string;
  // Texte de l'unique barre de recherche, placée juste au-dessus.
  query: string;
  clearQuery: () => void;
  onChoose: (area: string | null, query: string | null) => Promise<boolean>;
};

// Choix de l'endroit pour les sorties DATAtourisme.
export default function CityPicker({ styles, area, homeCity, query: typed, clearQuery, onChoose }: Props) {
  const [note, setNote] = useState('');

  const [towns, setTowns] = useState<Town[]>([]);
  // Propose des villes pendant la saisie (base officielle des adresses).
  useEffect(() => {
    const query = typed.trim();
    if (query.length < 3) {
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
          // Seulement les villes dont le nom commence par le texte tapé.
          const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[-\s]+/g, ' ');
          setTowns(found.filter((town) => {
            const whole = town.name.replace(/ \d+(er|e) Arrondissement$/, '');
            return plain(town.name).startsWith(plain(query)) && (whole === town.name || !names.includes(whole));
          }).slice(0, 3));
        }
      } catch {
        if (active) setTowns([]);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [typed]);

  function pick(town: Town) {
    setTowns([]);
    clearQuery();
    choose(town.name, `${town.name} ${town.postcode}`.trim());
  }

  async function choose(value: string | null, query = value) {
    (globalThis as any).document?.activeElement?.blur?.(); // ferme le clavier
    setNote('Recherche des sorties…');
    const found = await onChoose(value, query);
    setNote(found ? '' : 'Aucune sortie à afficher. Essaie une autre ville ou la catégorie « Toutes ».');
  }

  const chip = (label: string, on: boolean, value: string | null) => (
    <TouchableOpacity onPress={() => choose(value)}
      style={{ flexGrow: 1, paddingHorizontal: 10, paddingVertical: 9, borderRadius: 12, borderWidth: 2, borderColor: '#D9772B', backgroundColor: on ? '#D9772B' : '#FFFFFF', alignItems: 'center' }}>
      <Text style={{ color: on ? '#FFFFFF' : '#211A3D', fontWeight: '800', fontSize: 15 }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ marginBottom: 4 }}>
      {towns.map((town) => (
        <TouchableOpacity key={`${town.name}-${town.postcode}`} onPress={() => pick(town)}
          style={{ paddingVertical: 10, paddingHorizontal: 14, borderWidth: 2, borderColor: '#D9772B', borderRadius: 12, backgroundColor: '#FFFFFF', marginBottom: 6 }}>
          <Text style={{ color: '#211A3D', fontWeight: '800', fontSize: 16 }}>🗺️ Voir les sorties à {town.name} {town.postcode}</Text>
          <Text style={{ color: '#514C6B', fontSize: 13 }}>{town.context}</Text>
        </TouchableOpacity>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {chip(`🏠 ${homeCity || 'Ma ville'}`, area === null, null)}
        {area ? chip(`📍 ${area}`, true, area) : null}
        {chip('🇫🇷 Toute la France', area === '', '')}
      </View>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
    </View>
  );
}
