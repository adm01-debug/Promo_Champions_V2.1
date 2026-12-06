import { useMemo, useState } from 'react';
import type { Deal } from '@/hooks/usePipeline';
import { PIPELINE_STAGES, type PipelineStageId } from '@/hooks/usePipeline';

interface BuildArgs {
  isDefaultPipeline: boolean;
  dynamicStages: unknown[] | undefined;
  stageProbabilities: Record<string, number> | undefined;
  dealsByStage: Record<string, Deal[]> | undefined;
  multiDealsByStage: Record<string, unknown> | undefined;
  leadScores: Record<string, { category?: string }> | null | undefined;
}

/**
 * Negócios que o board vai desenhar em cada etapa (padrão ou pipeline
 * selecionado), já com o filtro de alta prioridade aplicado.
 *
 * Vive em hook próprio porque o componente do board está no teto de
 * complexidade do `lint:complexity` (máx. 20) e qualquer ramificação nova
 * acrescentada lá quebra o CI de todas as PRs.
 */
export const useBoardDeals = ({
  isDefaultPipeline,
  dynamicStages,
  stageProbabilities,
  dealsByStage,
  multiDealsByStage,
  leadScores,
}: BuildArgs) => {
  // Etapa 7b: filtro "Alta Prioridade" — mostra só os negócios que o score de
  // lead classificou como 'hot'. O dado já está carregado; sem ele o filtro
  // esvaziaria o quadro, por isso o botão fica desabilitado até os scores chegar.
  const [soAltaPrioridade, setSoAltaPrioridade] = useState(false);

  const currentStages = useMemo(() => {
    if (isDefaultPipeline) {
      return PIPELINE_STAGES.map(s => ({
        ...s,
        probability:
          stageProbabilities?.[s.id] !== undefined
            ? Math.round(stageProbabilities[s.id]! * 100)
            : s.probability,
      }));
    }
    const stages = (dynamicStages || []) as {
      name: string;
      label: string;
      color: string;
      stage_order: number;
      probability: number;
    }[];
    return stages.map(s => ({
      id: s.name as PipelineStageId,
      label: s.label,
      color: s.color,
      order: s.stage_order,
      probability: s.probability,
    }));
  }, [isDefaultPipeline, dynamicStages, stageProbabilities]);

  const currentDealsByStage = useMemo((): Record<string, Deal[]> | undefined => {
    if (isDefaultPipeline) return dealsByStage;
    if (!multiDealsByStage) return undefined;
    const result: Record<string, Deal[]> = {};
    for (const [stageName, deals] of Object.entries(multiDealsByStage)) {
      result[stageName] = (deals as Partial<Deal>[]).map(d => ({
        id: d.id!,
        client_id: d.client_id ?? null,
        client_name: d.client_name ?? '',
        product_name: d.product_name ?? '',
        amount: d.amount ?? 0,
        status: d.status as Deal['status'],
        category: d.category ?? '',
        salesperson_id: d.salesperson_id ?? null,
        sdr_id: d.sdr_id ?? null,
        source: d.source ?? null,
        created_at: d.created_at ?? '',
        updated_at: d.updated_at ?? '',
      }));
    }
    return result;
  }, [isDefaultPipeline, dealsByStage, multiDealsByStage]);

  const allDealIds = useMemo(() => {
    if (!currentDealsByStage) return [];
    return currentStages.flatMap(stage =>
      (currentDealsByStage[stage.id] || []).map(deal => deal.id)
    );
  }, [currentDealsByStage, currentStages]);

  const allClientIds = useMemo(() => {
    if (!currentDealsByStage) return [];
    const ids = new Set<string>();
    for (const stage of currentStages) {
      for (const deal of currentDealsByStage[stage.id] || []) {
        if (deal.client_id) ids.add(deal.client_id);
      }
    }
    return [...ids];
  }, [currentDealsByStage, currentStages]);

  const dealsExibidosPorEtapa = useMemo(
    () => filterDeals(currentDealsByStage, soAltaPrioridade, leadScores),
    [currentDealsByStage, soAltaPrioridade, leadScores]
  );

  const encontrarDeal = (dealId: string) =>
    currentStages.reduce<Deal | undefined>((achado, stage) => {
      if (achado) return achado;
      return currentDealsByStage?.[stage.id]?.find(d => d.id === dealId);
    }, undefined);

  return {
    currentStages,
    currentDealsByStage,
    dealsExibidosPorEtapa,
    allDealIds,
    allClientIds,
    encontrarDeal,
    soAltaPrioridade,
    setSoAltaPrioridade,
  };
};

/** Mantém só os negócios com lead score "hot" quando o filtro está ligado. */
const filterDeals = (
  dealsByStage: Record<string, Deal[]> | undefined,
  onlyPriority: boolean,
  leadScores: Record<string, { category?: string }> | null | undefined
) => {
  if (!dealsByStage) return dealsByStage;
  if (!onlyPriority || !leadScores) return dealsByStage;
  const filtrado: Record<string, Deal[]> = {};
  for (const [etapa, deals] of Object.entries(dealsByStage)) {
    filtrado[etapa] = deals.filter(d => leadScores[d.id]?.category === 'hot');
  }
  return filtrado;
};
