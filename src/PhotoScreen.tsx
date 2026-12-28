import React, { createElement, useEffect, useRef, useState } from 'react';
import { Platform, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';

type Props = {
  styles: any;
  // Vrai quand le membre n'a pas encore de photo : il doit en ajouter une pour continuer.
  required: boolean;
  message: string;
  onPhoto: (blob: Blob) => Promise<void>;
  onLibrary: () => void;
  onClose: () => void;
  onSignOut: () => void;
};

const canUseCamera = () =>
  Platform.OS === 'web' && typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

// Photo de profil façon photo d'identité : la tête dans le cadre.
export default function PhotoScreen({ styles, required, message, onPhoto, onLibrary, onClose, onSignOut }: Props) {
  const videoRef = useRef<any>(null);
  const streamRef = useRef<any>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [facing, setFacing] = useState<'user' | 'environment'>('user'); // avant ou arrière
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track: any) => track.stop());
    streamRef.current = null;
  }

  useEffect(() => stopCamera, []);

  // La vidéo n'existe qu'une fois le cadre affiché.
  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play?.().catch(() => {});
    }
  }, [cameraOn]);

  async function startCamera(side: 'user' | 'environment' = facing) {
    setError('');
    setShot(null);
    try {
      stopCamera();
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: side, width: { ideal: 1280 }, height: { ideal: 1280 } },
        audio: false,
      });
      setFacing(side);
      setCameraOn(true);
      // La vidéo est déjà affichée quand on change de caméra.
      if (videoRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play?.().catch(() => {});
      }
    } catch {
      setError('Impossible d’ouvrir l’appareil photo. Autorise la caméra, ou choisis une photo ci-dessous.');
    }
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    // On garde le carré central, exactement ce qui est visible dans le cadre.
    const side = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 800;
    canvas.getContext('2d')!.drawImage(
      video,
      (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side,
      0, 0, 800, 800
    );
    canvas.toBlob((blob) => {
      if (!blob) return;
      stopCamera();
      setCameraOn(false);
      setShot({ blob, url: canvas.toDataURL('image/jpeg', 0.85) });
    }, 'image/jpeg', 0.85);
  }

  async function usePhoto() {
    if (!shot) return;
    setSaving(true);
    setError('');
    try {
      await onPhoto(shot.blob);
    } catch (problem: any) {
      setError(
        problem?.name === 'NoFace'
          ? problem.message
          : 'La photo n’a pas pu être enregistrée. Vérifie ta connexion et réessaie.'
      );
      setSaving(false);
    }
  }

  const frame = { width: '100%', maxWidth: 360, aspectRatio: 1, alignSelf: 'center', borderRadius: 22, overflow: 'hidden', backgroundColor: '#1B1630', marginTop: 14, marginBottom: 6 } as any;
  const media = { width: '100%', height: '100%', objectFit: 'cover' } as any;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentInner}>
        <Text style={styles.heading}>{required ? 'Ajoute ta photo' : 'Ma photo'}</Text>
        <Text style={styles.subtitle}>
          Comme pour une photo d’identité : mets ta tête dans le cadre, de face, avec une bonne lumière. Une seule personne, sans lunettes de soleil. L’arrière-plan sera flouté automatiquement.
        </Text>

        {cameraOn || shot ? (
          <View style={frame}>
            {shot
              ? createElement('img', { src: shot.url, alt: 'Ta photo', style: media })
              : createElement('video', { ref: videoRef, autoPlay: true, playsInline: true, muted: true, style: { ...media, transform: facing === 'user' ? 'scaleX(-1)' : 'none' } })}
            {!shot
              ? createElement('div', {
                  style: { position: 'absolute', left: '18%', top: '7%', width: '64%', height: '82%', borderRadius: '50%', border: '4px dashed #FFFFFF', boxShadow: '0 0 0 999px rgba(20,12,45,0.55)', pointerEvents: 'none' },
                })
              : null}
          </View>
        ) : null}

        {error ? <Text style={styles.message}>{error}</Text> : null}
        {message ? <Text style={styles.message}>{message}</Text> : null}

        {shot ? (
          <>
            <TouchableOpacity style={styles.primaryButton} onPress={usePhoto} disabled={saving}>
              <Text style={styles.primaryButtonText}>{saving ? 'Vérification de la photo…' : '✅ Utiliser cette photo'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => startCamera()} disabled={saving}>
              <Text style={styles.secondaryButtonText}>🔄 Reprendre</Text>
            </TouchableOpacity>
          </>
        ) : cameraOn ? (
          <>
            <TouchableOpacity style={styles.primaryButton} onPress={takePhoto}>
              <Text style={styles.primaryButtonText}>📸 Prendre la photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => startCamera(facing === 'user' ? 'environment' : 'user')}>
              <Text style={styles.secondaryButtonText}>🔄 Caméra {facing === 'user' ? 'arrière' : 'avant'}</Text>
            </TouchableOpacity>
          </>
        ) : canUseCamera() ? (
          <TouchableOpacity style={styles.primaryButton} onPress={() => startCamera()}>
            <Text style={styles.primaryButtonText}>📸 Me prendre en photo</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={styles.secondaryButton} onPress={onLibrary} disabled={saving}>
          <Text style={styles.secondaryButtonText}>🖼️ Choisir dans mes photos</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={required ? onSignOut : onClose}>
          <Text style={[styles.muted, { textAlign: 'center' }]}>{required ? 'Me déconnecter' : 'Annuler'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
