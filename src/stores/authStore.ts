import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';
import { hashPassword, newSalt } from '../services/passwordHash';
import { Role } from '../domain/permissions';

interface Profile { first_name: string; last_name: string; role: Role }
interface AuthState {
  session: Session | null; profile: Profile | null; ready: boolean;
  init: () => () => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (first: string, last: string, email: string, password: string) => Promise<string | null>;
}

const BAD_LOGIN = 'Correo o contraseña incorrectos.';
const friendly = (m: string) =>
  m.includes('Invalid login') ? BAD_LOGIN
  : m.includes('already registered') ? 'Ese correo ya está registrado.'
  : /network|fetch/i.test(m) ? 'Sin conexión. Inténtalo de nuevo.'
  : `No se pudo completar la acción: ${m}`;

export const useAuth = create<AuthState>()(persist((set) => {
  const loadProfile = async (uid: string) => {
    const { data } = await supabase.from('profiles').select('first_name, last_name, role').eq('id', uid).single();
    if (data) set({ profile: data as Profile }); // sin red se conserva el perfil guardado
  };
  return {
    session: null, profile: null, ready: false,
    init: () => {
      supabase.auth.getSession().then(({ data }) => {
        set({ session: data.session, ready: true });
        if (data.session) loadProfile(data.session.user.id);
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
        set(session ? { session } : { session, profile: null });
        if (session) setTimeout(() => loadProfile(session.user.id), 0);
      });
      supabase.auth.startAutoRefresh();
      const app = AppState.addEventListener('change', (s) =>
        s === 'active' ? supabase.auth.startAutoRefresh() : supabase.auth.stopAutoRefresh());
      return () => { sub.subscription.unsubscribe(); app.remove(); };
    },
    // La contraseña escrita nunca sale del teléfono: al servidor viaja su hash BCrypt
    signIn: async (email, password) => {
      const mail = email.trim().toLowerCase();
      const { data: salt, error: saltError } = await supabase.rpc('get_login_salt', { p_email: mail });
      if (saltError) return friendly(saltError.message);
      try {
        const hash = await hashPassword(password, salt as string);
        const { error } = await supabase.auth.signInWithPassword({ email: mail, password: hash });
        return error ? friendly(error.message) : null;
      } catch {
        return BAD_LOGIN;
      }
    },
    signUp: async (first, last, email, password) => {
      const salt = await newSalt(); // aleatorio, generado con expo-crypto
      const hash = await hashPassword(password, salt);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(), password: hash,
        options: { data: { first_name: first, last_name: last, pw_salt: salt } },
      });
      if (error) return friendly(error.message);
      return data.session ? null : 'Cuenta creada. Revisa tu correo para confirmarla.';
    },
  };
}, { name: 'auth-v1', storage: createJSONStorage(() => AsyncStorage), partialize: (s) => ({ profile: s.profile }) }));

export const useRole = (): Role => useAuth((s) => s.profile?.role ?? 'vecino');
