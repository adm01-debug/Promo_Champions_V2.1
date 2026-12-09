import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  lerResultadoDoRisco,
  ordenarSinais,
  sinaisParaPersistir,
  type ResultadoDoRisco,
  type SinalDeRisco,
} from '@/lib/pipeline/riscoDoDeal';

const chave = (saleId: string | null) => ['deal-workspace', 'sinais', saleId];

export function useDealRiskSignals(saleId: string | null) {
  return useQuery({
    queryKey: chave(saleId),
    enabled: !!saleId,
    queryFn: async (): Promise<SinalDeRisco[]> => {
      const { data, error } = await supabase
        .from('deal_risk_signals')
        .select('*')
        .eq('sale_id', saleId as string)
        .order('detected_at', { ascending: false });
      if (error) throw error;
      return ordenarSinais((data ?? []) as SinalDeRisco[]);
    },
  });
}

export interface CalculoDeRisco {
  resultado: ResultadoDoRisco;
  /** Quantos sinais novos foram gravados em deal_risk_signals. */
  gravados: number;
}

/**
 * Chama calculate_deal_risk_score e grava em deal_risk_signals os riscos que
 * ainda não têm sinal aberto do mesmo tipo (o RPC em si não grava nada).
 */
export function useCalculateDealRisk(saleId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (abertos: Pick<SinalDeRisco, 'signal_type' | 'resolved_at'>[]) => {
      const { data, error } = await supabase.rpc(
        'calculate_deal_risk_score' as never,
        {
          p_sale_id: saleId,
        } as never
      );
      if (error) throw error;
      const resultado = lerResultadoDoRisco(data);
      if (!resultado)
        throw new Error('O cálculo de risco devolveu um formato inesperado.');

      const novos = sinaisParaPersistir(saleId, resultado, abertos);
      if (novos.length > 0) {
        const { error: erroInsert } = await supabase
          .from('deal_risk_signals')
          .insert(novos);
        if (erroInsert) throw erroInsert;
      }
      return { resultado, gravados: novos.length } satisfies CalculoDeRisco;
    },
    onSuccess: ({ resultado, gravados }) => {
      toast.success(
        gravados > 0
          ? `Risco calculado: ${resultado.score}/100 — ${gravados} sinal(is) registrado(s)`
          : `Risco calculado: ${resultado.score}/100`
      );
      qc.invalidateQueries({ queryKey: chave(saleId) });
    },
    onError: (e: Error) => toast.error(`Não foi possível calcular o risco: ${e.message}`),
  });
}

export function useResolveRiskSignal(saleId: string) {
  const qc = useQueryClient();
  const { salesperson } = useAuth();
  return useMutation({
    mutationFn: async (signalId: string) => {
      const { error } = await supabase
        .from('deal_risk_signals')
        .update({
          resolved_at: new Date().toISOString(),
          resolved_by: salesperson?.id ?? null,
        })
        .eq('id', signalId)
        .is('resolved_at', null);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Sinal marcado como resolvido');
      qc.invalidateQueries({ queryKey: chave(saleId) });
    },
    onError: (e: Error) => toast.error(`Não foi possível resolver o sinal: ${e.message}`),
  });
}
