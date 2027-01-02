import React, { useEffect, useState } from 'react';
import {
  Dimensions,
  ActivityIndicator,
  Image,
  ImageBackground,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Linking,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { AuthProvider, useAuth } from './src/context/AuthProvider';
import { supabase, supabaseConfigured } from './src/lib/supabaseClient';
import PrivacyPolicy from './src/PrivacyPolicy';
import ForgotPassword from './src/ForgotPassword';
import RouteButtons from './src/RouteButtons';
import AddressInput from './src/AddressInput';
import Reports from './src/Reports';
import DangerButton from './src/DangerButton';
import useUnread from './src/useUnread';
import EditEvent from './src/EditEvent';
import PhotoScreen from './src/PhotoScreen';
import MyChats from './src/MyChats';
import MyData from './src/MyData';
import DeleteMine from './src/DeleteMine';
import CityPicker from './src/CityPicker';
import CloseEvent from './src/CloseEvent';
import AutoInput from './src/AutoInput';
import Dictation from './src/Dictation';
import { VoiceNote, VoiceRecorder, VOICE_BODY } from './src/Voice';
import Accounts from './src/Accounts';
import Organizer from './src/Organizer';
import ActivitySafety from './src/ActivitySafety';
import Attendance from './src/Attendance';
import { ExtraFields, ExtraLine, NO_DETAILS, checkDetails, loadDetails, saveDetails } from './src/ExtraInfo';
import { ModerationQueue, PendingScreen } from './src/Approval';
import ProfileGate, { GateProfile, isProfileComplete } from './src/ProfileGate';
import { locateFace } from './src/faceCheck';
import { blurBackground } from './src/blurBackground';
import CommunityRules, { RulesList } from './src/CommunityRules';
import { KEYBOARD } from './src/keyboard';
import useReads from './src/useReads';
import InstallHint, { needsInstall } from './src/InstallHint';
import Welcome, { markWelcomeSeen, welcomeSeen } from './src/Welcome';
import { sportImage } from './src/sportImage';
import { sportPhoto } from './src/sportPhotos';
import MembersIcon, { ProfileIcon } from './src/MembersIcon';
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

type Tab = 'Accueil' | 'Découvrir' | 'Créer' | 'Membres' | 'Aide' | 'Profil';
type ChatMessage = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  sender_name?: string;
};
type DirectMember = {
  member_id: string;
  first_name: string;
  last_name: string;
  city: string | null;
  bio: string | null;
  avatar_url: string | null;
  interests: string | null;
  is_verified: boolean;
};
// Distance à vol d'oiseau entre deux points, en kilomètres.
const distanceKm = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
    Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
};

// Cherche les coordonnées d'un lieu avec le géocodage public de l'IGN.
const geocodePlace = async (query: string, params = 'index=address,poi') => {
  if (query.length < 3) return null;
  try {
    const response = await fetch(
      `https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(query)}&${params}&limit=1`
    );
    if (!response.ok) return null;
    const feature = (await response.json())?.features?.[0];
    if (!feature || Number(feature.properties?.score ?? 0) < 0.5) return null;
    const [longitude, latitude] = feature.geometry.coordinates;
    const city = [].concat(feature.properties?.city || [])[0] || '';
    return { latitude: Number(latitude), longitude: Number(longitude), city: String(city) };
  } catch {
    return null;
  }
};

type EventItem = {
  latitude?: number | null;
  longitude?: number | null;
  id: string;
  creator_id: string;
  title: string;
  category: string;
  description: string | null;
  starts_at: string;
  ends_at?: string | null;
  closed?: boolean;
  place_name: string | null;
  wheelchair_accessible: boolean;
  max_participants: number | null;
};

const PHOTO_BY_CATEGORY: Record<string, string> = {
  Football: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=1000',
  Sport: '/sport-neutre.jpg',
  Padel: '/sport-padel.jpg',
  PingPong: '/sport-pingpong.jpg',
  Tennis: '/sport-tennis.jpg',
  Basket: '/sport-basket.jpg',
  Petanque: '/sport-petanque.jpg',
  Velo: '/sport-velo.jpg',
  Natation: '/piscine.jpg',
  Musculation: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1000',
  Randonnée: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=1000',
  Sortie: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=1000',
  Culture: 'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1000',
  Musique: 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?w=1000',
  Repas: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1000',
  'Bien-être': '/bien-etre.jpg',
  Senegal: 'https://commons.wikimedia.org/wiki/Special:FilePath/Thi%C3%A9bou%20dieune.jpg?width=1000',
  Autre: 'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?w=1000',
};

// Image d'une activité, choisie d'après son titre et sa description.
function photoFor(event: EventItem): string {
  const eventText = `${event.title} ${event.description || ''}`.toLowerCase();

  return (
  /sénégal|senegal|thiéboudienne|thieboudienne/.test(eventText)
    ? PHOTO_BY_CATEGORY.Senegal
    : /cuisine|repas|restaurant|dîner|déjeuner/.test(eventText)
    ? PHOTO_BY_CATEGORY.Repas
    : /ping.?pong|tennis de table/.test(eventText)
    ? PHOTO_BY_CATEGORY.PingPong
    : /tennis/.test(eventText)
    ? PHOTO_BY_CATEGORY.Tennis
    : /basket(?!s)|basketball/.test(eventText)
    ? PHOTO_BY_CATEGORY.Basket
    : /p[ée]tanque|boulodrome/.test(eventText)
    ? PHOTO_BY_CATEGORY.Petanque
    : /(^|[^a-zà-ÿ])(v[ée]los?|vtt|cyclisme)($|[^a-zà-ÿ])/.test(eventText)
    ? PHOTO_BY_CATEGORY.Velo
    : sportPhoto(eventText)
    ? (sportPhoto(eventText) as string)
    : sportImage(eventText)
    ? (sportImage(eventText) as string)
    : /yoga|méditation|meditation|relaxation|sophrologie|pilates|qi gong/.test(eventText)
    ? PHOTO_BY_CATEGORY['Bien-être']
    : /natation|piscine|nager|baignade/.test(eventText)
    ? PHOTO_BY_CATEGORY.Natation
    : /p[aà]dd?el|raquette/.test(eventText)
    ? PHOTO_BY_CATEGORY.Padel
    : /muscu|fitness|salle de sport|crossfit/.test(eventText)
    ? PHOTO_BY_CATEGORY.Musculation
    : /randonnée|randonnee|marche/.test(eventText)
    ? PHOTO_BY_CATEGORY.Randonnée
    : /football|foot|soccer|futsal|five|match/.test(eventText)
    ? PHOTO_BY_CATEGORY.Football
    : /musique|concert|danse|soirée musicale|chant|karaoké/.test(eventText)
    ? PHOTO_BY_CATEGORY.Musique
    : /exposition|musée|culture|africaine|africain/.test(eventText)
    ? PHOTO_BY_CATEGORY.Culture
    : PHOTO_BY_CATEGORY[event.category] || PHOTO_BY_CATEGORY.Autre
  );
}

// Recherche souple : tous les mots doivent être présents, dans n'importe quel ordre, avec ou sans accents.
// « concert » trouve aussi ce qui est classé en Musique.
function matchesSearch(text: string, query: string, category?: string) {
  const plain = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let extra = category === 'Musique' ? ' musique concert' : '';
  // « film » trouve aussi les sorties qui parlent de cinéma ou de ciné.
  if (/(^|[^a-z])cine(ma)?($|[^a-z])/.test(plain(text))) extra += ' film cinema';
  const haystack = plain(text + extra);
  return plain(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}

// Site de l'organisateur indiqué par DATAtourisme (jamais une adresse e-mail ni un téléphone).
function officialSite(contact: any): string | null {
  const links: string[] = [];
  const visit = (value: any) => {
    if (typeof value === 'string') {
      const link = value.trim();
      if (/^https?:\/\/[^\s]+$/i.test(link)) links.push(link);
      else if (/^www\.[^\s]+\.[a-z]{2,}/i.test(link)) links.push(`https://${link}`);
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(visit);
    }
  };
  visit(contact);
  return links[0] || null;
}

// Choisit la photo d'illustration d'une activité DATAtourisme (début de mot, pour que « art » ne trouve pas « Chartres »).
function externalKind(title: string, description: string) {
  const rules: [string, string, RegExp][] = [
    ['Musique', 'Musique', /(^|[^a-zà-ÿ])(concert|musique|chant|chorale|danse|bal |jazz|festival musical)/],
    ['Repas', 'Repas', /(^|[^a-zà-ÿ])(repas|dégustation|gastronom|cuisine|dîner|brunch|marché gourmand)/],
    ['Randonnée', 'Randonnée', /(^|[^a-zà-ÿ])(randonnée|balade|marche |sentier|nature)/],
    ['Sport', 'Sport', /(^|[^a-zà-ÿ])(sport|football|tennis|basket|vélo|course|tournoi|patinoire)/],
    ['Culture', 'Culture', /(^|[^a-zà-ÿ])(expo|musée|théâtre|lecture|livre|photograph|conférence|spectacle|cinéma|visite|art |arts )/],
  ];
  // Le titre compte d'abord ; une fête de Noël reste une sortie même si la description parle de repas.
  const inTitle = rules.find((rule) => rule[2].test(title.toLowerCase() + ' '));
  const festive = /(^|[^a-zà-ÿ])(no[ëe]l|illumination|f[ée]erie|féérie|carnaval|feu d.artifice)/.test(title.toLowerCase());
  const found = inTitle || (festive ? undefined : rules.find((rule) => rule[2].test(description.toLowerCase() + ' ')));
  // Conférences, lectures et livres : la bibliothèque plutôt que les pinceaux.
  if (found?.[0] === 'Culture' && /(^|[^a-zà-ÿ])(conf[ée]rence|lecture|livre|biblioth|m[ée]diath)/.test(title.toLowerCase())) {
    return { name: 'Culture', photo: '/culture-groupe.jpg' };
  }
  // Visites (hors musées et expositions) : un groupe en balade plutôt que les pinceaux.
  if (found?.[0] === 'Culture' && /(^|[^a-zà-ÿ])visite/.test(title.toLowerCase()) && !/mus[ée]e|expo|galerie|atelier/.test(title.toLowerCase())) {
    return { name: 'Culture', photo: PHOTO_BY_CATEGORY.Sortie };
  }
  // Photographie : des photographes en cercle.
  if (found?.[0] === 'Culture' && /(^|[^a-zà-ÿ])photo/.test(title.toLowerCase())) {
    return { name: 'Culture', photo: '/photographes.jpg' };
  }
  // Sports avec leur propre photo.
  const sport = sportPhoto(title);
  if (sport) return { name: 'Sport', photo: sport };
  // Natation : des nageurs dans un bassin.
  if (/(^|[^a-zà-ÿ])(natation|piscine|nage|nager|nageurs?|baignade|aquagym|aquatique)($|[^a-zà-ÿ])/.test(title.toLowerCase())) {
    return { name: 'Sport', photo: '/piscine.jpg' };
  }
  // Pêche : des pêcheurs sur un ponton.
  if (/(^|[^a-zà-ÿ])p[eê]che(ur|urs)?($|[^a-zà-ÿ])/.test(title.toLowerCase())) {
    return { name: 'Sorties', photo: '/peche.jpg' };
  }
  // Musique classique : classée en Musique, avec le piano.
  if (/(^|[^a-zà-ÿ])(mozart|beethoven|bach |chopin|vivaldi|piano|violon|orchestre|symphon|philharmon|chorale|choeur|chœur|op[ée]ra($|[^a-zà-ÿ])|r[ée]cital|messe |requiem|musique classique)/.test(title.toLowerCase() + ' ')) {
    return { name: 'Musique', photo: '/piano-concert.jpg' };
  }
  // Cinéma : une salle avec ses spectateurs.
  if ((!found || found[0] === 'Culture') && /(^|[^a-zà-ÿ])(cin[ée]ma|cin[ée][- ]|films?($|[^a-zà-ÿ])|projection)/.test(title.toLowerCase() + ' ')) {
    return { name: 'Culture', photo: '/cinema-salle.jpg' };
  }
  // Spectacles : une scène plutôt que les pinceaux.
  if (found?.[0] === 'Culture' && /(^|[^a-zà-ÿ])(spectacle|th[ée][âa]tre|humour|one[- ]man|cabaret)/.test(title.toLowerCase())) {
    return { name: 'Culture', photo: '/spectacle-scene.jpg' };
  }
  if (found) return { name: found[0], photo: PHOTO_BY_CATEGORY[found[1]] };
  return { name: 'Sorties', photo: PHOTO_BY_CATEGORY.Sortie };
}

// Prochaine date d'une activité DATAtourisme : 'past' si tout est terminé, null si la date est inconnue.
function externalPeriod(event: any): { start: string; end: string } | 'past' | null {
  const periods = ([] as any[])
    .concat(event?.takesPlaceAt || [])
    .map((period) => {
      const start = String([].concat(period?.startDate || [])[0] || '').slice(0, 10);
      const end = String([].concat(period?.endDate || [])[0] || '').slice(0, 10) || start;
      return { start, end };
    })
    .filter((period) => /^\d{4}-\d{2}-\d{2}$/.test(period.start));
  if (!periods.length) return null;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const coming = periods
    .filter((period) => period.end >= today)
    .sort((a, b) => a.start.localeCompare(b.start));
  return coming[0] || 'past';
}

function frenchDay(day: string) {
  return new Date(day + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function AppContent() {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('rejoins-app-look')) return;
    [
      ['theme-color', '#FFFFFF'],
      ['color-scheme', 'light'],
      ['apple-mobile-web-app-capable', 'yes'],
      ['apple-mobile-web-app-status-bar-style', 'default'],
      ['apple-mobile-web-app-title', 'REJOINS'],
    ].forEach(([name, content]) => {
      const meta = document.createElement('meta');
      meta.name = name;
      meta.content = content;
      document.head.appendChild(meta);
    });
    const style = document.createElement('style');
    style.id = 'rejoins-app-look';
    style.textContent = `
      html, body { background-color: #FFFFFF; color-scheme: light; overscroll-behavior: none; }
      @media (display-mode: standalone) {
        * { -webkit-tap-highlight-color: transparent; scrollbar-width: none; }
        *::-webkit-scrollbar { display: none; }
        [tabindex="0"], button, img { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
        input, textarea { outline: none; }
      }
    `;
    document.head.appendChild(style);
  }, []);

  // Logo et nom de l'application sur l'écran d'accueil du téléphone.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    [
      ['manifest', '/manifest.json'],
      ['apple-touch-icon', '/apple-touch-icon.png'],
      ['icon', '/favicon.png'],
    ].forEach(([rel, href]) => {
      let link = document.querySelector(`link[rel="${rel}"]`);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', rel);
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    });
  }, []);
    useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      'serviceWorker' in navigator
    ) {
      navigator.serviceWorker
        .register('/sw.js')
        .catch((error) => {
          console.error(
            'Erreur service worker REJOINS :',
            error
          );
        });
    }
  }, []);
  const { session, loading, signIn, signUp, signOut } = useAuth();

  const [tab, setTab] = useState<Tab>('Accueil');
  const [events, setEvents] = useState<EventItem[]>([]);
  // Les activités restent visibles jusqu'à 3 h après leur début.
  const upcomingEvents = events.filter(
    (event) => event.ends_at
      ? new Date(event.ends_at).getTime() > Date.now()
      : new Date(event.starts_at).getTime() > Date.now() - 3 * 60 * 60 * 1000
  );
  const [externalEvents, setExternalEvents] = useState<any[]>([]);
  const [memberships, setMemberships] = useState<string[]>([]);
  const [selectedChat, setSelectedChat] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [directMembers, setDirectMembers] = useState<DirectMember[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [selectedChatTitle, setSelectedChatTitle] = useState('');
  const [selectedDirectMember, setSelectedDirectMember] =
  useState<DirectMember | null>(null);
  const [chatConversationId, setChatConversationId] = useState<string | null>(null);
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({});
  const [selectedCategory, setSelectedCategory] = useState('Toutes');
  const [showTypes, setShowTypes] = useState(false);
  const [openHelp, setOpenHelp] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [userLocation, setUserLocation] = useState<{
  latitude: number;
  longitude: number;
} | null>(null);

const [nearbyEnabled, setNearbyEnabled] = useState(false);
  useEffect(() => {
  if (!chatConversationId) return;

  const channel = supabase
    .channel(`chat-${chatConversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${chatConversationId}`,
      },
      (payload) => {
        const newMessage = payload.new as ChatMessage;

        setChatMessages((current) =>
          current.some((message) => message.id === newMessage.id)
            ? current
            : [...current, newMessage]
        );
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, [chatConversationId]);

  // Demande de discussion : en attente, acceptée ou refusée.
  const [chatRequest, setChatRequest] = useState<{
    id: string;
    requested_by: string | null;
    accepted_at: string | null;
    declined_at: string | null;
  } | null>(null);

  async function loadChatRequest(conversationId: string) {
    const { data } = await supabase
      .from('conversations')
      .select('id, requested_by, accepted_at, declined_at')
      .eq('id', conversationId)
      .maybeSingle();
    setChatRequest(data);
  }

  useEffect(() => {
    if (chatConversationId) loadChatRequest(chatConversationId);
  }, [chatConversationId, chatMessages.length]);

  // Prénoms des personnes qui écrivent dans la discussion d'une activité.
  const [senderNames, setSenderNames] = useState<Record<string, string>>({});

  useEffect(() => {
    const ids = [...new Set(chatMessages.map((item) => item.sender_id))].filter((id) => id !== userId);
    if (!ids.length) return;
    supabase
      .from('profiles')
      .select('id, first_name')
      .in('id', ids)
      .then(({ data }) => {
        setSenderNames((current) => {
          const next = { ...current };
          (data || []).forEach((p: any) => { next[p.id] = p.first_name || 'Participant'; });
          return next;
        });
      });
  }, [chatMessages]);

  async function answerChatRequest(accept: boolean) {
    if (!chatConversationId) return;
    setMessage('');
    const { error } = await supabase.rpc('answer_message_request', {
      p_conversation: chatConversationId,
      p_accept: accept,
    });
    if (error) setMessage('Impossible de répondre à la demande. Réessaie.');
    await loadChatRequest(chatConversationId);
  }
  
  
  
const [participantProfiles, setParticipantProfiles] = useState<Record<string, any[]>>({});
const [busy, setBusy] = useState(false);
const [message, setMessage] = useState('');
  const pageRef = React.useRef<ScrollView>(null);
  // Actualisation : bouton ou geste « glisser vers le bas » en haut de page.
  const scrollY = React.useRef(0);
  const pullStart = React.useRef<{ x: number; y: number } | null>(null);
  const chatScrollRef = React.useRef<ScrollView>(null);
  const stickToEnd = React.useRef(0);
  const swipeStart = React.useRef<{ x: number; y: number; time: number } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    pageRef.current?.scrollTo({ y: 0, animated: false });
  }, [tab]);
  // Les petits messages d'information disparaissent tout seuls.
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 6000);
    return () => clearTimeout(timer);
  }, [message]);

const [email, setEmail] = useState('');
const [password, setPassword] = useState('');
const [name, setName] = useState('');
const [showPassword, setShowPassword] = useState(false);
const [isSignup, setIsSignup] = useState(false);
// Page de présentation : affichée tant que le visiteur n'a pas choisi de continuer.
const [showWelcome, setShowWelcome] = useState(() => !welcomeSeen());
function leaveWelcome(signup: boolean) {
  markWelcomeSeen();
  setIsSignup(signup);
  setMessage('');
  setShowWelcome(false);
}
const [profileFirstName, setProfileFirstName] = useState('');
const [profileLastName, setProfileLastName] = useState('');
const [profileCity, setProfileCity] = useState('');
// Endroit des sorties : null = ma ville, '' = toute la France.
const [area, setArea] = useState<string | null>(null);
  // Recherche par mot : DATAtourisme est interrogé en entier, pas seulement les sorties déjà chargées.
  const [searched, setSearched] = useState<{ key: string; events: any[] }>({ key: '', events: [] });
  const searchWord = searchQuery.trim();
  const searchKey = `${area ?? profileCity}|${searchWord.toLowerCase()}`;
  const searchingOutings = tab === 'Découvrir' && searchWord.length >= 3 && searched.key !== searchKey;
  useEffect(() => {
    if (!searchingOutings) return;
    let active = true;
    const timer = setTimeout(async () => {
      const { data, error } = await supabase.functions.invoke(`get-events?search=${encodeURIComponent(searchWord)}`, {
        method: 'POST',
        body: { city: area ?? profileCity },
      });
      if (error) console.error('Erreur recherche DATAtourisme :', error);
      if (active) setSearched({ key: searchKey, events: data?.objects || [] });
    }, 600);
    return () => { active = false; clearTimeout(timer); };
  }, [searchKey, searchingOutings]);
const [profileBio, setProfileBio] = useState('');
const [profileInterests, setProfileInterests] = useState('');
const [profileDetails, setProfileDetails] = useState(NO_DETAILS);
const [profileGender, setProfileGender] = useState('');
const [profileAvatarUrl, setProfileAvatarUrl] = useState('');
const [editingProfile, setEditingProfile] = useState(false);
const [profileLoading, setProfileLoading] = useState(false);

const [title, setTitle] = useState('');
const [category, setCategory] = useState('Sortie');
const [description, setDescription] = useState('');
const [date, setDate] = useState(
  new Date(Date.now() + 86400000).toISOString().slice(0, 10)
);
const [time, setTime] = useState('');
const [showTimes, setShowTimes] = useState(false);
const [timePeriod, setTimePeriod] = useState('Après-midi');
const [photoMissing, setPhotoMissing] = useState(false);
// Fiche d'un membre ouverte depuis une activité ou une discussion.
const [viewedMember, setViewedMember] = useState<DirectMember | null>(null);
const [viewedCanWrite, setViewedCanWrite] = useState(false);
// Profil à compléter avant d'utiliser l'application.
const [missingProfile, setMissingProfile] = useState<GateProfile | null>(null);
const [showPhotoScreen, setShowPhotoScreen] = useState(false);
const [openedExternal, setOpenedExternal] = useState<string | null>(null);
const [reportingId, setReportingId] = useState<string | null>(null);
const [reportStatus, setReportStatus] = useState<Record<string, string>>({});
const [blockedIds, setBlockedIds] = useState<string[]>([]);
const loadBlocks = async () => {
  const { data, error } = await supabase.from('blocks').select('blocked_id');
  if (!error) setBlockedIds((data || []).map((row: any) => row.blocked_id));
};
const toggleBlock = async (memberId: string) => {
  if (!session) return;
  const isBlocked = blockedIds.includes(memberId);
  const { error } = isBlocked
    ? await supabase
        .from('blocks')
        .delete()
        .eq('blocker_id', session.user.id)
        .eq('blocked_id', memberId)
    : await supabase
        .from('blocks')
        .insert({ blocker_id: session.user.id, blocked_id: memberId });
  setReportStatus((current) => ({
    ...current,
    [memberId]: error
      ? 'L’action a échoué. Réessaie plus tard.'
      : isBlocked
        ? 'Membre débloqué.'
        : 'Membre bloqué : vous ne pouvez plus vous écrire en privé.',
  }));
  if (!error) loadBlocks();
};
// Annulation d'une activité par la personne qui l'a créée.
const [cancelEventId, setCancelEventId] = useState<string | null>(null);
const [editEventId, setEditEventId] = useState<string | null>(null);
const [cancellingEvent, setCancellingEvent] = useState(false);
const cancelEvent = async (eventId: string) => {
  setCancellingEvent(true);
  // La fonction annule l'activité et prévient les participants.
  let { error } = await supabase.functions.invoke('cancel-event', {
    body: { event_id: eventId },
  });
  // Si elle ne répond pas, on annule quand même, sans notification.
  if (error) {
    ({ error } = await supabase.rpc('delete_my_event', { p_event_id: eventId }));
  }
  setCancellingEvent(false);
  setCancelEventId(null);
  if (error) {
    setMessage('Impossible d’annuler cette activité.');
    return;
  }
  setEvents((current) => current.filter((item) => item.id !== eventId));
  setMemberships((current) => current.filter((id) => id !== eventId));
  setMessage('Activité annulée.');
};
const [showDelete, setShowDelete] = useState(false);
const [deleteWord, setDeleteWord] = useState('');
const [deleting, setDeleting] = useState(false);
const [deleteError, setDeleteError] = useState('');
// Supprime tous les fichiers d'un dossier de photos, sous-dossiers compris.
const removeAvatarFolder = async (folder: string) => {
  const { data: entries } = await supabase.storage.from('Avatars').list(folder);
  const files: string[] = [];
  for (const entry of entries || []) {
    const path = `${folder}/${entry.name}`;
    // Un sous-dossier n'a pas d'identifiant.
    if (entry.id) files.push(path);
    else await removeAvatarFolder(path);
  }
  if (files.length > 0) {
    await supabase.storage.from('Avatars').remove(files);
  }
};
const deleteAccount = async () => {
  if (!session || deleteWord.trim().toUpperCase() !== 'SUPPRIMER') return;
  const myId = session.user.id;
  setDeleting(true);
  setDeleteError('');
  const { error } = await supabase.rpc('delete_my_account');
  if (error) {
    setDeleting(false);
    setDeleteError('La suppression a échoué : ' + error.message);
    return;
  }
  await removeAvatarFolder(myId);
  setDeleting(false);
  setShowDelete(false);
  setDeleteWord('');
  await signOut();
};
const sendReport = async (memberId: string, reason: string) => {
  setReportingId(null);
  setReportStatus((current) => ({ ...current, [memberId]: 'Envoi du signalement…' }));
  const { error } = await supabase
    .from('member_reports')
    .insert({ reported_id: memberId, reason });
  setReportStatus((current) => ({
    ...current,
    [memberId]: error
      ? 'Le signalement n’a pas pu être envoyé. Réessaie plus tard.'
      : 'Merci, ton signalement a été envoyé.',
  }));
};
const [showPreview, setShowPreview] = useState(false);
const [showCalendar, setShowCalendar] = useState(false);
const [calendarMonth, setCalendarMonth] = useState(new Date());
const [selectedDay, setSelectedDay] = useState(new Date(date + 'T12:00:00'));

const [place, setPlace] = useState('');
const [placeCity, setPlaceCity] = useState('');
const [accessible, setAccessible] = useState(false);
const [maxParticipants, setMaxParticipants] = useState('');
const [numberMissing, setNumberMissing] = useState(false);

// « Tout effacer » sur la page Créer : on repart d’un formulaire vide.
const clearCreateForm = () => {
  if (typeof window !== 'undefined' && window.confirm && !window.confirm('Effacer tout ce que tu as écrit ?')) return;
  setTitle('');
  setDescription('');
  setCategory('Sortie');
  setDate('');
  setTime('');
  setEndTime('');
  setPlace('');
  setPlaceCity('');
  setAccessible(false);
  setMaxParticipants('');
  setNumberMissing(false);
  setShowPreview(false);
  setShowCalendar(false);
  setMessage('');
};

const changeCalendarMonth = (amount: number) => {
  setCalendarMonth(
    new Date(
      calendarMonth.getFullYear(),
      calendarMonth.getMonth() + amount,
      1
    )
  );
};

const firstDayOfMonth =
  (new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth(),
    1
  ).getDay() + 6) % 7;

const daysInMonth = new Date(
  calendarMonth.getFullYear(),
  calendarMonth.getMonth() + 1,
  0
).getDate();

const calendarDays = [
  ...Array(firstDayOfMonth).fill(null),
  ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
];
  const activateNearby = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== 'granted') {
      setMessage('Autorise la localisation pour trouver les activités proches.');
      return;
    }

    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    setUserLocation({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    });

    setNearbyEnabled(true);
    setMessage('Position récupérée !');
  } catch (error) {
    setMessage('Impossible de récupérer ta position.');
  }
};

const selectCalendarDay = (day: number) => {
  const selected = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth(),
    day
  );

  const formattedDate = [
    selected.getFullYear(),
    String(selected.getMonth() + 1).padStart(2, '0'),
    String(selected.getDate()).padStart(2, '0'),
  ].join('-');

  setDate(formattedDate);
  setSelectedDay(selected);
  setShowCalendar(false);
};

const userId = session?.user?.id;
  // Catégories où la personne participe (ou organise) déjà : on lui signale les places libres.
  const myCategories = new Set(
    events.filter((e: any) => e.creator_id === userId || memberships.includes(e.id)).map((e) => e.category)
  );
  const freeSuggestions = upcomingEvents
    .filter((e: any) => myCategories.has(e.category) && !e.closed && e.creator_id !== userId && !memberships.includes(e.id)
      && new Date(e.starts_at).getTime() > Date.now())
    .map((event) => ({ event, left: (event.max_participants || 16) - (participantCounts[event.id] || 0) }))
    .filter((item) => item.left > 0)
    .slice(0, 3);

// Nouveau membre pas encore validé par un modérateur.
const [approval, setApproval] = useState<{ userId: string; refused: boolean } | null>(null);
// Accueil : affiche toutes les prochaines activités au lieu des 6 premières.
const [showAllHome, setShowAllHome] = useState(false);

// Requête séparée : en cas d'erreur, personne n'est bloqué.
async function checkApproval() {
  if (!userId) return;
  const { data, error } = await supabase
    .from('profiles')
    .select('approved, refused_at')
    .eq('id', userId)
    .maybeSingle();
  if (error || !data) return;
  setApproval(data.approved ? null : { userId, refused: !!data.refused_at });
}

useEffect(() => {
  checkApproval();
}, [userId]);

const [reliableIds, setReliableIds] = useState<string[]>([]);
useEffect(() => {
  if (!userId || tab !== 'Membres') return;
  supabase.rpc('reliable_members').then(({ data }) => setReliableIds((data || []).map((row: any) => row.member_id)));
}, [userId, tab]);

// La photo est obligatoire : on la demande dès la connexion.
useEffect(() => {
  setPhotoMissing(false);
  setShowPhotoScreen(false);
  setMissingProfile(null);
  if (!userId) return;
  let active = true;
  supabase
    .from('profiles')
    .select('avatar_url, first_name, city, bio')
    .eq('id', userId)
    .maybeSingle()
    .then(({ data, error }) => {
      if (!active || error) return;
      if (!data?.avatar_url) setPhotoMissing(true);
      if (!isProfileComplete(data)) {
        setMissingProfile(data || { first_name: '', city: '', bio: '' });
      }
    });
  return () => {
    active = false;
  };
}, [userId]);
const [endTime, setEndTime] = useState('');
// Heures de fin proposées : toutes les 30 minutes, jusqu'à 8 h après le début.
const endChoices = (start: string) => {
  const [h, m] = start.split(':').map(Number);
  return Array.from({ length: 16 }, (_, i) => {
    const total = (h * 60 + m + (i + 1) * 30) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
  });
};
const tabs: Tab[] = ['Accueil', 'Découvrir', 'Créer', 'Membres', 'Aide', 'Profil'];
// Pas de changement de page si le doigt part d’une case à remplir ou d’une liste qui défile de côté.
function canSwipeFrom(node: any) {
  if (typeof window === 'undefined' || !window.getComputedStyle) return true;
  for (let el = node; el && el.nodeType === 1; el = el.parentElement) {
    if (['INPUT', 'TEXTAREA', 'SELECT', 'VIDEO', 'IFRAME'].includes(el.tagName)) return false;
    if (el.scrollWidth > el.clientWidth + 5 && /(auto|scroll)/.test(window.getComputedStyle(el).overflowX)) return false;
  }
  return true;
}
const FILTER_STYLES: Record<string, { emoji: string; color: string }> = {
  Toutes: { emoji: '✨', color: '#7657E8' },
  Sport: { emoji: '⚽', color: '#16A34A' },
  Culture: { emoji: '🎭', color: '#2563EB' },
  Repas: { emoji: '🍽️', color: '#DC2626' },
  Sorties: { emoji: '🎉', color: '#EA580C' },
  Musique: { emoji: '🎵', color: '#DB2777' },
  Randonnée: { emoji: '🥾', color: '#0F766E' },
  'Bien-être': { emoji: '🧘', color: '#7C3AED' },
  'Autour de moi': { emoji: '📍', color: '#0284C7' },
};
const CREATE_STYLES: Record<string, { emoji: string; color: string }> = {
  Sortie: { emoji: '🎉', color: '#EA580C' },
  Sport: { emoji: '🏃', color: '#16A34A' },
  Football: { emoji: '⚽', color: '#15803D' },
  Culture: { emoji: '🎭', color: '#2563EB' },
  Repas: { emoji: '🍽️', color: '#DC2626' },
  'Bien-être': { emoji: '🧘', color: '#7C3AED' },
  Autre: { emoji: '✨', color: '#7657E8' },
};
const TAB_ICONS: Record<string, string> = {
  Accueil: '🏠',
  Découvrir: '🔍',
  Membres: '👥',
  Aide: '🛟',
  Profil: '👤',
};

  async function openChat(eventId: string) {
  if (!userId) return;

  setSelectedDirectMember(null);
  setSelectedChatTitle('');
  setSelectedChat(eventId);
  setChatLoading(true);
  setChatMessages([]);
  setChatConversationId(null);

  const { data: conversation, error: conversationError } = await supabase
    .from('conversations')
    .select('id')
    .eq('event_id', eventId)
    .single();

  if (conversationError || !conversation) {
    setMessage('Impossible de trouver la conversation.');
    setChatLoading(false);
    return;
  }

  setChatConversationId(conversation.id);

  const { data: messages, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, created_at')
    .eq('conversation_id', conversation.id)
    .order('created_at', { ascending: true });

  if (error) {
    setMessage('Impossible de charger les messages.');
  } else {
    setChatMessages(messages || []);
  }

  setChatLoading(false);
}
  
// Une photo de profil est nécessaire pour participer.
async function hasProfilePhoto() {
  const { data, error } = await supabase
    .from('profiles')
    .select('avatar_url')
    .eq('id', userId)
    .maybeSingle();
  if (error || data?.avatar_url) return true;
  setSelectedChat(null);
  setChatConversationId(null);
  setChatMessages([]);
  setTab('Profil');
  setMessage('Ajoute d’abord une photo de profil pour participer.');
  return false;
}

async function announceEventChange(eventId: string, body: string) {
  const { data: conversation } = await supabase
    .from('conversations')
    .select('id')
    .eq('event_id', eventId)
    .single();
  if (!conversation) return false;
  const { data: inserted, error } = await supabase
    .from('messages')
    .insert({ conversation_id: conversation.id, sender_id: userId, body })
    .select('id')
    .single();
  if (error || !inserted) return false;
  const { error: pushError } = await supabase.functions.invoke('send-push', {
    body: { message_id: inserted.id },
  });
  if (pushError) console.error('Erreur notification REJOINS :', pushError);
  return true;
}

// Un seul envoi à la fois : un deuxième appui sur le bouton est ignoré.
const sendingRef = React.useRef(false);
const [sending, setSending] = useState(false);

async function sendChatMessage() {
  if (sendingRef.current) return;
  sendingRef.current = true;
  setSending(true);
  try {
    await deliverChatMessage();
  } finally {
    sendingRef.current = false;
    setSending(false);
  }
}

async function deliverChatMessage() {
  if (!userId || !chatConversationId || !chatDraft.trim()) return;
  if (!(await hasProfilePhoto())) return;

  const body = chatDraft.trim();
  setMessage('');

  const { data: insertedMessage, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: chatConversationId,
      sender_id: userId,
      body,
    })
    .select('id')
    .single();

  if (error || !insertedMessage) {
    setMessage(error?.message?.includes('MESSAGE_INTERDIT')
      ? 'Message refusé : les propos haineux, racistes et la politique sont interdits sur REJOINS.'
      : 'Impossible d’envoyer le message.');
    await loadChatRequest(chatConversationId);
    return;
  }

  // La case se vide dès que le message est enregistré, sans attendre la notification.
  setChatDraft('');

  const { error: pushError } = await supabase.functions.invoke(
    'send-push',
    {
      body: {
        message_id: insertedMessage.id,
      },
    }
  );

  if (pushError) {
    console.error('Erreur notification REJOINS :', pushError);
  }

  await reloadChat();
}

async function onVoiceSent(messageId: string) {
  await reloadChat();
  await supabase.functions.invoke('send-push', { body: { message_id: messageId } });
}

async function reloadChat() {
  if (selectedDirectMember && chatConversationId) {
    const { data } = await supabase
      .from('messages')
      .select('id, conversation_id, sender_id, body, created_at')
      .eq('conversation_id', chatConversationId)
      .order('created_at', { ascending: true });

    if (data) setChatMessages(data);
  } else if (selectedChat) {
    await openChat(selectedChat);
  }
}

  async function loadDirectMembers() {

  setMembersLoading(true);

  const { data, error } = await supabase.rpc('list_active_members');

  if (error) {

    setMessage('Impossible de charger les membres.');

  } else {

    setDirectMembers(data || []);

  }

  setMembersLoading(false);

}

useEffect(() => {

  if (tab === 'Membres') {

    loadDirectMembers();
    loadBlocks();

  }

}, [tab]);

// Ouverture d'une conversation depuis une notification.
const [notificationConversationId, setNotificationConversationId] = useState<string | null>(
  () => (
    typeof window !== 'undefined' && window.location
      ? new URLSearchParams(window.location.search).get('conversation')
      : null
  )
);

useEffect(() => {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  const onWorkerMessage = (event: MessageEvent) => {
    if (event.data?.type === 'open-conversation') {
      setNotificationConversationId(event.data.conversationId);
    }
  };

  navigator.serviceWorker.addEventListener('message', onWorkerMessage);
  navigator.serviceWorker.startMessages();

  // Au retour dans l'application, ouvre la discussion de la notification touchée.
  const openPending = async () => {
    const store = (globalThis as any).caches;
    if (!store || document.visibilityState !== 'visible') return;
    try {
      const cache = await store.open('rejoins-notification');
      const saved = await cache.match('/pending-conversation');
      if (!saved) return;
      const pending = await saved.json();
      await cache.delete('/pending-conversation');
      if (Date.now() - pending.at < 2 * 60 * 1000) setNotificationConversationId(pending.conversationId);
    } catch {}
  };
  openPending();
  const later = () => { openPending(); setTimeout(openPending, 800); };
  document.addEventListener('visibilitychange', later);
  window.addEventListener('focus', later);

  return () => {
    navigator.serviceWorker.removeEventListener('message', onWorkerMessage);
    document.removeEventListener('visibilitychange', later);
    window.removeEventListener('focus', later);
  };
}, []);

useEffect(() => {
  if (!userId || !notificationConversationId) return;

  openConversationFromNotification(notificationConversationId);
  setNotificationConversationId(null);
  window.history.replaceState(null, '', window.location.pathname);
}, [userId, notificationConversationId]);

// Accusés de lecture de la discussion ouverte.
const readBy = useReads(selectedChat ? chatConversationId : null, userId, chatMessages);
const unread = useUnread(userId, chatConversationId, blockedIds);

async function openConversationFromNotification(conversationId: string) {
  const { data: conversation, error } = await supabase
    .from('conversations')
    .select('event_id')
    .eq('id', conversationId)
    .single();

  if (error || !conversation) {
    setMessage('Impossible de trouver la conversation.');
    return;
  }

  setMessage('');

  if (conversation.event_id) {
    setSelectedDirectMember(null);
    setSelectedChatTitle('');
    await openChat(conversation.event_id);
    return;
  }

  const { data: other } = await supabase
    .from('conversation_members')
    .select('user_id')
    .eq('conversation_id', conversationId)
    .neq('user_id', userId)
    .limit(1)
    .maybeSingle();

  if (!other) {
    setMessage('Impossible d’ouvrir cette conversation.');
    return;
  }

  const { data: members } = await supabase.rpc('list_active_members');
  const member = ((members || []) as DirectMember[]).find(
    (item) => item.member_id === other.user_id
  );

  await openDirectChat(
    member || ({ member_id: other.user_id } as DirectMember)
  );
}

async function viewMember(person: any) {
  if (person.id === userId) {
    setTab('Profil');
    return;
  }
  const { data } = await supabase.rpc('list_active_members');
  const member = ((data || []) as DirectMember[]).find((item) => item.member_id === person.id);
  setViewedCanWrite(!!member);
  setViewedMember(member || ({ ...person, member_id: person.id } as DirectMember));
}

async function openSender(senderId: string) {
  setMessage('');
  const { data, error } = await supabase.rpc('list_active_members');
  const member = ((data || []) as DirectMember[]).find((item) => item.member_id === senderId);
  if (error || !member) {
    setMessage('Impossible d’écrire en privé à cette personne pour le moment.');
    return;
  }
  setChatDraft('');
  await openDirectChat(member);
}

async function openDirectChat(member: DirectMember) {
  setMembersLoading(true);
  setSelectedDirectMember(member);
  setSelectedChat(`direct:${member.member_id}`);
  setSelectedChatTitle(
    [member.first_name, member.last_name].filter(Boolean).join(' ') || 'Membre REJOINS'
  );
  setMessage('');
  setChatMessages([]);
  setChatConversationId(null);

  const { data: conversationId, error } = await supabase.rpc(
    'create_direct_conversation',
    { p_other_user: member.member_id }
  );

  if (error || !conversationId) {
    setMessage('Impossible d’ouvrir cette conversation.');
    setMembersLoading(false);
    return;
  }

  setChatConversationId(conversationId);

  const { data, error: messagesError } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (messagesError) {
    setMessage('Impossible de charger les messages.');
  } else {
    setChatMessages(data || []);
  }

  setMembersLoading(false);
}
  
  async function loadProfile() {
  if (!userId) return;

  const { data, error } = await supabase
    .from('profiles')
    .select('first_name, last_name, city, bio, interests, avatar_url')
    .eq('id', userId)
    .single();

  if (error && error.code !== 'PGRST116') {
    setMessage('Impossible de charger le profil.');
    return;
  }

  if (data) {
    setProfileFirstName(data.first_name || '');
    setProfileLastName(data.last_name || '');
    setProfileCity(data.city || '');
    setProfileBio(data.bio || '');
    setProfileInterests(data.interests || '');
    setProfileAvatarUrl(data.avatar_url || '');
  }
  const { data: extra } = await supabase
    .from('profiles')
    .select('gender')
    .eq('id', userId)
    .maybeSingle();
  setProfileDetails(await loadDetails(userId));
  setProfileGender(extra?.gender || '');
   await loadExternalEvents(data?.city || '');
  }
  async function loadEvents() {
    if (!userId) return;

    setBusy(true);

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('starts_at', { ascending: true });

    if (error) {
      setMessage('Impossible de charger les activités.');
      setBusy(false);
      return;
    }

    setEvents((data || []) as EventItem[]);

    const { data: joined, error: joinedError } = await supabase
      .from('event_members')
      .select('event_id, user_id');

    if (!joinedError && joined) {
      const counts: Record<string, number> = {};

      // La personne qui organise compte parmi les participants.
      const participants: any[] = [...joined];
      (data || []).forEach((item: any) => {
        const alreadyListed = joined.some(
          (row: any) => row.event_id === item.id && row.user_id === item.creator_id
        );
        if (item.creator_id && !alreadyListed) {
          participants.push({ event_id: item.id, user_id: item.creator_id });
        }
      });

      participants.forEach((item: any) => {
        counts[item.event_id] = (counts[item.event_id] || 0) + 1;
      });

      setParticipantCounts(counts);
      setMemberships(
        joined
          .filter((item: any) => item.user_id === userId)
          .map((item: any) => item.event_id)
      );
    
     const participantIds = [...new Set(participants.map((item: any) => item.user_id))];

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, avatar_url')
        .in('id', participantIds);
      
        if (profilesError) setMessage('Erreur profils : ' + profilesError.message);
        const profilesById: Record<string, any> = {};

        (profiles || []).forEach((profile: any) => {
          profilesById[profile.id] = profile;
        });

        const byEvent: Record<string, any[]> = {}; 

        participants.forEach((item: any) => {
          const profile = profilesById[item.user_id];

          if (profile) {
            if (!byEvent[item.event_id]) {
              byEvent[item.event_id] = [];
            }
            byEvent[item.event_id].push(profile);
          }
        });

        setParticipantProfiles(byEvent);
      console.log('PROFILS PAR ACTIVITÉ :', byEvent);
      }
    setBusy(false);
  }
  async function refreshPage() {
    if (refreshing) return;
    setRefreshing(true);
    await Promise.all([
      loadEvents(),
      tab === 'Découvrir' ? loadExternalEvents(area ?? profileCity) : null,
    ]);
    setRefreshing(false);
  }
  async function loadExternalEvents(city: string) {
  const { data, error } = await supabase.functions.invoke('get-events', {
  method: 'POST',
  body: { city },
});

  if (error) {
    console.error('Erreur DATAtourisme :', error);
    return;
  }

  setExternalEvents(data?.objects || []);
 
}

  useEffect(() => {
  loadEvents();
  loadProfile();
}, [userId]);

  async function handleAuth() {
    setMessage('');

    if (!email.trim() || !password.trim()) {
      setMessage('Renseigne ton e-mail et ton mot de passe.');
      return;
    }

    setBusy(true);

    const result = isSignup
      ? await signUp(email.trim(), password, name.trim())
      : await signIn(email.trim(), password);

    setBusy(false);

    if (result.error) {
      setMessage(result.error);
    } else {
      setMessage(result.message || 'Connexion réussie.');
    }
  }
    async function joinEvent(eventId: string) {
    if (!userId) return;

    const event = events.find((item) => item.id === eventId);
    if (!event) return;

    const currentCount = participantCounts[eventId] || 0;
    const maximum = event.max_participants || 16;
    const alreadyJoined = memberships.includes(eventId);

    if (!alreadyJoined && currentCount >= maximum) {
      setMessage('Cette activité est complète.');
      return;
    }

    // Se désinscrire reste possible sans photo.
    if (!alreadyJoined && !(await hasProfilePhoto())) return;

    // Désistement moins d’1 h avant le début (ou pendant) : on le rappelle et on prévient le groupe.
    const start = Date.parse(event.starts_at);
    const end = event.ends_at ? Date.parse(event.ends_at) : start + 3 * 60 * 60 * 1000;
    const late = alreadyJoined && Date.now() > start - 60 * 60 * 1000 && Date.now() < end;
    if (late && typeof window !== 'undefined' && window.confirm &&
      !window.confirm('L’activité commence dans moins d’1 heure (ou a déjà commencé). Les autres comptent sur toi. Te désinscrire et les prévenir ?')) {
      return;
    }

    setBusy(true);
    setMessage('');

    if (alreadyJoined) {
      // Le message part avant la désinscription : ensuite la discussion n'est plus accessible.
      const told = late ? await announceEventChange(eventId, '🚪 Je me désinscris à la dernière minute, je ne pourrai pas venir.') : true;
      const { error } = await supabase
        .from('event_members')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', userId);

      if (error) {
        setMessage('Impossible de quitter cette activité.');
      } else {
        setParticipantProfiles((current) => ({
  ...current,
  [eventId]: (current[eventId] || []).filter(
    (participant) => participant.id !== userId
  ),
}));
        setMemberships((current) => current.filter((id) => id !== eventId));
        setParticipantCounts((current) => ({
          ...current,
          [eventId]: Math.max(0, (current[eventId] || 0) - 1),
        }));
        setMessage(late && told
          ? 'Tu as quitté cette activité. Le groupe est prévenu.'
          : late
          ? 'Tu as quitté cette activité. Le message au groupe n’a pas pu partir : préviens l’organisateur.'
          : 'Tu as quitté cette activité.');
      }
    } else {
      const { error } = await supabase
        .from('event_members')
        .insert({
          event_id: eventId,
          user_id: userId,
        });

      if (error) {
        setMessage('Impossible de rejoindre cette activité.');
      } else {
        setMemberships((current) => [...current, eventId]);
        setParticipantCounts((current) => ({
          ...current,
          [eventId]: (current[eventId] || 0) + 1,
        }));
        setMessage('Tu as rejoint cette activité !');
        await loadEvents();
      }
    }

    setBusy(false);
  }
  async function saveProfile() {
  if (!userId) return;

  if (!isProfileComplete({ first_name: profileFirstName, city: profileCity, bio: profileBio })) {
    setMessage('Le prénom, la ville et la présentation sont obligatoires.');
    return;
  }

  const checked = checkDetails(profileDetails, profileGender);
  if ('error' in checked) {
    setMessage(checked.error);
    return;
  }

  setProfileLoading(true);
  setMessage('');

  const { error } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      first_name: profileFirstName.trim(),
      last_name: profileLastName.trim(),
      city: profileCity.trim(),
      bio: profileBio.trim(),
      interests: profileInterests.trim(),
      avatar_url: profileAvatarUrl,
    }, { onConflict: 'id' });

  setProfileLoading(false);

  if (error) {
    setMessage('Impossible d’enregistrer le profil.');
    return;
  }

  const { error: extraError } = await supabase
    .from('profiles')
    .update({ birth_year: Number(checked.row.birth_date.slice(0, 4)), gender: profileGender })
    .eq('id', userId);
  if (extraError || !(await saveDetails(userId, checked.row))) {
    setMessage('Profil enregistré, mais pas la date de naissance, le pays, le code postal ou le sexe. Réessaie.');
    return;
  }

  setEditingProfile(false);
  setMessage('Ton profil a bien été enregistré !');
}
  
  async function chooseProfilePhoto() {
    if (!userId) return;

    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      setMessage('Autorise l’accès à tes photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    setProfileLoading(true);
    setMessage('');

    try {
      const asset = result.assets[0];
      const response = await fetch(asset.uri);
      await saveAvatar(await response.blob());
    } catch (error: any) {
      setMessage(error?.name === 'NoFace' ? error.message : 'Erreur photo : ' + String(error));
    }

    setProfileLoading(false);
  }

  async function saveAvatar(blob: Blob) {
    // Sans visage bien cadré, la photo est refusée : il faut recommencer.
    const face = await locateFace(blob);
    if (!face) {
      const noFace = new Error(
        'Photo refusée : mets ta tête entière au milieu du cadre, assez près, face à la lumière, et réessaie.'
      );
      noFace.name = 'NoFace';
      throw noFace;
    }

    // L'arrière-plan est flouté avant l'envoi : la photo d'origine reste sur le téléphone.
    const photo = face === 'unknown' ? blob : await blurBackground(blob, face);

    // Nom fixe : une seule photo par personne, sans sous-dossier.
    const filePath = `${userId}/avatar.jpg`;

    const { error } = await supabase.storage
      .from('Avatars')
      .upload(filePath, photo, {
        contentType: photo.type || 'image/jpeg',
        upsert: true,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from('Avatars')
      .getPublicUrl(filePath);

    // Le paramètre évite que l'ancienne photo reste affichée (cache).
    const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;
    // La photo est enregistrée tout de suite dans le profil.
    const { error: saveError } = await supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl })
      .eq('id', userId);
    if (saveError) throw saveError;
    setProfileAvatarUrl(avatarUrl);
    setPhotoMissing(false);
    setShowPhotoScreen(false);
    setMessage('Photo ajoutée !');
  }

  async function enablePushNotifications() {
    if (!userId) {
      setMessage('Connecte-toi pour activer les notifications.');
      return;
    }

    try {
      if (
        typeof window === 'undefined' ||
        !('serviceWorker' in navigator) ||
        typeof Notification === 'undefined' ||
        typeof PushManager === 'undefined'
      ) {
        setMessage(needsInstall()
          ? 'Sur iPhone, ajoute d’abord REJOINS à l’écran d’accueil : bouton Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite la nouvelle icône.'
          : 'Les notifications ne sont pas disponibles sur cet appareil.');
        return;
      }

      const vapidPublicKey =
        process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;

      if (!vapidPublicKey) {
        setMessage('Configuration des notifications manquante.');
        return;
      }

      let permission = Notification.permission;

      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }

      if (permission !== 'granted') {
        setMessage('Autorise les notifications dans les réglages de ton iPhone.');
        return;
      }

      const registration = await navigator.serviceWorker.ready;

      let subscription =
        await registration.pushManager.getSubscription();

      // Un abonnement créé avec une ancienne clé est refusé à l'envoi : on le remplace.
      if (subscription) {
        const currentKey = urlBase64ToUint8Array(vapidPublicKey);
        const usedKey = new Uint8Array(
          subscription.options.applicationServerKey || new ArrayBuffer(0)
        );
        const sameKey =
          usedKey.length === currentKey.length &&
          usedKey.every((value, index) => value === currentKey[index]);

        if (!sameKey) {
          await supabase
            .from('push_subscriptions')
            .delete()
            .eq('endpoint', subscription.endpoint);
          await subscription.unsubscribe();
          subscription = null;
        }
      }

      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey:
            urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
        });
      }

      const subscriptionData = subscription.toJSON();
      const p256dh = subscriptionData.keys?.p256dh;
      const auth = subscriptionData.keys?.auth;

      if (!subscription.endpoint || !p256dh || !auth) {
        setMessage('Impossible de créer l’abonnement aux notifications.');
        return;
      }

      const { data: existing } = await supabase
        .from('push_subscriptions')
        .select('id')
        .eq('endpoint', subscription.endpoint)
        .maybeSingle();

      if (!existing) {
        const { error } = await supabase
          .from('push_subscriptions')
          .insert({
            user_id: userId,
            endpoint: subscription.endpoint,
            p256dh,
            auth,
          });

        if (error) throw error;
      }

      setMessage('Notifications activées sur cet appareil !');
    } catch (error) {
      console.error('Erreur notifications REJOINS :', error);
      setMessage(
        'Impossible d’activer les notifications. Ferme l’application, rouvre-la et réessaie.'
      );
    }
  }
  async function createEvent() {
    if (!userId) return;
    if (!(await hasProfilePhoto())) return;

    if (!title.trim() || !date.trim() || !time.trim() || !endTime) {
      setMessage('Ajoute un titre, une date, une heure de début et une heure de fin.');
      return;
    }

    const maximum = Number(maxParticipants);

    if (!Number.isInteger(maximum) || maximum < 2) {
      setMessage('Il faut au moins 2 personnes : toi et une autre.');
      return;
    }

    const [year, month, day] = date.split('-').map(Number);
const [hours, minutes] = time.split(':').map(Number);

const startDate = new Date(year, month - 1, day, hours, minutes);

if (
  !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
  !Number.isInteger(day) ||
  !Number.isInteger(month) ||
  !Number.isInteger(year) ||
  !Number.isInteger(hours) ||
  !Number.isInteger(minutes) ||
  month < 1 ||
  month > 12 ||
  day < 1 ||
  day > 31 ||
  hours < 0 ||
  hours > 23 ||
  minutes < 0 ||
  minutes > 59 ||
  startDate.getDate() !== day ||
  startDate.getMonth() !== month - 1 ||
  startDate.getFullYear() !== year
) {
  setMessage('Vérifie la date et l’heure.');
  return;
}

    if (Number.isNaN(startDate.getTime()) || startDate <= new Date()) {
      setMessage('Choisis une date et une heure dans le futur.');
      return;
    }

    setBusy(true);
    setMessage('');

    // Lieu précis s'il est trouvé dans la bonne ville, sinon centre de la ville.
    const town = (placeCity || profileCity).trim();
    const sameTown = (a: string) =>
      a.toLowerCase().replace(/[-\s]+/g, ' ') === town.toLowerCase().replace(/[-\s]+/g, ' ');
    let location = await geocodePlace(`${place.trim()} ${town}`.trim());
    if (town && (!location || !sameTown(location.city))) {
      location = await geocodePlace(town, 'index=address&type=municipality');
    }

    const { data: created, error } = await supabase.from('events').insert({
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
      creator_id: userId,
      title: title.trim(),
      category,
      description: description.trim(),
      starts_at: startDate.toISOString(),
      place_name: (sameTown(place.trim()) ? [town] : [place.trim(), town]).filter(Boolean).join(', '),
      wheelchair_accessible: accessible,
      max_participants: maximum,
    }).select('id').single();

    if (created) {
      // Une fin « avant » le début veut dire le lendemain (activité de nuit).
      const [endHour, endMinute] = endTime.split(':').map(Number);
      const endDate = new Date(startDate);
      endDate.setHours(endHour, endMinute, 0, 0);
      if (endDate <= startDate) endDate.setDate(endDate.getDate() + 1);
      await supabase.from('events').update({ ends_at: endDate.toISOString() }).eq('id', created.id);
      // Prévient les membres habitués à ce type d'activité (sans bloquer la publication).
      supabase.functions.invoke('notify-activity', { body: { event_id: created.id } }).catch(() => {});
    }

    setBusy(false);

    if (error) {
  console.log('ERREUR CRÉATION ACTIVITÉ :', error);
  if (error.message.includes('ACTIVITE_INTERDITE')) {
    const refus = 'Activité refusée : elle contient un sujet interdit sur REJOINS (violence, haine, politique, mineurs, sexe, drogue, armes, argent, vente, recherche de service…).';
    setMessage(refus);
    if (typeof window !== 'undefined' && window.alert) window.alert(refus);
  } else if (error.message.includes('TROP_ACTIVITES')) {
    const limite = 'Tu as déjà créé 3 activités depuis 24 heures. Réessaie demain.';
    setMessage(limite);
    if (typeof window !== 'undefined' && window.alert) window.alert(limite);
  } else {
    setMessage(error.message);
  }
  return;
}

    setTitle('');
    setDescription('');
    setDate('');
    setTime('');
    setEndTime('');
    setPlace('');
    setPlaceCity('');
    setAccessible(false);
    setMaxParticipants('');

    setMessage(
      location
        ? `Ton activité a bien été créée ! Lieu repéré : ${location.city || 'oui'}.`
        : 'Ton activité a été créée, mais le lieu n’a pas été localisé : elle n’apparaîtra pas dans « Autour de moi ».'
    );
    setTab('Découvrir');
    loadEvents();
  }

  useEffect(() => {
    if (!selectedChat || chatLoading) return;
    stickToEnd.current = Date.now() + 3000;
    const toEnd = () => chatScrollRef.current?.scrollToEnd({ animated: false });
    // Plusieurs passages : photos et vocaux prennent leur place un peu après le texte.
    const timers = [0, 80, 300, 900].map((delay) => setTimeout(toEnd, delay));
    return () => timers.forEach(clearTimeout);
  }, [selectedChat, chatLoading, chatMessages.length]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#A78BFA" />
        <Text style={styles.muted}>Chargement de REJOINS...</Text>
      </View>
    );
  }

  if (!supabaseConfigured) {
    return (
      <View style={styles.center}>
        <Text style={styles.logo}>REJOINS</Text>
        <Text style={styles.heading}>Configuration nécessaire</Text>
        <Text style={styles.muted}>
          La connexion à la base de données n'est pas configurée.
        </Text>
      </View>
    );
  }

  if (!session) {
    if (showWelcome) {
      return (
        <SafeAreaView style={styles.container}>
          <Welcome styles={styles} onSignup={() => leaveWelcome(true)} onLogin={() => leaveWelcome(false)} />
        </SafeAreaView>
      );
    }

    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.authContainer}>
          <Image
            source={{ uri: '/icon-512.png' }}
            style={styles.authHero}
            accessibilityLabel="Trois amis souriants"
          />
          <Text style={[styles.logo, styles.authBrand]}>REJOINS</Text>
          <Text style={[styles.subtitle, styles.authSlogan]}>
            Il y a du monde dehors.
          </Text>
          <View style={styles.authChips}>
            {[
              ['⚽ Sport', '#1F9D6B'],
              ['🍽️ Repas', '#D9772B'],
              ['🎵 Musique', '#C2458F'],
              ['🥾 Balades', '#2F7FC1'],
              ['🎨 Culture', '#7C5CE0'],
            ].map(([label, color]) => (
              <Text key={label} style={[styles.authChip, { backgroundColor: color }]}>
                {label}
              </Text>
            ))}
          </View>
          <Text style={[styles.heading, styles.authHeading]}>
            {isSignup ? 'Créer un compte' : 'Bienvenue !'}
          </Text>

          {isSignup && (
           <TextInput
              style={styles.input}
              placeholder="Ton prénom"
              placeholderTextColor="#85849A"
              value={name}
              onChangeText={setName}
            />
          )}

          <TextInput
            style={styles.input}
            placeholder="Adresse e-mail"
            placeholderTextColor="#85849A"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
          />

          <View style={{ position: 'relative', marginBottom: 13 }}>
  <TextInput
    style={[styles.input, { marginBottom: 0, paddingRight: 55 }]}
    placeholder="Mot de passe"
    placeholderTextColor="#85849A"
    value={password}
    onChangeText={setPassword}
    secureTextEntry={!showPassword}
  />

  <TouchableOpacity
    onPress={() => setShowPassword(!showPassword)}
    style={{ position: 'absolute', right: 15, top: 15 }}
  >
    <Text style={{ color: '#5B3DD1', fontSize: 18 }}>
      {showPassword ? '◉̸' : '◉'}
    </Text>
  </TouchableOpacity>
</View>

          {isSignup ? (
            <Text style={[styles.subtitle, { fontSize: 15 }]}>
              En créant un compte, tu confirmes avoir 18 ans ou plus. Lis la politique de confidentialité ci-dessous.
            </Text>
          ) : null}

          {message ? <Text style={styles.message}>{message}</Text> : null}

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={handleAuth}
            disabled={busy}
          >
            <Text style={styles.primaryButtonText}>
              {busy
                ? 'Patiente...'
                : isSignup
                  ? 'Créer mon compte'
                  : 'Me connecter'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setIsSignup(!isSignup);
              setMessage('');
            }}
          >
            <Text style={styles.link}>
              {isSignup
                ? 'J’ai déjà un compte'
                : 'Créer un nouveau compte'}
            </Text>
          </TouchableOpacity>
          {!isSignup && <ForgotPassword initialEmail={email} styles={styles} />}
          <TouchableOpacity onPress={() => setShowWelcome(true)}>
            <Text style={styles.link}>✨ C’est quoi REJOINS ?</Text>
          </TouchableOpacity>
          <PrivacyPolicy />
        </ScrollView>
      </SafeAreaView>
    );
  }

  

// Titre et séparation d'une partie de « Découvrir » ; rien si la partie est vide.
// Descend tout seul jusqu'aux sorties après le choix d'une ville. Faux s'il n'y en a aucune à montrer.
function scrollToOutings() {
  return new Promise<boolean>((resolve) => setTimeout(() => {
    const web: any = globalThis;
    const target = web.document?.getElementById('sorties');
    const page: any = (pageRef.current as any)?.getScrollableNode?.();
    if (target && page) {
      const top = page.scrollTop + target.getBoundingClientRect().top - page.getBoundingClientRect().top;
      page.scrollTo({ top, behavior: 'smooth' });
    }
    resolve(!!target);
  }, 300));
}

// Ferme la discussion et revient à l'accueil, ou à la fiche de l'activité.
function leaveChat(activityId?: string) {
  setMessage('');
  setSelectedChat(null);
  setChatConversationId(null);
  setChatMessages([]);
  if (!activityId) {
    setTab('Accueil');
    return;
  }
  setSearchQuery('');
  setSelectedCategory('Toutes');
  setNearbyEnabled(false);
  setTab('Découvrir');
  // Attend que la page soit affichée avant de descendre jusqu'à l'activité.
  setTimeout(() => {
    const web: any = globalThis;
    web.document?.getElementById(`activite-${activityId}`)?.scrollIntoView({ block: 'start' });
  }, 400);
}

// Nombre de résultats affichés, pour dire clairement quand une recherche ne trouve rien.
let shownResults = 0;
function renderSection(title: string, text: string, color: string, items: any[], anchor?: string) {
  if (!items.length) return null;
  shownResults += items.length;
  return (
    <View nativeID={anchor || (title.includes('Sorties') ? 'sorties' : undefined)}>
      {/* Bandeau épais et teinté : on voit où commence chaque partie. */}
      <View style={{ borderTopWidth: 10, borderTopColor: color, borderRadius: 14, backgroundColor: `${color}22`, padding: 14, marginTop: 30, marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {title.startsWith('👥 ') ? <MembersIcon size={22} /> : null}
          <Text style={{ color: '#211A3D', fontSize: 20, fontWeight: '900', flexShrink: 1 }}>{title.replace('👥 ', '')}</Text>
        </View>
        <Text style={{ color: '#3D3857', fontSize: 15, marginTop: 4 }}>{text}</Text>
      </View>
      {items}
    </View>
  );
}

function renderEvent(event: EventItem) {

  const joined = memberships.includes(event.id);

  const count = participantCounts[event.id] || 0;

  const maximum = event.max_participants || 16;

  const full = count >= maximum && !joined;

  const photo = photoFor(event);

  return (

    <View key={event.id} nativeID={`activite-${event.id}`} style={styles.eventCard}>

      <ImageBackground

        source={{ uri: photo }}

        style={[styles.eventPhoto, { height: 115 }]}

        imageStyle={styles.eventPhotoImage}

      >

        <View
          style={{
            alignSelf: 'flex-start',
            backgroundColor: (CREATE_STYLES[event.category] || CREATE_STYLES.Autre).color,
            borderRadius: 999,
            paddingVertical: 7,
            paddingHorizontal: 14,
            margin: 8,
          }}
        >
          <Text style={styles.photoCategory}>
            {(CREATE_STYLES[event.category] || CREATE_STYLES.Autre).emoji} {event.category}
          </Text>
        </View>

      </ImageBackground>

      <View style={[styles.eventBody, { padding: 12 }]}>

        <Text style={[styles.eventTitle, { marginBottom: 3 }]}>{event.title}</Text>

        {event.description ? (

          <Text style={[styles.eventDescription, { marginBottom: 6 }]}>

            {event.description}

          </Text>

        ) : null}

        <View style={{ backgroundColor: '#F3F1FB', borderRadius: 14, paddingHorizontal: 12, paddingTop: 0, paddingBottom: 8 }}>
        <Text style={styles.eventInfo}>
  🗓️ {new Date(event.starts_at).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}
  {' · '}
  {new Date(event.starts_at).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })}
  {event.ends_at ? ` – ${new Date(event.ends_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
</Text>

        {event.place_name ? (

          <Text style={styles.eventInfo}>📍 {event.place_name}</Text>

        ) : null}
        </View>

        {joined || event.creator_id === userId ? (
          <Text style={{ color: '#4C28A0', fontSize: 16, fontWeight: '800', marginTop: 8 }}>
            📵 Profite du moment : garde ton téléphone dans la poche, seulement pour les urgences.
          </Text>
        ) : null}

        <RouteButtons address={event.place_name} styles={{ ...styles, secondaryButton: [styles.secondaryButton, { paddingVertical: 9, marginTop: 6, marginBottom: 0 }] }} />

        {event.wheelchair_accessible ? (

          <Text style={styles.eventInfo}>♿ Accessible en fauteuil</Text>

        ) : null}

        <View style={[styles.capacityRow, { marginTop: 8, marginBottom: 5 }]}>

          <Text style={styles.capacityText}>

            {count} / {maximum} participants

          </Text>

          <Text
  style={[
    styles.capacityText,
    {
      fontWeight: '900',
      color: count >= maximum ? '#F87171' : '#5B3DD1',
      fontSize: 16,
    },
  ]}
>
  {count >= maximum ? 'COMPLET' : maximum - count > 1 ? `${maximum - count} places restantes` : '1 place restante'}
</Text>

        </View>

        <View style={[styles.progressBackground, { marginBottom: 2 }]}>

          <View

            style={[

              styles.progressFill,

              { width: `${Math.min(100, (count / maximum) * 100)}%` },

            ]}

          />

        </View>

        {(() => {
          const organizer = (participantProfiles[event.id] || []).find((person: any) => person.id === event.creator_id);
          return <Organizer person={organizer} isMe={event.creator_id === userId} onPress={() => viewMember(organizer)} />;
        })()}

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>

          {(participantProfiles[event.id] || []).filter((person: any) => person.id !== event.creator_id).map((participant: any) => {
  const name =
    [participant.first_name, participant.last_name]
      .filter(Boolean)
      .join(' ') || 'Membre';

  const initials = name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <TouchableOpacity
      key={participant.id}
      onPress={() => viewMember(participant)}
      accessibilityLabel={`Voir le profil de ${name}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F1FB',
        borderRadius: 24,
        paddingVertical: 4,
        paddingHorizontal: 8,
        marginRight: 8,
        marginBottom: 4,
      }}
    >
      {participant.avatar_url ? (
        <Image
          source={{ uri: participant.avatar_url }}
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            marginRight: 8,
          }}
        />
      ) : (
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: '#7657E8',
            justifyContent: 'center',
            alignItems: 'center',
            marginRight: 9,
          }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>
            {initials}
          </Text>
        </View>
      )}

      <Text style={{ color: '#211A3D', fontWeight: '700' }}>
        {name}
      </Text>
    </TouchableOpacity>
  );
})}
        </View>
        
        {event.closed ? (
          <View style={{ backgroundColor: '#FEE2E2', borderRadius: 14, padding: 14, alignItems: 'center', marginTop: 8 }}>
            <Text style={{ color: '#991B1B', fontWeight: '900', fontSize: 16 }}>🔒 INSCRIPTIONS CLOSES</Text>
          </View>
        ) : null}

        {event.creator_id === userId || (event.closed && !joined) ? null : (
<TouchableOpacity
  style={[
    {
      padding: 11,
      borderRadius: 14,
      alignItems: 'center',
      marginTop: 6,
      backgroundColor: full
        ? '#D9D7E3'
        : joined
        ? '#F3F1FB'
        : '#7657E8',
      borderWidth: joined ? 1 : 0,
      borderColor: '#A78BFA',
    },
  ]}
  onPress={() => joinEvent(event.id)}
  disabled={busy || full}
>
  <Text
    style={{
      color: full || joined ? '#211A3D' : '#FFFFFF',
      fontSize: 17,
      fontWeight: '900',
    }}
  >
    {full
      ? 'ACTIVITÉ COMPLÈTE'
      : joined
      ? '✓ TU PARTICIPES · SE DÉSINSCRIRE'
      : '＋ REJOINDRE CETTE ACTIVITÉ'}
  </Text>
</TouchableOpacity>
)}

        {/* La discussion est réservée aux participants. */}
        {joined || event.creator_id === userId ? (
        <TouchableOpacity

          style={{ backgroundColor: '#7657E8', borderRadius: 999, paddingVertical: 11, alignItems: 'center', marginTop: 6 }}

          onPress={() => openChat(event.id)}

        >

          <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 17 }}>

            💬 Discussion de l’activité

          </Text>

        </TouchableOpacity>
        ) : (
          <Text style={{ color: '#4C28A0', backgroundColor: '#EFECFC', borderRadius: 14, padding: 12, marginTop: 6, fontSize: 15, fontWeight: '800', textAlign: 'center' }}>
            💬 Rejoins l’activité pour accéder à sa discussion.
          </Text>
        )}

        {userId && event.creator_id !== userId ? (
          <ActivitySafety styles={styles} userId={userId} event={event} onRemoved={loadEvents} />
        ) : null}

        {event.creator_id === userId && cancelEventId !== event.id && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, marginRight: 8 }}>
              <CloseEvent styles={styles} event={event} onChanged={loadEvents} />
            </View>
            <TouchableOpacity
              style={[styles.secondaryButton, { flex: 1, paddingVertical: 10, paddingHorizontal: 6, marginTop: 6, marginBottom: 0 }]}
              onPress={() => setEditEventId(editEventId === event.id ? null : event.id)}
            >
              <Text style={styles.secondaryButtonText}>
                {editEventId === event.id ? '✕ Fermer' : '✏️ Modifier'}
              </Text>
            </TouchableOpacity>
            </View>
            {editEventId === event.id ? (
              <EditEvent
                event={event}
                count={count}
                styles={styles}
                geocode={geocodePlace}
                onSaved={async (news) => {
                  setEditEventId(null);
                  const told = news ? await announceEventChange(event.id, news) : true;
                  setMessage(
                    told
                      ? 'Ton activité a été modifiée ✅'
                      : 'Activité modifiée, mais les participants n’ont pas été prévenus : écris-leur dans la discussion.'
                  );
                  await loadEvents();
                }}
              />
            ) : null}
          </View>
        )}

        {event.creator_id === userId && (
          cancelEventId === event.id ? (
            <View>
              <Text style={styles.muted}>
                Annuler cette activité ? Elle sera supprimée, avec sa discussion.
              </Text>
              <TouchableOpacity
                style={[styles.primaryButton, { backgroundColor: '#B91C1C' }]}
                onPress={() => cancelEvent(event.id)}
                disabled={cancellingEvent}
              >
                <Text style={styles.primaryButtonText}>
                  {cancellingEvent ? 'Patiente...' : 'Oui, annuler l’activité'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setCancelEventId(null)}
              >
                <Text style={styles.secondaryButtonText}>Non, la garder</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={{ paddingTop: 12, paddingBottom: 4, alignItems: 'center' }}
              onPress={() => setCancelEventId(event.id)}
            >
              <Text style={{ color: '#B91C1C', fontWeight: '700' }}>
                Annuler mon activité
              </Text>
            </TouchableOpacity>
          )
        )}

      </View>

    </View>

  );

}
  function renderContent() {
    
if (tab === 'Accueil') {
  const categories = [
    {
      name: 'Sorties',
      emoji: '🎉',
      color: 'rgba(234,88,12,0.82)',
      photo: PHOTO_BY_CATEGORY.Sortie.replace('w=1000', 'w=700'),
    },
    {
      name: 'Sport',
      emoji: '⚽',
      color: 'rgba(22,163,74,0.82)',
      photo: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=700',
    },
    {
      name: 'Culture',
      emoji: '🎭',
      color: 'rgba(37,99,235,0.82)',
      photo: '/culture-groupe.jpg',
    },
    {
      name: 'Repas',
      emoji: '🍽️',
      color: 'rgba(220,38,38,0.82)',
      photo: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=700',
    },
  ];

  return (
    <View>
      {userId ? (
        <MyChats styles={{ ...styles, secondaryButton: [styles.secondaryButton, { paddingVertical: 10, marginTop: 0 }] }} userId={userId} blockedIds={blockedIds} onOpen={setNotificationConversationId} />
      ) : null}
      {unread.length > 0 ? (
        <View style={[styles.eventCard, { padding: 16, borderColor: '#EF4444', borderWidth: 2 }]}>
          <Text style={styles.eventTitle}>💬 Nouveaux messages</Text>
          {unread.map((item) => (
            <TouchableOpacity
              key={item.conversationId}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}
              onPress={() => setNotificationConversationId(item.conversationId)}
            >
              <Text style={{ flex: 1, color: '#211A3D', fontSize: 17, fontWeight: '700' }}>{item.title}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.count}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}

      <InstallHint />

      <View
        style={{
          borderRadius: 22,
          overflow: 'hidden',
          marginBottom: 8,
        }}
      >
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1758272133786-ee98adcc6837?w=1200',
          }}
          style={{ width: '100%', height: 148 }}
          resizeMode="cover"
        />
        <View style={{
          backgroundColor: '#4C28A0',
          paddingVertical: 8,
          paddingHorizontal: 16,
        }}>
          <Text style={{
            color: '#FFFFFF',
            fontSize: 23,
            fontWeight: '900',
          }}>
            Bienvenue sur REJOINS{'\u00a0'}!
          </Text>
          <Text style={{ color: '#FFE08A', fontSize: 19, fontWeight: '900', marginTop: 2 }}>
            ✨ Profiter de la vie en activité
          </Text>
          <Text style={{
            color: '#FFFFFF',
            fontSize: 17,
            marginTop: 4,
            marginBottom: 2,
          }}>
            Toutes les rencontres, toutes les générations, toutes les cultures.
          </Text>
        </View>
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 0, marginBottom: 10 }]}>
        Que souhaites-tu faire ?
      </Text>

      <View style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
      }}>
        {categories.map((item) => (
          <TouchableOpacity
            key={item.name}
            onPress={() => {
              setSearchQuery('');
              setNearbyEnabled(false);
              setSelectedCategory(item.name);
              setTab('Découvrir');
            }}
            style={{
              width: '48%',
              height: 100,
              marginBottom: 10,
              borderRadius: 16,
              overflow: 'hidden',
            }}
          >
            <ImageBackground
              source={{ uri: item.photo }}
              style={{
                flex: 1,
                justifyContent: 'flex-end',
              }}
            >
              <View style={{
                // Même bande sombre pour toutes les catégories : plus sobre.
                backgroundColor: 'rgba(33,26,61,0.65)',
                paddingVertical: 6,
                paddingHorizontal: 12,
              }}>
                <Text style={{
                  color: '#FFFFFF',
                  fontSize: 17,
                  fontWeight: '900',
                }}>
                  {item.emoji} {item.name}
                </Text>
              </View>
            </ImageBackground>
          </TouchableOpacity>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={styles.sectionTitle}>
          Les prochaines activités
        </Text>
        <TouchableOpacity style={{ paddingVertical: 8, paddingHorizontal: 4 }} onPress={refreshPage} disabled={refreshing}>
          <Text style={{ color: '#5B3DD1', fontWeight: '800', fontSize: 16 }}>{refreshing ? '🔄 …' : '🔄 Actualiser'}</Text>
        </TouchableOpacity>
      </View>

      {/* Résumé court : la fiche complète s'ouvre dans « Découvrir ». */}
      {/* Agenda serré : une ligne par activité, regroupées par jour. */}
      {(showAllHome ? upcomingEvents : upcomingEvents.slice(0, 6)).map((event, index, list) => {
        const left = (event.max_participants || 16) - (participantCounts[event.id] || 0);
        const start = new Date(event.starts_at);
        const day = start.toDateString();
        const firstOfDay = index === 0 || new Date(list[index - 1].starts_at).toDateString() !== day;
        const dayLabel = day === new Date().toDateString()
          ? 'Aujourd’hui'
          : day === new Date(Date.now() + 24 * 60 * 60 * 1000).toDateString()
          ? 'Demain'
          : start.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
        const places = left > 0 ? `${left} ${left > 1 ? 'places\nrestantes' : 'place\nrestante'}` : 'Complet';
        const status = event.creator_id === userId ? `⭐ ${places}` : memberships.includes(event.id) ? `✓ Inscrit\n${places}` : event.closed && left > 0 ? '🔒 Clos' : places;
        // La ville est à côté de l'heure, l’adresse en dessous, sur deux lignes au plus.
        const town = event.place_name ? event.place_name.split(',').pop()?.trim() : '';
        const address = event.place_name ? event.place_name.split(',').slice(0, -1).join(',').trim() : '';
        return (
          <View key={event.id}>
            {firstOfDay ? (
              <Text style={{ color: '#4C28A0', fontSize: 16, fontWeight: '900', marginTop: 8, marginBottom: 6, textTransform: 'capitalize' }}>{dayLabel}</Text>
            ) : null}
            <TouchableOpacity
              onPress={() => leaveChat(event.id)}
              accessibilityLabel={`Voir l’activité ${event.title}`}
              style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: '#7657E8', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, marginBottom: 6 }}
            >
              <Image
                source={{ uri: photoFor(event).replace('w=1000', 'w=200') }}
                style={{ width: 58, height: 58, borderRadius: 10, marginRight: 10 }}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: '#211A3D', fontSize: 18, fontWeight: '900' }} numberOfLines={1}>{event.title}</Text>
                <Text style={{ color: '#211A3D', fontSize: 15 }} numberOfLines={1}>
                  {start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}{town ? ` · ${town}` : ''}
                </Text>
                {address ? (
                  <Text style={{ color: '#514C6B', fontSize: 14 }} numberOfLines={2}>📍 {address}</Text>
                ) : null}
              </View>
              <Text style={{ color: '#4C28A0', fontSize: 15, fontWeight: '900', marginLeft: 8, textAlign: 'right' }}>{status}</Text>
              <Text style={{ color: '#5B3DD1', fontSize: 22, marginLeft: 8 }}>›</Text>
            </TouchableOpacity>
          </View>
        );
      })}
      {upcomingEvents.length > 6 ? (
        <TouchableOpacity style={styles.secondaryButton} onPress={() => setShowAllHome(!showAllHome)}>
          <Text style={styles.secondaryButtonText}>
            {showAllHome ? 'Réduire ▲' : upcomingEvents.length === 7 ? 'Voir 1 autre activité ▼' : `Voir les ${upcomingEvents.length - 6} autres activités ▼`}
          </Text>
        </TouchableOpacity>
      ) : null}
      {upcomingEvents.length === 0 ? (
        <Text style={[styles.muted, { marginBottom: 12 }]}>
          Aucune activité pour le moment. Touche « Créer » en bas pour en proposer une !
        </Text>
      ) : null}

      {/* Conseil, tout en bas de l’accueil : le symbole à gauche, le titre puis le conseil. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFECFC', borderRadius: 14, paddingVertical: 8, paddingHorizontal: 12, marginBottom: 8 }}>
        <Text style={{ fontSize: 34, marginRight: 12 }}>📵</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#4C28A0', fontSize: 18, fontWeight: '900' }}>Profite du moment</Text>
          <Text style={{ color: '#2F2950', fontSize: 15, lineHeight: 20, marginTop: 2 }}>
            Garde ton téléphone dans la poche, seulement pour les urgences.
          </Text>
        </View>
      </View>
    </View>
  );
}

    if (tab === 'Découvrir') {
      return (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={[styles.heading, { marginBottom: 0 }]}>Découvrir</Text>
            <TouchableOpacity
              style={{ paddingVertical: 8, paddingHorizontal: 4 }}
              onPress={() => {
                loadEvents();
                loadExternalEvents(area ?? profileCity);
              }}
            >
              <Text style={{ color: '#5B3DD1', fontWeight: '800' }}>🔄 Actualiser</Text>
            </TouchableOpacity>
          </View>

<View
  style={{
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F1FB',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#7657E8',
    marginTop: 8,
    marginBottom: 8,
    paddingRight: 12,
  }}
>
  <TextInput {...KEYBOARD}
    placeholder="🔍 Une activité ou une ville…"
    placeholderTextColor="#9CA3AF"
    value={searchQuery}
    onChangeText={setSearchQuery}
    style={{
      flex: 1,
      color: '#211A3D',
      padding: 12,
      fontSize: 17,
    }}
  />

  {searchQuery.length > 0 ? (
    <TouchableOpacity onPress={() => setSearchQuery('')}>
      <Text style={{ color: '#211A3D', fontSize: 20, fontWeight: '900' }}>
        ✕
      </Text>
    </TouchableOpacity>
  ) : null}
</View>


<CityPicker
  styles={styles}
  area={area}
  homeCity={profileCity}
  query={searchQuery}
  clearQuery={() => setSearchQuery('')}
  onChoose={async (next, query) => {
    setArea(next);
    setExternalEvents([]);
    // « Autour de moi » cacherait les sorties d'une autre ville.
    setNearbyEnabled(false);
    setSelectedCategory('Toutes');
    await loadExternalEvents(query ?? profileCity);
    return scrollToOutings();
  }}
/>
{/* Deux boutons seulement ; la liste des types s’ouvre à la demande. */}
<View style={{ flexDirection: 'row', gap: 8, marginTop: 6, marginBottom: 6 }}>
  {([
    ['📍 Près de moi', selectedCategory === 'Autour de moi', () => {
      setShowTypes(false);
      if (selectedCategory === 'Autour de moi') {
        setNearbyEnabled(false);
        setSelectedCategory('Toutes');
      } else {
        setSelectedCategory('Autour de moi');
        activateNearby();
      }
    }],
    [
      `${selectedCategory === 'Toutes' || selectedCategory === 'Autour de moi' ? 'Type d’activité' : `${FILTER_STYLES[selectedCategory]?.emoji || ''} ${selectedCategory}`} ${showTypes ? '▲' : '▼'}`,
      selectedCategory !== 'Toutes' && selectedCategory !== 'Autour de moi',
      () => setShowTypes(!showTypes),
    ],
  ] as [string, boolean, () => void][]).map(([label, active, onPress], index) => (
    <TouchableOpacity
      key={index}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={{ flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: '#7657E8', backgroundColor: active ? '#4C28A0' : '#FFFFFF' }}
    >
      <Text numberOfLines={1} style={{ color: active ? '#FFFFFF' : '#211A3D', fontWeight: '800', fontSize: 16 }}>{label}</Text>
    </TouchableOpacity>
  ))}
</View>
{showTypes ? (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 6, marginBottom: 6 }}>
    {['Toutes', 'Sport', 'Culture', 'Repas', 'Sorties', 'Musique', 'Randonnée', 'Bien-être'].map((category) => {
      const active = selectedCategory === category;
      return (
        <TouchableOpacity
          key={category}
          accessibilityRole="button"
          accessibilityState={{ selected: active }}
          onPress={() => {
            setNearbyEnabled(false);
            setSelectedCategory(category);
            setShowTypes(false);
          }}
          style={{ width: '48.5%', flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12, borderWidth: 2, borderColor: FILTER_STYLES[category].color, backgroundColor: active ? FILTER_STYLES[category].color : '#FFFFFF' }}
        >
          <Text style={{ fontSize: 18 }}>{FILTER_STYLES[category].emoji}</Text>
          <Text style={{ color: active ? '#FFFFFF' : '#211A3D', fontWeight: '800', fontSize: 16 }}>{category}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
) : null}

{busy ? <ActivityIndicator color="#A78BFA" /> : null}

{upcomingEvents.length === 0 && externalEvents.length === 0 && !busy ? (
  <Text style={styles.muted}>
    Aucune activité pour le moment. Tu peux en créer une !
  </Text>
) : null}

          


      {/* Après le choix d'une ville, ses sorties passent en premier. */}
      <View style={{ flexDirection: area === null ? 'column' : 'column-reverse' }}>
{renderSection('👥 Activités des membres', 'Rejoins-les et discute avec eux.', '#7657E8', upcomingEvents
  .filter((event: any) => {
    const text = [
      event.title,
      event.name,
      event.category,
      event.description,
      event.city,
      event.location,
      event.place,
      event.place_name,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    if (!matchesSearch(text, searchQuery, event.category)) {
      return false;
    }

    // Seules les activités dont le lieu a été localisé peuvent être filtrées.
    if (selectedCategory === 'Autour de moi') {
      if (!userLocation || event.latitude == null || event.longitude == null) return false;
      return distanceKm(userLocation.latitude, userLocation.longitude, event.latitude, event.longitude) <= 25;
    }

    if (selectedCategory === 'Toutes') return true;

    const keywords: Record<string, string[]> = {
      Sport: ['sport', 'foot', 'football', 'tennis', 'basket', 'vélo', 'fitness'],
      Culture: ['culture', 'musée', 'expo', 'exposition', 'théâtre', 'art'],
      Repas: ['repas', 'restaurant', 'manger', 'cuisine', 'brunch', 'dîner'],
      Sorties: ['sortie', 'balade', 'loisir', 'visite', 'cinéma', 'bar'],
      Musique: ['musique', 'concert', 'chant', 'danse', 'dj'],
      Randonnée: ['randonnée', 'randonnee', 'marche', 'nature', 'sentier'],
      'Bien-être': ['bien-être', 'bien être', 'yoga', 'méditation', 'relaxation', 'sophrologie', 'pilates', 'qi gong'],
    };

    const chosen: Record<string, string[]> = {
      Sport: ['Sport', 'Football'],
      Culture: ['Culture'],
      Repas: ['Repas'],
      'Bien-être': ['Bien-être'],
      Sorties: ['Sortie'],
    };
    if ((chosen[selectedCategory] || []).includes(event.category)) return true;

    return (keywords[selectedCategory] || []).some((word) => {
      const ending = word === 'art' || word === 'bar' || word === 'dj' ? 's?(?![a-zà-ÿ])' : '';
      return new RegExp(`(^|[^a-zà-ÿ])${word}${ending}`).test(text.toLowerCase());
    });
  })
  .map(renderEvent), 'membres')}

{renderSection(area === '' ? '🇫🇷 Sorties en France' : area ? `🗺️ Sorties à ${area}` : '🗺️ Sorties près de chez toi', 'Proposées par DATAtourisme, sans inscription sur REJOINS.', '#D9772B', !Array.isArray(externalEvents) ? [] : externalEvents
    // Ajoute les sorties trouvées par la recherche, sans doublon.
    .concat((searched.key === searchKey ? searched.events : []).filter((found: any) => !externalEvents.some((known) => known.uuid === found.uuid)))
    .filter((event) => {
      const label =
        typeof event?.label === 'string'
          ? event.label
          : event?.label?.['@fr'] || '';

      const description =
        event?.hasDescription?.[0]?.description?.['@fr'] || '';

      const address = event?.isLocatedAt?.[0]?.address?.[0];

const city =
  address?.addressLocality ||
  address?.hasAddressCity?.label?.['@fr'] ||
  '';

const text = (label + ' ' + description + ' ' + city).toLowerCase();

if (searchQuery.trim() && !matchesSearch(text, searchQuery, externalKind(label, description).name)) {
  return false;
}

      if (
        text.includes('reporté') ||
        text.includes('annulé') ||
        text.includes('annulation')
      ) {
        return false;
      }

          if (selectedCategory === 'Autour de moi') {
        if (!userLocation) return false;
        const loc = event?.isLocatedAt?.[0];
        const geo = loc?.geo || loc?.geometry || loc?.schema?.geo;
        const lat = Number(geo?.latitude ?? geo?.lat ?? geo?.coordinates?.[1]);
        const lon = Number(geo?.longitude ?? geo?.long ?? geo?.lon ?? geo?.coordinates?.[0]);
        if (Number.isNaN(lat) || Number.isNaN(lon)) return false;
        const rad = Math.PI / 180;
        const a =
          Math.sin(((lat - userLocation.latitude) * rad) / 2) ** 2 +
          Math.cos(userLocation.latitude * rad) * Math.cos(lat * rad) *
          Math.sin(((lon - userLocation.longitude) * rad) / 2) ** 2;
        return 12742 * Math.asin(Math.sqrt(a)) <= 25;
      }

      if (selectedCategory === 'Toutes') return true;

      const keywords: Record<string, string[]> = {
        Sport: ['sport', 'foot', 'football', 'tennis', 'basket', 'vélo', 'fitness'],
        Culture: ['culture', 'musée', 'expo', 'exposition', 'théâtre', 'art'],
        Repas: ['repas', 'restaurant', 'manger', 'cuisine', 'brunch', 'dîner'],
        Sorties: ['sortie', 'balade', 'loisir', 'visite', 'cinéma', 'bar'],
        Musique: ['musique', 'concert', 'chant', 'danse', 'dj'],
        Randonnée: ['randonnée', 'randonnee', 'marche', 'nature', 'sentier'],
        'Bien-être': ['bien-être', 'bien être', 'yoga', 'méditation', 'relaxation', 'sophrologie', 'pilates', 'qi gong'],
      };

      // Le mot doit commencer par le mot-clé (« art » ne doit pas trouver « Chartres »).
      return (keywords[selectedCategory] || []).some((word) => {
        const ending = word === 'art' || word === 'bar' || word === 'dj' ? 's?(?![a-zà-ÿ])' : '';
        return new RegExp(`(^|[^a-zà-ÿ])${word}${ending}`).test(text);
      });
    })
    .filter((event) => externalPeriod(event) !== 'past')
    // Les dates les plus proches d'abord ; sans date à la fin.
    .sort((a, b) => {
      const first = externalPeriod(a);
      const second = externalPeriod(b);
      return (first && first !== 'past' ? first.start : '9999').localeCompare(
        second && second !== 'past' ? second.start : '9999'
      );
    })
    .map((event, index, list) => {
      // Une couleur différente d'une sortie à la suivante, pour voir où chacune commence.
      const tint = ['#7657E8', '#EA580C', '#0284C7', '#16A34A', '#DB2777'][index % 5];
      const label =
        typeof event?.label === 'string'
          ? event.label
          : event?.label?.['@fr'] || 'Activité à découvrir';

      const address = event?.isLocatedAt?.[0]?.address?.[0];
      const location = event?.isLocatedAt?.[0];

const geo =
  location?.geo ||
  location?.geometry ||
  location?.schema?.geo;
  console.log('COORDONNÉES DATATOURISME :', geo);

const coordinates =
  geo?.coordinates ||
  location?.geo?.coordinates;

const latitude =
  geo?.latitude ??
  geo?.lat ??
  (Array.isArray(coordinates) ? coordinates[1] : undefined);

const longitude =
  geo?.longitude ??
  geo?.long ??
  geo?.lon ??
  (Array.isArray(coordinates) ? coordinates[0] : undefined);

      const city =
        address?.addressLocality ||
        address?.hasAddressCity?.label?.['@fr'] ||
        '';

      const street = [].concat(address?.streetAddress || []).join(', ');
      const fullAddress = [street, [address?.postalCode, city].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ');

      const descriptionData = event?.hasDescription?.[0]?.description;

      const description =
        typeof descriptionData === 'string'
          ? descriptionData
          : descriptionData?.['@fr'] || '';

      const kind = externalKind(label, description);
      const period = externalPeriod(event);
      const kindStyle = FILTER_STYLES[kind.name];
      const cardKey = String(event?.uuid || index);
      const opened = openedExternal === cardKey;

      return (
        <View key={cardKey} style={[styles.eventCard, { borderWidth: 3, borderColor: tint, marginTop: 14, marginBottom: 14 }]}>
          <View style={{ backgroundColor: tint, paddingVertical: 8, alignItems: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '900' }}>Sortie {index + 1} sur {list.length}</Text>
          </View>
          <Image source={{ uri: kind.photo }} style={{ width: '100%', height: 150 }} resizeMode="cover" />
          <View style={styles.eventBody}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 15, backgroundColor: kindStyle.color, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, overflow: 'hidden' }}>
                {kindStyle.emoji} {kind.name}
              </Text>
              <Text style={{ color: '#514C6B', fontSize: 13 }}>Photo d’illustration</Text>
            </View>
            <Text style={styles.eventTitle}>{label}</Text>

            {period && period !== 'past' ? (
              <Text style={[styles.eventInfo, { color: '#211A3D', fontWeight: '700' }]}>
                🗓️ {period.start === period.end
                  ? `Le ${frenchDay(period.start)}`
                  : `Du ${frenchDay(period.start)} au ${frenchDay(period.end)}`}
              </Text>
            ) : null}

            {fullAddress ? (
              <Text style={styles.eventInfo}>📍 {fullAddress}</Text>
            ) : null}

            {description ? (
              <Text style={styles.eventDescription} numberOfLines={opened ? undefined : 2}>
                {description}
              </Text>
            ) : null}
            {description.length > 80 ? (
              <TouchableOpacity onPress={() => setOpenedExternal(opened ? null : cardKey)}>
                <Text style={{ color: '#5B3DD1', fontWeight: '700', marginBottom: 12 }}>
                  {opened ? 'Réduire' : 'Lire la suite'}
                </Text>
              </TouchableOpacity>
            ) : null}

            <RouteButtons
              address={street ? fullAddress : city ? `${label}, ${city}` : null}
              latitude={latitude}
              longitude={longitude}
              styles={styles}
            />

            {/* Billets et réservations : uniquement chez l’organisateur, jamais dans REJOINS. */}
            {officialSite(event?.hasContact) ? (
              <TouchableOpacity
                accessibilityRole="link"
                style={[styles.secondaryButton, { marginTop: 8, marginBottom: 0 }]}
                onPress={() => Linking.openURL(officialSite(event?.hasContact) as string)}
              >
                <Text style={styles.secondaryButtonText}>🎟️ Infos et billets (site officiel)</Text>
              </TouchableOpacity>
            ) : null}

            {/* DATAtourisme ne fournit pas de vidéo : on ouvre une recherche YouTube. */}
            <TouchableOpacity
              style={{ paddingVertical: 10 }}
              onPress={() => {
                const search = `www.youtube.com/results?search_query=${encodeURIComponent(`${label} ${city}`.trim())}`;
                // Sur l'écran d'accueil d'un iPhone, un lien web laisse une page blanche
                // au retour : on ouvre directement l'application YouTube.
                if (typeof navigator !== 'undefined' && (navigator as any).standalone === true) {
                  window.location.href = `youtube://${search}`;
                } else {
                  Linking.openURL(`https://${search}`);
                }
              }}
            >
              <Text style={{ color: '#5B3DD1', fontWeight: '800', fontSize: 15, textAlign: 'center' }}>▶ Vidéos sur YouTube (non vérifiées)</Text>
            </TouchableOpacity>

            <Text style={[styles.capacityText, { marginTop: 4, textAlign: 'center' }]}>
              Activité proposée par DATAtourisme
            </Text>
          </View>
        </View>
      );
    }), 'sorties')}
      </View>
      {searchQuery.trim() && shownResults === 0 ? (
        <Text style={{ color: '#3D3857', fontSize: 17, textAlign: 'center', marginTop: 24, paddingHorizontal: 12 }}>
          {searchingOutings ? '🔎 Recherche…' : `😕 Rien trouvé pour « ${searchQuery.trim()} » dans cette zone.\nEssaie un autre mot ou « Toute la France ».`}
        </Text>
      ) : null}

      </View>
    );
  }
    if (tab === 'Créer') {
      // Formulaire plus serré, pour moins défiler.
      const form: any = {
        ...styles,
        input: [styles.input, { paddingVertical: 10, marginBottom: 8 }],
        secondaryButton: [styles.secondaryButton, { paddingVertical: 9, marginTop: 0, marginBottom: 8 }],
      };
      const toFill = [
        !title.trim() && 'le titre',
        !date && 'la date',
        !time && 'l’heure de début',
        !endTime && 'l’heure de fin',
        !(Number(maxParticipants) >= 2) && 'le nombre de personnes (2 au minimum)',
        !!date && !!time && new Date(`${date}T${time}:00`) <= new Date() && 'une date et une heure à venir',
      ].filter(Boolean);
      return (
        <View>
          <Text style={[styles.heading, { marginBottom: 2 }]}>Créer une activité</Text>
          <Text style={[styles.subtitle, { marginBottom: 10 }]}>
            Réponds à 4 questions, c’est tout.
          </Text>
          <TouchableOpacity accessibilityRole="button" style={{ alignSelf: 'flex-end', paddingVertical: 6 }} onPress={clearCreateForm}>
            <Text style={{ color: '#B91C1C', fontWeight: '800', fontSize: 16 }}>🔄 Tout effacer</Text>
          </TouchableOpacity>
          <Text style={{ color: '#4C28A0', fontSize: 20, fontWeight: '900', marginTop: 0, marginBottom: 8 }}>1. Quoi ?</Text>

          <TextInput {...KEYBOARD}
            style={form.input}
            placeholder="Titre (ex. : Foot au parc)"
            placeholderTextColor="#85849A"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={[styles.fieldLabel, { marginBottom: 6 }]}>Type d’activité</Text>
          <View style={[styles.categoryRow, { marginBottom: 6 }]}>
            {['Sortie', 'Sport', 'Football', 'Culture', 'Repas', 'Bien-être', 'Autre'].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  {
                    paddingVertical: 6,
                    marginBottom: 6,
                    borderWidth: 2,
                    borderColor: CREATE_STYLES[item].color,
                    backgroundColor: category === item ? CREATE_STYLES[item].color : '#FFFFFF',
                  },
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={
                    category === item
                      ? styles.categorySelectedText
                      : styles.categoryButtonText
                  }
                >
                  {CREATE_STYLES[item].emoji} {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <AutoInput
            style={[form.input, styles.multiline, { minHeight: 66 }]}
            placeholder="Quelques mots (facultatif)"
            placeholderTextColor="#85849A"
            value={description}
            onChangeText={setDescription}
            multiline
          />

          <Text style={{ color: '#4C28A0', fontSize: 20, fontWeight: '900', marginTop: 6, marginBottom: 8 }}>2. Quand ?</Text>
<TouchableOpacity
  style={form.input}
  onPress={() => setShowCalendar(!showCalendar)}
>
  
<Text style={{
  color: '#211A3D',
  fontSize: 17,
  fontWeight: '600',
}}>
  🗓️{' '}
  {date
    ? new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Choisir une date'}
</Text>
</TouchableOpacity>

{showCalendar && (
  <View style={{
    backgroundColor: '#F3F1FB',
    borderRadius: 18,
    padding: 14,
    marginTop: 12,
    marginBottom: 13,
  }}>
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    }}>
      <TouchableOpacity
        onPress={() => changeCalendarMonth(-1)}
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: '#E6E2F5',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#211A3D', fontSize: 25 }}>‹</Text>
      </TouchableOpacity>

      <Text style={{
        color: '#2F2950',
        fontSize: 18,
        fontWeight: '700',
        textTransform: 'capitalize',
      }}>
        {calendarMonth.toLocaleDateString('fr-FR', {
          month: 'long',
          year: 'numeric',
        })}
      </Text>

      <TouchableOpacity
        onPress={() => changeCalendarMonth(1)}
        style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: '#E6E2F5',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: '#211A3D', fontSize: 25 }}>›</Text>
      </TouchableOpacity>
    </View>

    <View style={{
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginBottom: 10,
    }}>
      {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((day, index) => (
        <View key={index} style={{
          width: '14.28%',
          alignItems: 'center',
        }}>
          <Text style={{ color: '#3D3857', fontWeight: '600' }}>
            {day}
          </Text>
        </View>
      ))}
    </View>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {calendarDays.map((day, index) => {
        const isSelected =
          day === selectedDay.getDate() &&
          calendarMonth.getMonth() === selectedDay.getMonth() &&
          calendarMonth.getFullYear() === selectedDay.getFullYear();

        return (
          <TouchableOpacity
            key={index}
            disabled={!day}
            onPress={() => day && selectCalendarDay(day)}
            style={{
              width: '14.28%',
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isSelected ? '#A78BFA' : 'transparent',
            }}>
              <Text style={{
                color: isSelected ? '#1A1033' : '#2F2950',
                fontWeight: isSelected ? '700' : '500',
                fontSize: 16,
              }}>
                {day || ''}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
)}

<TouchableOpacity
  style={[form.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
  onPress={() => setShowTimes(!showTimes)}
>
  <Text style={{ color: time ? '#211A3D' : '#514C6B' }}>
    🕒 {time ? `Début : ${time}` : 'Choisir l’heure de début'}
  </Text>
  {time ? (
    <Text
      accessibilityLabel="Effacer l’heure de début"
      onPress={(e) => { e.stopPropagation(); setTime(''); setEndTime(''); setShowTimes(false); }}
      style={{ color: '#B91C1C', fontWeight: '800', paddingHorizontal: 8 }}
    >✕ Effacer</Text>
  ) : null}
</TouchableOpacity>

{showTimes ? (
<View style={{ marginTop: 4, marginBottom: 6 }}>
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
    {[
      ['Matin', '🌅', '#D9772B'],
      ['Après-midi', '☀️', '#2F7FC1'],
      ['Soir', '🌆', '#7C5CE0'],
      ['Nuit', '🌙', '#3F3D66'],
    ].map(([period, emoji, color]) => (
      <TouchableOpacity
        key={period}
        onPress={() => setTimePeriod(period)}
        style={{
          width: '48.5%',
          paddingVertical: 12,
          marginBottom: 9,
          borderRadius: 14,
          alignItems: 'center',
          borderWidth: 2,
          borderColor: color,
          backgroundColor: timePeriod === period ? color : 'transparent',
        }}
      >
        <Text style={{ color: timePeriod === period ? '#FFFFFF' : '#211A3D', fontWeight: '700' }}>{emoji} {period}</Text>
      </TouchableOpacity>
    ))}
  </View>
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 6 }}>
    {Array.from({ length: 24 }, (_, index) => {
      const firstHour = ({ Nuit: 0, Matin: 6, 'Après-midi': 12, Soir: 18 } as Record<string, number>)[timePeriod];
      const hour = firstHour + Math.floor(index / 4);
      const minutes = (index % 4) * 15;
      const hourLabel = `${String(hour).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      return (
        <TouchableOpacity
          key={hourLabel}
          onPress={() => {
            setTime(hourLabel);
            setEndTime('');
            setShowTimes(false);
          }}
          style={{
            width: '23%',
            paddingVertical: 12,
            marginBottom: 9,
            borderRadius: 12,
            alignItems: 'center',
            backgroundColor: time === hourLabel ? '#A78BFA' : '#F0EDFA',
          }}
        >
          <Text style={{ color: time === hourLabel ? '#FFFFFF' : '#211A3D', fontWeight: '600' }}>{hourLabel}</Text>
        </TouchableOpacity>
      );
    })}
  </View>
</View>
) : null}

{showTimes ? null : time && endTime ? (
  <TouchableOpacity style={[form.input, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]} onPress={() => setEndTime('')}>
    <Text style={{ color: '#211A3D' }}>🏁 Fin : {endTime}</Text>
    <Text style={{ color: '#B91C1C', fontWeight: '800', paddingHorizontal: 8 }}>✕ Effacer</Text>
  </TouchableOpacity>
) : time ? (
  <View style={{ marginBottom: 10 }}>
    <Text style={[styles.fieldLabel, { marginBottom: 8 }]}>🏁 Choisis l’heure de fin</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      {endChoices(time).map((value) => (
        <TouchableOpacity key={value} onPress={() => setEndTime(value)}
          style={{ width: '23%', marginBottom: 8, paddingVertical: 12, borderRadius: 12, borderWidth: 2, borderColor: '#7657E8', backgroundColor: '#FFFFFF', alignItems: 'center' }}>
          <Text style={{ color: '#211A3D', fontWeight: '700', fontSize: 16 }}>{value}</Text>
        </TouchableOpacity>
      ))}
    </View>
  </View>
) : null}
  
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 2, borderColor: '#6D57C9', paddingHorizontal: 12, paddingTop: 8, marginBottom: 8 }}>
            <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '800', marginBottom: 6 }}>3. Où ?</Text>
            <AddressInput
              value={place}
              onChangeText={setPlace}
              onSelect={(name, city) => {
                setPlace(name);
                if (city) setPlaceCity(city);
              }}
              placeholder="Lieu de rendez-vous (ex. : stade)"
              nearCity={placeCity || profileCity}
              styles={form}
            />

            <Text style={[styles.fieldLabel, { marginBottom: 4 }]}>Ville</Text>
            <TextInput {...KEYBOARD}
              style={form.input}
              placeholder={profileCity || 'Ex. Lucé'}
              placeholderTextColor="#85849A"
              value={placeCity}
              onChangeText={setPlaceCity}
            />
          </View>

          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 2, borderColor: numberMissing && !maxParticipants ? '#DC2626' : '#6D57C9', paddingHorizontal: 12, paddingVertical: 8, marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 2 }}>
              <MembersIcon size={18} />
              <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '800', flexShrink: 1 }}>4. Combien de personnes ?</Text>
            </View>
            <Text style={{ color: '#3D3857', fontSize: 15, marginBottom: 6 }}>Toi compris : 2 au minimum.</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
              <TouchableOpacity
                onPress={() => setMaxParticipants(maxParticipants && Number(maxParticipants) > 2 ? String(Number(maxParticipants) - 1) : '')}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#E6E2F5', alignItems: 'center', justifyContent: 'center' }}
                accessibilityLabel="Un participant de moins"
              >
                <Text style={{ color: '#211A3D', fontSize: 28, fontWeight: '700' }}>−</Text>
              </TouchableOpacity>
              <TextInput
                style={[form.input, { width: 100, paddingVertical: 7, marginBottom: 0, textAlign: 'center', fontSize: 22, fontWeight: '800' }]}
                placeholder="?"
                placeholderTextColor="#85849A"
                value={maxParticipants}
                onChangeText={(value) => setMaxParticipants(value.replace(/[^0-9]/g, '').slice(0, 4))}
                keyboardType="number-pad"
                accessibilityLabel="Nombre maximum de participants"
              />
              <TouchableOpacity
                onPress={() => setMaxParticipants(String(Math.max(2, Math.min((Number(maxParticipants) || 0) + 1, 9999))))}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#7657E8', alignItems: 'center', justifyContent: 'center' }}
                accessibilityLabel="Un participant de plus"
              >
                <Text style={{ color: '#FFFFFF', fontSize: 28, fontWeight: '700' }}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: 9,
              paddingHorizontal: 12,
              marginBottom: 8,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: accessible ? '#2563EB' : '#6D57C9',
              backgroundColor: '#FFFFFF',
            }}
            onPress={() => setAccessible(!accessible)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: accessible }}
          >
            <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '600', flex: 1 }}>
              ♿ Accessible en fauteuil roulant
            </Text>
            <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 2, borderColor: accessible ? '#2563EB' : '#514C6B', backgroundColor: accessible ? '#2563EB' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>{accessible ? '✓' : ''}</Text>
            </View>
          </TouchableOpacity>

          
{numberMissing && toFill.length ? (
  <Text style={{ color: '#B91C1C', fontWeight: '800', fontSize: 16, textAlign: 'center', marginBottom: 8 }}>
    ⚠️ Il manque : {toFill.join(', ')}.
  </Text>
) : null}
<TouchableOpacity
  style={[styles.primaryButton, { paddingVertical: 12, marginTop: 2 }]}
  onPress={() => {
    setMessage('');
    setNumberMissing(toFill.length > 0);
    setShowPreview(toFill.length === 0);
    if (toFill.length === 0) {
      setTimeout(() => {
        (globalThis as any).document?.getElementById('apercu')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }}
  disabled={busy}
>
  <Text style={styles.primaryButtonText}>
    Vérifier avant de publier →
  </Text>
</TouchableOpacity>
        
{showPreview && (
  <View nativeID="apercu" style={{
    backgroundColor: '#F3F1FB',
    borderRadius: 18,
    padding: 18,
    marginTop: 15,
  }}>
    <Text style={{
      color: '#5B3DD1',
      fontSize: 15,
      fontWeight: '700',
      marginBottom: 12,
    }}>
      APERÇU DE TON ACTIVITÉ
    </Text>

    <Text style={{ color: '#211A3D', fontSize: 28, fontWeight: '900', marginBottom: 12 }}>
      {title || 'Titre de ton activité'}
    </Text>

    <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, borderWidth: 2, borderColor: '#6D57C9', paddingHorizontal: 12, marginBottom: 12 }}>
      {([
        [(CREATE_STYLES[category] || CREATE_STYLES.Autre).emoji, category],
        ['🗓️', date ? new Date(date + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Non renseignée'],
        ['🕒', time ? `${time}${endTime ? ` – ${endTime}` : ''}` : 'Non renseignée'],
        ['📍', [place.trim(), (placeCity || profileCity).trim()].filter((part, i, all) => part && all.findIndex((other) => other.toLowerCase() === part.toLowerCase()) === i).join(', ') || 'Non renseigné'],
        ['👥', maxParticipants ? `${maxParticipants} participants maximum` : 'Non renseigné'],
      ] as string[][]).map(([emoji, value], index) => (
        <View key={emoji} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: index ? 1 : 0, borderTopColor: '#E6E2F5' }}>
          {emoji === '👥' ? (
            <View style={{ width: 36 }}><MembersIcon size={21} /></View>
          ) : (
            <Text style={{ fontSize: 22, width: 36 }}>{emoji}</Text>
          )}
          <Text style={{ flex: 1, color: '#211A3D', fontSize: 19, fontWeight: '700' }}>{value}</Text>
        </View>
      ))}
    </View>

    <Text style={{ color: '#211A3D', fontSize: 19, lineHeight: 26, marginBottom: 14 }}>
      {description || 'Aucune description'}
    </Text>

    <TouchableOpacity
      style={styles.primaryButton}
      onPress={createEvent}
      disabled={busy}
    >
      <Text style={styles.primaryButtonText}>
        {busy ? 'Création...' : 'Confirmer et publier'}
      </Text>
    </TouchableOpacity>
    {message ? <Text style={styles.message}>{message}</Text> : null}

    <TouchableOpacity
      onPress={() => setShowPreview(false)}
      style={{ padding: 12, alignItems: 'center' }}
    >
      <Text style={{ color: '#2F2950' }}>
        Retour à la modification
      </Text>
    </TouchableOpacity>
  </View>
)}

        </View>
      );
    }
    if (tab === 'Membres') {
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <MembersIcon size={28} />
        <Text style={[styles.heading, { marginBottom: 0, flexShrink: 1 }]}>Membres de REJOINS</Text>
      </View>

      {membersLoading ? (
        <ActivityIndicator color="#A78BFA" />
      ) : (
        directMembers.map((member, index) => (
          // Une couleur différente d’un membre au suivant, pour bien séparer les cadres.
          <View key={member.member_id} style={[styles.eventCard, {
            padding: 10,
            marginBottom: 14,
            borderWidth: 1.5,
            borderLeftWidth: 8,
            borderColor: ['#7657E8', '#EA580C', '#0284C7', '#16A34A', '#DB2777'][index % 5],
            backgroundColor: ['#F5F2FF', '#FFF4EC', '#EDF8FE', '#EEFBF2', '#FDF0F7'][index % 5],
          }]}>
          <TouchableOpacity
            onPress={() => openDirectChat(member)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              {member.avatar_url ? (
                <Image
                  source={{ uri: member.avatar_url }}
                  style={{ width: 46, height: 46, borderRadius: 23 }}
                />
              ) : (
                <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#7657E8', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 18 }}>
                    {((member.first_name?.[0] || '') + (member.last_name?.[0] || '')).toUpperCase() || 'R'}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.eventTitle, { fontSize: 18, marginBottom: 2 }]}>
                  {[member.first_name, member.last_name].filter(Boolean).join(' ') || 'Membre REJOINS'}
                  {member.is_verified ? ' ✓' : ''}
                </Text>
                <Text style={{ color: '#3D3857', fontSize: 16 }}>
                  📍 {member.city || 'Ville non renseignée'}
                </Text>
                {reliableIds.includes(member.member_id) ? (
                  <Text style={{ color: '#166534', fontSize: 14, fontWeight: '900' }}>🏅 Membre fiable</Text>
                ) : null}
              </View>
              <View style={{ backgroundColor: '#7657E8', borderRadius: 999, paddingVertical: 10, paddingHorizontal: 14 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 16 }}>💬 Écrire</Text>
              </View>
            </View>

            {member.bio ? (
              <Text style={[styles.eventInfo, { marginTop: 4, marginBottom: 0 }]} numberOfLines={1}>{member.bio}</Text>
            ) : null}
          </TouchableOpacity>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#E3DEF5', marginTop: 8, paddingTop: 6, paddingHorizontal: 6 }}>
          {reportingId === member.member_id ? (
            <View style={{ width: '100%', marginTop: 12 }}>
              <Text style={styles.eventInfo}>Pourquoi signales-tu ce membre ?</Text>
              {['Comportement insultant ou menaçant', 'Faux profil', 'Demande d’argent ou arnaque', 'Contenu inapproprié'].map((reason) => (
                <TouchableOpacity
                  key={reason}
                  style={styles.secondaryButton}
                  onPress={() => sendReport(member.member_id, reason)}
                >
                  <Text style={styles.secondaryButtonText}>{reason}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity onPress={() => setReportingId(null)}>
                <Text style={styles.muted}>Annuler</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setReportingId(member.member_id)}>
              <Text style={[styles.muted, { fontSize: 15, marginTop: 0, marginBottom: 0 }]}>🚩 Signaler</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => toggleBlock(member.member_id)}>
            <Text style={[styles.muted, { fontSize: 15, marginTop: 0, marginBottom: 0 }]}>
              {blockedIds.includes(member.member_id) ? '✅ Débloquer' : '🚫 Bloquer'}
            </Text>
          </TouchableOpacity>
          </View>
          {reportStatus[member.member_id] ? (
            <Text style={styles.eventInfo}>{reportStatus[member.member_id]}</Text>
          ) : null}
          </View>
        ))
      )}
    </View>
  );
}
        if (tab === 'Aide') {
      return (
        <View>
          <Text style={styles.heading}>Besoin d'aide ?</Text>
          <DangerButton />
          <View style={{ backgroundColor: '#7F1D1D', borderRadius: 18, padding: 16, marginBottom: 18 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 17, lineHeight: 23, fontWeight: '700' }}>
              🚨 En cas de danger, appelle le 17 ou le 112 (114 par SMS pour les personnes sourdes ou malentendantes).
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: openHelp === 'fonctionnement' }}
            style={[styles.secondaryButton, { marginTop: 0, marginBottom: 8 }]}
            onPress={() => setOpenHelp(openHelp === 'fonctionnement' ? '' : 'fonctionnement')}
          >
            <Text style={styles.secondaryButtonText}>❓ Comment ça marche ? {openHelp === 'fonctionnement' ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {openHelp === 'fonctionnement' ? (
          <View style={[styles.eventCard, { padding: 16 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#EA580C', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>1</Text>
              </View>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Découvre les activités près de chez toi.</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#16A34A', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>2</Text>
              </View>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Rejoins une activité qui te plaît.</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#2563EB', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>3</Text>
              </View>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Crée tes propres activités.</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
              <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: '#7657E8', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>4</Text>
              </View>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Consulte ton profil pour gérer ton compte.</Text>
            </View>
          </View>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: openHelp === 'securite' }}
            style={[styles.secondaryButton, { marginTop: 0, marginBottom: 8 }]}
            onPress={() => setOpenHelp(openHelp === 'securite' ? '' : 'securite')}
          >
            <Text style={styles.secondaryButtonText}>🛡️ Rester en sécurité {openHelp === 'securite' ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {openHelp === 'securite' ? (
          <View style={[styles.eventCard, { padding: 16 }]}>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Text style={{ fontSize: 18, width: 34 }}>📍</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Pour une première rencontre, choisis un lieu public et fréquenté.</Text>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Text style={{ fontSize: 18, width: 34 }}>👨‍👩‍👧</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Préviens un proche : où tu vas, avec qui et à quelle heure tu rentres.</Text>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Text style={{ fontSize: 18, width: 34 }}>🚗</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Prévois ton propre moyen pour venir et repartir.</Text>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Text style={{ fontSize: 18, width: 34 }}>🔒</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Ne donne pas ton adresse, tes coordonnées bancaires ou tes mots de passe.</Text>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Text style={{ fontSize: 18, width: 34 }}>💶</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>N’envoie jamais d’argent à une personne rencontrée sur l’application.</Text>
            </View>
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
              <Text style={{ fontSize: 18, width: 34 }}>🚶</Text>
              <Text style={{ flex: 1, color: '#2F2950', fontSize: 17, lineHeight: 22 }}>Si tu te sens mal à l’aise, tu peux partir à tout moment.</Text>
            </View>
          </View>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: openHelp === 'regles' }}
            style={[styles.secondaryButton, { marginTop: 0, marginBottom: 8 }]}
            onPress={() => setOpenHelp(openHelp === 'regles' ? '' : 'regles')}
          >
            <Text style={styles.secondaryButtonText}>📜 Les règles {openHelp === 'regles' ? '▲' : '▼'}</Text>
          </TouchableOpacity>
          {openHelp === 'regles' ? (
          <View style={[styles.eventCard, { padding: 16 }]}>
            <RulesList />
          </View>
          ) : null}
          <PrivacyPolicy />
        </View>
      );
    } 
            
   // Page plus serrée, pour moins défiler.
   const form: any = {
      ...styles,
      input: [styles.input, { paddingVertical: 10, marginBottom: 8 }],
      fieldLabel: [styles.fieldLabel, { marginBottom: 4 }],
      secondaryButton: [styles.secondaryButton, { paddingVertical: 10, marginTop: 0, marginBottom: 8 }],
      primaryButton: [styles.primaryButton, { paddingVertical: 12, marginTop: 0, marginBottom: 8 }],
   };
   return (
      <View>
        <Text style={[styles.heading, { marginBottom: 8 }]}>Mon profil</Text>
        <View style={{ backgroundColor: '#4C28A0', borderRadius: 18, padding: 12, alignItems: 'center', marginBottom: 10 }}>
          {profileAvatarUrl ? (
            <Image
              source={{ uri: profileAvatarUrl }}
              style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 3, borderColor: '#FFFFFF' }}
            />
          ) : (
            <View style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: '#7657E8', alignItems: 'center', justifyContent: 'center' }}>
              <ProfileIcon size={38} light />
            </View>
          )}
          <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginTop: 6, textAlign: 'center' }}>
            {[profileFirstName, profileLastName].filter(Boolean).join(' ') || 'Membre REJOINS'}
          </Text>
          <Text style={{ color: '#E9E2FF', marginTop: 2 }}>
            📍 {profileCity || 'Ville non renseignée'} · {memberships.length} activité(s) rejointe(s)
          </Text>
          <TouchableOpacity
            style={{ backgroundColor: '#FFFFFF', borderRadius: 999, paddingVertical: 7, paddingHorizontal: 18, marginTop: 8 }}
            onPress={() => {
              setMessage('');
              setShowPhotoScreen(true);
            }}
          >
            <Text style={{ color: '#4C28A0', fontWeight: '900' }}>📷 Changer ma photo</Text>
          </TouchableOpacity>
          <Text style={{ color: '#D6CCFA', fontSize: 14, marginTop: 6, textAlign: 'center' }}>
            Connecté avec : {session.user.email}
          </Text>
        </View>

        {/* Les informations ne s’affichent qu’à la demande : la page reste courte. */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ expanded: editingProfile }}
          style={form.secondaryButton}
          onPress={() => { setMessage(''); setEditingProfile(!editingProfile); }}
        >
          <Text style={styles.secondaryButtonText}>
            {editingProfile ? 'Fermer ▲' : !profileDetails.birth || !profileGender ? '⚠️ Compléter mes informations ▼' : '✏️ Modifier mes informations ▼'}
          </Text>
        </TouchableOpacity>

        {editingProfile ? (
        <View>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 2, borderColor: '#6D57C9', paddingHorizontal: 12, paddingTop: 8, marginBottom: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 }}>
          <ProfileIcon size={19} />
          <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '800' }}>Qui es-tu ?</Text>
        </View>
        <View style={{ flexDirection: 'row' }}>
          <View style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
            <Text style={form.fieldLabel}>Prénom</Text>
            <TextInput
              style={form.input}
              placeholder="Prénom"
              value={profileFirstName}
              onChangeText={setProfileFirstName}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={form.fieldLabel}>Nom</Text>
            <TextInput
              style={form.input}
              placeholder="Nom"
              value={profileLastName}
              onChangeText={setProfileLastName}
            />
          </View>
        </View>

        <Text style={form.fieldLabel}>Ville</Text>
        <TextInput {...KEYBOARD}
          style={form.input}
          placeholder="Ville"
          value={profileCity}
          onChangeText={setProfileCity}
        />

        <ExtraFields styles={form} city={profileCity} details={profileDetails} setDetails={setProfileDetails} gender={profileGender} setGender={setProfileGender} />
        </View>

        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 2, borderColor: '#6D57C9', paddingHorizontal: 12, paddingTop: 8, marginBottom: 10 }}>
        <Text style={{ color: '#211A3D', fontSize: 17, fontWeight: '800', marginBottom: 6 }}>✨ À propos de toi</Text>
        <Text style={form.fieldLabel}>Présentation</Text>
        <AutoInput
          style={[form.input, styles.multiline, { minHeight: 62 }]}
          placeholder="Présente-toi"
          value={profileBio}
          onChangeText={setProfileBio}
          multiline
        />

        <Text style={form.fieldLabel}>Centres d’intérêt</Text>
        <AutoInput
          style={[form.input, styles.multiline, { minHeight: 62 }]}
          placeholder="Ex. foot, cinéma, randonnée"
          value={profileInterests}
          onChangeText={setProfileInterests}
          multiline
        />
        </View>

        <TouchableOpacity
          style={form.primaryButton}
          onPress={saveProfile}
        >
          <Text style={styles.primaryButtonText}>
            Enregistrer mon profil
          </Text>
        </TouchableOpacity>
        </View>
        ) : null}
        {message ? (
          <Text accessibilityRole="alert" style={[styles.message, message === 'Ton profil a bien été enregistré !'
            ? { color: '#166534', backgroundColor: '#DCFCE7', fontWeight: '900', textAlign: 'center' }
            : { color: '#B91C1C', backgroundColor: '#FEE2E2', borderWidth: 2, borderColor: '#DC2626', fontWeight: '900', fontSize: 18, textAlign: 'center' }]}>
            {message === 'Ton profil a bien été enregistré !' ? '✅' : '⚠️'} {message}
          </Text>
        ) : null}

        <Text style={[styles.sectionTitle, { marginTop: 10, marginBottom: 8 }]}>⚙️ Réglages</Text>

        <TouchableOpacity
          style={form.secondaryButton}
          onPress={enablePushNotifications}
        >
          <Text style={styles.secondaryButtonText}>
            🔔 Activer les notifications
          </Text>
        </TouchableOpacity>

        <Reports styles={form} />

        <Accounts styles={form} />

        <MyData styles={form} />

        <TouchableOpacity
          style={form.secondaryButton}
          onPress={signOut}
        >
          <Text style={styles.secondaryButtonText}>
            🚪 Me déconnecter
          </Text>
        </TouchableOpacity>

        {showDelete ? (
          <View style={{ marginTop: 24 }}>
            <Text style={styles.eventInfo}>
              Cette action est définitive. Ton profil, tes messages, les activités que tu as créées et leurs discussions seront supprimés.
            </Text>
            <Text style={form.fieldLabel}>Écris SUPPRIMER pour confirmer</Text>
            <TextInput
              style={form.input}
              value={deleteWord}
              onChangeText={setDeleteWord}
              autoCapitalize="characters"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[form.primaryButton, { backgroundColor: '#B91C1C', opacity: deleteWord.trim().toUpperCase() === 'SUPPRIMER' ? 1 : 0.4 }]}
              onPress={deleteAccount}
              disabled={deleting || deleteWord.trim().toUpperCase() !== 'SUPPRIMER'}
            >
              <Text style={styles.primaryButtonText}>
                {deleting ? 'Suppression…' : 'Supprimer définitivement'}
              </Text>
            </TouchableOpacity>
            {deleteError ? <Text style={styles.message}>{deleteError}</Text> : null}
            <TouchableOpacity
              style={form.secondaryButton}
              onPress={() => {
                setShowDelete(false);
                setDeleteWord('');
                setDeleteError('');
              }}
            >
              <Text style={styles.secondaryButtonText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={{ marginTop: 6 }} onPress={() => setShowDelete(true)}>
            <Text style={styles.muted}>Supprimer mon compte</Text>
          </TouchableOpacity>
        )}
     </View>
    );
  }

  if (!session.user.user_metadata?.community_rules_at) {
    return <CommunityRules styles={styles} onSignOut={signOut} />;
  }

  if (photoMissing || showPhotoScreen) {
    return (
      <PhotoScreen
        styles={styles}
        required={photoMissing}
        message={message}
        onPhoto={saveAvatar}
        onLibrary={chooseProfilePhoto}
        onClose={() => setShowPhotoScreen(false)}
        onSignOut={signOut}
      />
    );
  }

  if (missingProfile && userId) {
    return (
      <ProfileGate
        styles={styles}
        userId={userId}
        profile={missingProfile}
        onDone={() => { setMissingProfile(null); loadProfile(); }}
        onSignOut={signOut}
      />
    );
  }

  if (approval && approval.userId === userId) {
    return (
      <PendingScreen
        styles={styles}
        refused={approval.refused}
        onCheck={checkApproval}
        onSignOut={signOut}
      />
    );
  }

  if (viewedMember) {
    const fullName = [viewedMember.first_name, viewedMember.last_name].filter(Boolean).join(' ') || 'Membre REJOINS';
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.contentInner}>
          <DangerButton slim />
          <TouchableOpacity
            accessibilityLabel="Retour"
            onPress={() => setViewedMember(null)}
            style={{ alignSelf: 'flex-start', paddingVertical: 10, paddingRight: 24 }}
          >
            <Text style={[styles.secondaryButtonText, { fontSize: 28 }]}>←</Text>
          </TouchableOpacity>
          <View style={[styles.eventCard, { padding: 20, alignItems: 'center' }]}>
            {viewedMember.avatar_url ? (
              <Image source={{ uri: viewedMember.avatar_url }} style={{ width: 160, height: 160, borderRadius: 80 }} accessibilityLabel={`Photo de ${fullName}`} />
            ) : (
              <Text style={styles.muted}>Pas de photo de profil</Text>
            )}
            <Text style={[styles.heading, { marginTop: 14, textAlign: 'center' }]}>{fullName}</Text>
            <ExtraLine styles={styles} memberId={viewedMember.member_id} />
            {viewedMember.city ? <Text style={styles.eventInfo}>📍 {viewedMember.city}</Text> : null}
            {viewedMember.bio ? <Text style={[styles.eventInfo, { textAlign: 'center' }]}>{viewedMember.bio}</Text> : null}
            {viewedMember.interests ? <Text style={[styles.eventInfo, { textAlign: 'center' }]}>⭐ {viewedMember.interests}</Text> : null}
          </View>
          {viewedCanWrite ? (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => { const member = viewedMember; setViewedMember(null); openDirectChat(member); }}
            >
              <Text style={styles.primaryButtonText}>💬 Envoyer un message</Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (selectedChat) {

  const currentEvent = events.find(

    (event) => event.id === selectedChat

  );

  const request = chatRequest?.id === chatConversationId ? chatRequest : null;
  const pending = !!request?.requested_by && !request.accepted_at;
  const myRequest = pending && request?.requested_by === userId;
  const toAnswer = pending && !myRequest;
  const canWrite = !pending || (myRequest && chatMessages.length === 0);
  const other = selectedChat.startsWith('direct:') ? selectedDirectMember : null;
  // Une activité terminée : sa discussion se relit, mais on n'y écrit plus.
  const finished = events.some((event) => event.id === selectedChat)
    && !upcomingEvents.some((event) => event.id === selectedChat);

  return (

    <SafeAreaView style={styles.container}>
    <View style={{ paddingHorizontal: 14, paddingTop: 10, borderBottomWidth: 1, borderColor: '#D9D2F3' }}>

      <DangerButton slim />

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
        <TouchableOpacity
          accessibilityLabel="Retour"
          onPress={() => {
            setMessage('');
            setSelectedChat(null);
            setChatConversationId(null);
            setChatMessages([]);
          }}
          style={{ paddingVertical: 10, paddingRight: 14 }}
        >
          <Text style={[styles.secondaryButtonText, { fontSize: 28 }]}>←</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={!other}
          accessibilityLabel={other ? 'Voir le profil' : undefined}
          onPress={() => other && viewMember({ ...other, id: other.member_id })}
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
        >
          {other?.avatar_url ? (
            <Image source={{ uri: other.avatar_url }} style={{ width: 48, height: 48, borderRadius: 24, marginRight: 10 }} />
          ) : null}
          {other ? null : <View style={{ marginRight: 8 }}><MembersIcon size={24} /></View>}
          <Text style={[styles.heading, { marginBottom: 0, flexShrink: 1 }]} numberOfLines={2}>
            {other ? selectedChatTitle.trim() || 'Discussion' : `${currentEvent?.title || selectedChatTitle.trim() || 'Discussion'}`}
          </Text>
          {other ? <Text style={[styles.muted, { marginLeft: 8 }]}>›</Text> : null}
        </TouchableOpacity>
      </View>

      {selectedChat.startsWith('direct:') ? null : (
        <View style={{ flexDirection: 'row', marginBottom: 10 }}>
          <TouchableOpacity style={[styles.secondaryButton, { flex: 1, marginRight: 8 }]} onPress={() => leaveChat()}>
            <Text style={styles.secondaryButtonText}>🏠 Accueil</Text>
          </TouchableOpacity>
          {upcomingEvents.some((event) => event.id === selectedChat) ? (
            <TouchableOpacity style={[styles.secondaryButton, { flex: 1 }]} onPress={() => leaveChat(selectedChat)}>
              <Text style={styles.secondaryButtonText}>📅 Voir l’activité</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

    </View>

    <View style={{ flex: 1, minHeight: 0, backgroundColor: '#F4F2FC' }}>
    <ScrollView
      ref={chatScrollRef}
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: 14 }}
      // Tant que la page se met en place, on reste collé au dernier message.
      onContentSizeChange={() => { if (Date.now() < stickToEnd.current) chatScrollRef.current?.scrollToEnd({ animated: false }); }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Au début d’une discussion, la place libre présente la personne et propose des phrases. */}
      {!chatLoading && chatMessages.length < 4 ? (
        <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 16 }}>
          {other?.avatar_url ? (
            <Image source={{ uri: other.avatar_url }} style={{ width: 110, height: 110, borderRadius: 55, borderWidth: 4, borderColor: '#7657E8' }} />
          ) : (
            <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: '#EDE8FE', alignItems: 'center', justifyContent: 'center' }}>
              {other ? (
                <Text style={{ color: '#4C28A0', fontSize: 44, fontWeight: '900' }}>{(other.first_name?.[0] || 'R').toUpperCase()}</Text>
              ) : <MembersIcon size={56} />}
            </View>
          )}
          <Text style={{ color: '#211A3D', fontSize: 20, fontWeight: '900', marginTop: 10, textAlign: 'center' }}>
            {other ? selectedChatTitle.trim() || 'Discussion' : currentEvent?.title || selectedChatTitle.trim() || 'Discussion'}
          </Text>
          {other?.city ? <Text style={{ color: '#3D3857', fontSize: 16, marginTop: 2 }}>📍 {other.city}</Text> : null}
          {canWrite && !finished ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 16 }}>
              {['Salut ! 👋', 'Tu es disponible ?', 'On se retrouve où ?', 'À bientôt ! 😊'].map((phrase) => (
                <TouchableOpacity
                  key={phrase}
                  onPress={() => setChatDraft(phrase)}
                  style={{ borderWidth: 2, borderColor: '#7657E8', backgroundColor: '#FFFFFF', borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14 }}
                >
                  <Text style={{ color: '#4C28A0', fontSize: 16, fontWeight: '800' }}>{phrase}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {chatLoading ? (
        <ActivityIndicator color="#A78BFA" />
      ) : (
        <View>
          <Text style={{ color: '#514C6B', fontSize: 13, textAlign: 'center', marginBottom: 12 }}>
            🕒 Les messages s’effacent au bout de 30 jours.{'\n'}📵 Ne partage pas cette discussion sans accord.
          </Text>

          {chatMessages.length === 0 ? (

            <Text style={styles.muted}>

              Aucun message pour le moment.

            </Text>

          ) : (

            chatMessages.map((item) => (

              <View

                key={item.id}

                style={{
                  backgroundColor: item.sender_id === userId ? '#E4DCFF' : '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#D9D2F3',
                  alignSelf: item.sender_id === userId ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  borderRadius: 16,
                  marginBottom: 8,
                }}

              >

                {/* Chaque message indique qui parle. */}
                {/* Dans un groupe, appuyer sur un prénom ouvre la messagerie privée de cette personne. */}
                {item.sender_id !== userId && !other ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Écrire en privé à ${senderNames[item.sender_id] || 'ce participant'}`}
                    onPress={() => openSender(item.sender_id)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={{ color: '#5B3DD1', fontWeight: '800', fontSize: 15, marginBottom: 2 }}>
                      {senderNames[item.sender_id] || 'Participant'} 💬
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={{ color: item.sender_id === userId ? '#211A3D' : '#5B3DD1', fontWeight: '800', fontSize: 15, marginBottom: 2 }}>
                    {item.sender_id === userId ? 'Toi' : senderNames[item.sender_id] || other?.first_name || 'Participant'}
                  </Text>
                )}

                {item.body === VOICE_BODY ? (
                  <VoiceNote messageId={item.id} />
                ) : (
                  <Text style={{ color: '#211A3D', fontSize: 17, lineHeight: 23 }}>{item.body}</Text>
                )}

                <Text style={{ color: '#514C6B', fontSize: 13, marginTop: 2, alignSelf: 'flex-end' }}>
                  {new Date(item.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  {item.sender_id === userId && readBy ? readBy(item.created_at, selectedChat.startsWith('direct:')) : ''}
                </Text>

                {item.sender_id === userId ? (
                  <DeleteMine messageId={item.id} body={item.body} canEdit={item.body !== VOICE_BODY} onEdited={(body) => setChatMessages((current) => current.map((m) => m.id === item.id ? { ...m, body } : m))} onDeleted={() => setChatMessages((current) => current.filter((m) => m.id !== item.id))} />
                ) : null}

              </View>

            ))

          )}



          {myRequest ? (
            <Text style={styles.eventInfo}>
              {chatMessages.length === 0
                ? '✉️ Écris ton premier message : c’est ta demande. La personne devra l’accepter pour discuter.'
                : '⏳ Demande envoyée. Tu pourras écrire de nouveau quand elle sera acceptée.'}
            </Text>
          ) : null}

          {toAnswer ? (
            <View>
              <Text style={styles.eventInfo}>
                {request?.declined_at
                  ? 'Tu as refusé cette demande. Tu peux encore changer d’avis.'
                  : '✉️ Cette personne veut discuter avec toi. Acceptes-tu ?'}
              </Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => answerChatRequest(true)}>
                <Text style={styles.primaryButtonText}>✅ Accepter</Text>
              </TouchableOpacity>
              {request?.declined_at ? null : (
                <TouchableOpacity style={styles.secondaryButton} onPress={() => answerChatRequest(false)}>
                  <Text style={styles.secondaryButtonText}>✖️ Refuser</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}

        </View>
      )}
    </ScrollView>

    </View>

    {/* La zone d’écriture reste en bas de l’écran. */}
    {chatLoading ? null : (
      <View style={{ paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, borderTopWidth: 1, borderColor: '#D9D2F3', backgroundColor: '#FFFFFF' }}>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        {finished ? (
          <Text style={[styles.eventInfo, { textAlign: 'center', fontWeight: '800' }]}>
            ⚫ Activité terminée : tu peux relire la discussion, mais plus écrire.
          </Text>
        ) : null}
        {canWrite && !finished ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 8 }}>
            {chatConversationId ? (
              <VoiceRecorder key={chatConversationId} compact styles={styles} conversationId={chatConversationId} canSend={hasProfilePhoto} onSent={onVoiceSent} />
            ) : null}
            <View style={{ flex: 1, minWidth: 0 }}>
              <AutoInput
                style={[styles.input, { marginBottom: 0, paddingVertical: 11, paddingLeft: 14, paddingRight: 48, borderRadius: 22, minHeight: 48, height: 48, maxHeight: 120 }]}
                numberOfLines={1}
                placeholder="Écris ou dicte..."
                placeholderTextColor="#85849A"
                value={chatDraft}
                onChangeText={setChatDraft}
                multiline
              />
              <Dictation key={selectedChat} value={chatDraft} onChange={setChatDraft} onProblem={setMessage} />
            </View>
            <TouchableOpacity
              accessibilityLabel="Envoyer le message"
              onPress={sendChatMessage}
              disabled={!chatDraft.trim() || chatLoading || sending}
              style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#4C28A0', alignItems: 'center', justifyContent: 'center', opacity: chatDraft.trim() && !sending ? 1 : 0.85 }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '900' }}>{sending ? '…' : '➤'}</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    )}
    </SafeAreaView>

  );

}

return (

  <SafeAreaView style={styles.container}>

    <View style={styles.header}>

      <Image
        source={{ uri: '/icon-192.png' }}
        style={{ width: 46, height: 46, borderRadius: 12, marginRight: 10 }}
        accessibilityLabel="Logo REJOINS"
      />

      <View style={styles.headerTitles}>

        <Text style={styles.headerLogo}>REJOINS</Text>

        <Text style={styles.headerSubtitle}>Il y a du monde dehors.</Text>

      </View>

      <DangerButton compact />

    </View>

    <ScrollView

      ref={pageRef}

      style={styles.content}

      contentContainerStyle={styles.contentInner}

      scrollEventThrottle={16}
      onScroll={(e) => { scrollY.current = e.nativeEvent.contentOffset.y; }}
      onTouchStart={(e: any) => {
        const touch = e.nativeEvent.touches?.[0] || e.nativeEvent;
        // Les bords de l’écran restent au geste « retour » de Safari.
        const width = Dimensions.get('window').width;
        const free = (e.nativeEvent.touches?.length || 1) === 1 && touch.pageX > 25 && touch.pageX < width - 25 && canSwipeFrom(e.target);
        swipeStart.current = free ? { x: touch.pageX, y: touch.pageY, time: Date.now() } : null;
        pullStart.current = scrollY.current <= 0 ? { x: touch.pageX, y: touch.pageY } : null;
      }}
      onTouchEnd={(e: any) => {
        const start = pullStart.current;
        const touch = e.nativeEvent.changedTouches?.[0] || e.nativeEvent;
        pullStart.current = null;
        const swipe = swipeStart.current;
        swipeStart.current = null;
        if (swipe) {
          const dx = touch.pageX - swipe.x;
          const dy = touch.pageY - swipe.y;
          if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy) && Date.now() - swipe.time < 700) {
            // Doigt vers la gauche : page suivante ; vers la droite : page précédente.
            const next = tabs[tabs.indexOf(tab) + (dx < 0 ? 1 : -1)];
            if (next) {
              setTab(next);
              setMessage('');
              pageRef.current?.scrollTo({ y: 0, animated: false });
            }
            return;
          }
        }
        if (!start || (tab !== 'Accueil' && tab !== 'Découvrir') || scrollY.current > 0) return;
        if (touch.pageY - start.y > 110 && Math.abs(touch.pageX - start.x) < 80) refreshPage();
      }}
    >
      {refreshing ? <Text style={styles.message}>🔄 Actualisation…</Text> : null}

      {message ? <Text style={styles.message}>{message}</Text> : null}

      {userId && tab === 'Accueil' ? <ModerationQueue styles={styles} /> : null}
      {userId && tab === 'Accueil' ? <Attendance styles={styles} /> : null}
      {userId && tab === 'Accueil' && freeSuggestions.length > 0 ? (
        <View style={[styles.eventCard, { padding: 16 }]}>
          <Text style={[styles.heading, { fontSize: 20 }]}>🙋 Il reste de la place</Text>
          <Text style={styles.eventInfo}>Dans tes activités habituelles :</Text>
          {freeSuggestions.map(({ event, left }) => (
            <View key={event.id} style={{ marginTop: 14 }}>
              <Text style={[styles.eventInfo, { fontWeight: '800', color: '#211A3D' }]}>{event.title}</Text>
              <Text style={styles.eventInfo}>
                {new Date(event.starts_at).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                {' · '}{left} place{left > 1 ? 's' : ''}
              </Text>
              <TouchableOpacity style={styles.primaryButton} onPress={() => { setSearchQuery(event.title); setSelectedCategory('Toutes'); setNearbyEnabled(false); setTab('Découvrir'); }}>
                <Text style={styles.primaryButtonText}>Voir et participer</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}
      {/* Nouveaux messages visibles aussi en dehors de l'accueil. */}
      {tab !== 'Accueil' ? unread.map((item) => (
        <TouchableOpacity
          key={item.conversationId}
          onPress={() => setNotificationConversationId(item.conversationId)}
          style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: '#EF4444', borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, marginBottom: 8 }}
        >
          <Text style={{ flex: 1, color: '#211A3D', fontSize: 17, fontWeight: '800' }} numberOfLines={1}>💬 Nouveau message · {item.title}</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.count}</Text>
          </View>
        </TouchableOpacity>
      )) : null}
      {renderContent()}

    </ScrollView>

    <View style={styles.navigation}>

      {tabs.map((item) => (

        <TouchableOpacity

          key={item}

          style={[
            styles.navItem,
            tab === item && item !== 'Créer' && styles.navItemActive,
          ]}

          accessibilityLabel={item}

          onPress={() => {

            setTab(item);

            setMessage('');

            pageRef.current?.scrollTo({ y: 0, animated: false });

          }}

        >

          {item === 'Créer' ? (

            <View style={styles.navCreate}>

              <Text style={styles.navCreateText}>+</Text>

            </View>

          ) : (

            item === 'Membres' ? (
              <View style={{ minHeight: 26, justifyContent: 'center' }}><MembersIcon size={22} /></View>
            ) : item === 'Profil' ? (
              <View style={{ minHeight: 26, justifyContent: 'center' }}><ProfileIcon size={21} /></View>
            ) : (
              <Text style={styles.navIcon}>{TAB_ICONS[item]}</Text>
            )

          )}

          {item === 'Accueil' && unread.length > 0 ? (
            <View style={[styles.badge, { position: 'absolute', top: 0, right: 6 }]}>
              <Text style={styles.badgeText}>
                {unread.reduce((total, entry) => total + entry.count, 0)}
              </Text>
            </View>
          ) : null}

          <Text

            numberOfLines={1}

            style={[

              styles.navText,

              tab === item && styles.navTextActive,

            ]}

          >

            {item}

          </Text>

        </TouchableOpacity>

      ))}

    </View>

  </SafeAreaView>

);

}

export default function App() {

  return (

    <AuthProvider>

      <AppContent />

    </AuthProvider>

  );

}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FBFAFF',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#FBFAFF',
  },
  authHero: {
    width: 140,
    height: 140,
    borderRadius: 32,
    alignSelf: 'center',
    marginBottom: 14,
  },
  authBrand: {
    marginBottom: 4,
  },
  authSlogan: {
    textAlign: 'center',
    marginBottom: 14,
  },
  authChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 22,
  },
  authChip: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    overflow: 'hidden',
  },
  authHeading: {
    textAlign: 'center',
  },
  authContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FBFAFF',
  },
  logo: {
    fontSize: 38,
    fontWeight: '900',
    color: '#5B3DD1',
    textAlign: 'center',
    marginBottom: 20,
    letterSpacing: 3,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#211A3D',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 17,
    color: '#3D3857',
    lineHeight: 23,
    marginBottom: 22,
  },
  muted: {
    color: '#3D3857',
    fontSize: 17,
    marginTop: 12,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#BEB6E0',
  },
  headerTitles: {
    flex: 1,
    marginRight: 12,
  },
  headerLogo: {
    fontSize: 26,
    fontWeight: '900',
    color: '#5B3DD1',
    letterSpacing: 2,
  },
  headerSubtitle: {
    fontSize: 15,
    color: '#3D3857',
    marginTop: 4,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    padding: 18,
    paddingBottom: 35,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#6D57C9',
    borderRadius: 13,
    padding: 15,
    fontSize: 17,
    marginBottom: 13,
    color: '#211A3D',
  },
  multiline: {
    minHeight: 95,
    textAlignVertical: 'top',
  },
  primaryButton: {
    backgroundColor: '#7657E8',
    padding: 15,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 17,
  },
  secondaryButton: {
    backgroundColor: '#F0ECFD',
    padding: 14,
    borderRadius: 13,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#A697E6',
  },
  secondaryButtonText: {
    color: '#5B3DD1',
    fontWeight: '700',
    fontSize: 17,
  },
  disabledButton: {
    backgroundColor: '#D9D7E3',
    borderColor: '#D9D7E3',
  },
  disabledButtonText: {
    color: '#514C6B',
  },
  link: {
    textAlign: 'center',
    color: '#5B3DD1',
    fontWeight: '700',
    marginTop: 18,
  },
  message: {
    fontSize: 16,
    color: '#3B2A8C',
    backgroundColor: '#F0ECFD',
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#211A3D',
    marginTop: 22,
    marginBottom: 12,
  },
  eventCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginBottom: 18,
    borderWidth: 2,
    borderColor: '#6D57C9',
    overflow: 'hidden',
  },
  eventPhoto: {
    height: 165,
    justifyContent: 'flex-end',
  },
  eventPhotoImage: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
  },
  photoOverlay: {
    backgroundColor: 'rgba(10, 10, 25, 0.55)',
    padding: 12,
  },
  photoCategory: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  eventBody: {
    padding: 16,
  },
  eventTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#211A3D',
    marginBottom: 8,
  },
  eventDescription: {
    fontSize: 16,
    color: '#3D3857',
    lineHeight: 21,
    marginBottom: 10,
  },
  eventInfo: {
    color: '#3D3857',
    fontSize: 16,
    marginTop: 7,
  },
  capacityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    marginTop: 15,
    marginBottom: 8,
  },
  capacityText: {
    color: '#5B3DD1',
    fontSize: 14,
    fontWeight: '800',
  },
  progressBackground: {
    height: 7,
    backgroundColor: '#BEB6E0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: 7,
    backgroundColor: '#A78BFA',
    borderRadius: 10,
  },
  fieldLabel: {
    fontSize: 16,
    color: '#211A3D',
    fontWeight: '700',
    marginBottom: 10,
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 14,
  },
  categoryButton: {
    borderWidth: 1,
    borderColor: '#A697E6',
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 13,
    marginRight: 7,
    marginBottom: 7,
    backgroundColor: '#FFFFFF',
  },
  categorySelected: {
    backgroundColor: '#7657E8',
    borderColor: '#7657E8',
  },
  categoryButtonText: {
    fontSize: 16,
    color: '#2F2950',
  },
  categorySelectedText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  accessibilityRow: {
    paddingVertical: 12,
  },
  helpText: {
    fontSize: 17,
    color: '#3D3857',
    lineHeight: 24,
    marginBottom: 13,
  },
  navigation: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BEB6E0',
    borderRadius: 26,
    marginHorizontal: 10,
    marginBottom: 4,
    paddingVertical: 3,
    paddingHorizontal: 4,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: 18,
  },
  navItemActive: {
    backgroundColor: '#EDE8FD',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  navIcon: {
    fontSize: 20,
    lineHeight: 26,
    marginBottom: 2,
  },
  navCreate: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#7657E8',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
    marginBottom: 2,
  },
  navCreateText: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
  },
  navText: {
    fontSize: 12,
    color: '#514C6B',
    fontWeight: '600',
  },
  navTextActive: {
    color: '#5B3DD1',
    fontWeight: '900',
  },
});
