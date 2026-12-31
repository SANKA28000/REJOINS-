import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

const SECTIONS: [string, string][] = [
  ['Responsable', 'REJOINS est responsable des données de l’application.\nContact : sankarejoins28@gmail.com\nL’identité de la personne responsable est communiquée sur demande à cette adresse.'],
  ['Âge minimum', 'L’inscription est réservée aux personnes majeures. Un mineur peut participer à une activité uniquement accompagné d’un parent ou responsable légal.'],
  ['Données enregistrées', 'Adresse e-mail et mot de passe (conservé sous forme chiffrée), prénom, nom, ville, présentation, centres d’intérêt, photo, date de naissance, pays, code postal, sexe, activités créées et rejointes, messages, notifications, blocages et signalements. Si tu actives les notifications, les informations techniques nécessaires pour les envoyer à ton appareil.'],
  ['Position GPS', 'Elle est demandée seulement quand tu utilises « Autour de moi ». Elle sert à calculer les distances sur ton appareil et n’est pas enregistrée par REJOINS.'],
  ['Utilisation et base légale', 'Ton compte, les activités et la messagerie : exécution du service que tu demandes. Position et notifications : ton accord, que tu peux retirer dans les réglages de ton appareil. Signalements et blocages : intérêt légitime à protéger les membres.'],
  ['Qui peut voir tes données', 'Les membres peuvent voir ton profil, ta photo et ta participation aux activités, ainsi que ton âge approximatif et ton sexe. Ta date de naissance complète, ton pays et ton code postal ne sont pas montrés aux autres membres. Les messages sont visibles par les participants à la discussion, qui voient aussi si tu les as lus. La photo est accessible à toute personne qui possède son adresse web. Le responsable de REJOINS peut accéder aux données pour gérer le service et traiter les signalements. Tes données ne sont pas vendues.'],
  ['Prestataires', 'Supabase (comptes et base de données), Vercel (hébergement), Unsplash et Pexels (images), et, si tu utilises le bouton « dicter », le service de reconnaissance vocale de ton téléphone ou navigateur (Apple, Google), DATAtourisme (activités, recherchées à partir de la ville de ton profil), l’IGN (localisation du lieu de rendez-vous saisi), geo.api.gouv.fr (recherche du code postal de ta ville) et le service de notifications de ton navigateur. Certains peuvent traiter des données techniques, comme ton adresse IP, hors de l’Union européenne.'],
  ['Durée de conservation', 'Les messages sont effacés automatiquement après 30 jours, et les activités passées (avec leur discussion) après 90 jours. Les autres données du compte sont conservées jusqu’à sa suppression. Les signalements sont conservés un an au maximum.'],
  ['Suppression du compte', 'Dans Profil, touche « Supprimer mon compte ». Ton profil, tes messages et les activités que tu as créées sont supprimés. Un signalement qui te concerne peut être conservé sans lien avec ton compte, et ton prénom peut rester dans des notifications reçues par d’autres membres. Tu peux aussi écrire à l’adresse de contact.'],
  ['Messages vocaux', 'Le micro n’est utilisé que lorsque tu appuies sur « Message vocal ». Les vocaux envoyés sont effacés comme les autres messages, au bout de 30 jours.'],
  ['Gestion des comptes', 'Le modérateur de REJOINS peut voir ton adresse e-mail, ton prénom, ta photo, ta date d’inscription et de dernière connexion, pour valider les membres et protéger la communauté.'],
  ['Tes droits', 'Tu peux demander à accéder à tes données, à les corriger, les supprimer, les récupérer, limiter leur utilisation ou t’y opposer en écrivant à l’adresse de contact. Tu peux aussi saisir la CNIL : www.cnil.fr.'],
];

export default function PrivacyPolicy() {
  const [open, setOpen] = useState(false);

  return (
    <View style={{ marginVertical: 16 }}>
      <TouchableOpacity onPress={() => setOpen(!open)}>
        <Text style={{ color: '#5B3DD1', fontWeight: '700', textAlign: 'center' }}>
          {open ? 'Fermer la politique de confidentialité' : 'Politique de confidentialité'}
        </Text>
      </TouchableOpacity>
      {open
        ? SECTIONS.map(([title, body]) => (
            <View key={title} style={{ marginTop: 14 }}>
              <Text style={{ color: '#211A3D', fontWeight: '700', marginBottom: 4 }}>{title}</Text>
              <Text style={{ color: '#3D3857', lineHeight: 20 }}>{body}</Text>
            </View>
          ))
        : null}
    </View>
  );
}
