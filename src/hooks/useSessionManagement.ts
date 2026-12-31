import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import {
  detectDeviceInfo,
  getStoredSessionId,
  setStoredSessionId,
  clearStoredSessionId,
} from './sessionHelpers';

interface ActiveSession {
  id: string;
  user_id: string;
  session_token: string | null;
  ip_address: string | null;
  user_agent: string | null;
  device_info: Record<string, unknown> | null;
  last_activity: string;
  created_at: string;
  expires_at: string | null;
  refresh_count: number;
  last_refresh_at: string | null;
  max_lifetime_hours: number;
}

const SESSION_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutos

/**
 * Timeout de inatividade prometido em docs/SECURITY.md ("30-minute idle
 * timeout"). Antes só existia expiração absoluta de 24h com refresh por
 * atividade — quem ficava logado e saía da máquina continuava com sessão
 * válida. A checagem roda a cada 60s no guard de todas as rotas protegidas.
 */
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const IDLE_WARNING_MS = 5 * 60 * 1000;
const ACTIVITY_STORAGE_KEY = 'promo:session-last-activity';

function readLastActivity(): number {
  if (typeof window === 'undefined') return Date.now();
  const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
  const parsed = raw ? Number(raw) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : Date.now();
}

function writeLastActivity(at: number) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ACTIVITY_STORAGE_KEY, String(at));
  }
}

export function clearLastActivity() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
  }
}

export const useSessionManagement = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [currentSession, setCurrentSession] = useState<ActiveSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const checkIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const getDeviceInfo = useCallback(() => detectDeviceInfo(), []);

  // Criar nova sessão
  const createSession = useCallback(async (): Promise<string | null> => {
    if (!user) return null;

    try {
      const deviceInfo = getDeviceInfo();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas
      const sessionToken = crypto.randomUUID();

      const { data, error } = await supabase
        .from('active_sessions')
        .insert({
          user_id: user.id,
          session_token: sessionToken,
          user_agent: navigator.userAgent,
          device_info: deviceInfo,
          expires_at: expiresAt.toISOString(),
          last_activity: new Date().toISOString(),
          max_lifetime_hours: 24,
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSession(data as ActiveSession);

      // Salvar token no localStorage
      setStoredSessionId(data.id);

      return data.id;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error creating session:', error);
      }
      return null;
    }
  }, [user, getDeviceInfo]);

  // Carregar sessões ativas
  const fetchSessions = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('active_sessions')
        .select('*')
        .eq('user_id', user.id)
        .gt('expires_at', new Date().toISOString())
        .order('last_activity', { ascending: false });

      if (error) throw error;
      setSessions((data || []) as ActiveSession[]);

      // Identificar sessão atual
      const currentSessionId = getStoredSessionId();
      if (currentSessionId) {
        const current = data?.find(s => s.id === currentSessionId);
        if (current) {
          setCurrentSession(current as ActiveSession);
        }
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error fetching sessions:', error);
      }
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  // Atualizar atividade da sessão — throttle: no máximo 1x a cada 10s
  const lastActivityUpdate = useRef<number>(0);
  const updateActivity = useCallback(async () => {
    const sessionId = getStoredSessionId();
    if (!sessionId || !user) return;
    const now = Date.now();
    if (now - lastActivityUpdate.current < 10_000) return;
    lastActivityUpdate.current = now;

    try {
      await supabase
        .from('active_sessions')
        .update({ last_activity: new Date().toISOString() })
        .eq('id', sessionId);
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error updating activity:', error);
      }
    }
  }, [user]);

  // Refresh da sessão
  const refreshSession = useCallback(async (): Promise<boolean> => {
    const sessionId = getStoredSessionId();
    if (!sessionId) return false;

    try {
      const { data, error } = await supabase.rpc('refresh_session', {
        session_id: sessionId,
      });

      if (error) throw error;

      if (data) {
        await fetchSessions();
        return true;
      }
      return false;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error refreshing session:', error);
      }
      return false;
    }
  }, [fetchSessions]);

  /**
   * Validar sessão.
   *
   * `semSessao` existe para separar "ainda não há sessão registrada" de
   * "a sessão registrada não vale mais". As duas coisas voltavam como
   * `valid: false`, e quem chama deslogava o usuário — então, no primeiro
   * mount depois do login, a verificação corria antes de `createSession`
   * gravar o id e **derrubava o login que acabou de acontecer**.
   */
  const validateSession = useCallback(async (): Promise<{
    valid: boolean;
    needsRefresh: boolean;
    semSessao: boolean;
  }> => {
    const sessionId = getStoredSessionId();
    if (!sessionId) return { valid: false, needsRefresh: false, semSessao: true };

    try {
      const { data, error } = await supabase.rpc('validate_session', {
        session_id: sessionId,
      });

      if (error) throw error;

      if (data && data.length > 0) {
        const result = data[0];
        return {
          valid: result.valid,
          needsRefresh: result.needs_refresh,
          semSessao: false,
        };
      }
      return { valid: false, needsRefresh: false, semSessao: false };
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error validating session:', error);
      }
      return { valid: false, needsRefresh: false, semSessao: false };
    }
  }, []);

  // Encerrar sessão específica
  const terminateSession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      try {
        const { error } = await supabase
          .from('active_sessions')
          .delete()
          .eq('id', sessionId);

        if (error) throw error;

        // Se for a sessão atual, fazer logout
        if (sessionId === getStoredSessionId()) {
          clearStoredSessionId();
          // Só este aparelho: o padrão do signOut é global.
          await supabase.auth.signOut({ scope: 'local' });
          toast.info('Sessão encerrada');
        } else {
          toast.success('Sessão encerrada');
        }

        await fetchSessions();
        return true;
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error('Error terminating session:', error);
        }
        toast.error('Erro ao encerrar sessão');
        return false;
      }
    },
    [fetchSessions]
  );

  // Encerrar todas as outras sessões
  const terminateOtherSessions = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    const currentSessionId = getStoredSessionId();

    try {
      const { error } = await supabase
        .from('active_sessions')
        .delete()
        .eq('user_id', user.id)
        .neq('id', currentSessionId || '');

      if (error) throw error;

      // Apagar a linha de active_sessions não invalida o token do outro
      // aparelho: até aqui a revogação era cosmética — a tela dizia "outras
      // sessões encerradas" e quem estava logado em outro lugar continuava
      // entrando, porque o refresh token seguia válido. `scope: 'others'`
      // revoga no servidor de autenticação, mantendo esta sessão de pé.
      const { error: revokeError } = await supabase.auth.signOut({ scope: 'others' });
      if (revokeError) throw revokeError;

      toast.success('Outras sessões encerradas');
      await fetchSessions();
      return true;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error terminating other sessions:', error);
      }
      toast.error('Erro ao encerrar sessões');
      return false;
    }
  }, [user, fetchSessions]);

  // Encerrar todas as sessões, inclusive esta
  const terminateAllSessions = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('active_sessions')
        .delete()
        .eq('user_id', user.id);
      if (error) throw error;

      const { error: revokeError } = await supabase.auth.signOut({ scope: 'global' });
      if (revokeError) throw revokeError;

      clearStoredSessionId();
      clearLastActivity();
      toast.success('Todas as sessões encerradas');
      return true;
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Error terminating all sessions:', error);
      }
      toast.error('Erro ao encerrar sessões');
      return false;
    }
  }, [user]);

  // Verificação periódica da sessão
  useEffect(() => {
    if (!user) return;

    const checkSession = async () => {
      const { valid, needsRefresh, semSessao } = await validateSession();

      // Sem id guardado a sessão ainda não foi criada (primeiro mount depois
      // do login, ou storage limpo). Criar é o certo; deslogar aqui era a
      // corrida que derrubava o login recém-feito.
      if (semSessao) {
        await createSession();
        return;
      }

      if (!valid) {
        toast.warning('Sua sessão expirou. Por favor, faça login novamente.');
        clearStoredSessionId();
        clearLastActivity();
        // Só este aparelho: global aqui derrubaria quem acabou de encerrar
        // esta sessão a partir de outro.
        await supabase.auth.signOut({ scope: 'local' });
        return;
      }

      // Timeout de inatividade (docs/SECURITY.md). Só olha o relógio: a
      // atividade é gravada em updateActivity() nos mesmos eventos de interação.
      if (Date.now() - readLastActivity() > IDLE_TIMEOUT_MS) {
        toast.warning(
          'Sessão encerrada por 30 minutos de inatividade. Faça login novamente.'
        );
        clearStoredSessionId();
        clearLastActivity();
        await supabase.auth.signOut();
        return;
      }

      if (needsRefresh) {
        const refreshed = await refreshSession();
        if (refreshed && import.meta.env.DEV) {
          void 0;
        }
      }
    };

    // Verificar imediatamente
    checkSession();

    // Configurar intervalo
    checkIntervalRef.current = setInterval(checkSession, SESSION_CHECK_INTERVAL);

    // Atualizar atividade em interações
    const handleActivity = () => {
      writeLastActivity(Date.now());
      updateActivity();
    };
    writeLastActivity(Date.now());
    window.addEventListener('click', handleActivity);
    window.addEventListener('keypress', handleActivity);
    window.addEventListener('pointerdown', handleActivity);
    window.addEventListener('scroll', handleActivity, { passive: true });
    window.addEventListener('visibilitychange', handleActivity);

    return () => {
      if (checkIntervalRef.current) {
        clearInterval(checkIntervalRef.current);
      }
      window.removeEventListener('click', handleActivity);
      window.removeEventListener('keypress', handleActivity);
      window.removeEventListener('pointerdown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('visibilitychange', handleActivity);
    };
  }, [user, validateSession, refreshSession, updateActivity, createSession]);

  // Carregar sessões ao montar
  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  // Criar sessão ao fazer login
  useEffect(() => {
    if (user && !getStoredSessionId()) {
      createSession();
    }
  }, [user, createSession]);

  return {
    sessions,
    currentSession,
    isLoading,
    createSession,
    refreshSession,
    validateSession,
    terminateSession,
    terminateOtherSessions,
    terminateAllSessions,
    updateActivity,
    refetch: fetchSessions,
  };
};
