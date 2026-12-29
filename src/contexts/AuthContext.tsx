import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  ReactNode,
  useMemo,
  useCallback,
} from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useIdleTimeout } from '@/hooks/useIdleTimeout';
import { toast as avisar } from '@/hooks/use-toast';
import { useToast } from '@/hooks/use-toast';
import { useCheckIPStatus } from '@/hooks/useSecurityMonitoring';
import { MENSAGEM_IP_BLOQUEADO } from '@/lib/security/ipGate';
import { knownDeviceService } from '@/services/knownDeviceService';

interface Salesperson {
  id: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  role: string;
  commission_rate: number;
  notify_sales_in_app: boolean | null;
  notify_sales_email: boolean | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  salesperson: Salesperson | null;
  isLoading: boolean;
  refreshSalesperson: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  /** Verdadeiro no último minuto antes do logout por inatividade. */
  idleWarning: boolean;
  /** Reinicia o contador de inatividade (mantém a sessão aberta). */
  stayActive: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [salesperson, setSalesperson] = useState<Salesperson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const fetchedRef = useRef<string | null>(null);
  /** Último usuário cujo dispositivo já foi registrado nesta montagem. */
  const dispositivoRegistradoRef = useRef<string | null>(null);

  const fetchSalesperson = useCallback(async (authUserId: string, force = false) => {
    if (!force && fetchedRef.current === authUserId) return;

    try {
      const { data, error } = await supabase
        .from('salespeople')
        .select(
          'id, name, email, avatar_url, role, commission_rate, notify_sales_in_app, notify_sales_email'
        )
        .eq('auth_user_id', authUserId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSalesperson(data);
        fetchedRef.current = authUserId;
      } else {
        // User is logged in but has no salesperson record
        setSalesperson(null);
        fetchedRef.current = authUserId;
      }
    } catch (error) {
      // Conta desativada: o banco recusa toda chamada. Sai sem recarregar, para o aviso ficar na tela.
      if ((error as { code?: string } | null)?.code === 'PT403') {
        setSalesperson(null);
        fetchedRef.current = null;
        avisar({
          title: 'Conta desativada',
          description: 'Fale com o administrador para voltar a ter acesso.',
          variant: 'destructive',
        });
        await supabase.auth.signOut();
        return;
      }
      console.error('Error fetching salesperson profile:', error);
      // Reset ref so we can try again on next mount/refresh
      fetchedRef.current = null;
    }
  }, []);

  const refreshSalesperson = useCallback(async () => {
    if (user?.id) {
      await fetchSalesperson(user.id, true);
    }
  }, [user, fetchSalesperson]);

  useEffect(() => {
    let mounted = true;

    const initSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!mounted) return;

        setSession(session);
        setUser(session?.user ?? null);

        if (session?.user) {
          void fetchSalesperson(session.user.id);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;

      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);

      if (session?.user) {
        void fetchSalesperson(session.user.id);
        // Só no login de verdade. TOKEN_REFRESHED/INITIAL_SESSION/USER_UPDATED
        // reaproveitam uma sessão existente e não são acesso novo.
        if (
          event === 'SIGNED_IN' &&
          dispositivoRegistradoRef.current !== session.user.id
        ) {
          dispositivoRegistradoRef.current = session.user.id;
          // Fora do caminho que abre a sessão: `registrarAcessoAtual` nunca
          // lança, e nada aqui espera por ela. Se o registro ou o e-mail de
          // alerta falhar, o usuário entra do mesmo jeito.
          void knownDeviceService.registrarAcessoAtual();
        }
      } else {
        dispositivoRegistradoRef.current = null;
        setSalesperson(null);
        fetchedRef.current = null;
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchSalesperson]);

  // Portão de IP do login: usa a mesma regra de `is_ip_blocked`/`is_ip_whitelisted`
  // (fonte única em src/lib/security/ipGate.ts), falhando aberto se a checagem não responder.
  const { checarCliente } = useCheckIPStatus();

  const signIn = useCallback(
    async (email: string, password: string) => {
      const portao = await checarCliente();
      if (portao.bloqueado) return { error: new Error(MENSAGEM_IP_BLOQUEADO) };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error };
    },
    [checarCliente]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSalesperson(null);
    setUser(null);
    setSession(null);
    fetchedRef.current = null;
    try {
      await caches.delete('api-cache');
    } catch {
      /* SW not available */
    }
    window.location.href = '/auth';
  }, []);

  const { toast } = useToast();

  const { showWarning, stayActive } = useIdleTimeout({
    enabled: Boolean(user),
    onTimeout: () => {
      toast({
        title: 'Sessão encerrada por inatividade',
        description:
          'Por segurança, você foi desconectado após 30 minutos sem atividade.',
        variant: 'destructive',
      });
      void signOut();
    },
    warningMs: 60 * 1000,
  });

  const value = useMemo(
    () => ({
      user,
      session,
      salesperson,
      isLoading,
      refreshSalesperson,
      signIn,
      signOut,
      idleWarning: showWarning,
      stayActive,
    }),
    [
      user,
      session,
      salesperson,
      isLoading,
      refreshSalesperson,
      signIn,
      signOut,
      showWarning,
      stayActive,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * Como `useAuth`, mas devolve `null` em vez de estourar quando não há
 * AuthProvider acima. Para hooks que só precisam saber se há vendedor e
 * conseguem trabalhar sem sessão (regras de contato, limite de ligações).
 */
export function useOptionalAuth(): AuthContextType | null {
  return useContext(AuthContext) ?? null;
}
