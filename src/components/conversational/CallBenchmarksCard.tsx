import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useConversationMetrics } from '@/hooks/conversational/useConversationMetrics';
import { useCoachingScorecard } from '@/hooks/conversational/useCoachingScorecard';
import { useCallMetricBenchmarks } from '@/hooks/coaching/useCoachingConfig';
import {
  METRICAS_DE_BENCHMARK,
  ROTULO_DA_FAIXA,
  dentroDaMeta,
  faixaDoBenchmark,
} from './coaching/coachingConfig';

/**
 * Compara as métricas desta chamada com os benchmarks que o admin definiu
 * (p25/p50/p75 e meta). Sem benchmark cadastrado ou sem métrica calculada,
 * não renderiza nada.
 */
export function CallBenchmarksCard({ recordingId }: { recordingId: string }) {
  const benchmarks = useCallMetricBenchmarks();
  const metrics = useConversationMetrics(recordingId);
  const scorecard = useCoachingScorecard(recordingId);

  const linhas = useMemo(() => {
    const fontes: Record<string, unknown> = {
      ...(metrics.data ?? {}),
      overall_score: scorecard.data?.overall_score,
    };
    return (benchmarks.data ?? []).flatMap(b => {
      const def = METRICAS_DE_BENCHMARK.find(m => m.metric === b.metric);
      const bruto = def ? fontes[def.coluna] : undefined;
      if (!def || typeof bruto !== 'number' || !Number.isFinite(bruto)) return [];
      const valor = Math.round(bruto * def.fator * 10) / 10;
      return [
        {
          id: b.id,
          rotulo: def.label,
          unidade: def.unidade,
          valor,
          faixa: faixaDoBenchmark(valor, b),
          naMeta: dentroDaMeta(valor, b),
          meta: `${b.target_min}–${b.target_max}`,
        },
      ];
    });
  }, [benchmarks.data, metrics.data, scorecard.data]);

  if (linhas.length === 0) return null;

  return (
    <Card className="glass border-border/40">
      <CardHeader className="pb-2">
        <CardTitle className="text-section-title flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          Comparação com a equipe
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {linhas.map(l => (
          <div key={l.id} className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{l.rotulo}</span>
            <span className="flex items-center gap-2">
              <span className="font-medium tabular-nums">
                {l.valor}
                {l.unidade}
              </span>
              <Badge variant={l.naMeta ? 'secondary' : 'outline'} className="text-[10px]">
                {l.naMeta ? `Na meta (${l.meta})` : `Meta ${l.meta}`}
              </Badge>
              <span className="text-[10px] text-muted-foreground w-36 text-right">
                {ROTULO_DA_FAIXA[l.faixa]}
              </span>
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
