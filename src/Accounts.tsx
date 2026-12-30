import React, { useEffect, useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

type Account = {
  id: string; first_name: string | null; last_name: string | null; email: string;
  avatar_url: string | null; created_at: string; last_sign_in_at: string | null; status: string;
};

const day = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'jamais';

const COLORS = ['#7657E8', '#E11D48', '#0284C7', '#16A34A', '#EA580C', '#DB2777', '#0F766E', '#CA8A04'];

// Visible du seul modérateur ; la base de données refuse la liste à tout autre membre.
export default function Accounts({ styles }: { styles: any }) {
  const [isModerator, setIsModerator] = useState(false);
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [note, setNote] = useState('');
  const [view, setView] = useState<'attente' | 'acceptes'>('attente');
  const [all, setAll] = useState(false);
  const [detail, setDetail] = useState('');

  useEffect(() => {
    let active = true;
    supabase.rpc('is_moderator').then(({ data }) => { if (active) setIsModerator(data === true); });
    return () => { active = false; };
  }, []);

  async function toggle() {
    if (accounts) {
      setAccounts(null);
      return;
    }
    setNote('Chargement…');
    const { data, error } = await supabase.rpc('moderator_list_accounts');
    if (error) {
      setNote('Impossible de charger les comptes.');
      return;
    }
    setNote('');
    setAll(false);
    setDetail('');
    // On ouvre d'abord les comptes à traiter, s'il y en a.
    setView((data || []).some((a: Account) => a.status !== 'Accepté') ? 'attente' : 'acceptes');
    setAccounts(data || []);
  }

  if (!isModerator) return null;

  const accepted = (accounts || []).filter((a) => a.status === 'Accepté');
  const waiting = (accounts || []).filter((a) => a.status !== 'Accepté');
  const shown = view === 'acceptes' ? accepted : waiting;

  function tabButton(value: 'attente' | 'acceptes', label: string) {
    const active = view === value;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
        onPress={() => { setView(value); setAll(false); setDetail(''); }}
        style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: '#7657E8', backgroundColor: active ? '#7657E8' : '#FFFFFF' }}
      >
        <Text style={{ color: active ? '#FFFFFF' : '#4C28A0', fontSize: 16, fontWeight: '900' }}>{label}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <View>
      <TouchableOpacity style={styles.secondaryButton} onPress={toggle}>
        <Text style={styles.secondaryButtonText}>
          {accounts ? `✕ Fermer (${accounts.length} comptes)` : '🛡️ Gestion des comptes'}
        </Text>
      </TouchableOpacity>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
      {accounts ? (
        <View style={{ flexDirection: 'row', gap: 8, marginVertical: 8 }}>
          {tabButton('attente', `⏳ En attente (${waiting.length})`)}
          {tabButton('acceptes', `✅ Acceptés (${accepted.length})`)}
        </View>
      ) : null}
      {accounts && !shown.length ? <Text style={styles.muted}>Aucun compte ici.</Text> : null}
      {(all ? shown : shown.slice(0, 5)).map((account, index) => (
        <TouchableOpacity
          key={account.id}
          accessibilityRole="button"
          onPress={() => setDetail(detail === account.id ? '' : account.id)}
          style={[styles.eventCard, { padding: 8, marginBottom: 6, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 9, borderLeftColor: COLORS[index % COLORS.length] }]}
        >
          {account.avatar_url ? (
            <Image source={{ uri: account.avatar_url }} style={{ width: 40, height: 40, borderRadius: 20, marginRight: 10 }} />
          ) : (
            <View style={{ width: 40, height: 40, borderRadius: 20, marginRight: 10, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#B91C1C', fontSize: 10, lineHeight: 11, fontWeight: '800', textAlign: 'center' }}>sans photo</Text>
            </View>
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ color: '#211A3D', fontWeight: '800', fontSize: 16 }}>
              {[account.first_name, account.last_name].filter(Boolean).join(' ') || 'Sans prénom'}
              {account.status !== 'Accepté' && account.status !== 'En attente' ? ` · ${account.status}` : ''}
            </Text>
            <Text selectable numberOfLines={detail === account.id ? undefined : 1} style={{ color: '#514C6B', fontSize: 14 }}>{account.email}</Text>
            {detail === account.id ? (
              <Text style={{ color: '#514C6B', fontSize: 13 }}>
                Inscrit le {day(account.created_at)} · connexion : {day(account.last_sign_in_at)}
              </Text>
            ) : null}
          </View>
          <Text style={{ color: '#514C6B', fontSize: 14, marginLeft: 6 }}>{detail === account.id ? '▲' : '▼'}</Text>
        </TouchableOpacity>
      ))}
      {shown.length > 5 ? (
        <TouchableOpacity style={styles.secondaryButton} onPress={() => setAll(!all)}>
          <Text style={styles.secondaryButtonText}>{all ? 'Réduire' : shown.length === 6 ? 'Voir 1 autre compte' : `Voir les ${shown.length - 5} autres`}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}
