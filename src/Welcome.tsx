import React from 'react';
import { Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import PrivacyPolicy from './PrivacyPolicy';

const SEEN = 'rejoins-presentation-vue';

export function welcomeSeen(): boolean {
  try {
    return (globalThis as any).localStorage?.getItem(SEEN) === '1';
  } catch {
    return false;
  }
}

export function markWelcomeSeen() {
  try {
    (globalThis as any).localStorage?.setItem(SEEN, '1');
  } catch {}
}

const STEPS: [string, string, string][] = [
  ['🔎', 'Découvre', 'Les activités proposées près de chez toi : sport, repas, sorties, culture…'],
  ['🙋', 'Participe', 'Rejoins une activité en un geste, ou propose la tienne.'],
  ['🤝', 'Rencontre', 'Retrouvez-vous pour de vrai, toutes générations et cultures.'],
];

const TRUST: [string, string][] = [
  ['✅', 'Chaque nouveau membre est validé avant d’entrer.'],
  ['📸', 'Une photo de profil est demandée à chacun.'],
  ['🚩', 'Tu peux signaler ou bloquer une personne.'],
  ['🕊️', 'Respect obligatoire : ni haine, ni violence, ni politique.'],
  ['🔞', 'Compte réservé aux 18 ans et plus.'],
];

type Props = { styles: any; onSignup: () => void; onLogin: () => void };

// Page de présentation, montrée avant la connexion aux nouveaux visiteurs.
export default function Welcome({ styles, onSignup, onLogin }: Props) {
  const title = { color: '#211A3D', fontSize: 22, fontWeight: '900' as const, marginTop: 24, marginBottom: 10 };
  const signup = (
    <TouchableOpacity accessibilityRole="button" style={styles.primaryButton} onPress={onSignup}>
      <Text style={styles.primaryButtonText}>Créer mon compte</Text>
    </TouchableOpacity>
  );
  const login = (
    <TouchableOpacity accessibilityRole="button" onPress={onLogin}>
      <Text style={styles.link}>J’ai déjà un compte</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView contentContainerStyle={[styles.authContainer, { justifyContent: 'flex-start' }]}>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <Image source={{ uri: '/icon-512.png' }} style={{ width: 92, height: 92, borderRadius: 22 }} accessibilityLabel="Logo REJOINS" />
          <Text style={[styles.logo, styles.authBrand]}>REJOINS</Text>
          <Text style={[styles.subtitle, styles.authSlogan]}>Il y a du monde dehors.</Text>
        </View>

        <View style={{ borderRadius: 22, overflow: 'hidden', marginTop: 8, marginBottom: 12 }}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1758272133786-ee98adcc6837?w=1200' }}
            style={{ width: '100%', height: 190 }}
            resizeMode="cover"
          />
          <View style={{ backgroundColor: '#4C28A0', padding: 16 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '900', textAlign: 'center' }}>
              Rencontre des gens autour d’activités près de chez toi
            </Text>
          </View>
        </View>

        {signup}
        {login}

        <Text style={title}>Comment ça marche ?</Text>
        {STEPS.map(([emoji, name, text]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D9D4F3', borderRadius: 16, padding: 14, marginBottom: 8 }}>
            <Text style={{ fontSize: 32, marginRight: 14 }}>{emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#4C28A0', fontSize: 18, fontWeight: '900' }}>{name}</Text>
              <Text style={{ color: '#2F2950', fontSize: 16, lineHeight: 21, marginTop: 2 }}>{text}</Text>
            </View>
          </View>
        ))}

        <Text style={title}>En confiance</Text>
        <View style={{ backgroundColor: '#EFECFC', borderRadius: 16, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 12 }}>
          {TRUST.map(([emoji, text]) => (
            <View key={emoji} style={{ flexDirection: 'row', marginTop: 9 }}>
              <Text style={{ fontSize: 17, width: 32 }}>{emoji}</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 16, lineHeight: 21 }}>{text}</Text>
            </View>
          ))}
        </View>

        <Text style={{ color: '#4C28A0', fontSize: 17, lineHeight: 23, fontWeight: '800', textAlign: 'center', marginTop: 22, marginBottom: 14 }}>
          📵 Profite du moment : garde ton téléphone dans la poche, seulement pour les urgences.
        </Text>

        {signup}
        {login}
        <PrivacyPolicy />
      </View>
    </ScrollView>
  );
}
