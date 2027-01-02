import React, { useState } from 'react';
import { ScrollView, SafeAreaView, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';
import DangerButton from './DangerButton';

const RULES: [string, string][] = [
  ['🔞', 'Le compte est réservé aux personnes majeures. Un mineur peut participer à une activité uniquement accompagné d’un parent ou responsable légal.'],
  ['📵', 'Pas de capture d’écran ni de partage d’une conversation sans l’accord des personnes. Sinon, le compte peut être exclu.'],
  ['⛔', 'Aucune activité illégale, sexuelle ou visant des mineurs, pas de drogue ni d’armes. Signale tout ce qui te semble suspect.'],
  ['🏪', 'Professionnels : pas de publicité sans l’accord de REJOINS. Écris à sankarejoins28@gmail.com.'],
  ['🤝', 'Respecte chacun : pas d’insultes, de menaces, de harcèlement ni de discrimination.'],
  ['🙋', 'Sois toi-même : ton vrai prénom et une photo qui t’appartient, pas de faux profil.'],
  ['💶', 'Ne demande jamais d’argent. Pas de publicité, de vente ni de demande de service (coiffeur, ménage, emploi, logement…) : on propose seulement des activités à partager.'],
  ['🚫', 'Aucun contenu sexuel, violent ou illégal.'],
  ['🕊️', 'Pas de racisme, de politique ni de propos qui sèment la haine.'],
  ['🎭', 'Les fausses activités (faux concert, faux événement…) sont interdites et supprimées.'],
  ['📅', 'Si tu ne peux plus venir, désinscris-toi. Si tu organises et annules, préviens les participants.'],
  ['✅', 'Après une activité, l’organisateur indique les absents. Des absences répétées sont signalées au modérateur.'],
  ['⚖️', 'Menaces, harcèlement, appel à la haine ou à la violence, atteintes aux mineurs, usurpation d’identité et arnaques sont punis par la loi. REJOINS peut suspendre le compte et signaler les faits aux autorités.'],
  ['🚩', 'Signale ou bloque un membre qui ne respecte pas ces règles. Son compte peut être suspendu.'],
];

export function RulesList() {
  return (
    <View>
      {RULES.map(([emoji, text]) => (
        <View key={emoji} style={{ flexDirection: 'row', marginTop: 12 }}>
          <Text style={{ fontSize: 18, width: 34 }}>{emoji}</Text>
          <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>{text}</Text>
        </View>
      ))}
    </View>
  );
}

// Écran affiché tant que le membre n'a pas accepté les règles.
// L'acceptation est enregistrée sur son compte : elle n'est demandée qu'une fois.
export default function CommunityRules({ styles, onSignOut }: { styles: any; onSignOut: () => void }) {
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function accept() {
    setSaving(true);
    setError('');
    const { error: saveError } = await supabase.auth.updateUser({
      data: { community_rules_at: new Date().toISOString() },
    });
    if (saveError) {
      setError('Impossible d’enregistrer. Vérifie ta connexion internet et réessaie.');
      setSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentInner}>
        <DangerButton />
        <Text style={[styles.heading, { marginTop: 16 }]}>Les règles de REJOINS</Text>
        <View style={[styles.eventCard, { padding: 16 }]}>
          <RulesList />
        </View>
        <TouchableOpacity
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          style={styles.accessibilityRow}
          onPress={() => setChecked(!checked)}
        >
          <Text style={{ color: '#211A3D', fontSize: 17, lineHeight: 22, fontWeight: '700' }}>
            {checked ? '☑' : '☐'} J’ai 18 ans ou plus et j’accepte ces règles.
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryButton, { opacity: checked ? 1 : 0.4 }]}
          onPress={accept}
          disabled={!checked || saving}
        >
          <Text style={styles.primaryButtonText}>{saving ? 'Patiente…' : 'Accepter et continuer'}</Text>
        </TouchableOpacity>
        {error ? <Text style={styles.message}>{error}</Text> : null}
        <TouchableOpacity onPress={onSignOut}>
          <Text style={[styles.muted, { textAlign: 'center' }]}>Me déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
