import React from 'react';
import { Image } from 'react-native';

// Logo des membres : deux silhouettes (celle de devant foncée, celle de derrière claire).
// « light » : version blanche, pour les fonds violets.
function uri(light: boolean) {
  const front = light ? '#FFFFFF' : '#5B3FD1';
  const back = light ? '#D9D0FA' : '#B4A4F0';
  const edge = light ? '#7657E8' : '#FFFFFF';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 10 92 80" width="92" height="80">' +
    `<circle cx="66" cy="34" r="14" fill="${back}"/>` +
    `<path d="M46 79C46 62 54 54 66 54S94 63 94 79Q94 83 89 83H51Q46 83 46 79Z" fill="${back}"/>` +
    `<circle cx="37" cy="33" r="18" fill="${front}" stroke="${edge}" stroke-width="5"/>` +
    `<path d="M6 83C6 64 19 55 37 55S68 64 68 83Q68 87 63 87H11Q6 87 6 83Z" fill="${front}" stroke="${edge}" stroke-width="5"/>` +
    '</svg>';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Même silhouette, seule : pour l'onglet Profil.
export function ProfileIcon({ size = 24, light = false }: { size?: number; light?: boolean }) {
  const color = light ? '#FFFFFF' : '#5B3FD1';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="2 10 70 80" width="70" height="80">' +
    `<circle cx="37" cy="33" r="18" fill="${color}"/>` +
    `<path d="M6 83C6 64 19 55 37 55S68 64 68 83Q68 87 63 87H11Q6 87 6 83Z" fill="${color}"/>` +
    '</svg>';
  const source = { uri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
  return <Image source={source} style={{ width: size * 0.9, height: size }} resizeMode="contain" />;
}

export default function MembersIcon({ size = 24, light = false }: { size?: number; light?: boolean }) {
  return <Image source={{ uri: uri(light) }} style={{ width: size * 1.15, height: size }} resizeMode="contain" />;
}

// Pastilles des boutons « Itinéraire » (flèche de navigation) et « Vidéos » (lecture).
function badge(glyph: string, size: number) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">' +
    `<circle cx="50" cy="50" r="50" fill="#5B3FD1"/>${glyph}</svg>`;
  const source = { uri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` };
  return <Image source={source} style={{ width: size, height: size }} resizeMode="contain" />;
}

export function RouteIcon({ size = 30 }: { size?: number }) {
  return badge('<path d="M76 24L57 79Q55 83 53 79L46 56Q45 54 43 53L21 47Q17 45 21 43Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>', size);
}

export function PlayIcon({ size = 30 }: { size?: number }) {
  return badge('<path d="M39 31L72 50L39 69Z" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="7" stroke-linejoin="round"/>', size);
}
