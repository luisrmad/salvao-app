import type { Session } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import type { Tables } from '@/lib/database.types';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export type Perfil = Tables<'perfiles'>;

type Auth = {
  cargando: boolean;
  session: Session | null;
  perfil: Perfil | null;
  terminosVigentes: string | null;
  debeAceptarTerminos: boolean;
  referidosActivos: boolean; // crédito de "pana invita pana" (apagado al lanzar)
  enviarCodigo: (correo: string) => Promise<void>;
  verificarCodigo: (correo: string, codigo: string) => Promise<void>;
  entrarCon: (proveedor: 'google' | 'apple') => Promise<boolean>;
  aceptarTerminos: () => Promise<void>;
  salir: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCargandoSesion(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_evento, nueva) => {
      setSession(nueva);
      if (!nueva) queryClient.clear(); // al salir no queda nada del usuario anterior en memoria
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  const userId = session?.user.id;

  const perfilQuery = useQuery({
    queryKey: ['perfil', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from('perfiles').select('*').eq('id', userId!).single();
      if (error) throw error;
      return data;
    },
  });

  const configQuery = useQuery({
    queryKey: ['config'],
    queryFn: async () => {
      const { data, error } = await supabase.from('config').select('terminos_version, referidos_activos').single();
      if (error) throw error;
      return data;
    },
  });

  const value = useMemo<Auth>(() => {
    const perfil = perfilQuery.data ?? null;
    const terminosVigentes = configQuery.data?.terminos_version ?? null;
    return {
      cargando: cargandoSesion || (!!userId && perfilQuery.isLoading),
      session,
      perfil,
      terminosVigentes,
      debeAceptarTerminos: !!perfil && !!terminosVigentes && perfil.terminos_version !== terminosVigentes,
      referidosActivos: configQuery.data?.referidos_activos ?? false,

      enviarCodigo: async (correo) => {
        const { error } = await supabase.auth.signInWithOtp({
          email: correo.trim().toLowerCase(),
          options: { shouldCreateUser: true },
        });
        if (error) throw error;
      },

      verificarCodigo: async (correo, codigo) => {
        const { error } = await supabase.auth.verifyOtp({
          email: correo.trim().toLowerCase(),
          token: codigo,
          type: 'email',
        });
        if (error) throw error;
      },

      // Google y Apple: se abre el navegador seguro del sistema y vuelve a la app.
      entrarCon: async (proveedor) => {
        const redirectTo = makeRedirectUri({ scheme: 'salvao', path: 'auth' });
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: proveedor,
          options: { redirectTo, skipBrowserRedirect: Platform.OS !== 'web' },
        });
        if (error) throw error;
        if (Platform.OS === 'web') return true; // el navegador redirige solo
        const resultado = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (resultado.type !== 'success') return false;
        const code = new URL(resultado.url).searchParams.get('code');
        if (!code) return false;
        const { error: errorCodigo } = await supabase.auth.exchangeCodeForSession(code);
        if (errorCodigo) throw errorCodigo;
        return true;
      },

      aceptarTerminos: async () => {
        if (!terminosVigentes) return;
        const { error } = await supabase.rpc('aceptar_terminos', { p_version: terminosVigentes });
        if (error) throw error;
        // Actualiza el perfil en memoria ya, para que las rutas protegidas se abran antes de navegar.
        queryClient.setQueryData<Perfil | null>(['perfil', userId], (p) =>
          p ? { ...p, terminos_version: terminosVigentes, terminos_aceptados_en: new Date().toISOString() } : p
        );
        void queryClient.invalidateQueries({ queryKey: ['perfil', userId] });
      },

      salir: async () => {
        await supabase.auth.signOut();
      },
    };
  }, [cargandoSesion, session, userId, perfilQuery.data, perfilQuery.isLoading, configQuery.data, queryClient]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return auth;
}
