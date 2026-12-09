import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { TrendingUp, MessageSquareReply, Target, ListChecks } from 'lucide-react';
import { useCadenceMetrics } from '@/hooks/cadences/useCadenceMetrics';
import { Skeleton } from '@/components/ui/skeleton';
import { useCadenceAdvancedStats } from '@/hooks/cadences/useCadenceAbAssignments';
import { CadenceAbAssignmentsPanel } from './CadenceAbAssignmentsPanel';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useUserRoles } from '@/hooks/useUserRoles';
import { useAtualizarStatsDeCadencia } from '@/hooks/produtores/useAtualizarProdutores';

export function CadenceMetricsPanel() {
  const { data: metrics, isLoading } = useCadenceMetrics(undefined, 30);
  // click_rate/bookings não vêm de get_cadence_metrics: o último snapshot de cadence_advanced_stats supre.
  const { data: avancadas } = useCadenceAdvancedStats();
  const { isAdminOrManager } = useUserRoles();
  const atualizar = useAtualizarStatsDeCadencia();

  if (isLoading) {
    return <Skeleton className="h-64 w-full rounded-lg" />;
  }

  return (
    <div className="space-y-6">
      <Card className="glass border-border/40 hover-lift-sm">
        <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2 space-y-0">
          <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Métricas por Cadência (últimos 30 dias)
          </CardTitle>
          {isAdminOrManager && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs"
              onClick={() => atualizar.mutate()}
              disabled={atualizar.isPending}
            >
              <RefreshCw className="mr-1 h-3 w-3" />
              Atualizar cliques e agendados
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          {(!metrics || metrics.length === 0) && (
            <p className="text-xs text-muted-foreground text-center py-6">
              Sem dados suficientes ainda. Inscreva prospects em cadências para começar.
            </p>
          )}
          {metrics?.map(m => {
            const snap = avancadas?.get(m.cadence_id);
            const cliques = snap?.click_rate ?? m.click_rate ?? null;
            const agendados = snap?.bookings_count ?? m.bookings_count ?? null;
            return (
              <div
                key={m.cadence_id}
                className="rounded-lg border border-border/40 p-3 space-y-2 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">{m.cadence_name}</span>
                  <Badge variant="secondary" className="text-[10px] shrink-0">
                    {m.total_enrolled} inscritos
                  </Badge>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <ListChecks className="h-3 w-3" /> Conclusão
                    </div>
                    <div className="text-sm font-semibold tabular-nums">
                      {m.completion_rate}%
                    </div>
                    <Progress value={m.completion_rate} className="h-1" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <MessageSquareReply className="h-3 w-3" /> Resposta
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-status-success">
                      {m.reply_rate}%
                    </div>
                    <Progress value={m.reply_rate} className="h-1" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <TrendingUp className="h-3 w-3" /> Cliques
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-amber-500">
                      {cliques === null ? '—' : `${cliques}%`}
                    </div>
                    <Progress value={cliques ?? 0} className="h-1" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Target className="h-3 w-3" /> Agendados
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-blue-500">
                      {agendados ?? '—'}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <Target className="h-3 w-3" /> Conversão
                    </div>
                    <div className="text-sm font-semibold tabular-nums text-primary">
                      {m.conversion_rate}%
                    </div>
                    <Progress value={m.conversion_rate} className="h-1" />
                  </div>
                </div>

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground pt-1 flex-wrap">
                  <span>● {m.active_count} ativos</span>
                  <span>● {m.paused_count} pausados</span>
                  {m.auto_paused_count > 0 && (
                    <span className="text-status-warning">
                      ⚡ {m.auto_paused_count} auto-pausados
                    </span>
                  )}
                  <span>
                    ● {m.tasks_completed}/{m.total_tasks} tarefas
                  </span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
      <CadenceAbAssignmentsPanel />
    </div>
  );
}
