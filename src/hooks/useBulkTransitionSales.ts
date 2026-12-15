import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { PIPELINE_STAGES, type PipelineStageId } from './usePipeline';
import { moverEmMassaComContingencia } from './pipeline/moverEmMassaComContingencia';
import { registrarPerdaEm, useRegistrarPerda } from './useRegistrarPerda';
import { MotivoDePerdaDialog } from '@/components/pipeline/MotivoDePerdaDialog';

export interface BulkTransitionResult {
  p_updated: number;
  p_skipped: Array<{ sale_id: string; motivo: string }>;
}

/**
 * Move várias vendas de etapa de uma vez pelo caminho canônico do banco
 * (`bulk_transition_sale_status`, que por sua vez usa `transition_sale_status`).
 * Vendas barradas pela máquina de estados ou por permissão voltam em
 * `p_skipped` em vez de derrubar o lote inteiro. Enquanto essa RPC não existir
 * no banco, cai na contingência com `bulk_update_deal_stages` (ver
 * moverEmMassaComContingencia.ts) — sempre com a transição já validada.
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
    }): Promise<BulkTransitionResult> => moverEmMassaComContingencia(saleIds, newStage),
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
 * Ponto de entrada do cartão único: grava o motivo que o diálogo devolveu.
 *
 * O diálogo não grava mais sozinho (o lote do kanban, D026, precisa do motivo
 * para aplicar em várias vendas), então a gravação de uma venda só mora aqui.
 */
const MotivoDePerdaUnico = ({
  perda,
  onFechar,
}: {
  perda: { id: string; nome: string; notes?: string | null } | null;
  onFechar: () => void;
}) => {
  const registrar = useRegistrarPerda();
  return (
    <MotivoDePerdaDialog
      negocio={perda}
      onFechar={onFechar}
      onRegistrado={registro =>
        registrar.mutate(
          { dealId: perda?.id ?? '', notesAtuais: perda?.notes ?? null, ...registro },
          {
            onSuccess: () => toast.success('Motivo da perda registrado'),
            onError: e =>
              toast.error(
                e.message === 'SEM_PERMISSAO'
                  ? 'Sem permissão para registrar a perda desta venda'
                  : 'Não foi possível registrar o motivo'
              ),
          }
        )
      }
    />
  );
};

/**
 * Estado do modo de seleção do kanban + aplicação do lote. Mora aqui (e não no
 * board) para o componente não passar dos limites de tamanho/complexidade.
 *
 * Perdido pelo lote também passa pelo motivo (D026). O movimento em massa ia
 * direto para `transition_sale_status`, que só valida a transição: o lote
 * furava a obrigatoriedade de `loss_reason` que o cartão único respeita. Como a
 * obrigatoriedade é uma regra de negócio (não um CHECK no banco), o lote
 * pergunta o motivo UMA vez, antes de mover, e o grava em cada venda que de
 * fato foi para Perdido (`p_skipped` ficou de fora).
 */
export const useBulkSelection = () => {
  const bulkTransition = useBulkTransitionSales();
  const queryClient = useQueryClient();
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedDealIds, setSelectedDealIds] = useState<Set<string>>(() => new Set());
  const [perdaEmMassa, setPerdaEmMassa] = useState<{ ids: string[] } | null>(null);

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
    (stageId: string, motivo?: { motivo: string; concorrente: string; observacao: string }) => {
      const ids = Array.from(selectedDealIds);
      if (stageId === 'lost' && !motivo) {
        if (ids.length > 0) setPerdaEmMassa({ ids });
        return;
      }
      const registro = stageId === 'lost' ? motivo : undefined;
      bulkTransition.mutate(
        { saleIds: ids, newStage: stageId as PipelineStageId },
        {
          onSuccess: async result => {
            if (!registro) return;
            const ignoradas = new Set(result.p_skipped.map(s => s.sale_id));
            const movidas = ids.filter(id => !ignoradas.has(id));
            try {
              const r = await registrarPerdaEm({ dealIds: movidas, ...registro });
              if (r.barradas > 0) {
                toast.warning(
                  `Motivo da perda não pôde ser gravado em ${r.barradas} ${r.barradas === 1 ? 'venda' : 'vendas'} (sem permissão)`
                );
              }
            } catch {
              toast.error('Vendas foram para Perdido, mas o motivo não foi gravado');
            }
            queryClient.invalidateQueries({ queryKey: ['win-loss-analysis'] });
          },
          onSettled: () => setSelectedDealIds(new Set()),
        }
      );
    },
    [bulkTransition, queryClient, selectedDealIds]
  );

  return {
    selectionMode,
    setSelectionMode,
    selectedDealIds,
    toggleSelect,
    clearSelection,
    aplicarTransferencia,
    /** Motivo pendente do lote para Perdido; `null` quando não há o que perguntar. */
    perdaEmMassa,
    cancelarMotivoEmMassa: () => setPerdaEmMassa(null),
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
