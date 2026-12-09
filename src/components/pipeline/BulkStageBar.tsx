import { useState } from 'react';
import { CheckSquare, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PipelineStageConfig } from '@/hooks/usePipeline';
import { formatarProbabilidadeDaEtapa } from '@/lib/pipeline/moverEmMassa';

interface BulkStageBarProps {
  selectedCount: number;
  stages: PipelineStageConfig[];
  isPending: boolean;
  onApply: (stageId: string) => void;
  onClear: () => void;
  /** Avisa qual etapa está escolhida, para o pai buscar a probabilidade dela. */
  onTargetChange?: (stageId: string) => void;
  /** Probabilidade da etapa escolhida (fração 0-1) vinda de get_stage_probability. */
  targetProbability?: number | null;
}

/**
 * Barra que aparece quando há vendas selecionadas no board. Só oferece as
 * etapas para as quais existe transição a partir da origem de cada venda — a
 * validação final é do banco (bulk_transition_sale_status), que devolve o que
 * ficou de fora em vez de derrubar o lote.
 */
export function BulkStageBar({
  selectedCount,
  stages,
  isPending,
  onApply,
  onClear,
  onTargetChange,
  targetProbability,
}: BulkStageBarProps) {
  const [targetStage, setTargetStage] = useState('');
  const probabilidade = formatarProbabilidadeDaEtapa(targetProbability);

  const escolher = (stageId: string) => {
    setTargetStage(stageId);
    onTargetChange?.(stageId);
  };

  if (selectedCount === 0) return null;

  const aplicar = () => {
    if (!targetStage) return;
    onApply(targetStage);
    setTargetStage('');
    onTargetChange?.('');
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary">
        <CheckSquare className="h-4 w-4" />
        {selectedCount}{' '}
        {selectedCount === 1 ? 'venda selecionada' : 'vendas selecionadas'}
      </div>

      <div className="flex flex-1 items-center gap-2">
        <Select value={targetStage} onValueChange={escolher}>
          <SelectTrigger className="h-9 w-56 text-xs">
            <SelectValue placeholder="Mover para a etapa..." />
          </SelectTrigger>
          <SelectContent>
            {stages.map(stage => (
              <SelectItem key={stage.id} value={stage.id}>
                {stage.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {targetStage && probabilidade && (
          <span
            className="text-xs text-muted-foreground"
            data-testid="probabilidade-da-etapa"
          >
            Probabilidade da etapa: <strong>{probabilidade}</strong>
          </span>
        )}

        <Button
          size="sm"
          className="h-9"
          onClick={aplicar}
          disabled={!targetStage || isPending}
        >
          {isPending ? 'Movendo...' : 'Mover selecionadas'}
        </Button>
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="h-9 gap-1 text-xs"
        onClick={onClear}
        aria-label="Limpar seleção"
      >
        <X className="h-3.5 w-3.5" />
        Limpar
      </Button>
    </div>
  );
}
