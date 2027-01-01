import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import type { Deal } from '@/hooks/usePipeline';

interface DragDeps {
  stages: { id: string }[];
  dealsByStage: Record<string, Deal[]> | undefined;
  encontrarDeal: (dealId: string) => Deal | undefined;
  setActiveDeal: (deal: Deal | null) => void;
  moverDeal: (
    dealId: string,
    stageId: string,
    expectedVersion: number | undefined
  ) => void;
  celebrar: () => void;
  abrirMotivo?: (deal: Deal) => void;
  /** Venda sem vendedor solta em "ganha": pergunta quem vendeu em vez de mover. */
  pedirVendedor?: (deal: Deal) => void;
}

/**
 * Handlers de arrastar/soltar do board.
 *
 * O alvo do `drop` é uma etapa (coluna) ou um cartão. No segundo caso a etapa
 * de destino é a do cartão solto — a versão vai sempre do negócio ARRASTADO,
 * não do cartão que estava embaixo (controle de concorrência).
 */
export const useBoardDrag = ({
  stages,
  dealsByStage,
  encontrarDeal,
  setActiveDeal,
  moverDeal,
  celebrar,
  abrirMotivo,
  pedirVendedor,
}: DragDeps) => {
  const onDragStart = (event: DragStartEvent) => {
    setActiveDeal(encontrarDeal(event.active.id as string) ?? null);
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveDeal(null);
    const { active, over } = event;
    if (!over) return;

    const dealId = active.id as string;
    const overId = over.id as string;
    const solto = encontrarDeal(dealId);
    const destino = stages.find(
      s => s.id === overId || dealsByStage?.[s.id]?.some(d => d.id === overId)
    );
    if (!destino || solto?.status === destino.id) return;
    if (destino.id === 'won' && solto && !solto.salesperson_id && pedirVendedor) {
      pedirVendedor(solto);
      return;
    }
    if (destino.id === 'won') celebrar();
    // Perdido pergunta o motivo ANTES de mover: o banco recusa venda de orçamento indo para
    // Perdido sem um dos 7 motivos, e o motivo segue junto com a transição.
    if (destino.id === 'lost' && solto) {
      abrirMotivo?.(solto);
      return;
    }
    moverDeal(dealId, destino.id, solto?.version);
  };

  return { onDragStart, onDragEnd };
};
