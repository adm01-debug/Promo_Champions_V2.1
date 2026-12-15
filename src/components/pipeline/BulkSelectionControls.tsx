import { useState } from 'react';
import { CheckSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { BulkStageBar } from './BulkStageBar';
import type { useBulkSelection } from '@/hooks/useBulkTransitionSales';
import type { PipelineStageConfig } from '@/hooks/usePipeline';
import { useStageProbabilityRpc } from '@/hooks/pipeline/useStageProbabilityRpc';

type Bulk = ReturnType<typeof useBulkSelection>;

/** Botão que liga/desliga a seleção múltipla do kanban. */
export const SelectionToggleButton = ({ bulk }: { bulk: Bulk }) => (
  <Button
    variant="outline"
    size="sm"
    className={cn(
      'h-11 px-5 rounded-xl border-border/40 bg-muted/20 text-[10px] font-black uppercase tracking-widest hover:border-primary/50 transition-all duration-300',
      bulk.selectionMode && 'border-primary bg-primary/10 text-primary'
    )}
    onClick={() =>
      bulk.selectionMode ? bulk.clearSelection() : bulk.setSelectionMode(true)
    }
    aria-pressed={bulk.selectionMode}
    title="Seleciona várias vendas para mover de etapa de uma vez"
  >
    <CheckSquare className="h-3.5 w-3.5 mr-2" />
    {bulk.selectionMode ? 'Sair da seleção' : 'Selecionar'}
  </Button>
);

/** Barra de ação do modo de seleção: quantos itens e para onde mover. */
export const BulkSelectionBar = ({
  currentStages,
  bulk,
}: {
  currentStages: PipelineStageConfig[];
  bulk: Bulk;
}) => {
  const [etapaEscolhida, setEtapaEscolhida] = useState('');
  const { data: probabilidade } = useStageProbabilityRpc(etapaEscolhida || null);

  return bulk.selectionMode ? (
    <BulkStageBar
      selectedCount={bulk.selectedDealIds.size}
      stages={currentStages}
      isPending={bulk.isPending}
      onApply={stageId => bulk.aplicarTransferencia(stageId)}
      onClear={bulk.clearSelection}
      onTargetChange={setEtapaEscolhida}
      targetProbability={probabilidade}
    />
  ) : null;
};
