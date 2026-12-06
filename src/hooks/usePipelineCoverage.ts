import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { chunkedIn } from '@/lib/supabase/chunkedIn';
import { toast } from 'sonner';

export type CoverageHealth = 'critical' | 'weak' | 'healthy' | 'strong';

export interface CoverageSnapshot {
  id: string;
  owner_id: string | null;
  owner_name: string;
  stage: string | null;
  quota_amount: number;
  pipeline_amount: number;
  weighted_pipeline: number;
  coverage_ratio: number;
  target_ratio: number;
  health: string;
  gap_to_target: number;
  deals_count: number;
}

export interface CoverageRecommendation {
  id: string;
  snapshot_id: string;
  title: string;
  action: string;
  priority: string;
  expected_impact_amount: number;
  acted_on: boolean;
  ai_generated: boolean;
  owner_name: string;
  stage: string | null;
}

export interface PipelineCoverageData {
  calculated_at: string;
  period_start: string;
  period_end: string;
  target_ratio: number;
  totals: {
    quota: number;
    weighted: number;
    pipeline: number;
    gap: number;
    deals: number;
    coverage_ratio: number;
  };
  snapshots: CoverageSnapshot[];
  recommendations: CoverageRecommendation[];
}

/**
 * Último lote de cobertura calculado por `analyze-pipeline-coverage`.
 * Retorna `null` quando a análise nunca rodou — a tela mostra o estado vazio.
 */
export function usePipelineCoverage() {
  return useQuery({
    queryKey: ['pipeline-coverage'],
    queryFn: async (): Promise<PipelineCoverageData | null> => {
      const { data: latest, error: latestError } = await supabase
        .from('pipeline_coverage_snapshots')
        .select('calculated_at')
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (latestError) throw latestError;
      if (!latest?.calculated_at) return null;

      const { data: rows, error: rowsError } = await supabase
        .from('pipeline_coverage_snapshots')
        .select(
          'id, owner_id, stage, quota_amount, pipeline_amount, weighted_pipeline, coverage_ratio, target_ratio, health, gap_to_target, deals_count, period_start, period_end'
        )
        .eq('calculated_at', latest.calculated_at)
        .order('gap_to_target', { ascending: false });
      if (rowsError) throw rowsError;

      const snapshotRows = rows ?? [];
      if (snapshotRows.length === 0) return null;

      const ownerIds = Array.from(
        new Set(snapshotRows.map(r => r.owner_id).filter((id): id is string => !!id))
      );
      const nameById = new Map<string, string>();
      if (ownerIds.length > 0) {
        const sellers = await chunkedIn<{ id: string | null; name: string | null }>(
          ownerIds,
          (chunk) =>
            supabase
              .from('salespeople_public')
              .select('id, name')
              .in('id', chunk as string[]),
          { label: 'usePipelineCoverage: vendedores' }
        );
        sellers.forEach(s => {
          if (s.id) nameById.set(s.id, s.name ?? 'Sem nome');
        });
      }

      const ownerLabel = (ownerId: string | null) =>
        ownerId ? (nameById.get(ownerId) ?? 'Vendedor removido') : 'Sem responsável';

      const snapshots: CoverageSnapshot[] = snapshotRows.map(r => ({
        id: r.id,
        owner_id: r.owner_id,
        owner_name: ownerLabel(r.owner_id),
        stage: r.stage,
        quota_amount: Number(r.quota_amount ?? 0),
        pipeline_amount: Number(r.pipeline_amount ?? 0),
        weighted_pipeline: Number(r.weighted_pipeline ?? 0),
        coverage_ratio: Number(r.coverage_ratio ?? 0),
        target_ratio: Number(r.target_ratio ?? 0),
        health: r.health,
        gap_to_target: Number(r.gap_to_target ?? 0),
        deals_count: Number(r.deals_count ?? 0),
      }));

      const { data: recRows, error: recError } = await supabase
        .from('pipeline_coverage_recommendations')
        .select(
          'id, snapshot_id, title, action, priority, expected_impact_amount, acted_on, ai_generated'
        )
        .in(
          'snapshot_id',
          snapshots.map(s => s.id)
        )
        .order('expected_impact_amount', { ascending: false });
      if (recError) throw recError;

      const snapshotById = new Map(snapshots.map(s => [s.id, s]));
      const recommendations: CoverageRecommendation[] = (recRows ?? []).map(r => {
        const snap = snapshotById.get(r.snapshot_id);
        return {
          id: r.id,
          snapshot_id: r.snapshot_id,
          title: r.title,
          action: r.action,
          priority: r.priority,
          expected_impact_amount: Number(r.expected_impact_amount ?? 0),
          acted_on: !!r.acted_on,
          ai_generated: !!r.ai_generated,
          owner_name: snap?.owner_name ?? 'Sem responsável',
          stage: snap?.stage ?? null,
        };
      });

      // Meta aparece repetida em cada estágio do mesmo vendedor: soma uma vez por dono.
      const quotaByOwner = new Map<string, number>();
      snapshots.forEach(s => {
        const key = s.owner_id ?? 'global';
        if (!quotaByOwner.has(key)) quotaByOwner.set(key, s.quota_amount);
      });
      const quota = Array.from(quotaByOwner.values()).reduce((sum, v) => sum + v, 0);
      const weighted = snapshots.reduce((sum, s) => sum + s.weighted_pipeline, 0);
      const pipeline = snapshots.reduce((sum, s) => sum + s.pipeline_amount, 0);
      const deals = snapshots.reduce((sum, s) => sum + s.deals_count, 0);
      const targetRatio = snapshots[0]?.target_ratio ?? 3;
      const gap = Math.max(quota * targetRatio - weighted, 0);

      return {
        calculated_at: latest.calculated_at,
        period_start: snapshotRows[0]?.period_start ?? '',
        period_end: snapshotRows[0]?.period_end ?? '',
        target_ratio: targetRatio,
        totals: {
          quota,
          weighted,
          pipeline,
          gap: Math.round(gap),
          deals,
          coverage_ratio: quota > 0 ? Math.round((weighted / quota) * 100) / 100 : 0,
        },
        snapshots,
        recommendations,
      };
    },
  });
}

/** Dispara `analyze-pipeline-coverage` (exige admin ou gestor). */
export function useRunPipelineCoverage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (periodDays: number) => {
      const { data, error } = await supabase.functions.invoke(
        'analyze-pipeline-coverage',
        {
          body: { period_days: periodDays },
        }
      );
      if (error) throw error;
      const payload = data as { error?: string; snapshots_inserted?: number } | null;
      if (payload?.error) throw new Error(payload.error);
      return payload;
    },
    onSuccess: payload => {
      toast.success(
        `Cobertura recalculada (${payload?.snapshots_inserted ?? 0} registros)`
      );
      qc.invalidateQueries({ queryKey: ['pipeline-coverage'] });
    },
    onError: e =>
      toast.error(e instanceof Error ? e.message : 'Erro ao recalcular cobertura'),
  });
}

/** Marca uma recomendação como executada, registrando quem agiu. */
export function useMarkCoverageRecommendation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, actedOn }: { id: string; actedOn: boolean }) => {
      const { data: auth } = await supabase.auth.getUser();
      const { error } = await supabase
        .from('pipeline_coverage_recommendations')
        .update({
          acted_on: actedOn,
          acted_on_at: actedOn ? new Date().toISOString() : null,
          acted_on_by: actedOn ? (auth.user?.id ?? null) : null,
        })
        .eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pipeline-coverage'] });
    },
    onError: e => toast.error(e instanceof Error ? e.message : 'Erro ao atualizar ação'),
  });
}
