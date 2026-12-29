import React from 'react';
import { Text, View } from 'react-native';

// Vrai sur iPhone quand REJOINS est ouvert dans le navigateur, et non depuis l'écran d'accueil.
// Dans ce cas l'iPhone ne permet pas les notifications.
export function needsInstall(): boolean {
  const web: any = globalThis;
  const agent: string = web.navigator?.userAgent || '';
  if (!/iPhone|iPad|iPod/.test(agent)) return false;
  return web.navigator.standalone !== true && !web.matchMedia?.('(display-mode: standalone)').matches;
}

export default function InstallHint() {
  if (!needsInstall()) return null;
  return (
    <View style={{ backgroundColor: '#FFF4D6', borderWidth: 2, borderColor: '#E3A33B', borderRadius: 16, padding: 14, marginVertical: 10 }}>
      <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '900' }}>🔔 Pour recevoir les notifications</Text>
      <Text style={{ color: '#211A3D', fontSize: 15, lineHeight: 22, marginTop: 6 }}>
        1. Ouvre REJOINS dans Safari.{'\n'}
        2. Appuie sur le bouton Partager (le carré avec une flèche ↑).{'\n'}
        3. Choisis « Sur l’écran d’accueil », puis « Ajouter ».{'\n'}
        4. Ouvre REJOINS avec la nouvelle icône et connecte-toi.
      </Text>
    </View>
  );
}
