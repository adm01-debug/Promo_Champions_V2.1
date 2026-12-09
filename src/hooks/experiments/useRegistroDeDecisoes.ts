import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { validarDecisao, validarNovoTeste } from '@/lib/experiments/registroDeDecisao';

export interface TesteRegistrado {
  id: string;
  title: string | null;
  hypothesis: string | null;
  primary_metric: string | null;
  experiment_id: string | null;
  cadence_ab_test_id: string | null;
  decision: string | null;
  learnings: string | null;
  decided_at: string | null;
  created_at: string | null;
}

const COLUNAS =
  'id, title, hypothesis, primary_metric, experiment_id, cadence_ab_test_id, decision, learnings, decided_at, created_at';
const CHAVE = ['ab-tests-registro'];

/** Registro de decisões de testes (public.ab_tests). RLS: admin/gestor. */
export function useRegistroDeDecisoes() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: async (): Promise<TesteRegistrado[]> => {
      // colunas novas (migration 20261216110000) ainda não estão no types.ts gerado
      const { data, error } = await supabase
        .from('ab_tests')
        .select(COLUNAS as '*')
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as TesteRegistrado[];
    },
  });
}

export function useRegistrarTeste() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (t: {
      title: string;
      hypothesis: string;
      primary_metric: string;
      experiment_id: string | null;
    }) => {
      const erro = validarNovoTeste(t);
      if (erro) throw new Error(erro);
      const { error } = await supabase.from('ab_tests').insert({
        title: t.title.trim(),
        hypothesis: t.hypothesis.trim(),
        primary_metric: t.primary_metric.trim() || null,
        experiment_id: t.experiment_id,
      } as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Teste registrado.');
      void qc.invalidateQueries({ queryKey: CHAVE });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}

export function useDecidirTeste() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (d: { id: string; decision: string; learnings: string }) => {
      const erro = validarDecisao(d);
      if (erro) throw new Error(erro);
      const { error } = await supabase
        .from('ab_tests')
        .update({
          decision: d.decision,
          learnings: d.learnings.trim(),
          decided_at: new Date().toISOString(),
          decided_by: user?.id ?? null,
        } as never)
        .eq('id', d.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Decisão registrada.');
      void qc.invalidateQueries({ queryKey: CHAVE });
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
