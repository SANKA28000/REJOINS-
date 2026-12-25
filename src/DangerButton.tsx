import React from 'react';
import { Linking, Platform, Text, TouchableOpacity } from 'react-native';

// Appel direct de la police (17). Le téléphone demande de confirmer l'appel.
function callPolice() {
  if (Platform.OS === 'web') {
    window.location.href = 'tel:17';
  } else {
    Linking.openURL('tel:17');
  }
}

export default function DangerButton({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <TouchableOpacity
        onPress={callPolice}
        accessibilityLabel="Danger : appeler la police au 17"
        style={{
          backgroundColor: '#DC2626',
          borderRadius: 999,
          paddingVertical: 10,
          paddingHorizontal: 16,
        }}
      >
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>
          🚨 17
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={callPolice}
      accessibilityLabel="Danger : appeler la police au 17"
      style={{
        backgroundColor: '#DC2626',
        borderRadius: 14,
        paddingVertical: 12,
        alignItems: 'center',
        marginTop: 12,
        marginBottom: 4,
      }}
    >
      <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 15 }}>
        🚨 DANGER · APPELER LE 17
      </Text>
    </TouchableOpacity>
  );
}
