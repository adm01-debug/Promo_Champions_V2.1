import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

/** Valores aceitos pelo CHECK de `security_events.severity` no banco. */
export const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = (typeof SEVERITIES)[number];

export const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Médio',
  low: 'Baixo',
};

export interface SecurityEvent {
  id: string;
  event_type: string;
  severity: string;
  description: string;
  created_at: string | null;
  ip_address: string | null;
  user_agent: string | null;
  metadata: Json | null;
  user_id: string | null;
  /** Nome do vendedor dono do user_id, quando existe cadastro. */
  actor_name: string | null;
}

export interface SecurityEventsFilters {
  severity?: Severity;
  eventType?: string;
}

/**
 * Lê `public.security_events`, escrita por triggers e funções do banco
 * (`hard_delete_record`, auditoria de `user_roles`, alertas de SLO) e que até
 * agora não tinha nenhuma tela.
 *
 * A policy `security_events_admin_select` libera SELECT só para admin, então
 * a rota que mostra isso tem de ser de admin.
 */
export function useSecurityEvents(filters: SecurityEventsFilters = {}, limit = 100) {
  return useQuery({
    queryKey: ['security-events', filters, limit],
    queryFn: async (): Promise<SecurityEvent[]> => {
      let q = supabase
        .from('security_events')
        .select(
          'id, event_type, severity, description, created_at, ip_address, user_agent, metadata, user_id'
        )
        .order('created_at', { ascending: false })
        .limit(limit);
      if (filters.severity) q = q.eq('severity', filters.severity);
      if (filters.eventType) q = q.eq('event_type', filters.eventType);

      const { data, error } = await q;
      if (error) throw error;

      const rows = data ?? [];
      const userIds = [
        ...new Set(rows.map(r => r.user_id).filter((id): id is string => Boolean(id))),
      ];

      const nomes = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: pessoas } = await supabase
          .from('salespeople')
          .select('auth_user_id, name')
          .in('auth_user_id', userIds);
        for (const p of pessoas ?? []) {
          if (p.auth_user_id) nomes.set(p.auth_user_id, p.name);
        }
      }

      return rows.map(r => ({
        id: r.id,
        event_type: r.event_type,
        severity: r.severity,
        description: r.description,
        created_at: r.created_at,
        // `ip_address` e INET no banco: o supabase-js devolve como string.
        ip_address: r.ip_address == null ? null : String(r.ip_address),
        user_agent: r.user_agent,
        metadata: r.metadata,
        user_id: r.user_id,
        actor_name: r.user_id ? (nomes.get(r.user_id) ?? null) : null,
      }));
    },
  });
}

/** Contagem por severidade da janela carregada, para os cartões do topo. */
export function contarPorSeveridade(eventos: SecurityEvent[]): Record<Severity, number> {
  const base: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const e of eventos) {
    if ((SEVERITIES as readonly string[]).includes(e.severity)) {
      base[e.severity as Severity] += 1;
    }
  }
  return base;
}
