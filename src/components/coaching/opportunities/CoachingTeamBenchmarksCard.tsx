import { FC } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useCoachingSkillBenchmarks } from '@/hooks/coaching/useCoachingOpportunities';
import { METRIC_LABELS, formatMetricValue } from './coachingOpportunityHelpers';

/** Momento do cálculo mais recente entre as métricas, para indicar frescor. */
function frescor(datas: string[]): string | null {
  const [maisRecente] = datas
    .map(d => new Date(d))
    .filter(d => !Number.isNaN(d.getTime()))
    .sort((a, b) => b.getTime() - a.getTime());
  if (!maisRecente) return null;
  return formatDistanceToNow(maisRecente, { addSuffix: true, locale: ptBR });
}

/**
 * Mostra a régua do time que a edge `detect-coaching-opportunities` calcula e
 * grava em `coaching_skill_benchmarks`: média, top 25% e tamanho da amostra por
 * métrica. Sem esta tela o cálculo ficava só no banco — as oportunidades
 * carregam apenas a média, e só das três piores métricas de cada vendedor.
 */
export const CoachingTeamBenchmarksCard: FC = () => {
  const { data, isLoading, isError, error } = useCoachingSkillBenchmarks();

  const calculadoEm = frescor((data ?? []).map(b => b.computed_at));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-section-title">Régua do time por métrica</CardTitle>
        <CardDescription>
          Média e top 25% da equipe, calculados na última detecção de oportunidades.
          {calculadoEm ? ` Calculado ${calculadoEm}.` : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4">
            <Skeleton className="h-40" />
          </div>
        ) : isError ? (
          <p className="p-8 text-center text-sm text-destructive">
            Não foi possível carregar a régua do time:{' '}
            {error instanceof Error ? error.message : 'erro desconhecido'}
          </p>
        ) : !data?.length ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            Régua do time ainda não calculada. Clique em "Detectar oportunidades" para
            calcular.
          </p>
        ) : (
          <div className="overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Métrica</TableHead>
                  <TableHead className="text-right">Média do time</TableHead>
                  <TableHead className="text-right">Top 25%</TableHead>
                  <TableHead className="text-right">Vendedores na amostra</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map(b => (
                  <TableRow key={b.metric_key}>
                    <TableCell className="text-sm">
                      {METRIC_LABELS[b.metric_key] ?? b.metric_key}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMetricValue(b.metric_key, Number(b.team_avg))}
                    </TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">
                      {formatMetricValue(b.metric_key, Number(b.top_quartile))}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {b.sample_size}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
