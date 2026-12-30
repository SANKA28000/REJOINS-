import React, { useState } from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';
import { RouteIcon } from './MembersIcon';

type Props = {
  // Adresse écrite par l'organisateur.
  address?: string | null;
  // Coordonnées exactes du lieu, si elles sont connues.
  latitude?: number | string | null;
  longitude?: number | string | null;
  styles: any;
};

export default function RouteButtons({ address, latitude, longitude, styles }: Props) {
  const [open, setOpen] = useState(false);

  const hasPoint =
    latitude != null && longitude != null &&
    latitude !== '' && longitude !== '' &&
    !Number.isNaN(Number(latitude)) && !Number.isNaN(Number(longitude));
  const point = hasPoint ? `${Number(latitude)},${Number(longitude)}` : '';
  const target = point || (address || '').trim();

  if (!target) return null;

  const encoded = encodeURIComponent(target);
  // Application installée sur l'écran d'accueil d'un iPhone : un lien web laisse
  // une page blanche au retour, on ouvre donc directement l'application GPS.
  const iosHomeScreen =
    typeof navigator !== 'undefined' && (navigator as any).standalone === true;

  const apps = [
    {
      name: 'Google Maps',
      url: `https://www.google.com/maps/dir/?api=1&destination=${encoded}`,
      iosUrl: `comgooglemaps://?daddr=${encoded}&directionsmode=driving`,
    },
    {
      name: 'Waze',
      url: `https://waze.com/ul?${point ? 'll' : 'q'}=${encoded}&navigate=yes`,
      iosUrl: `waze://?${point ? 'll' : 'q'}=${encoded}&navigate=yes`,
    },
    {
      name: 'Plans (iPhone)',
      url: `https://maps.apple.com/?daddr=${encoded}`,
      iosUrl: `maps://?daddr=${encoded}`,
    },
  ];

  return (
    <View>
      <TouchableOpacity style={styles.secondaryButton} onPress={() => setOpen(!open)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
          {open ? null : <RouteIcon />}
          <Text style={styles.secondaryButtonText}>{open ? '✕ Fermer' : 'Itinéraire'}</Text>
        </View>
      </TouchableOpacity>
      {open &&
        apps.map((app) => (
          <TouchableOpacity
            key={app.name}
            onPress={() => {
              setOpen(false);
              if (iosHomeScreen) {
                window.location.href = app.iosUrl;
              } else {
                Linking.openURL(app.url);
              }
            }}
            style={{ borderWidth: 2, borderColor: '#A697E6', borderRadius: 14, paddingVertical: 16, marginBottom: 12, alignItems: 'center', backgroundColor: '#FFFFFF' }}
          >
            <Text style={{ color: '#5B3DD1', fontSize: 19, fontWeight: '800' }}>{app.name}</Text>
          </TouchableOpacity>
        ))}
    </View>
  );
}
