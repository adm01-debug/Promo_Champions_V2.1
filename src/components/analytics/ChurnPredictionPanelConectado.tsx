import { useMemo } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  const { data, isLoading, isError, refetch } = useChurnPrediction();

  const predictions = useMemo(() => paraOPainel(data ?? []), [data]);

  // Falha de leitura NAO pode virar 'nenhum cliente em risco de churn': o
  // hook lanca em erro (useChurnPrediction.ts:41), `data` fica undefined e
  // paraOPainel devolvia lista vazia. O dono leria a carteira como saudavel e
  // nao acionaria o cliente que esta de saida.
  if (isError) {
    return (
      <Card className="border-dashed border-destructive/40">
        <CardContent className="p-8 text-center space-y-3">
          <AlertTriangle className="h-8 w-8 mx-auto text-destructive/50" />
          <p className="text-sm font-medium text-destructive">
            Não foi possível carregar o risco de churn
          </p>
          <p className="text-sm text-muted-foreground">
            A leitura falhou agora. Não é que ninguém esteja em risco — os clientes não
            foram lidos.
          </p>
          <Button variant="outline" size="sm" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <ChurnPredictionPanel
      predictions={predictions}
      isLoading={isLoading}
      onRefresh={() => void refetch()}
    />
  );
}
