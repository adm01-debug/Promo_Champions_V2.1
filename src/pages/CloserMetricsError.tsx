import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

interface CloserMetricsErrorProps {
  onRetry: () => void;
}

export function CloserMetricsError({ onRetry }: CloserMetricsErrorProps) {
  return (
    <Card className="border-dashed border-destructive/40">
      <CardContent className="p-12 text-center space-y-3">
        <AlertTriangle className="h-12 w-12 mx-auto text-destructive/50" />
        <h2 className="text-section-title text-destructive">
          Não foi possível carregar as métricas de fechamento
        </h2>
        <p className="text-muted-foreground">
          A leitura falhou agora. O faturamento não é R$ 0,00 e a conversão não é 0% — os
          números não foram lidos.
        </p>
        <Button variant="outline" onClick={() => onRetry()}>
          Tentar novamente
        </Button>
      </CardContent>
    </Card>
  );
}
