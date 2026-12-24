import React, { useRef, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { frenchError } from './context/AuthProvider';
import { createRecoveryClient, supabase } from './lib/supabaseClient';

type Props = {
  initialEmail: string;
  styles: any;
};

// « Mot de passe oublié » par code reçu par e-mail : tout se passe dans
// l'application, y compris quand elle est installée sur l'écran d'accueil.
export default function ForgotPassword({ initialEmail, styles }: Props) {
  const [step, setStep] = useState<'closed' | 'email' | 'code'>('closed');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  // Client à part : la vérification du code ne connecte pas l'application.
  const recovery = useRef<ReturnType<typeof createRecoveryClient> | null>(null);
  const verified = useRef(false);

  function open() {
    setEmail(initialEmail.trim());
    setCode('');
    setPassword('');
    setShowPassword(false);
    setMessage('');
    recovery.current = null;
    verified.current = false;
    setStep('email');
  }

  async function sendCode() {
    if (!email.trim()) {
      setMessage('Renseigne ton adresse e-mail.');
      return;
    }
    setBusy(true);
    setMessage('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setBusy(false);
    if (error) {
      setMessage(frenchError(error) || '');
      return;
    }
    recovery.current = null;
    verified.current = false;
    setStep('code');
    setMessage(
      'Si un compte existe avec cet e-mail, un code vient d’être envoyé. Pense à regarder dans tes spams.'
    );
  }

  async function changePassword() {
    if (!code.trim() || password.length < 8) {
      setMessage('Saisis le code reçu et un mot de passe d’au moins 8 caractères.');
      return;
    }
    setBusy(true);
    setMessage('');
    recovery.current = recovery.current || createRecoveryClient();
    const client = recovery.current;

    // Le code ne sert qu'une fois : on ne le revérifie pas après un essai raté.
    if (!verified.current) {
      const { error } = await client.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: 'recovery',
      });
      if (error) {
        setBusy(false);
        setMessage(frenchError(error) || '');
        return;
      }
      verified.current = true;
    }

    const { error } = await client.auth.updateUser({ password });
    if (error) {
      setBusy(false);
      setMessage(frenchError(error) || '');
      return;
    }
    await client.auth.signOut({ scope: 'local' });
    setBusy(false);
    setPassword('');
    setStep('closed');
    setMessage('Mot de passe changé ! Connecte-toi avec le nouveau.');
  }

  if (step === 'closed') {
    return (
      <View>
        {message ? <Text style={styles.message}>{message}</Text> : null}
        <TouchableOpacity onPress={open}>
          <Text style={styles.link}>Mot de passe oublié ?</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ marginTop: 20 }}>
      <Text style={styles.subtitle}>
        {step === 'email'
          ? 'Indique ton e-mail pour recevoir un code.'
          : 'Saisis le code reçu par e-mail et ton nouveau mot de passe.'}
      </Text>

      {step === 'email' ? (
        <TextInput
          style={styles.input}
          placeholder="Adresse e-mail"
          placeholderTextColor="#85849A"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
      ) : (
        <View>
          <TextInput
            style={styles.input}
            placeholder="Code reçu par e-mail"
            placeholderTextColor="#85849A"
            value={code}
            onChangeText={setCode}
            keyboardType="number-pad"
          />
          <TextInput
            style={styles.input}
            placeholder="Nouveau mot de passe (8 caractères min.)"
            placeholderTextColor="#85849A"
            value={password}
            onChangeText={setPassword}
            autoCapitalize="none"
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
            <Text style={styles.link}>
              {showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={step === 'email' ? sendCode : changePassword}
        disabled={busy}
      >
        <Text style={styles.primaryButtonText}>
          {busy
            ? 'Patiente...'
            : step === 'email'
              ? 'Recevoir le code'
              : 'Changer mon mot de passe'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => {
          setMessage('');
          setStep('closed');
        }}
      >
        <Text style={styles.link}>Annuler</Text>
      </TouchableOpacity>
    </View>
  );
}
