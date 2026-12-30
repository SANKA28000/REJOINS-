import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

type Row = { event_id: string; title: string; member_id: string; first_name: string | null };
type Alert = { member_id: string; first_name: string | null; absences: number };

// Après une activité, l'organisateur indique qui n'est pas venu.
// Le modérateur voit aussi les membres souvent absents.
export default function Attendance({ styles }: { styles: any }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [absent, setAbsent] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  async function load() {
    const [todo, warnings] = await Promise.all([supabase.rpc('attendance_todo'), supabase.rpc('absence_alerts')]);
    setRows((todo.data || []) as Row[]);
    setAlerts((warnings.data || []) as Alert[]);
  }

  useEffect(() => {
    load();
  }, []);

  // Une activité à la fois.
  const current = rows[0];
  const people = current ? rows.filter((row) => row.event_id === current.event_id) : [];

  async function save() {
    setBusy(true);
    setNote('');
    const { error } = await supabase.rpc('mark_attendance', {
      p_event_id: current.event_id,
      p_absent: people.filter((p) => absent.includes(p.member_id)).map((p) => p.member_id),
    });
    if (error) setNote('Impossible d’enregistrer. Réessaie.');
    else {
      setAbsent([]);
      await load();
    }
    setBusy(false);
  }

  if (!current && !alerts.length) return null;

  return (
    <View>
      {current ? (
        <View style={[styles.eventCard, { padding: 14, marginBottom: 10 }]}>
          <Text style={{ color: '#211A3D', fontSize: 18, fontWeight: '900' }}>✅ Qui était là ?</Text>
          <Text style={{ color: '#514C6B', fontSize: 15, marginTop: 2 }}>
            {current.title} · touche le nom d’une personne absente.
          </Text>
          {people.map((person) => {
            const away = absent.includes(person.member_id);
            return (
              <TouchableOpacity
                key={person.member_id}
                accessibilityRole="button"
                onPress={() => setAbsent(away ? absent.filter((id) => id !== person.member_id) : [...absent, person.member_id])}
                style={{ flexDirection: 'row', justifyContent: 'space-between', borderWidth: 2, borderColor: away ? '#DC2626' : '#16A34A', borderRadius: 12, padding: 10, marginTop: 8 }}
              >
                <Text style={{ color: '#211A3D', fontSize: 16, fontWeight: '800' }}>{person.first_name || 'Membre'}</Text>
                <Text style={{ color: away ? '#B91C1C' : '#166534', fontSize: 16, fontWeight: '800' }}>{away ? '✕ Absent' : '✓ Présent'}</Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={[styles.primaryButton, { paddingVertical: 12, marginTop: 10 }]} onPress={save} disabled={busy}>
            <Text style={styles.primaryButtonText}>{busy ? 'Patiente…' : 'Valider'}</Text>
          </TouchableOpacity>
          {note ? <Text style={styles.message}>{note}</Text> : null}
        </View>
      ) : null}
      {alerts.length ? (
        <View style={[styles.eventCard, { padding: 14, marginBottom: 10 }]}>
          <Text style={{ color: '#B91C1C', fontSize: 16, fontWeight: '900' }}>⚠️ Souvent absents (modérateur)</Text>
          {alerts.map((alert) => (
            <Text key={alert.member_id} style={{ color: '#211A3D', fontSize: 15, marginTop: 4 }}>
              {alert.first_name || 'Membre'} : {alert.absences} absences
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}
