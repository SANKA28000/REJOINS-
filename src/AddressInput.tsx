import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { KEYBOARD } from './keyboard';

type Suggestion = { name: string; city: string; context: string };

type Props = {
  value: string;
  onChangeText: (value: string) => void;
  onSelect: (name: string, city: string) => void;
  placeholder: string;
  // Ville autour de laquelle chercher en priorité.
  nearCity: string;
  styles: any;
};

const SEARCH_URL = 'https://data.geopf.fr/geocodage/search';
const first = (value: any): string => String([].concat(value || [])[0] || '');

// Champ d'adresse avec propositions, grâce au service public de l'IGN.
export default function AddressInput({
  value, onChangeText, onSelect, placeholder, nearCity, styles,
}: Props) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  // Texte à rechercher : vide après le choix d'une proposition.
  const [query, setQuery] = useState('');
  const center = useRef<{ city: string; params: string }>({ city: '', params: '' });

  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) {
      setSuggestions([]);
      return;
    }

    let cancelled = false;
    // On attend une courte pause dans la saisie avant de chercher.
    const timer = setTimeout(async () => {
      try {
        const city = nearCity.trim();
        if (center.current.city !== city) {
          let params = '';
          if (city.length >= 3) {
            const response = await fetch(
              `${SEARCH_URL}?q=${encodeURIComponent(city)}&index=address&type=municipality&limit=1`
            );
            const point = (await response.json())?.features?.[0]?.geometry?.coordinates;
            if (point) params = `&lon=${point[0]}&lat=${point[1]}`;
          }
          center.current = { city, params };
        }

        const response = await fetch(
          `${SEARCH_URL}?q=${encodeURIComponent(text)}&index=address,poi&autocomplete=1&limit=5${center.current.params}`
        );
        const features = (await response.json())?.features || [];
        const results: Suggestion[] = features
          .map((feature: any) => {
            const properties = feature.properties || {};
            return {
              name: first(properties.name) || first(properties.toponym) || first(properties.label),
              city: first(properties.city),
              context: [first(properties.postcode), first(properties.city)]
                .filter(Boolean)
                .join(' '),
            };
          })
          .filter((item: Suggestion) => item.name);
        if (!cancelled) setSuggestions(results);
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, nearCity]);

  return (
    <View>
      <TextInput {...KEYBOARD}
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor="#85849A"
        value={value}
        onChangeText={(text) => {
          onChangeText(text);
          setQuery(text);
        }}
      />
      {suggestions.map((item, index) => (
        <TouchableOpacity
          key={`${item.name}-${item.context}-${index}`}
          style={styles.secondaryButton}
          onPress={() => {
            onSelect(item.name, item.city);
            setQuery('');
            setSuggestions([]);
          }}
        >
          <Text style={styles.secondaryButtonText}>
            📍 {item.name}
            {item.context ? `, ${item.context}` : ''}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
