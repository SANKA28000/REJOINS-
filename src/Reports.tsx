import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

type Report = {
  id: string;
  date: string;
  reporter: string;
  reported: string;
  reason: string;
};

// Espace « Signalements », affiché uniquement aux modérateurs.
// La protection réelle est faite par les règles Supabase.
export default function Reports({ styles }: { styles: any }) {
  const [isModerator, setIsModerator] = useState(false);
  const [open, setOpen] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.rpc('is_moderator').then(({ data }) => setIsModerator(data === true));
  }, []);

  async function load() {
    setLoading(true);
    setMessage('');
    const { data, error } = await supabase
      .from('member_reports')
      .select('id, created_at, reporter_id, reported_id, reason')
      .is('handled_at', null)
      .order('created_at', { ascending: false });

    if (error) {
      setMessage('Impossible de charger les signalements.');
      setLoading(false);
      return;
    }

    const ids = (data || [])
      .flatMap((row: any) => [row.reporter_id, row.reported_id])
      .filter(Boolean);
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, first_name, last_name')
      .in('id', ids);
    const nameOf = (id: string | null) => {
      const profile: any = (profiles || []).find((item: any) => item.id === id);
      if (!profile) return 'Compte supprimé';
      return [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Membre sans nom';
    };

    setReports(
      (data || []).map((row: any) => ({
        id: row.id,
        date: new Date(row.created_at).toLocaleString('fr-FR'),
        reporter: nameOf(row.reporter_id),
        reported: nameOf(row.reported_id),
        reason: row.reason,
      }))
    );
    setLoading(false);
  }

  async function markHandled(id: string) {
    setMessage('');
    const { error } = await supabase
      .from('member_reports')
      .update({ handled_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      setMessage('Impossible de mettre à jour ce signalement.');
      return;
    }
    setReports((current) => current.filter((item) => item.id !== id));
  }

  if (!isModerator) return null;

  return (
    <View>
      <TouchableOpacity
        style={styles.secondaryButton}
        onPress={() => {
          if (!open) load();
          setOpen(!open);
        }}
      >
        <Text style={styles.secondaryButtonText}>
          {open ? '✕ Fermer les signalements' : '🚩 Signalements'}
        </Text>
      </TouchableOpacity>

      {open && (
        <View>
          {message ? <Text style={styles.message}>{message}</Text> : null}
          {loading ? <Text style={styles.muted}>Chargement...</Text> : null}
          {!loading && !message && reports.length === 0 ? (
            <Text style={styles.muted}>Aucun signalement à traiter.</Text>
          ) : null}
          {reports.map((report) => (
            <View key={report.id} style={[styles.eventCard, styles.eventBody]}>
              <Text style={styles.eventTitle}>{report.reported}</Text>
              <Text style={styles.eventInfo}>Motif : {report.reason}</Text>
              <Text style={styles.eventInfo}>Signalé par : {report.reporter}</Text>
              <Text style={styles.eventInfo}>Le {report.date}</Text>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => markHandled(report.id)}
              >
                <Text style={styles.secondaryButtonText}>✓ Marquer comme traité</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}
