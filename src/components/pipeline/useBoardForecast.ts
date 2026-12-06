import { useMemo } from 'react';
import type { Deal } from '@/hooks/usePipeline';
import {
  calcularConversao,
  mapLeadScores,
  mapProbabilities,
  weightedForecast,
} from './forecast';

interface BoardForecastDeps {
  rawProbabilities: Parameters<typeof mapProbabilities>[0];
  leadScoresData: Parameters<typeof mapLeadScores>[0];
  isDefaultPipeline: boolean;
  stages: { id: string; name?: string; probability?: number }[] | undefined;
  dealsByStage: Record<string, Deal[]> | undefined;
  ticketSimulation: number;
}

/**
 * Probabilidade de ganho, lead score, forecast ponderado e conversão do board.
 */
export const useBoardForecast = ({
  rawProbabilities,
  leadScoresData,
  isDefaultPipeline,
  stages,
  dealsByStage,
  ticketSimulation,
}: BoardForecastDeps) => {
  const probabilities = useMemo(
    () => mapProbabilities(rawProbabilities),
    [rawProbabilities]
  );
  const leadScores = useMemo(() => mapLeadScores(leadScoresData), [leadScoresData]);
  const weightedTotalValue = weightedForecast(
    stages as Parameters<typeof weightedForecast>[0],
    dealsByStage,
    ticketSimulation
  );
  const conversaoPorEtapa = (stages ?? []).map((_, index) =>
    calcularConversao(
      stages as Parameters<typeof calcularConversao>[0],
      dealsByStage,
      index
    )
  );

  return {
    /** Só o pipeline padrão usa probabilidade/lead score (possuem dados legados). */
    probabilities: isDefaultPipeline ? probabilities : undefined,
    leadScores: isDefaultPipeline ? leadScores : undefined,
    weightedTotalValue,
    /** Taxa de conversão por etapa, na mesma ordem de stages. */
    conversaoPorEtapa,
  };
};
