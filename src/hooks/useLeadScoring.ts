import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';

interface LeadScoreFactors {
  companySize: number;
  industry: number;
  jobTitle: number;
  engagement: number;
  source: number;
  behavior: number;
}

interface ServerScoreFactors {
  dealValue: number;
  stageProgress: number;
  timeInPipeline: number;
  category: number;
  recentActivity: number;
  labels?: Record<string, string>;
}

export interface ChurnRisk {
  risk_level: 'critical' | 'high' | 'medium' | 'low';
  risk_score: number;
  factors: string[];
}

/**
 * De onde saiu a pontuacao exibida:
 * - `server`: veio da edge function lead-scoring (pontuacao oficial);
 * - `local`: cliente sem negocio para pontuar no servidor — estimativa local
 *   e o unico resultado possivel;
 * - `local-fallback`: havia negocio para o servidor pontuar, mas a chamada a
 *   edge function foi recusada ou falhou. A tela mostra estimativa local no
 *   lugar da pontuacao oficial e precisa avisar o usuario.
 */
export type LeadScoreSource = 'server' | 'local' | 'local-fallback';

export interface ScoredLead {
  id: string;
  name: string;
  email: string;
  company?: string;
  score: number;
  category: 'Hot' | 'Warm' | 'Cold';
  scoreSource: LeadScoreSource;
  factors: LeadScoreFactors | ServerScoreFactors;
  labels?: Record<string, string>;
  lastActivity?: Date;
  bestDealId?: string;
  trend?: number[]; // Historico recente
  churnRisk?: ChurnRisk;
}

/**
 * Hook for lead scoring — uses the lead-scoring edge function for deal-based scoring
 * and falls back to local calculation for client-based scoring.
 */
export const useLeadScoring = (leadId?: string) => {
  return useQuery<ScoredLead[]>({
    queryKey: ['lead-scoring', leadId],
    queryFn: async (): Promise<ScoredLead[]> => {
      // Get clients
      // lead_score_history passa de 2.000 linhas: sem paginar, o PostgREST corta
      // em 1.000 e os leads mais recentes ficam sem nenhum ponto de tendencia.
      const trends = await fetchAllRows<{
        sale_id: string;
        score: number;
        recorded_at: string;
      }>(
        (from, to) =>
          supabase
            .from('lead_score_history')
            .select('sale_id, score, recorded_at')
            .order('recorded_at', { ascending: true })
            .range(from, to),
        { label: 'useLeadScoring/lead_score_history' }
      );
      const trendMap = new Map<string, number[]>();
      (trends || []).forEach(t => {
        const existing = trendMap.get(t.sale_id) || [];
        existing.push(t.score);
        trendMap.set(t.sale_id, existing.slice(-5));
      });

      let clientQuery = supabase
        .from('clients')
        .select('id, name, email, company, total_value');
      if (leadId) clientQuery = clientQuery.eq('id', leadId);

      const { data: clients, error } = await clientQuery;
      if (error) throw error;
      if (!clients || clients.length === 0) return [];

      // Get sales linked to clients for edge function scoring
      const { data: sales } = await supabase
        .from('sales')
        .select('id, client_name, amount, status, created_at')
        .order('created_at', { ascending: false });

      const clientSalesMap = new Map<string, string[]>();
      (sales || []).forEach(sale => {
        const client = clients.find(
          c => c.name?.toLowerCase() === sale.client_name?.toLowerCase()
        );
        if (client) {
          const existing = clientSalesMap.get(client.id) || [];
          existing.push(sale.id);
          clientSalesMap.set(client.id, existing);
        }
      });

      // Collect all deal IDs for edge function scoring
      const allDealIds = Array.from(clientSalesMap.values()).flat();

      // Call edge function for server-side scoring if we have deals
      let serverScores: Record<
        string,
        { score: number; factors: ServerScoreFactors; labels: Record<string, string> }
      > = {};
      // Vira true quando a edge function foi chamada e recusou/falhou: nesse
      // caso o score local entra no lugar do oficial e a tela precisa dizer isso.
      let serverScoringFailed = false;

      if (allDealIds.length > 0) {
        try {
          const { data: edgeResult, error: edgeError } = await supabase.functions.invoke<{
            scores: Record<
              string,
              {
                score: number;
                factors: ServerScoreFactors;
                labels: Record<string, string>;
              }
            >;
          }>('lead-scoring', {
            body: { dealIds: allDealIds.slice(0, 50) }, // Limit batch size
          });

          if (edgeError) {
            // O erro era descartado em silencio: quando a edge falhava, a tela
            // mostrava o score calculado no cliente como se fosse o do
            // servidor, sem nenhum sinal de que a parte do servidor nao
            // entrou. O fallback continua (score local e melhor que nenhum),
            // mas a falha agora aparece no console em producao tambem e marca
            // os leads afetados como `local-fallback` para a UI avisar.
            serverScoringFailed = true;
            console.error('lead-scoring: edge falhou, usando score local', edgeError);
          } else if (edgeResult?.scores) {
            serverScores = edgeResult.scores;
          }
        } catch (err) {
          serverScoringFailed = true;
          console.error('lead-scoring: invoke lancou, usando score local', err);
        }
      }

      // Get ICP data for enrichment
      const clientIds = clients.map(c => c.id);
      type IcpRow = {
        client_id: string;
        is_icp_match: boolean | null;
        num_colaboradores: number | null;
        capital_social: number | null;
        ramo_atividade: string | null;
      };
      const icpData = await chunkedIn<IcpRow>(
        clientIds,
        chunk =>
          supabase
            .from('icp_data')
            .select(
              'client_id, is_icp_match, num_colaboradores, capital_social, ramo_atividade'
            )
            .in('client_id', chunk as string[]),
        { parallel: true, label: 'lead-scoring.icp' }
      );

      const icpMap = new Map(icpData.map(d => [d.client_id, d]));

      type RiskRow = { sale_id: string; [k: string]: unknown };
      const riskData = await chunkedIn<RiskRow>(
        allDealIds,
        chunk =>
          supabase
            .from('lead_churn_risk')
            .select('*')
            .in('sale_id', chunk as string[]),
        { parallel: true, label: 'lead-scoring.risk' }
      );

      const riskMap = new Map(riskData.map(r => [r.sale_id, r as unknown]));

      return clients
        .map(client => {
          const dealIds = clientSalesMap.get(client.id) || [];
          const icp = icpMap.get(client.id);

          // Use best server score for this client if available
          let bestScore = 0;
          let bestFactors: ServerScoreFactors | null = null;
          let bestLabels: Record<string, string> = {};
          let bestDealId: string | undefined;

          dealIds.forEach(dealId => {
            const ss = serverScores[dealId];
            if (ss && ss.score > bestScore) {
              bestScore = ss.score;
              bestFactors = ss.factors;
              bestLabels = ss.labels || {};
              bestDealId = dealId;
            }
          });

          if (bestFactors) {
            // Use server-side score (edge function)
            return {
              id: client.id,
              name: client.name,
              email: client.email || '',
              company: client.company || undefined,
              score: bestScore,
              category:
                bestScore >= 80
                  ? ('Hot' as const)
                  : bestScore >= 50
                    ? ('Warm' as const)
                    : ('Cold' as const),
              scoreSource: 'server' as const,
              factors: bestFactors,
              labels: bestLabels,
              bestDealId,
              trend: trendMap.get(bestDealId || '') || [],
              churnRisk: bestDealId
                ? // eslint-disable-next-line no-restricted-syntax
                  (riskMap.get(bestDealId) as unknown as ChurnRisk)
                : undefined,
            };
          }

          // Fallback: local scoring for clients without deals
          const companySizeScore = calculateCompanySizeScore(icp?.num_colaboradores);
          const industryScore = icp?.is_icp_match ? 15 : icp?.ramo_atividade ? 10 : 5;
          const sourceScore =
            client.total_value > 100000 ? 10 : client.total_value > 50000 ? 7 : 5;

          const factors: LeadScoreFactors = {
            companySize: companySizeScore,
            industry: industryScore,
            jobTitle: 10,
            engagement: 5,
            source: sourceScore,
            behavior: 5,
          };

          const totalScore = Object.values(factors).reduce((sum, val) => sum + val, 0);

          return {
            id: client.id,
            name: client.name,
            email: client.email || '',
            company: client.company || undefined,
            score: Math.round(totalScore),
            category:
              totalScore >= 80
                ? ('Hot' as const)
                : totalScore >= 50
                  ? ('Warm' as const)
                  : ('Cold' as const),
            // Cliente que tem negocio para o servidor pontuar so cai aqui quando o
            // servidor nao respondeu: e degradacao, nao falta de negocio.
            scoreSource:
              serverScoringFailed && dealIds.length > 0
                ? ('local-fallback' as const)
                : ('local' as const),
            factors,
          };
        })
        .sort((a, b) => b.score - a.score);
    },
    staleTime: 1000 * 60 * 15,
  });
};

export const useLeadScores = useLeadScoring;

export const useCalculateLeadScores = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (saleIds: string[]) => {
      if (saleIds.length === 0) return {};

      // Contrato do webhook aceita no máximo 500 dealIds por chamada.
      // Fazemos chunking client-side para suportar bases grandes (900+ deals).
      const CHUNK_SIZE = 500;
      const merged: Record<string, unknown> = {};

      const chunks: string[][] = [];
      for (let i = 0; i < saleIds.length; i += CHUNK_SIZE) {
        chunks.push(saleIds.slice(i, i + CHUNK_SIZE));
      }

      // Chunks independentes — dispara em paralelo (evita roundtrips
      // sequenciais).
      const responses = await Promise.all(
        chunks.map(chunk =>
          supabase.functions.invoke<{
            scores: Record<string, unknown>;
          }>('lead-scoring', {
            body: { dealIds: chunk },
          })
        )
      );
      for (const { data, error } of responses) {
        if (error) throw error;
        Object.assign(merged, data?.scores || {});
      }

      return merged;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lead-scoring'] });
    },
  });
};

function calculateCompanySizeScore(numColaboradores?: number | null): number {
  if (!numColaboradores) return 5;
  if (numColaboradores > 500) return 20;
  if (numColaboradores > 100) return 15;
  if (numColaboradores > 20) return 10;
  return 5;
}
