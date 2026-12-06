import { useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertCircle,
  CheckCircle2,
  Gauge,
  Lightbulb,
  RefreshCw,
  Target,
  TrendingDown,
} from 'lucide-react';
import { formatBRL } from '@/lib/money';
import { SALE_STATUS_LABELS } from '@/constants';
import { useUserRoles } from '@/hooks/useUserRoles';
import {
  useMarkCoverageRecommendation,
  usePipelineCoverage,
  useRunPipelineCoverage,
} from '@/hooks/usePipelineCoverage';

const HEALTH_LABELS: Record<string, { label: string; className: string }> = {
  critical: {
    label: 'Crítico',
    className: 'bg-destructive/15 text-destructive border-destructive/30',
  },
  weak: { label: 'Fraco', className: 'bg-warning/15 text-warning border-warning/30' },
  healthy: { label: 'Saudável', className: 'bg-info/15 text-info border-info/30' },
  strong: { label: 'Forte', className: 'bg-success/15 text-success border-success/30' },
};

const PRIORITY_LABELS: Record<string, string> = {
  high: 'Alta',
  medium: 'Média',
  low: 'Baixa',
};

function stageLabel(stage: string | null) {
  if (!stage) return 'Sem estágio';
  return SALE_STATUS_LABELS[stage] ?? stage;
}

export function PipelineCoveragePanel() {
  const [periodDays, setPeriodDays] = useState(90);
  const { data, isLoading, error } = usePipelineCoverage();
  const run = useRunPipelineCoverage();
  const markRecommendation = useMarkCoverageRecommendation();
  const { isAdminOrManager } = useUserRoles();

  const runButton = isAdminOrManager ? (
    <div className="flex items-center gap-2">
      <Select value={String(periodDays)} onValueChange={v => setPeriodDays(Number(v))}>
        <SelectTrigger className="w-40" aria-label="Horizonte da análise">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="30">Próximos 30 dias</SelectItem>
          <SelectItem value="60">Próximos 60 dias</SelectItem>
          <SelectItem value="90">Próximos 90 dias</SelectItem>
          <SelectItem value="180">Próximos 180 dias</SelectItem>
        </SelectContent>
      </Select>
      <Button onClick={() => run.mutate(periodDays)} disabled={run.isPending}>
        <RefreshCw className={`h-4 w-4 mr-2 ${run.isPending ? 'animate-spin' : ''}`} />
        {run.isPending ? 'Calculando...' : 'Recalcular cobertura'}
      </Button>
    </div>
  ) : null;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive/30">
        <CardContent className="p-6 text-center space-y-3">
          <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
          <p className="text-sm text-muted-foreground">
            Erro ao carregar a cobertura de pipeline:{' '}
            {error instanceof Error ? error.message : 'falha desconhecida'}
          </p>
          {runButton}
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="p-6 text-center space-y-3">
          <Gauge className="h-10 w-10 mx-auto text-muted-foreground" />
          <div>
            <p className="font-medium">Cobertura de pipeline nunca calculada</p>
            <p className="text-sm text-muted-foreground">
              {isAdminOrManager
                ? 'Rode a análise para comparar o pipeline ponderado com as metas da equipe.'
                : 'Peça a um gestor para rodar a análise de cobertura.'}
            </p>
          </div>
          {runButton}
        </CardContent>
      </Card>
    );
  }

  const coverageOk = data.totals.coverage_ratio >= data.target_ratio;
  const pending = data.recommendations.filter(r => !r.acted_on);
  const done = data.recommendations.filter(r => r.acted_on);

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h3 className="text-section-title">Cobertura de Pipeline</h3>
          <p className="text-sm text-muted-foreground">
            Calculada em {new Date(data.calculated_at).toLocaleString('pt-BR')} · meta de
            cobertura {data.target_ratio.toFixed(1)}x
          </p>
        </div>
        {runButton}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Gauge
                className={`h-4 w-4 ${coverageOk ? 'text-success' : 'text-destructive'}`}
              />
              <span className="text-xs text-muted-foreground">Cobertura atual</span>
            </div>
            <div className="text-xl font-bold">
              {data.totals.coverage_ratio.toFixed(2)}x
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-primary" />
              <span className="text-xs text-muted-foreground">Meta do período</span>
            </div>
            <div className="text-xl font-bold">{formatBRL(data.totals.quota)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="h-4 w-4 text-info" />
              <span className="text-xs text-muted-foreground">Pipeline ponderado</span>
            </div>
            <div className="text-xl font-bold">{formatBRL(data.totals.weighted)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="h-4 w-4 text-warning" />
              <span className="text-xs text-muted-foreground">Falta para a meta</span>
            </div>
            <div className="text-xl font-bold">{formatBRL(data.totals.gap)}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-section-title">
            Cobertura por vendedor e estágio
          </CardTitle>
          <CardDescription>
            {data.snapshots.length} registros · {data.totals.deals} deals abertos
            considerados
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendedor</TableHead>
                <TableHead>Estágio</TableHead>
                <TableHead className="text-right">Deals</TableHead>
                <TableHead className="text-right">Pipeline</TableHead>
                <TableHead className="text-right">Ponderado</TableHead>
                <TableHead className="text-right">Cobertura</TableHead>
                <TableHead className="text-right">Falta</TableHead>
                <TableHead>Saúde</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.snapshots.map(s => {
                const health = HEALTH_LABELS[s.health] ?? {
                  label: s.health,
                  className: 'bg-muted text-muted-foreground',
                };
                return (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.owner_name}</TableCell>
                    <TableCell>{stageLabel(s.stage)}</TableCell>
                    <TableCell className="text-right">{s.deals_count}</TableCell>
                    <TableCell className="text-right">
                      {formatBRL(s.pipeline_amount)}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatBRL(s.weighted_pipeline)}
                    </TableCell>
                    <TableCell className="text-right">
                      {s.coverage_ratio.toFixed(2)}x
                    </TableCell>
                    <TableCell className="text-right">
                      {formatBRL(s.gap_to_target)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={health.className}>
                        {health.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-section-title flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            Ações recomendadas
          </CardTitle>
          <CardDescription>
            {pending.length} pendentes · {done.length} concluídas
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.recommendations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma recomendação neste lote — a análise só gera ações para cobertura
              crítica ou fraca.
            </p>
          ) : (
            [...pending, ...done].map(r => (
              <div
                key={r.id}
                className={`flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-md border p-3 ${
                  r.acted_on ? 'opacity-60' : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{r.title}</span>
                    <Badge variant="outline">
                      {PRIORITY_LABELS[r.priority] ?? r.priority}
                    </Badge>
                    {r.ai_generated && <Badge variant="secondary">IA</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{r.action}</p>
                  <p className="text-xs text-muted-foreground">
                    {r.owner_name} · {stageLabel(r.stage)} · impacto estimado{' '}
                    {formatBRL(r.expected_impact_amount)}
                  </p>
                </div>
                <Button
                  variant={r.acted_on ? 'ghost' : 'outline'}
                  size="sm"
                  disabled={markRecommendation.isPending}
                  onClick={() =>
                    markRecommendation.mutate({ id: r.id, actedOn: !r.acted_on })
                  }
                >
                  {r.acted_on ? 'Reabrir' : 'Marcar como feita'}
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
