
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from '../lib/supabaseClient';

type AuthContextType = {
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<any>;
  signUp: (email: string, password: string, name: string) => Promise<any>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Messages d'erreur Supabase traduits en français.
const AUTH_ERRORS: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  email_not_confirmed:
    'Confirme ton adresse e-mail avant de te connecter (vérifie aussi les spams).',
  user_already_exists: 'Un compte existe déjà avec cet e-mail.',
  email_exists: 'Un compte existe déjà avec cet e-mail.',
  weak_password: 'Mot de passe trop faible : choisis-en un plus long.',
  email_address_invalid: 'Cette adresse e-mail n’est pas valide.',
  validation_failed: 'Vérifie ton adresse e-mail et ton mot de passe.',
  over_email_send_rate_limit:
    'Un e-mail vient peut-être déjà de partir. Regarde ta boîte et tes spams, puis réessaie dans quelques minutes.',
  over_request_rate_limit: 'Trop d’essais. Patiente quelques minutes.',
  email_address_not_authorized:
    'Les inscriptions par e-mail ne sont pas encore ouvertes pour cette adresse.',
  otp_expired: 'Code incorrect ou expiré. Vérifie-le ou demande un nouveau code.',
  same_password: 'Choisis un mot de passe différent de l’ancien.',
  signup_disabled: 'Les inscriptions sont fermées pour le moment.',
};

export function frenchError(error: { code?: string; message: string } | null) {
  if (!error) return undefined;
  if (error.code && AUTH_ERRORS[error.code]) return AUTH_ERRORS[error.code];
  if (/fetch|network|load failed/i.test(error.message)) {
    return 'Problème de connexion internet. Réessaie.';
  }
  return `Une erreur est survenue : ${error.message}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        setLoading(false);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: frenchError(error) };
  }

  async function signUp(email: string, password: string, name: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name, first_name: name },
      },
    });

    return {
      error: frenchError(error),
      message: data.user && !data.session
        ? 'Vérifie ton adresse e-mail pour confirmer ton compte. Pense à regarder dans tes spams.'
        : undefined,
    };
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth doit être utilisé dans AuthProvider');
  }
  return context;
}
