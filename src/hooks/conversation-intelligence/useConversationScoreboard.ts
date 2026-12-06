import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ConversationScoreRow {
  user_id: string;
  user_name: string;
  total_analyses: number;
  positive_count: number;
  negative_count: number;
  neutral_count: number;
  mixed_count: number;
  positive_pct: number;
  avg_buying_signals: number;
  avg_risk_signals: number;
  avg_objections: number;
  last_analysis_at: string | null;
}

export interface ConversationScoreboard {
  rows: ConversationScoreRow[];
  totals: {
    analyses: number;
    positive_pct: number;
    avg_buying_signals: number;
    avg_objections: number;
  };
}

/**
 * Placar por analista a partir da view `conversation_insights_summary`
 * (`security_invoker`, agrupada por `conversation_analyses.analyzed_by`):
 * gestor/admin vê a equipe, vendedor vê só a própria linha.
 */
export function useConversationScoreboard() {
  return useQuery({
    queryKey: ['conversation-scoreboard'],
    queryFn: async (): Promise<ConversationScoreboard> => {
      const { data, error } = await supabase
        .from('conversation_insights_summary')
        .select(
          'user_id, total_analyses, positive_count, negative_count, neutral_count, mixed_count, avg_buying_signals, avg_risk_signals, avg_objections, last_analysis_at'
        )
        .order('total_analyses', { ascending: false });
      if (error) throw error;

      const summary = (data ?? []).filter(
        (r): r is typeof r & { user_id: string } => !!r.user_id
      );

      const nameById = new Map<string, string>();
      if (summary.length > 0) {
        const { data: people, error: peopleError } = await supabase
          .from('salespeople')
          .select('auth_user_id, name')
          .in(
            'auth_user_id',
            summary.map(r => r.user_id)
          );
        if (peopleError) throw peopleError;
        (people ?? []).forEach(p => {
          if (p.auth_user_id) nameById.set(p.auth_user_id, p.name);
        });
      }

      const rows: ConversationScoreRow[] = summary.map(r => {
        const total = Number(r.total_analyses ?? 0);
        const positive = Number(r.positive_count ?? 0);
        return {
          user_id: r.user_id,
          user_name: nameById.get(r.user_id) ?? 'Usuário sem vendedor vinculado',
          total_analyses: total,
          positive_count: positive,
          negative_count: Number(r.negative_count ?? 0),
          neutral_count: Number(r.neutral_count ?? 0),
          mixed_count: Number(r.mixed_count ?? 0),
          positive_pct: total > 0 ? Math.round((positive / total) * 100) : 0,
          avg_buying_signals: Number(r.avg_buying_signals ?? 0),
          avg_risk_signals: Number(r.avg_risk_signals ?? 0),
          avg_objections: Number(r.avg_objections ?? 0),
          last_analysis_at: r.last_analysis_at,
        };
      });

      const analyses = rows.reduce((sum, r) => sum + r.total_analyses, 0);
      const positives = rows.reduce((sum, r) => sum + r.positive_count, 0);
      // Médias da view são por analista: ponderar pelo volume de cada um.
      const weighted = (pick: (r: ConversationScoreRow) => number) =>
        analyses > 0
          ? Math.round(
              (rows.reduce((sum, r) => sum + pick(r) * r.total_analyses, 0) / analyses) *
                100
            ) / 100
          : 0;

      return {
        rows,
        totals: {
          analyses,
          positive_pct: analyses > 0 ? Math.round((positives / analyses) * 100) : 0,
          avg_buying_signals: weighted(r => r.avg_buying_signals),
          avg_objections: weighted(r => r.avg_objections),
        },
      };
    },
    staleTime: 60 * 1000,
  });
}
