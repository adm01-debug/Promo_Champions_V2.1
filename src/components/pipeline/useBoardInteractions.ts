import { useState } from 'react';
import type { Deal } from '@/hooks/usePipeline';
import { useBoardSensors } from './useBoardSensors';
import { useBoardDrag } from './useBoardDrag';
import { celebrarGanho } from './celebracao';

interface BoardInteractions {
  /** Pipeline de destino do arraste; `null` = pipeline padrão. */
  pipelineId: string | null;
  moverDeal: (
    dealId: string,
    stageId: string,
    expectedVersion: number | undefined,
    lossReason?: string
  ) => void;
  encontrarDeal: (dealId: string) => Deal | undefined;
  stages: { id: string }[];
  dealsByStage: Record<string, Deal[]> | undefined;
  abrirMotivo: (deal: Deal) => void;
}

/**
 * Sensor + drag/drop + negócio ativo do board, num lugar só.
 */
export const useBoardInteractions = ({
  pipelineId,
  moverDeal,
  encontrarDeal,
  stages,
  dealsByStage,
  abrirMotivo,
}: BoardInteractions) => {
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);
  const [semVendedor, setSemVendedor] = useState<Deal | null>(null);
  const sensors = useBoardSensors();
  const { onDragStart, onDragEnd } = useBoardDrag({
    stages,
    dealsByStage,
    encontrarDeal,
    setActiveDeal,
    moverDeal,
    celebrar: celebrarGanho,
    abrirMotivo,
    pedirVendedor: setSemVendedor,
  });
  /** Props do diálogo que pergunta quem vendeu antes de ganhar a venda. */
  const vendedorDaVenda = {
    negocio: semVendedor,
    onFechar: () => setSemVendedor(null),
    onDefinido: (dealId: string, versao: number) => {
      celebrarGanho();
      moverDeal(dealId, 'won', versao);
    },
  };
  return { activeDeal, sensors, onDragStart, onDragEnd, pipelineId, vendedorDaVenda };
};
