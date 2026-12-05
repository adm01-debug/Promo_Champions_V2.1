import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { PIPELINE_STAGES, type PipelineStageId } from './usePipeline';

export interface BulkTransitionResult {
  p_updated: number;
  p_skipped: Array<{ sale_id: string; motivo: string }>;
}

/**
 * Move várias vendas de etapa de uma vez pelo caminho canônico do banco
 * (`bulk_transition_sale_status`, que por sua vez usa `transition_sale_status`).
 * Vendas barradas pela máquina de estados ou por permissão voltam em
 * `p_skipped` em vez de derrubar o lote inteiro.
 */
export const useBulkTransitionSales = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      saleIds,
      newStage,
    }: {
      saleIds: string[];
      newStage: PipelineStageId;
    }): Promise<BulkTransitionResult> => {
      const { data, error } = await supabase.rpc(
        'bulk_transition_sale_status' as never,
        {
          p_sale_ids: saleIds,
          p_new_status: newStage,
        } as never
      );
      if (error) throw error;

      const row = (Array.isArray(data) ? data[0] : data) as BulkTransitionResult | null;
      return {
        p_updated: row?.p_updated ?? 0,
        p_skipped: row?.p_skipped ?? [],
      };
    },
    onSuccess: (result, variables) => {
      const stageLabel =
        PIPELINE_STAGES.find(s => s.id === variables.newStage)?.label ??
        variables.newStage;
      if (result.p_updated > 0 && result.p_skipped.length === 0) {
        toast.success(
          `${result.p_updated} ${result.p_updated === 1 ? 'venda movida' : 'vendas movidas'} para ${stageLabel}`
        );
      } else if (result.p_updated > 0) {
        toast.warning(
          `${result.p_updated} movidas para ${stageLabel}, ${result.p_skipped.length} ficaram de fora`
        );
      } else {
        toast.error('Nenhuma venda pôde ser movida');
      }
    },
    onError: error => {
      toast.error(`Erro na transferência em massa: ${(error as Error).message}`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    },
  });
};

/**
 * Estado do modo de seleção do kanban + aplicação do lote. Mora aqui (e não no
 * board) para o componente não passar dos limites de tamanho/complexidade.
 */
export const useBulkSelection = () => {
  const bulkTransition = useBulkTransitionSales();
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(() => new Set());

  const toggleSelect = useCallback((dealId: string) => {
    setSelectedDealIds(prev => {
      const next = new Set(prev);
      if (next.has(dealId)) next.delete(dealId);
      else next.add(dealId);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedDealIds(new Set());
    setSelectionMode(false);
  }, []);

  const aplicarTransferencia = useCallback(
    (stageId: string) => {
      bulkTransition.mutate(
        { saleIds: Array.from(selectedDealIds), newStage: stageId as PipelineStageId },
        { onSettled: () => setSelectedDealIds(new Set()) }
      );
    },
    [bulkTransition, selectedDealIds]
  );

  return {
    selectionMode,
    setSelectionMode,
    selectedDealIds,
    toggleSelect,
    clearSelection,
    aplicarTransferencia,
    isPending: bulkTransition.isPending,
    /** Já no formato das props do board: `undefined` quando fora do modo de seleção. */
    selectionProps: useMemo(
      () => ({
        selectedIds: selectionMode ? selectedDealIds : undefined,
        onToggleSelect: selectionMode ? toggleSelect : undefined,
      }),
      [selectionMode, selectedDealIds, toggleSelect]
    ),
  };
};
