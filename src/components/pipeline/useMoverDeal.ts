import type { PipelineStageId } from '@/hooks/usePipeline';

/** Pipeline raiz do sistema; os demais são pipelines criados pelo usuário. */
export const DEFAULT_PIPELINE_ID = '00000000-0000-0000-0000-000000000001';

interface MoverDealDeps {
  /** Pipeline selecionado. */
  pipelineId: string;
  moveDeal: {
    mutate: (v: {
      dealId: string;
      newStage: PipelineStageId;
      expectedVersion?: number;
      lossReason?: string;
    }) => void;
  };
  moveDealMulti: {
    mutate: (v: {
      dealId: string;
      newStage: string;
      pipelineId: string;
      expectedVersion?: number;
      lossReason?: string;
    }) => void;
  };
}

/**
 * Único ponto de transição de etapa do board — o componente só repassa.
 */
export const useMoverDeal =
  ({ pipelineId, moveDeal, moveDealMulti }: MoverDealDeps) =>
  (
    dealId: string,
    stageId: string,
    expectedVersion: number | undefined,
    lossReason?: string
  ) => {
    if (pipelineId === DEFAULT_PIPELINE_ID) {
      moveDeal.mutate({
        dealId,
        newStage: stageId as PipelineStageId,
        expectedVersion,
        lossReason,
      });
      return;
    }
    moveDealMulti.mutate({
      dealId,
      newStage: stageId,
      pipelineId,
      expectedVersion,
      lossReason,
    });
  };
