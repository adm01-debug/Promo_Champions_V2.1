import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useActivityStats } from '@/hooks/activities/useActivities';
import { Target, Zap, TrendingUp, BarChart3, AlertTriangle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { FalhaDeLeituraDoPainel } from './FalhaDeLeituraDoPainel';
import { useSDRAlertConfigs } from '@/hooks/activities/useSDRAlertConfigs';
import {
  deveAlertar,
  type MetricaDeAlertaSDR,
} from '@/hooks/activities/sdrAlertConfigsHelpers';

export function ActivityEffectiveness() {
  const { data: stats, isError, refetch } = useActivityStats();
  // Limiares que o gestor salva na aba Alertas (sdr_alert_configs). Sem esta
  // leitura a tela de alertas gravava um limiar que ninguém comparava.
  const {
    configs: limiares,
    isError: limiaresNaoLidos,
    isLoading: limiaresCarregando,
  } = useSDRAlertConfigs();

  // Calculation logic
  const total = stats?.total ?? 0;
  const connected =
    (stats?.byOutcome.connected ?? 0) +
    (stats?.byOutcome.scheduled ?? 0) +
    (stats?.byOutcome.qualified ?? 0) +
    (stats?.byOutcome.callback ?? 0);
  const scheduled = stats?.byOutcome.scheduled ?? 0;
  const qualified = stats?.byOutcome.qualified ?? 0;
  const badTiming = stats?.byOutcome.bad_timing ?? 0;
  const wrongPerson = stats?.byOutcome.wrong_person ?? 0;
  const unsubscribed = stats?.byOutcome.unsubscribed ?? 0;
  const noAnswer = stats?.byOutcome.no_answer ?? 0;
  const voicemail = stats?.byOutcome.voicemail ?? 0;

  const connectionRate = total > 0 ? (connected / total) * 100 : 0;
  const schedulingRate = connected > 0 ? (scheduled / connected) * 100 : 0;
  const qualificationRate = connected > 0 ? (qualified / connected) * 100 : 0;

  const ghostRate = total > 0 ? ((noAnswer + voicemail) / total) * 100 : 0;

  /**
   * Marca a taxa como fora do limite só depois de ler o limiar do usuário:
   * durante a leitura valeria o padrão de fábrica e o painel poderia acusar
   * um limite que o gestor nunca configurou.
   */
  const foraDoLimite = (taxa: number, metrica: MetricaDeAlertaSDR): boolean =>
    !limiaresCarregando && !limiaresNaoLidos && deveAlertar(taxa, limiares[metrica]);

  const metrics: {
    label: string;
    value: number;
    icon: typeof Zap;
    description: string;
    color: string;
    progressColor: string;
    metrica?: MetricaDeAlertaSDR;
  }[] = [
    {
      label: 'Taxa de Conexão',
      value: connectionRate,
      icon: Zap,
      description: 'Contatos efetivos vs tentativas',
      color: 'text-amber-500',
      progressColor: 'bg-amber-500',
    },
    {
      label: 'Taxa de Agendamento',
      value: schedulingRate,
      icon: Target,
      description: 'Agendamentos vs conexões',
      color: 'text-blue-500',
      progressColor: 'bg-blue-500',
    },
    {
      label: 'Taxa de Qualificação',
      value: qualificationRate,
      icon: TrendingUp,
      description: 'Leads qualificados vs conexões',
      color: 'text-emerald-500',
      progressColor: 'bg-emerald-500',
    },
    {
      label: 'Taxa de Rejeição',
      value: total > 0 ? ((badTiming + wrongPerson + unsubscribed) / total) * 100 : 0,
      icon: TrendingUp,
      description: 'Descarte vs tentativas',
      color: 'text-red-500',
      progressColor: 'bg-red-500',
      metrica: 'rejection_rate',
    },
  ];

  // Falha de leitura NAO pode virar 0,0% em toda a coluna: o gestor avaliaria
  // o SDR por taxa que nunca foi lida.
  if (isError) {
    return (
      <FalhaDeLeituraDoPainel
        titulo="Efetividade SDR"
        icone={<BarChart3 className="h-4 w-4 text-primary" />}
      >
        <AlertTriangle className="h-8 w-8 mx-auto text-destructive/50" />
        <p className="text-xs font-medium text-destructive">
          Não foi possível carregar a efetividade
        </p>
        <p className="text-[10px] text-muted-foreground">
          A leitura falhou agora. As taxas não são 0% — não foram lidas.
        </p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </FalhaDeLeituraDoPainel>
    );
  }

  return (
    <Card className="glass border-border/40 dark:border-glow card-elevated transition-all duration-300">
      <CardHeader className="pb-2">
        <CardTitle className="text-section-title text-sm font-medium flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          Efetividade SDR
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {metrics.map(metric => (
          <div key={metric.label} className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`p-1 rounded bg-muted/50 ${metric.color}`}>
                  <metric.icon className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-xs font-medium">{metric.label}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {metric.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {metric.metrica && foraDoLimite(metric.value, metric.metrica) && (
                  <span className="flex items-center gap-1 text-[10px] font-bold text-destructive">
                    <AlertTriangle className="h-3 w-3" />
                    Acima do limite de {limiares[metric.metrica].threshold}%
                  </span>
                )}
                <span className="text-sm font-bold font-display">
                  {metric.value.toFixed(1)}%
                </span>
              </div>
            </div>
            <Progress
              value={metric.value}
              className={`h-1.5 ${metric.progressColor}/20`}
            />
          </div>
        ))}

        <div className="pt-2 border-t border-border/40">
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center p-2 rounded-lg bg-muted/20">
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
                Conversão
              </p>
              <p className="text-sm font-bold font-display gradient-text">
                {total > 0 ? (((scheduled + qualified) / total) * 100).toFixed(1) : '0.0'}
                %
              </p>
            </div>
            <div className="text-center p-2 rounded-lg bg-muted/20">
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
                Média Duração
              </p>
              <p className="text-sm font-bold font-display">
                {(stats?.avgDuration ?? 0).toFixed(0)}m
              </p>
            </div>
            <div className="text-center p-2 rounded-lg bg-muted/20">
              <p className="text-[9px] text-muted-foreground uppercase tracking-wider">
                Perda (Ghost)
              </p>
              <p className="text-sm font-bold font-display text-red-400">
                {ghostRate.toFixed(1)}%
              </p>
              {foraDoLimite(ghostRate, 'no_answer_rate') && (
                <span className="flex items-center justify-center gap-1 text-[9px] font-bold text-destructive">
                  <AlertTriangle className="h-2.5 w-2.5" />
                  Acima de {limiares.no_answer_rate.threshold}%
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
