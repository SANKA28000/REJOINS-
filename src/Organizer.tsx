import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';

// Case dorée qui met en avant la personne qui propose l'activité.
export default function Organizer({ person, isMe, onPress }: { person: any; isMe: boolean; onPress: () => void }) {
  if (!person) return null;
  const name = [person.first_name, person.last_name].filter(Boolean).join(' ') || 'Membre';
  return (
    <TouchableOpacity
      onPress={onPress}
      accessibilityLabel={`Voir le profil de ${name}, qui propose l’activité`}
      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEF3C7', borderWidth: 2, borderColor: '#F59E0B', borderRadius: 16, padding: 7, marginTop: 4, marginBottom: 2 }}
    >
      {person.avatar_url ? (
        <Image source={{ uri: person.avatar_url }} style={{ width: 44, height: 44, borderRadius: 22, marginRight: 10, borderWidth: 2, borderColor: '#F59E0B' }} />
      ) : (
        <View style={{ width: 44, height: 44, borderRadius: 22, marginRight: 10, backgroundColor: '#7657E8', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 22 }}>{name[0].toUpperCase()}</Text>
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={{ color: '#92400E', fontWeight: '800', fontSize: 14 }}>⭐ Propose l’activité</Text>
        <Text style={{ color: '#211A3D', fontWeight: '800', fontSize: 18 }}>{name}{isMe ? ' (toi)' : ''}</Text>
      </View>
    </TouchableOpacity>
  );
}
