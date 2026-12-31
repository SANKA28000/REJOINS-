import React, { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';

const web: any = globalThis;
const HELP = 'La dictée ne marche pas ici. Touche la case, puis le micro 🎤 en bas de ton clavier.';

type Props = { value: string; onChange: (text: string) => void; onProblem: (message: string) => void };

// Dicter : la voix devient du texte dans la case, que l'on relit avant d'envoyer.
export default function Dictation({ value, onChange, onProblem }: Props) {
  const [listening, setListening] = useState(false);
  const recognition = useRef<any>(null);
  const written = useRef('');

  // Couper net : plus aucun texte ne doit arriver après.
  function cancel() {
    const current = recognition.current;
    recognition.current = null;
    if (current) {
      current.onresult = current.onend = current.onerror = null;
      current.abort();
    }
    setListening(false);
  }

  useEffect(() => cancel, []);
  // Message envoyé pendant la dictée : on arrête, pour ne pas le réécrire.
  useEffect(() => {
    if (!value && written.current) {
      written.current = '';
      cancel();
    }
  }, [value]);

  function toggle() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    onProblem('');
    const Recognition = web.SpeechRecognition || web.webkitSpeechRecognition;
    if (!Recognition) return onProblem(HELP);
    const before = value.trim();
    written.current = '';
    const current = new Recognition();
    current.lang = 'fr-FR';
    current.interimResults = true;
    current.continuous = true;
    current.onresult = (event: any) => {
      const heard = Array.from(event.results as ArrayLike<any>).map((result: any) => result[0].transcript).join('').trim();
      written.current = [before, heard].filter(Boolean).join(' ');
      onChange(written.current);
    };
    current.onerror = (event: any) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') onProblem(HELP);
    };
    current.onend = () => {
      recognition.current = null;
      setListening(false);
    };
    try {
      current.start();
      recognition.current = current;
      setListening(true);
    } catch {
      onProblem(HELP);
    }
  }

  return (
    <TouchableOpacity
      accessibilityLabel={listening ? 'Arrêter la dictée' : 'Dicter un message'}
      onPress={toggle}
      style={{ position: 'absolute', right: 5, bottom: 5, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: listening ? '#DC2626' : '#EDE8FE' }}
    >
      <Text style={{ fontSize: 19, color: '#FFFFFF' }}>{listening ? '■' : '🗣️'}</Text>
    </TouchableOpacity>
  );
}
