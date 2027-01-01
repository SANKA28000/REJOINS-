import React, { useState } from 'react';
import { Image, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import InstallHint from './InstallHint';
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

const MEANING: [string, string, string][] = [
  ['😕', 'Le problème', 'Tu as envie de jouer au foot, mais tu n’as personne avec qui jouer.'],
  ['📱', 'L’idée', 'Sur REJOINS, tu trouves des gens près de chez toi qui veulent jouer aussi.'],
  ['😃', 'Le résultat', 'Vous vous retrouvez pour de vrai et vous jouez ensemble !'],
];

type Props = { styles: any; onSignup: () => void; onLogin: () => void };

// Page de présentation, montrée avant la connexion aux nouveaux visiteurs.
export default function Welcome({ styles, onSignup, onLogin }: Props) {
  // Deux pages : d’abord le sens du nom, puis le fonctionnement et l’inscription.
  const [page, setPage] = useState(1);
  const title = { color: '#211A3D', fontSize: 22, fontWeight: '900' as const, marginTop: 12, marginBottom: 6 };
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

  if (page === 1) {
    return (
      <ScrollView key="sens" contentContainerStyle={[styles.authContainer, { justifyContent: 'flex-start' }]}>
        <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
          <View style={{ alignItems: 'center' }}>
            <Image source={{ uri: '/icon-512.png' }} style={{ width: 96, height: 96, borderRadius: 24 }} accessibilityLabel="Logo REJOINS" />
            <Text style={[styles.logo, styles.authBrand]}>REJOINS</Text>
          </View>
          <View style={{ backgroundColor: '#4C28A0', borderRadius: 22, padding: 18, marginVertical: 12 }}>
            <Text style={{ color: '#FFE08A', fontSize: 22, fontWeight: '900', textAlign: 'center', marginBottom: 8 }}>
              REJOINS, ça veut dire : « Viens avec nous ! »
            </Text>
            <Text style={{ color: '#FFFFFF', fontSize: 18, lineHeight: 26, textAlign: 'center' }}>
              C’est une application pour ne plus faire les choses tout seul.
            </Text>
          </View>
          {MEANING.map(([emoji, name, text]) => (
            <View key={name} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D9D4F3', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8 }}>
              <Text style={{ fontSize: 28, marginRight: 12 }}>{emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#4C28A0', fontSize: 18, fontWeight: '900' }}>{name}</Text>
                <Text style={{ color: '#2F2950', fontSize: 16, lineHeight: 21 }}>{text}</Text>
              </View>
            </View>
          ))}
          <Text style={{ color: '#2F2950', fontSize: 16, lineHeight: 22, textAlign: 'center', marginTop: 4, marginBottom: 6 }}>
            Ça marche aussi pour un cinéma, une balade, un concert…
          </Text>
          <TouchableOpacity accessibilityRole="button" style={styles.primaryButton} onPress={() => setPage(2)}>
            <Text style={styles.primaryButtonText}>Suivant →</Text>
          </TouchableOpacity>
          {login}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView key="fonctionnement" contentContainerStyle={[styles.authContainer, { justifyContent: 'flex-start' }]}>
      <View style={{ width: '100%', maxWidth: 520, alignSelf: 'center' }}>
        <View style={{ alignItems: 'center' }}>
          <Image source={{ uri: '/icon-512.png' }} style={{ width: 72, height: 72, borderRadius: 18 }} accessibilityLabel="Logo REJOINS" />
          <Text style={[styles.logo, styles.authBrand]}>REJOINS</Text>
          <Text style={[styles.subtitle, styles.authSlogan]}>Il y a du monde dehors.</Text>
        </View>

        <View style={{ borderRadius: 22, overflow: 'hidden', marginTop: 8, marginBottom: 12 }}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1758272133786-ee98adcc6837?w=1200' }}
            style={{ width: '100%', height: 165 }}
            resizeMode="cover"
          />
          <View style={{ backgroundColor: '#4C28A0', paddingVertical: 10, paddingHorizontal: 14 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 22, lineHeight: 28, fontWeight: '900', textAlign: 'center' }}>
              Rencontre des gens autour d’activités près de chez toi
            </Text>
            <Text style={{ color: '#FFE08A', fontSize: 18, fontWeight: '900', textAlign: 'center', marginTop: 4 }}>
              ✨ Profiter de la vie en activité
            </Text>
          </View>
        </View>

        {signup}
        {login}
        <TouchableOpacity accessibilityRole="button" onPress={() => setPage(1)}>
          <Text style={styles.link}>← Que veut dire REJOINS ?</Text>
        </TouchableOpacity>
        <InstallHint />

        <Text style={title}>Comment ça marche ?</Text>
        {STEPS.map(([emoji, name, text]) => (
          <View key={name} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D9D4F3', borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 6 }}>
            <Text style={{ fontSize: 26, marginRight: 12 }}>{emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: '#4C28A0', fontSize: 18, fontWeight: '900' }}>{name}</Text>
              <Text style={{ color: '#2F2950', fontSize: 15, lineHeight: 19 }}>{text}</Text>
            </View>
          </View>
        ))}

        <Text style={title}>En confiance</Text>
        <View style={{ backgroundColor: '#EFECFC', borderRadius: 16, paddingHorizontal: 14, paddingTop: 2, paddingBottom: 8 }}>
          {TRUST.map(([emoji, text]) => (
            <View key={emoji} style={{ flexDirection: 'row', marginTop: 5 }}>
              <Text style={{ fontSize: 17, width: 32 }}>{emoji}</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 15, lineHeight: 19 }}>{text}</Text>
            </View>
          ))}
        </View>

        <Text style={{ color: '#4C28A0', fontSize: 17, lineHeight: 23, fontWeight: '800', textAlign: 'center', marginTop: 12, marginBottom: 4 }}>
          📵 Profite du moment : garde ton téléphone dans la poche, seulement pour les urgences.
        </Text>

        <PrivacyPolicy />
      </View>
    </ScrollView>
  );
}
