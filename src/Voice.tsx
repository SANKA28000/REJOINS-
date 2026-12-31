import React, { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { supabase } from './lib/supabaseClient';

export const VOICE_BODY = '🎤 Message vocal';
const MAX_SECONDS = 60;
const web: any = globalThis;

const player = (src: string) =>
  React.createElement('audio', { src, controls: true, preload: 'metadata', style: { width: 240, maxWidth: '100%' } });

function toUrl(data: string, mime: string): string {
  const bytes = web.atob(data);
  const array = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) array[i] = bytes.charCodeAt(i);
  return web.URL.createObjectURL(new web.Blob([array], { type: mime }));
}

// Lecture d'un vocal reçu ou envoyé.
export function VoiceNote({ messageId }: { messageId: string }) {
  const [url, setUrl] = useState('');
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    let created = '';
    supabase.from('voice_notes').select('mime, data').eq('message_id', messageId).maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        if (!data) return setMissing(true);
        created = toUrl(data.data, data.mime);
        setUrl(created);
      });
    return () => {
      active = false;
      if (created) web.URL.revokeObjectURL(created);
    };
  }, [messageId]);

  return (
    <View>
      <Text style={{ color: '#211A3D', fontSize: 17, marginBottom: 4 }}>{VOICE_BODY}</Text>
      {url ? player(url) : missing ? null : <Text style={{ color: '#514C6B' }}>Chargement…</Text>}
    </View>
  );
}

type Props = { styles: any; conversationId: string; canSend: () => Promise<boolean>; onSent: (messageId: string) => void; compact?: boolean };

// Enregistrer, réécouter, puis envoyer.
export function VoiceRecorder({ styles, conversationId, canSend, onSent, compact }: Props) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<{ url: string; blob: any } | null>(null);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState('');
  const recorder = useRef<any>(null);
  const alive = useRef(true);

  function stop() {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop();
    };
  }, []);

  useEffect(() => {
    if (!recording) return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    const limit = setTimeout(stop, MAX_SECONDS * 1000);
    return () => {
      clearInterval(timer);
      clearTimeout(limit);
    };
  }, [recording]);

  async function start() {
    setNote('');
    let stream: any;
    try {
      stream = await web.navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/mp4', 'audio/webm'].find((item) => web.MediaRecorder.isTypeSupported(item));
      const media = new web.MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 });
      const parts: any[] = [];
      media.ondataavailable = (event: any) => { if (event.data?.size) parts.push(event.data); };
      media.onstop = () => {
        stream.getTracks().forEach((track: any) => track.stop());
        if (!alive.current) return;
        setRecording(false);
        const blob = new web.Blob(parts, { type: (media.mimeType || type || 'audio/mp4').split(';')[0] });
        setClip({ url: web.URL.createObjectURL(blob), blob });
      };
      media.start();
      recorder.current = media;
      setSeconds(0);
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((track: any) => track.stop());
      setNote('Micro indisponible. Autorise le micro pour REJOINS, puis réessaie.');
    }
  }

  function cancel() {
    if (clip) web.URL.revokeObjectURL(clip.url);
    setClip(null);
    setNote('');
  }

  async function send() {
    if (!clip || sending || !(await canSend())) return;
    setSending(true);
    setNote('');
    const data: string = await new Promise((resolve) => {
      const reader = new web.FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
      reader.readAsDataURL(clip.blob);
    });
    const { data: id, error } = await supabase.rpc('send_voice', {
      p_conversation: conversationId,
      p_mime: clip.blob.type,
      p_data: data,
    });
    setSending(false);
    if (error || !id) {
      setNote('Impossible d’envoyer le vocal.');
      return;
    }
    cancel();
    onSent(id);
  }

  // Dans la messagerie, un simple bouton rond tant qu’on n’enregistre pas.
  if (compact && !clip && !recording && !note) {
    return (
      <TouchableOpacity accessibilityLabel="Message vocal" onPress={start} style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#4C28A0', alignItems: 'center', justifyContent: 'center' }}>
        {/* Micro blanc dessiné : l’emoji gris se voyait mal sur fond foncé. */}
        <View style={{ width: 11, height: 18, borderRadius: 6, backgroundColor: '#FFFFFF' }} />
        <View style={{ width: 20, height: 10, marginTop: -7, borderWidth: 2, borderTopWidth: 0, borderColor: '#FFFFFF', borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }} />
        <View style={{ width: 2, height: 4, backgroundColor: '#FFFFFF' }} />
        <View style={{ width: 12, height: 2, backgroundColor: '#FFFFFF' }} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={[{ marginBottom: 8 }, compact ? { width: '100%', marginBottom: 0 } : null]}>
      {clip ? (
        <View style={{ alignItems: 'center' }}>
          {player(clip.url)}
          <TouchableOpacity style={[styles.primaryButton, { alignSelf: 'stretch' }]} onPress={send} disabled={sending}>
            <Text style={styles.primaryButtonText}>{sending ? 'Envoi…' : '📤 Envoyer le vocal'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={{ padding: 8 }} onPress={cancel}>
            <Text style={styles.muted}>✕ Annuler</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.secondaryButton} onPress={recording ? stop : start}>
          <Text style={styles.secondaryButtonText}>
            {recording ? `⏹️ Arrêter (${seconds} s / ${MAX_SECONDS})` : '🎤 Message vocal'}
          </Text>
        </TouchableOpacity>
      )}
      {clip || recording ? <Text style={styles.muted}>Pense aux personnes sourdes ou malentendantes : écris aussi ton message.</Text> : null}
      {note ? <Text style={styles.message}>{note}</Text> : null}
    </View>
  );
}
