import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

export const AVANCO_MINIMO = 1;
export const AVANCO_MAXIMO = 100;

export function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown } | null)?.message;
  const msg = typeof bruto === 'string' ? bruto : '';
  if (msg.includes('Not authorized'))
    return 'Você só pode registrar avanço nas suas próprias metas.';
  if (msg.includes('Invalid increment'))
    return `O avanço precisa ser um número de ${AVANCO_MINIMO} a ${AVANCO_MAXIMO}.`;
  return msg || 'Falha ao registrar o avanço.';
}

/** A RPC recusa fora de 1..100 (Invalid increment); valida antes de ir ao banco. */
export function avancoValido(valor: number): boolean {
  return Number.isInteger(valor) && valor >= AVANCO_MINIMO && valor <= AVANCO_MAXIMO;
}

/**
 * Soma progresso em uma meta progressiva. A policy de UPDATE em
 * progressive_goals não é aberta ao vendedor: a RPC `increment_goal_progress`
 * (SECURITY DEFINER, supabase/migrations/20260412115439_…sql:105-135) é o
 * caminho previsto, e até agora não tinha chamador no front.
 */
export function useIncrementGoalProgress() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ goalId, avanco }: { goalId: string; avanco: number }) => {
      const { error } = await supabase.rpc('increment_goal_progress', {
        p_goal_id: goalId,
        p_increment: avanco,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['progressive-goals'] });
      qc.invalidateQueries({ queryKey: ['progressive-goals-all'] });
      toast.success('Avanço registrado.');
    },
    onError: (e: unknown) => toast.error(mensagemDeErro(e)),
  });
}
