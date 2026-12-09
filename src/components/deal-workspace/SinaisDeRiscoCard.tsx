import { AlertTriangle, CheckCircle2, Gauge } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  useCalculateDealRisk,
  useDealRiskSignals,
  useResolveRiskSignal,
} from '@/hooks/deal-workspace/useDealRiskSignals';
import {
  ROTULO_DA_SEVERIDADE,
  ROTULO_DO_NIVEL,
  ROTULO_DO_TIPO,
  type Severidade,
  type TipoDeSinal,
} from '@/lib/pipeline/riscoDoDeal';
import { EstadoDaConsulta } from './EstadoDaConsulta';

const COR_DA_SEVERIDADE: Record<string, string> = {
  low: 'bg-muted text-muted-foreground border-border',
  medium: 'bg-warning/15 text-warning border-warning/30',
  high: 'bg-destructive/15 text-destructive border-destructive/30',
  critical: 'bg-destructive text-destructive-foreground border-destructive',
};

export function SinaisDeRiscoCard({ saleId }: { saleId: string }) {
  const { data, isLoading, error, refetch } = useDealRiskSignals(saleId);
  const calcular = useCalculateDealRisk(saleId);
  const resolver = useResolveRiskSignal(saleId);

  const sinais = data ?? [];
  const calculo = calcular.data?.resultado;

  return (
    <Card className="glass border-border/40">
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="flex items-center gap-2 text-section-title">
          <AlertTriangle className="h-4 w-4 text-primary" />
          Sinais de risco
        </CardTitle>
        <Button
          size="sm"
          onClick={() => calcular.mutate(sinais)}
          disabled={calcular.isPending}
        >
          <Gauge className="mr-1 h-4 w-4" />
          {calcular.isPending ? 'Calculando...' : 'Calcular risco'}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {calculo && (
          <div
            className="space-y-2 rounded-lg border border-border/50 p-3"
            data-testid="resultado-risco"
          >
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{ROTULO_DO_NIVEL[calculo.level]}</span>
              <span className="font-bold">{calculo.score}/100</span>
            </div>
            <Progress value={calculo.score} className="h-2" />
            <ul className="space-y-1 text-xs text-muted-foreground">
              {calculo.signals.map(s => (
                <li key={s.message}>
                  {s.type === 'risk' ? '▲' : '▼'} {s.message} ({s.impact > 0 ? '+' : ''}
                  {s.impact})
                </li>
              ))}
            </ul>
            {calcular.data && (
              <p className="text-[11px] text-muted-foreground">
                {calcular.data.gravados > 0
                  ? `${calcular.data.gravados} sinal(is) novo(s) registrado(s) abaixo.`
                  : 'Nenhum sinal novo para registrar.'}
              </p>
            )}
          </div>
        )}

        <EstadoDaConsulta
          isLoading={isLoading}
          error={error}
          isEmpty={sinais.length === 0}
          textoVazio="Nenhum sinal de risco registrado. Use “Calcular risco” para avaliar o negócio."
          onRetry={() => refetch()}
        >
          <ul className="space-y-2">
            {sinais.map(s => (
              <li
                key={s.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-border/40 p-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">
                      {ROTULO_DO_TIPO[s.signal_type as TipoDeSinal] ?? s.signal_type}
                    </span>
                    <Badge variant="outline" className={COR_DA_SEVERIDADE[s.severity]}>
                      {ROTULO_DA_SEVERIDADE[s.severity as Severidade] ?? s.severity}
                    </Badge>
                    {s.resolved_at && <Badge variant="secondary">Resolvido</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                </div>
                {s.resolved_at === null && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={resolver.isPending}
                    onClick={() => resolver.mutate(s.id)}
                    aria-label={`Resolver sinal ${ROTULO_DO_TIPO[s.signal_type as TipoDeSinal] ?? s.signal_type}`}
                  >
                    <CheckCircle2 className="mr-1 h-4 w-4" /> Resolver
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </EstadoDaConsulta>
      </CardContent>
    </Card>
  );
}
