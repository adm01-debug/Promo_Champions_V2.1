import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Brain, Target } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useCompetencyData } from '@/hooks/useCompetencyData';
import { CompetencyRadar } from './CompetencyRadar';

/**
 * Liga o Radar de Competências ao dado que o resto do sistema já usa.
 *
 * `src/pages/Analytics.tsx` monta cada aba como `<Component />`, sem prop
 * nenhuma. O CompetencyRadar, sem `data`, caía num DEFAULT_DATA de seis
 * competências com notas literais (Prospecção 72, Negociação 85...) e a aba
 * "Competências" exibia isso como avaliação do vendedor. O default foi
 * removido; este adaptador liga a aba ao MESMO hook que `/competencias`
 * (`src/pages/Competencias.tsx:32`) e o dashboard de inteligência
 * (`IntelligenceModule.tsx:16`) já usam — `useCompetencyData`, que calcula as
 * seis competências a partir de `activities`, `sales` e `deal_outcomes`.
 *
 * Usar o mesmo hook é de propósito: duas telas mostrando competência do mesmo
 * vendedor com números diferentes seria pior do que não mostrar.
 */
export function CompetencyRadarConectado() {
  const { salesperson } = useAuth();
  const { data: competencias, isLoading } = useCompetencyData(salesperson?.id);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-section-title flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            Radar de Competências
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Sem vendedor no contexto não existe competência de ninguém para mostrar —
  // e cair no radar vazio diria "nenhuma competência medida", que é outra
  // coisa. Aqui o motivo é a conta, não a falta de medição.
  if (!salesperson?.id) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-section-title flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            Radar de Competências
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
          <Target className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium">Sua conta não está ligada a um vendedor</p>
          <p className="text-xs text-muted-foreground max-w-sm">
            As competências são calculadas por vendedor, a partir das atividades, vendas e
            desfechos registrados. Peça ao administrador para vincular seu acesso a um
            cadastro de vendedor.
          </p>
        </CardContent>
      </Card>
    );
  }

  return <CompetencyRadar data={competencias} />;
}
