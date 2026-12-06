import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ReactNode } from 'react';

interface FalhaDeLeituraDoPainelProps {
  titulo: string;
  icone: ReactNode;
  children: ReactNode;
}

/**
 * Moldura do painel de atividade quando a leitura falha.
 *
 * Mantém cabeçalho e título no lugar — o painel não desaparece nem mostra
 * número zerado — e deixa o corpo para a mensagem de falha de cada painel.
 */
export function FalhaDeLeituraDoPainel({
  titulo,
  icone,
  children,
}: FalhaDeLeituraDoPainelProps) {
  return (
    <Card className="glass border-dashed border-destructive/40 card-elevated">
      <CardHeader className="pb-2">
        <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
          {icone}
          {titulo}
        </CardTitle>
      </CardHeader>
      <CardContent className="py-6 text-center space-y-2">{children}</CardContent>
    </Card>
  );
}
