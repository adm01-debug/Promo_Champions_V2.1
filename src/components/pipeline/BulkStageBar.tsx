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

interface BulkStageBarProps {
  selectedCount: number;
  stages: PipelineStageConfig[];
  isPending: boolean;
  onApply: (stageId: string) => void;
  onClear: () => void;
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
}: BulkStageBarProps) {
  const [targetStage, setTargetStage] = useState('');

  if (selectedCount === 0) return null;

  const aplicar = () => {
    if (!targetStage) return;
    onApply(targetStage);
    setTargetStage('');
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary">
        <CheckSquare className="h-4 w-4" />
        {selectedCount}{' '}
        {selectedCount === 1 ? 'venda selecionada' : 'vendas selecionadas'}
      </div>

      <div className="flex flex-1 items-center gap-2">
        <Select value={targetStage} onValueChange={setTargetStage}>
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
