import React, { createElement, useState } from 'react';
import { Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';
import AddressInput from './AddressInput';

type Location = { latitude: number; longitude: number; city: string } | null;

type Props = {
  event: {
    id: string;
    title: string;
    description: string | null;
    starts_at: string;
  ends_at?: string | null;
    place_name: string | null;
    max_participants: number | null;
  };
  // Nombre de participants déjà inscrits (organisateur compris).
  count: number;
  styles: any;
  geocode: (query: string, params?: string) => Promise<Location>;
  // Appelé après l'enregistrement. "news" décrit un changement de date ou de lieu.
  onSaved: (news: string) => void;
};

const two = (value: number) => String(value).padStart(2, '0');

// Sur le web, on utilise le calendrier et l'horloge du téléphone.
function PickerInput({ type, value, onChange }: { type: 'date' | 'time'; value: string; onChange: (v: string) => void }) {
  if (Platform.OS !== 'web') {
    return (
      <TextInput
        style={{ color: '#211A3D', backgroundColor: '#FFFFFF', borderRadius: 13, padding: 15, marginBottom: 13 }}
        value={value}
        onChangeText={onChange}
      />
    );
  }
  return createElement('input', {
    type,
    value,
    onChange: (e: any) => onChange(e.target.value),
    style: {
      backgroundColor: '#FFFFFF', color: '#211A3D', border: '1px solid #BEB6E0',
      borderRadius: 13, padding: 14, fontSize: 17, marginBottom: 13,
      width: '100%', maxWidth: '100%', minWidth: 0, display: 'block', boxSizing: 'border-box',
      // Sans cela, l'iPhone fait dépasser les cases de date et d'heure.
      WebkitAppearance: 'none', appearance: 'none', textAlign: 'center', colorScheme: 'light', minHeight: 50,
    },
  });
}

export default function EditEvent({ event, count, styles, geocode, onSaved }: Props) {
  const start = new Date(event.starts_at);
  const oldDate = `${start.getFullYear()}-${two(start.getMonth() + 1)}-${two(start.getDate())}`;
  const oldTime = `${two(start.getHours())}:${two(start.getMinutes())}`;
  const parts = (event.place_name || '').split(', ');
  const oldTown = parts[parts.length - 1];
  const oldPlace = parts.length > 1 ? parts.slice(0, -1).join(', ') : oldTown;

  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description || '');
  const [date, setDate] = useState(oldDate);
  const [time, setTime] = useState(oldTime);
  const oldEnd = event.ends_at
    ? new Date(event.ends_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    : '';
  const [endTime, setEndTime] = useState(oldEnd);
  const [place, setPlace] = useState(oldPlace);
  const [town, setTown] = useState(oldTown);
  const [max, setMax] = useState(String(event.max_participants || 16));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    const startDate = new Date(`${date}T${time}`);
    const maximum = Number(max);
    if (!title.trim() || !place.trim() || !town.trim()) {
      setError('Indique un titre, un lieu et une ville.');
      return;
    }
    const dateChanged = date !== oldDate || time !== oldTime;
    if (Number.isNaN(startDate.getTime()) || (dateChanged && startDate <= new Date())) {
      setError('Choisis une date et une heure dans le futur.');
      return;
    }
    if (!Number.isInteger(maximum) || maximum < Math.max(2, count)) {
      setError(`Le nombre de places doit être au moins ${Math.max(2, count)}.`);
      return;
    }

    setSaving(true);
    setError('');

    const changes: Record<string, any> = {
      title: title.trim(),
      description: description.trim(),
      max_participants: maximum,
    };
    if (dateChanged) changes.starts_at = startDate.toISOString();

    const placeChanged = place.trim() !== oldPlace || town.trim() !== oldTown;
    if (placeChanged) {
      const normalize = (a: string) => a.trim().toLowerCase().replace(/[-\s]+/g, ' ');
      const sameTown = (a: string) => normalize(a) === normalize(town);
      let location = await geocode(`${place.trim()} ${town.trim()}`);
      if (!location || !sameTown(location.city)) {
        location = await geocode(town.trim(), 'index=address&type=municipality');
      }
      changes.place_name = (sameTown(place) ? [town.trim()] : [place.trim(), town.trim()]).join(', ');
      changes.latitude = location?.latitude ?? null;
      changes.longitude = location?.longitude ?? null;
    }

    const { data, error: saveError } = await supabase
      .from('events')
      .update(changes)
      .eq('id', event.id)
      .select('id');

    // Heure de fin enregistrée à part ; une fin « avant » le début veut dire le lendemain.
    if (!saveError && data?.length && endTime) {
      const end = new Date(`${date}T${endTime}`);
      if (end <= startDate) end.setDate(end.getDate() + 1);
      await supabase.from('events').update({ ends_at: end.toISOString() }).eq('id', event.id);
    }

    if (saveError || !data?.length) {
      setError(saveError?.message.includes('ACTIVITE_INTERDITE')
        ? 'Activité refusée : elle contient un sujet interdit sur REJOINS (mineurs, sexe, drogue, armes, argent…).'
        : 'Impossible d’enregistrer. Réessaie.');
      setSaving(false);
      return;
    }

    let news = '';
    if (dateChanged || placeChanged) {
      const when = startDate.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      news = `📢 Activité modifiée « ${title.trim()} » : ${when} à ${time}, ${changes.place_name || event.place_name}.`;
    }
    onSaved(news);
  }

  return (
    <View style={{ marginTop: 12 }}>
      <Text style={styles.fieldLabel}>Titre</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />
      <Text style={styles.fieldLabel}>Description</Text>
      <TextInput style={[styles.input, styles.multiline]} value={description} onChangeText={setDescription} multiline />
      <Text style={styles.fieldLabel}>🗓️ Date</Text>
      <PickerInput type="date" value={date} onChange={setDate} />
      <Text style={styles.fieldLabel}>🕒 Heure</Text>
      <PickerInput type="time" value={time} onChange={setTime} />
      <Text style={styles.fieldLabel}>🏁 Heure de fin</Text>
      <PickerInput type="time" value={endTime} onChange={setEndTime} />
      <Text style={styles.fieldLabel}>📍 Lieu de rendez-vous</Text>
      <AddressInput
        value={place}
        onChangeText={setPlace}
        onSelect={(name, city) => {
          setPlace(name);
          if (city) setTown(city);
        }}
        placeholder="Lieu de rendez-vous"
        nearCity={town}
        styles={styles}
      />
      <Text style={styles.fieldLabel}>Ville</Text>
      <TextInput style={styles.input} value={town} onChangeText={setTown} />
      <Text style={styles.fieldLabel}>👥 Nombre maximum de participants</Text>
      <TextInput style={styles.input} value={max} onChangeText={setMax} keyboardType="number-pad" />
      {error ? <Text style={styles.message}>{error}</Text> : null}
      <TouchableOpacity style={styles.primaryButton} onPress={save} disabled={saving}>
        <Text style={styles.primaryButtonText}>{saving ? 'Patiente…' : 'Enregistrer les changements'}</Text>
      </TouchableOpacity>
    </View>
  );
}
