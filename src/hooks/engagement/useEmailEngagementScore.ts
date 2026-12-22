import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { EngagementTier } from '@/components/engagement/EmailScore/engagementScoreHelpers';

interface EmailEngagementScore {
  id: string;
  sale_id: string;
  score: number;
  tier: EngagementTier;
  open_rate: number;
  click_rate: number;
  reply_rate: number;
  avg_response_minutes: number | null;
  recency_days: number | null;
  total_sent: number;
  total_opens: number;
  total_clicks: number;
  total_replies: number;
  last_calculated_at: string;
}

export interface EngagementHistoryPoint {
  captured_at: string;
  score: number;
  tier: EngagementTier;
}

export interface EngagementLeaderboardEntry {
  sale_id: string;
  client_name: string | null;
  score: number;
  tier: EngagementTier;
  open_rate: number;
  click_rate: number;
  reply_rate: number;
  total_sent: number;
  recency_days: number | null;
  salesperson_id: string | null;
}

/**
 * SEM CONSUMIDOR em 2026-12-17: as telas usam `useEmailEngagementLeaderboard` e
 * `useEmailEngagementScoreHistory` (`src/components/engagement/EmailScore/EngagementScoreTrendCard.tsx:25-30`).
 */
export function useEmailEngagementScore(saleId?: string) {
  return useQuery({
    queryKey: ['email-engagement-score', saleId],
    queryFn: async () => {
      if (!saleId) return null;
      const { data, error } = await supabase
        .from('email_engagement_scores')
        .select('*')
        .eq('sale_id', saleId)
        .maybeSingle();
      if (error) throw error;
      return data as EmailEngagementScore | null;
    },
    enabled: Boolean(saleId),
    staleTime: 60_000,
  });
}

export function useEmailEngagementLeaderboard(limit = 20) {
  return useQuery({
    queryKey: ['email-engagement-leaderboard', limit],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_engagement_leaderboard', {
        _limit: limit,
      });
      if (error) throw error;
      return (data ?? []) as EngagementLeaderboardEntry[];
    },
    staleTime: 120_000,
  });
}

export function useRecomputeEngagementScores() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params?: { sale_ids?: string[]; recompute_all?: boolean }) => {
      const { data, error } = await supabase.functions.invoke('email-engagement-scorer', {
        body: params ?? { recompute_all: true },
      });
      if (error) throw error;
      return data as {
        ok: boolean;
        updated: number;
        by_tier: Record<EngagementTier, number>;
      };
    },
    onSuccess: res => {
      qc.invalidateQueries({ queryKey: ['email-engagement-score'] });
      qc.invalidateQueries({ queryKey: ['email-engagement-leaderboard'] });
      toast.success(`Engajamento recalculado: ${res.updated} contatos`);
    },
    onError: (e: Error) => toast.error(`Falha ao recalcular: ${e.message}`),
  });
}

/** Janelas de tempo oferecidas na tela de tendência. */
export type EngagementHistoryWindow = 30 | 90;

/** Sinaliza se o engajamento do negócio subiu, caiu ou ficou estável na janela. */
export type EngagementTrendDirection = 'subiu' | 'caiu' | 'estavel';

export interface EngagementScoreTrend {
  pontos: EngagementHistoryPoint[];
  primeiro: number | null;
  ultimo: number | null;
  variacao: number;
  direcao: EngagementTrendDirection;
}

export function resumirTendencia(pontos: EngagementHistoryPoint[]): EngagementScoreTrend {
  if (pontos.length === 0) {
    return { pontos, primeiro: null, ultimo: null, variacao: 0, direcao: 'estavel' };
  }
  const primeiro = pontos[0]?.score ?? 0;
  const ultimo = pontos[pontos.length - 1]?.score ?? 0;
  const variacao = ultimo - primeiro;
  const direcao: EngagementTrendDirection =
    variacao > 0 ? 'subiu' : variacao < 0 ? 'caiu' : 'estavel';
  return { pontos, primeiro, ultimo, variacao, direcao };
}

/**
 * Histórico de pontuação de e-mail de UM negócio. O dado é gravado pelo trigger
 * trg_snapshot_engagement_score a cada mudança de score/faixa, alimentado pelo
 * cron diário `email-engagement-scorer-daily`.
 */
export function useEmailEngagementScoreHistory(
  saleId?: string,
  janela: EngagementHistoryWindow = 90
) {
  return useQuery({
    queryKey: ['email-engagement-score-history', saleId, janela],
    queryFn: async (): Promise<EngagementScoreTrend> => {
      if (!saleId) return resumirTendencia([]);
      const desde = new Date(Date.now() - janela * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('email_engagement_score_history')
        .select('captured_at, score, tier')
        .eq('sale_id', saleId)
        .gte('captured_at', desde)
        .order('captured_at', { ascending: true });
      if (error) throw error;
      const pontos = (data ?? []).map(linha => ({
        captured_at: linha.captured_at,
        score: linha.score,
        tier: linha.tier as EngagementTier,
      }));
      return resumirTendencia(pontos);
    },
    enabled: Boolean(saleId),
    staleTime: 60_000,
  });
}
