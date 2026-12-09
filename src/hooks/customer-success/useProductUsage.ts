import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface EventoDeUso {
  account_id: string;
  user_email: string | null;
  feature_key: string;
  event_type: string;
  occurred_at: string;
}

export interface UsoPorFeature {
  featureKey: string;
  eventos: number;
  usuarios: number;
  ultimoEm: string;
}

export interface AdocaoDaConta {
  accountId: string;
  totalEventos: number;
  features: UsoPorFeature[];
}

/** Agrupa eventos de uso por conta e, dentro dela, por feature_key (eventos, usuários distintos, último uso). */
export function agruparAdocaoPorConta(eventos: readonly EventoDeUso[]): AdocaoDaConta[] {
  const contas = new Map<
    string,
    Map<string, { eventos: number; usuarios: Set<string>; ultimoEm: string }>
  >();
  for (const e of eventos) {
    const features = contas.get(e.account_id) ?? new Map();
    const atual = features.get(e.feature_key) ?? {
      eventos: 0,
      usuarios: new Set<string>(),
      ultimoEm: '',
    };
    atual.eventos += 1;
    if (e.user_email) atual.usuarios.add(e.user_email.toLowerCase());
    if (e.occurred_at > atual.ultimoEm) atual.ultimoEm = e.occurred_at;
    features.set(e.feature_key, atual);
    contas.set(e.account_id, features);
  }
  return [...contas.entries()]
    .map(([accountId, features]) => {
      const lista = [...features.entries()]
        .map(([featureKey, v]) => ({
          featureKey,
          eventos: v.eventos,
          usuarios: v.usuarios.size,
          ultimoEm: v.ultimoEm,
        }))
        .sort((a, b) => b.eventos - a.eventos);
      return {
        accountId,
        totalEventos: lista.reduce((s, f) => s + f.eventos, 0),
        features: lista,
      };
    })
    .sort((a, b) => b.totalEventos - a.totalEventos);
}

/** Eventos de uso dos últimos `dias` dias (RLS: admin/gestor veem tudo; vendedor, só as contas que possui). */
export function useEventosDeUso(dias = 30) {
  return useQuery({
    queryKey: ['product-usage-events', dias],
    staleTime: 60_000,
    queryFn: async (): Promise<EventoDeUso[]> => {
      const desde = new Date(Date.now() - dias * 86_400_000).toISOString();
      const { data, error } = await supabase
        .from('product_usage_events')
        .select('account_id, user_email, feature_key, event_type, occurred_at')
        .gte('occurred_at', desde)
        .order('occurred_at', { ascending: false })
        .limit(5000);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export interface RegistroDeUso {
  accountId: string;
  featureKey: string;
  eventType?: string;
  userEmail?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}

// Evita gravar o mesmo evento a cada render/navegação na mesma sessão da aba.
const jaRegistrados = new Set<string>();

/**
 * Registra um evento em product_usage_events. Fire-and-forget: devolve false (sem lançar) se a
 * RLS recusar — só admin/gestor ou o dono da conta podem gravar — para nunca quebrar a tela.
 * Com `uma_vez` (padrão), o mesmo conta+feature+tipo é gravado uma única vez por sessão da aba.
 */
export async function trackProductUsage(
  registro: RegistroDeUso,
  opcoes: { umaVez?: boolean } = {}
): Promise<boolean> {
  const eventType = registro.eventType ?? 'feature_use';
  const chave = `${registro.accountId}|${registro.featureKey}|${eventType}`;
  if (opcoes.umaVez !== false) {
    if (jaRegistrados.has(chave)) return false;
    jaRegistrados.add(chave);
  }
  const { error } = await supabase.from('product_usage_events').insert({
    account_id: registro.accountId,
    feature_key: registro.featureKey,
    event_type: eventType,
    user_email: registro.userEmail ?? null,
    metadata: registro.metadata ?? {},
  });
  if (error) {
    jaRegistrados.delete(chave);
    if (import.meta.env.DEV) console.warn('trackProductUsage recusado:', error.message);
    return false;
  }
  return true;
}

/** Hook: `track` já preenche o e-mail do usuário logado. */
export function useTrackProductUsage() {
  const { user } = useAuth();
  const email = user?.email ?? null;
  const track = useCallback(
    (registro: RegistroDeUso, opcoes?: { umaVez?: boolean }) =>
      trackProductUsage({ userEmail: email, ...registro }, opcoes),
    [email]
  );
  return { trackProductUsage: track };
}

/** Só para testes: esquece os eventos já registrados na sessão. */
export function _limparRegistrosDeUsoParaTeste() {
  jaRegistrados.clear();
}
