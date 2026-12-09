import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  escolherVariante,
  resumirDistribuicao,
  type RelatorioDistribuicao,
  type VarianteExperimento,
} from '@/lib/experiments/atribuicao';

export interface VarianteRow {
  id: string;
  experiment_id: string;
  name: string;
  weight: number;
  config: unknown;
}

export interface ExperimentoRow {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean | null;
  start_date: string | null;
  end_date: string | null;
  created_at: string | null;
  experiment_variants: VarianteRow[];
}

export const EXPERIMENTOS_KEY = ['experiments'] as const;

export const paraVariantes = (rows: readonly VarianteRow[]): VarianteExperimento[] =>
  rows.map(v => ({ id: v.id, nome: v.name, peso: v.weight }));

export function useExperimentos() {
  return useQuery({
    queryKey: EXPERIMENTOS_KEY,
    queryFn: async (): Promise<ExperimentoRow[]> => {
      const { data, error } = await supabase
        .from('experiments')
        .select('*, experiment_variants(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as ExperimentoRow[];
    },
  });
}

export interface NovoExperimentoInput {
  name: string;
  description?: string;
  variants: { name: string; weight: number }[];
}

/** Cria o experimento e suas variantes; se as variantes falham, desfaz o experimento (sem sobra órfã). */
export function useCriarExperimento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NovoExperimentoInput) => {
      const { data: exp, error } = await supabase
        .from('experiments')
        .insert({
          name: input.name,
          description: input.description || null,
          is_active: false,
        })
        .select('id')
        .single();
      if (error) throw error;
      const { error: varError } = await supabase
        .from('experiment_variants')
        .insert(
          input.variants.map(v => ({
            experiment_id: exp.id,
            name: v.name,
            weight: v.weight,
          }))
        );
      if (varError) {
        await supabase.from('experiments').delete().eq('id', exp.id);
        throw varError;
      }
      return exp.id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: EXPERIMENTOS_KEY });
      toast.success('Experimento criado (inativo). Ative quando estiver pronto.');
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível criar o experimento: ${e.message}`),
  });
}

export function useAlternarExperimento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const agora = new Date().toISOString();
      const { error } = await supabase
        .from('experiments')
        .update(
          ativo
            ? { is_active: true, start_date: agora, end_date: null }
            : { is_active: false, end_date: agora }
        )
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      qc.invalidateQueries({ queryKey: EXPERIMENTOS_KEY });
      toast.success(v.ativo ? 'Experimento ativado' : 'Experimento encerrado');
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível alterar o experimento: ${e.message}`),
  });
}

export function useExcluirExperimento() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('experiments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: EXPERIMENTOS_KEY });
      toast.success('Experimento excluído (variantes e atribuições junto)');
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível excluir o experimento: ${e.message}`),
  });
}

/** Distribuição real das atribuições contra os pesos configurados (admin/gestor lê tudo; demais só a própria). */
export function useDistribuicaoDoExperimento(experimento: ExperimentoRow | undefined) {
  return useQuery({
    queryKey: [
      'experiment-distribution',
      experimento?.id,
      experimento?.experiment_variants.length,
    ],
    enabled: !!experimento,
    queryFn: async (): Promise<RelatorioDistribuicao> => {
      const { data, error } = await supabase
        .from('experiment_assignments')
        .select('variant_id')
        .eq('experiment_id', (experimento as ExperimentoRow).id);
      if (error) throw error;
      return resumirDistribuicao(
        paraVariantes((experimento as ExperimentoRow).experiment_variants),
        (data ?? []).map(a => ({ variantId: a.variant_id }))
      );
    },
  });
}

/** Cabeçalhos legados de public.ab_tests (só id e created_at). Somente leitura. */
export function useTestesLegados() {
  return useQuery({
    queryKey: ['ab-tests-legado'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ab_tests')
        .select('id, created_at')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Variante do usuário logado em um experimento ATIVO. Reaproveita a atribuição já gravada;
 * se não houver, calcula de forma determinística (src/lib/experiments) e grava a própria linha.
 * Devolve null com experimento inativo/inexistente, sem variante com peso ou sem login.
 */
export function useVarianteDoExperimento(experimentId: string | undefined) {
  const { user } = useAuth();
  const userId = user?.id;
  return useQuery({
    queryKey: ['experiment-variant', experimentId, userId],
    enabled: !!experimentId && !!userId,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<VarianteRow | null> => {
      const { data: exp, error } = await supabase
        .from('experiments')
        .select('id, is_active, experiment_variants(*)')
        .eq('id', experimentId as string)
        .maybeSingle();
      if (error) throw error;
      if (!exp || !exp.is_active) return null;
      const variantes = (exp.experiment_variants ?? []) as VarianteRow[];

      const { data: existente, error: leituraError } = await supabase
        .from('experiment_assignments')
        .select('variant_id')
        .eq('experiment_id', exp.id)
        .eq('user_id', userId as string)
        .maybeSingle();
      if (leituraError) throw leituraError;
      if (existente) return variantes.find(v => v.id === existente.variant_id) ?? null;

      const escolhida = escolherVariante(
        exp.id,
        userId as string,
        paraVariantes(variantes)
      );
      if (!escolhida) return null;
      const { error: gravarError } = await supabase
        .from('experiment_assignments')
        .insert({
          experiment_id: exp.id,
          user_id: userId as string,
          variant_id: escolhida.id,
        });
      // 23505 = outra aba gravou primeiro; a escolha é determinística, então é a mesma variante.
      if (gravarError && gravarError.code !== '23505') throw gravarError;
      return variantes.find(v => v.id === escolhida.id) ?? null;
    },
  });
}
