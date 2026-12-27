import React from 'react';
import { Linking, Platform, Text, TouchableOpacity, View } from 'react-native';

// Numéros d'urgence. Le téléphone demande de confirmer avant d'appeler.
// Le 114 est le numéro par SMS des personnes sourdes ou malentendantes.
function open(url: string) {
  if (Platform.OS === 'web') {
    window.location.href = url;
  } else {
    Linking.openURL(url);
  }
}

function Button({ url, label, hint, color, small, slim }: { url: string; label: string; hint: string; color: string; small?: boolean; slim?: boolean }) {
  return (
    <TouchableOpacity
      onPress={() => open(url)}
      accessibilityLabel={hint}
      style={{
        backgroundColor: color,
        borderRadius: small ? 999 : 14,
        paddingVertical: small ? 10 : slim ? 9 : 12,
        paddingHorizontal: small ? 11 : 8,
        marginLeft: small ? 6 : 0,
        flex: small ? undefined : 1,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 16, textAlign: 'center' }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function DangerButton({ compact = false, slim = false }: { compact?: boolean; slim?: boolean }) {
  if (compact) {
    return (
      <View style={{ flexDirection: 'row' }}>
        <Button small url="tel:17" label="🚨 17" hint="Appeler la police au 17" color="#DC2626" />
        <Button small url="tel:15" label="🚑 15" hint="Appeler le SAMU au 15" color="#1D4ED8" />
      </View>
    );
  }

  // Version basse, sur une ligne, pour laisser la place aux messages.
  if (slim) {
    return (
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button slim url="tel:17" label="🚨 17" hint="Danger : appeler la police au 17" color="#DC2626" />
        <Button slim url="tel:15" label="🚑 15" hint="Urgence médicale : appeler le SAMU au 15" color="#1D4ED8" />
        <Button slim url="sms:114" label="💬 114 SMS" hint="Sourds et malentendants : écrire au 114 par SMS" color="#6D28D9" />
      </View>
    );
  }

  return (
    <View style={{ marginTop: 12, marginBottom: 4 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button url="tel:17" label={'🚨 17\nPolice'} hint="Danger : appeler la police au 17" color="#DC2626" />
        <Button url="tel:15" label={'🚑 15\nSAMU'} hint="Urgence médicale : appeler le SAMU au 15" color="#1D4ED8" />
        <Button url="sms:114" label={'💬 114\nSMS sourds'} hint="Sourds et malentendants : écrire au 114 par SMS" color="#6D28D9" />
      </View>
    </View>
  );
}
