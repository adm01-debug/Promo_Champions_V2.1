import { AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ColdLeadsErrorProps {
  onRetry: () => void;
}

export function ColdLeadsError({ onRetry }: ColdLeadsErrorProps) {
  return (
    <Card className="border-dashed border-destructive/40">
      <CardContent className="p-12 text-center space-y-3">
        <AlertTriangle className="h-12 w-12 mx-auto text-destructive/50" />
        <h3 className="text-section-title text-destructive">
          Não foi possível carregar os leads esfriando
        </h3>
        <p className="text-sm text-muted-foreground">
          A leitura falhou agora. Isso não significa que está tudo em dia — pode haver
          lead esfriando sem follow-up.
        </p>
        <Button variant="outline" onClick={() => onRetry()}>
          Tentar novamente
        </Button>
      </CardContent>
    </Card>
  );
}
