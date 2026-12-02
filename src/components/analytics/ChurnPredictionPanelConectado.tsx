import { useMemo } from 'react';
import { useChurnPrediction, type ChurnPredictionItem } from './useChurnPrediction';
import { ChurnPredictionPanel, type ChurnPrediction } from './ChurnPredictionPanel';

/**
 * Liga o painel de risco de churn ao dado real.
 *
 * `src/pages/Analytics.tsx` monta cada aba como `<Component />`, sem prop. O
 * painel, sem `predictions`, caía num DEFAULT_PREDICTIONS com três clientes
 * inventados ('Tech Solutions LTDA' e companhia) — e a aba "Risco Churn"
 * mostrava isso como cliente de verdade em risco. O default foi removido; este
 * adaptador liga o painel ao `useChurnPrediction`, que calcula risco a partir
 * de `clients.updated_at` e da completude do cadastro.
 *
 * O painel é "clientes em risco": `low` fica fora. Cliente sem fator medido
 * também fica fora — não há o que mostrar nem o que sugerir.
 */
export function paraOPainel(itens: ChurnPredictionItem[]): ChurnPrediction[] {
  return itens
    .filter(
      (i): i is ChurnPredictionItem & { riskLevel: 'high' | 'medium' } =>
        (i.riskLevel === 'high' || i.riskLevel === 'medium') && i.factors.length > 0
    )
    .map(i => ({
      clientId: i.clientId,
      displayName: i.clientName,
      riskScore: i.riskScore,
      riskLevel: i.riskLevel,
      daysSinceLastPurchase: i.daysSinceLastPurchase,
      factors: i.factors,
      suggestedActions: i.suggestedActions,
    }));
}

export function ChurnPredictionPanelConectado() {
  const { data, isLoading, refetch } = useChurnPrediction();

  const predictions = useMemo(() => paraOPainel(data ?? []), [data]);

  return (
    <ChurnPredictionPanel
      predictions={predictions}
      isLoading={isLoading}
      onRefresh={() => void refetch()}
    />
  );
}
