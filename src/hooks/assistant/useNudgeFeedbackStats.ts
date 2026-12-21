import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface NudgeFeedbackRow {
  feedback: string;
  created_at: string;
}

export interface NudgeFeedbackStats {
  /** Nudges gerados no período. */
  total: number;
  /** Nudges em que o vendedor clicou em aceitar. */
  accepted: number;
  /** Nudges descartados explicitamente. */
  dismissed: number;
  /** Nudges que ficaram sem resposta. */
  pending: number;
  /** accepted + dismissed — base da taxa de aceite. */
  answered: number;
  /** Percentual inteiro de aceite sobre os respondidos; null quando ninguém respondeu. */
  acceptanceRate: number | null;
  /** Data/hora do nudge mais recente do período (ISO) ou null. */
  lastNudgeAt: string | null;
}

/** Limite defensivo: um vendedor não gera centenas de nudges em 30 dias. */
const MAX_ROWS = 500;

/**
 * Agrega as linhas de feedback de nudge em contadores e taxa de aceite.
 *
 * Função pura e exportada para permitir teste direto da regra de agregação,
 * sem depender de rede ou de React Query.
 */
export function aggregateNudgeFeedback(rows: NudgeFeedbackRow[]): NudgeFeedbackStats {
  let accepted = 0;
  let dismissed = 0;
  let pending = 0;
  let lastNudgeAt: string | null = null;

  for (const row of rows) {
    if (row.feedback === 'accepted') accepted += 1;
    else if (row.feedback === 'dismissed') dismissed += 1;
    else pending += 1;

    if (row.created_at && (lastNudgeAt === null || row.created_at > lastNudgeAt)) {
      lastNudgeAt = row.created_at;
    }
  }

  const answered = accepted + dismissed;

  return {
    total: rows.length,
    accepted,
    dismissed,
    pending,
    answered,
    acceptanceRate: answered === 0 ? null : Math.round((accepted / answered) * 100),
    lastNudgeAt,
  };
}

/**
 * Taxa de aceite dos nudges proativos do assistente para um vendedor.
 *
 * Lê `personal_assistant_nudges` — a mesma tabela que `usePersonalAssistant`
 * grava em `checkProactiveNudge`/`submitNudgeFeedback` — usando o índice parcial
 * `idx_pa_nudges_feedback` e o índice `idx_pa_nudges_sp_created`.
 *
 * Cenários cobertos:
 * - Vendedor sem nudges no período → stats zerados (não é erro).
 * - Falha de leitura propaga como erro, em vez de virar "zero nudges".
 * - RLS restringe a leitura ao próprio vendedor (admin/gestor leem todos).
 */
export function useNudgeFeedbackStats(salespersonId: string | null, days = 30) {
  return useQuery({
    queryKey: ['assistant-nudge-feedback-stats', salespersonId, days],
    enabled: Boolean(salespersonId),
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<NudgeFeedbackStats> => {
      if (!salespersonId) return aggregateNudgeFeedback([]);
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('personal_assistant_nudges')
        .select('feedback, created_at')
        .eq('salesperson_id', salespersonId)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(MAX_ROWS);
      if (error) throw error;
      return aggregateNudgeFeedback((data ?? []) as NudgeFeedbackRow[]);
    },
  });
}
