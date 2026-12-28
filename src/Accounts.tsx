import React, { useEffect, useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

type Account = {
  id: string; first_name: string | null; last_name: string | null; email: string;
  avatar_url: string | null; created_at: string; last_sign_in_at: string | null; status: string;
};

const day = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'jamais';

// Visible du seul modérateur ; la base de données refuse la liste à tout autre membre.
export default function Accounts({ styles }: { styles: any }) {
  const [isModerator, setIsModerator] = useState(false);
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [note, setNote] = useState('');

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
    setAccounts(data || []);
  }

  if (!isModerator) return null;

  return (
    <View>
      <TouchableOpacity style={styles.secondaryButton} onPress={toggle}>
        <Text style={styles.secondaryButtonText}>
          {accounts ? `✕ Fermer (${accounts.length} comptes)` : '🛡️ Gestion des comptes'}
        </Text>
      </TouchableOpacity>
      {note ? <Text style={styles.muted}>{note}</Text> : null}
      {(accounts || []).map((account) => (
        <View key={account.id} style={[styles.eventCard, { padding: 14, marginBottom: 8, flexDirection: 'row', alignItems: 'center' }]}>
          {account.avatar_url ? (
            <Image source={{ uri: account.avatar_url }} style={{ width: 48, height: 48, borderRadius: 24, marginRight: 12 }} />
          ) : (
            <View style={{ width: 48, height: 48, borderRadius: 24, marginRight: 12, backgroundColor: '#FEE2E2', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#B91C1C', fontSize: 11, fontWeight: '800', textAlign: 'center' }}>sans photo</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#211A3D', fontWeight: '800', fontSize: 16 }}>
              {[account.first_name, account.last_name].filter(Boolean).join(' ') || 'Sans prénom'} · {account.status}
            </Text>
            <Text selectable style={{ color: '#514C6B', fontSize: 14 }}>{account.email}</Text>
            <Text style={{ color: '#514C6B', fontSize: 13 }}>
              Inscrit le {day(account.created_at)} · connexion : {day(account.last_sign_in_at)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
