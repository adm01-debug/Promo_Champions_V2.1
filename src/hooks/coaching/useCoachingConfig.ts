import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { GatilhoDeChamada } from '@/components/conversational/coaching/coachingConfig';

const KEY_SCORECARD = ['coaching-scorecard-config'] as const;
const KEY_BENCHMARKS = ['call-metric-benchmarks'] as const;
const KEY_GATILHOS = ['call-intelligence-triggers'] as const;

const erroDe = (e: unknown, padrao: string) => (e instanceof Error ? e.message : padrao);

// ------------------------------------------------------------------ Scorecard

export interface ConfigDeDimensao {
  id: string;
  dimension_name: string;
  weight: number | null;
  description: string | null;
  is_active: boolean | null;
}

export function useCoachingScorecardConfig() {
  return useQuery({
    queryKey: KEY_SCORECARD,
    queryFn: async (): Promise<ConfigDeDimensao[]> => {
      const { data, error } = await supabase
        .from('coaching_scorecard_config')
        .select('id, dimension_name, weight, description, is_active')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export interface SalvarDimensao {
  id?: string;
  dimension_name: string;
  weight: number;
  is_active: boolean;
  description?: string | null;
}

/** Grava todas as dimensões de uma vez: atualiza as existentes e cria as que faltam. */
export function useSalvarScorecardConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (linhas: SalvarDimensao[]) => {
      for (const l of linhas) {
        const campos = {
          dimension_name: l.dimension_name,
          weight: l.weight,
          is_active: l.is_active,
          description: l.description ?? null,
        };
        const { error } = l.id
          ? await supabase.from('coaching_scorecard_config').update(campos).eq('id', l.id)
          : await supabase.from('coaching_scorecard_config').insert(campos);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_SCORECARD });
      toast.success('Pesos do scorecard salvos');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao salvar os pesos')),
  });
}

// ----------------------------------------------------------------- Benchmarks

export interface BenchmarkDeMetrica {
  id: string;
  metric: string;
  p25: number;
  p50: number;
  p75: number;
  target_min: number;
  target_max: number;
}

export function useCallMetricBenchmarks() {
  return useQuery({
    queryKey: KEY_BENCHMARKS,
    queryFn: async (): Promise<BenchmarkDeMetrica[]> => {
      const { data, error } = await supabase
        .from('call_metric_benchmarks')
        .select('id, metric, p25, p50, p75, target_min, target_max')
        .order('metric', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export function useSalvarBenchmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (b: Omit<BenchmarkDeMetrica, 'id'> & { id?: string }) => {
      const { id, ...campos } = b;
      const { error } = id
        ? await supabase.from('call_metric_benchmarks').update(campos).eq('id', id)
        : await supabase.from('call_metric_benchmarks').insert(campos);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_BENCHMARKS });
      toast.success('Benchmark salvo');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao salvar o benchmark')),
  });
}

export function useRemoverBenchmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('call_metric_benchmarks')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_BENCHMARKS });
      toast.success('Benchmark removido');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao remover o benchmark')),
  });
}

// -------------------------------------------------------------------- Gatilhos

export function useCallIntelligenceTriggers() {
  return useQuery({
    queryKey: KEY_GATILHOS,
    queryFn: async (): Promise<GatilhoDeChamada[]> => {
      const { data, error } = await supabase
        .from('call_intelligence_triggers')
        .select('id, trigger_keyword, action_type, target_asset_id, is_active')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

export interface AtivoDeEnablement {
  id: string;
  title: string;
  description: string | null;
  file_url: string | null;
  asset_type: string;
}

export function useAtivosDeEnablement() {
  return useQuery({
    queryKey: ['sales-enablement-assets-ativos'],
    queryFn: async (): Promise<AtivoDeEnablement[]> => {
      const { data, error } = await supabase
        .from('sales_enablement_assets')
        .select('id, title, description, file_url, asset_type')
        .eq('is_active', true)
        .order('title', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60_000,
  });
}

export interface SalvarGatilho {
  id?: string;
  trigger_keyword: string;
  action_type: string;
  target_asset_id: string;
  is_active: boolean;
}

export function useSalvarGatilho() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (g: SalvarGatilho) => {
      const { id, ...campos } = g;
      const { error } = id
        ? await supabase.from('call_intelligence_triggers').update(campos).eq('id', id)
        : await supabase.from('call_intelligence_triggers').insert(campos);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_GATILHOS });
      toast.success('Gatilho salvo');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao salvar o gatilho')),
  });
}

export function useRemoverGatilho() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('call_intelligence_triggers')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY_GATILHOS });
      toast.success('Gatilho removido');
    },
    onError: e => toast.error(erroDe(e, 'Erro ao remover o gatilho')),
  });
}
