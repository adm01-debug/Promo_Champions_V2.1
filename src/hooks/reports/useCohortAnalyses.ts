import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  montarMatrizDeRetencao,
  payloadDaAnalise,
  validarAnalise,
  type AnaliseDeCohort,
  type EntradaDeAnalise,
  type LinhaDeRetencao,
} from '@/lib/reports/coortesDeRetencao';

const CHAVE = ['cohort-analyses'];

/** Análises salvas visíveis ao usuário (dono ou admin/manager, pela RLS). */
export function useCohortAnalyses() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async (): Promise<AnaliseDeCohort[]> => {
      const { data, error } = await supabase
        .from('cohort_analyses')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as AnaliseDeCohort[];
    },
  });
}

export function useSaveCohortAnalysis() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (entrada: EntradaDeAnalise) => {
      const erros = validarAnalise(entrada);
      if (erros.length > 0) throw new Error(erros[0]);
      if (!user?.id) throw new Error('Sessão expirada. Entre novamente.');
      const { data, error } = await supabase
        .from('cohort_analyses')
        .insert(payloadDaAnalise(entrada, user.id))
        .select('id')
        .single();
      if (error) throw error;
      return data.id as string;
    },
    onSuccess: () => {
      toast.success('Análise de cohort salva');
      qc.invalidateQueries({ queryKey: CHAVE });
    },
    onError: (e: Error) => toast.error(`Não foi possível salvar a análise: ${e.message}`),
  });
}

export function useDeleteCohortAnalysis() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cohort_analyses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Análise removida');
      qc.invalidateQueries({ queryKey: CHAVE });
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível remover a análise: ${e.message}`),
  });
}

/** Retenção da análise aberta, calculada pelo RPC compute_cohort_retention. */
export function useCohortRetention(analysisId: string | null, periods: number) {
  return useQuery({
    queryKey: ['cohort-retention', analysisId, periods],
    enabled: !!analysisId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc(
        'compute_cohort_retention' as never,
        {
          _cohort_id: analysisId,
          _periods: periods,
        } as never
      );
      if (error) throw error;
      return montarMatrizDeRetencao((data ?? []) as LinhaDeRetencao[]);
    },
  });
}
