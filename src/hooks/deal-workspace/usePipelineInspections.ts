import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Json } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  montarInspecao,
  validarInspecao,
  type EntradaDeInspecao,
  type Inspecao,
  type SinalAbertoResumo,
  type VendaParaInspecao,
} from '@/lib/pipeline/inspecaoDePipeline';

const chave = (saleId: string | null) => ['deal-workspace', 'inspecoes', saleId];

export function usePipelineInspections(saleId: string | null) {
  return useQuery({
    queryKey: chave(saleId),
    enabled: !!saleId,
    queryFn: async (): Promise<Inspecao[]> => {
      const { data, error } = await supabase
        .from('pipeline_inspections')
        .select('*')
        .eq('sale_id', saleId as string)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Inspecao[];
    },
  });
}

/**
 * Registra a inspeção com o snapshot ATUAL da venda (status, valor e forecast
 * lidos do banco no momento do clique, não do que a tela tinha em cache).
 * A RLS só permite INSERT para admin/manager.
 */
export function useRegisterInspection(saleId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({
      entrada,
      sinaisAbertos,
    }: {
      entrada: EntradaDeInspecao;
      sinaisAbertos: SinalAbertoResumo[];
    }) => {
      const erros = validarInspecao(entrada);
      if (erros.length > 0) throw new Error(erros[0]);
      if (!user?.id) throw new Error('Sessão expirada. Entre novamente.');

      const { data: venda, error: erroVenda } = await supabase
        .from('sales')
        .select('status, amount, forecast_category')
        .eq('id', saleId)
        .single();
      if (erroVenda) throw erroVenda;

      const payload = montarInspecao(
        saleId,
        user.id,
        venda as VendaParaInspecao,
        entrada,
        sinaisAbertos
      );
      const { error } = await supabase
        .from('pipeline_inspections')
        .insert({ ...payload, risk_signals: payload.risk_signals as Json });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Inspeção registrada');
      qc.invalidateQueries({ queryKey: chave(saleId) });
    },
    onError: (e: Error) =>
      toast.error(`Não foi possível registrar a inspeção: ${e.message}`),
  });
}
