import { useMemo, useState, useEffect } from 'react';
import { useWeightedForecast } from '@/hooks/useWeightedForecast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  DollarSign,
  Target,
  Gauge,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  BarChart3,
  Zap,
  Brain,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ForecastTopDeals } from './ForecastTopDeals';
import { supabase } from '@/integrations/supabase/client';

import { formatBRL } from '@/lib/money';
const STAGE_COLORS = [
  'hsl(var(--muted-foreground))',
  'hsl(var(--primary))',
  'hsl(45, 93%, 47%)',
  'hsl(142, 71%, 45%)',
];

export function WeightedForecastDashboard() {
  const { data, isLoading } = useWeightedForecast();
  const [impactFactors, setImpactFactors] = useState<
    Array<{ factor_name: string; impact_score: number; description: string }>
  >([]);
  /**
   * O card dos fatores de impacto sumia em silêncio: o render era
   * `impactFactors.length > 0 && (...)`, então tabela vazia, consulta ainda em
   * curso e erro de leitura davam exatamente o mesmo resultado na tela — nada.
   * Hoje `public.performance_impact_factors` não tem produtor nenhum (nenhuma
   * edge function, job ou gatilho grava nela), então o estado normal é vazio, e
   * o dono precisa ver isso em vez de um bloco que nunca aparece.
   */
  const [impactStatus, setImpactStatus] = useState<'carregando' | 'pronto' | 'erro'>(
    'carregando'
  );

  useEffect(() => {
    let ativo = true;
    const fetchImpact = async () => {
      const { data: factors, error } = await supabase
        .from('performance_impact_factors')
        .select('*')
        .order('impact_score', { ascending: false })
        .limit(3);
      if (!ativo) return;
      if (error) {
        setImpactStatus('erro');
        return;
      }
      setImpactFactors(
        (factors ?? []).map(f => ({
          factor_name: f.factor_name ?? '',
          impact_score: f.impact_score ?? 0,
          description: f.description ?? '',
        }))
      );
      setImpactStatus('pronto');
    };
    fetchImpact();
    return () => {
      ativo = false;
    };
  }, []);

  const funnelData = useMemo(() => {
    if (!data) return [];
    return data.stages.map((s, i) => ({
      name: s.label,
      value: s.weighted_value,
      total: s.total_value,
      count: s.count,
      fill: STAGE_COLORS[i] || 'hsl(var(--muted))',
    }));
  }, [data]);

  const topDeals = useMemo(() => data?.deals.slice(0, 10) || [], [data]);

  if (isLoading) {
    return (
      <div className="space-y-6 p-4 lg:p-8">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const goalProgress =
    data.monthlyGoal > 0 ? Math.round((data.currentRevenue / data.monthlyGoal) * 100) : 0;

  return (
    <div className="space-y-6 p-4 lg:p-8">
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-xl bg-linear-to-br from-primary/20 to-accent/10">
          <TrendingUp className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-page-title">Forecast Ponderado</h1>
          <p className="text-sm text-muted-foreground">
            Previsão de receita baseada em probabilidade × valor
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="border-primary/20 bg-linear-to-br from-primary/5 to-transparent">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <DollarSign className="h-3.5 w-3.5" />
              Forecast Ponderado
            </div>
            <p className="text-xl font-bold text-primary">
              {formatBRL(data.weightedForecast)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">
              de {formatBRL(data.totalPipeline)} no pipeline
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Target className="h-3.5 w-3.5" />
              Meta do Mês
            </div>
            <p className="text-xl font-bold">{formatBRL(data.monthlyGoal)}</p>
            <Progress value={goalProgress} className="h-1.5 mt-2" />
            <p className="text-[10px] text-muted-foreground mt-1">
              {goalProgress}% atingido
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <ArrowUpRight className="h-3.5 w-3.5 text-status-success" />
              Melhor Cenário
            </div>
            <p className="text-xl font-bold text-status-success">
              {formatBRL(data.bestCase)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">otimista (+30%)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <ArrowDownRight className="h-3.5 w-3.5 text-status-error" />
              Pior Cenário
            </div>
            <p className="text-xl font-bold text-status-error">
              {formatBRL(data.worstCase)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">conservador (-40%)</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
              <Gauge className="h-3.5 w-3.5" />
              Confiança
            </div>
            <p
              className={cn(
                'text-xl font-bold',
                data.confidenceScore >= 70
                  ? 'text-status-success'
                  : data.confidenceScore >= 40
                    ? 'text-status-warning'
                    : 'text-status-error'
              )}
            >
              {data.confidenceScore}%
            </p>
            <Progress value={data.confidenceScore} className="h-1.5 mt-2" />
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-section-title text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Pipeline por Stage (Ponderado vs Total)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={funnelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="stroke-border/30" />
                <XAxis
                  type="number"
                  tickFormatter={v => `R$${(v / 1000).toFixed(0)}k`}
                  className="text-xs"
                />
                <YAxis type="category" dataKey="name" width={90} className="text-xs" />
                <Tooltip
                  formatter={value => formatBRL(Number(value))}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Bar
                  dataKey="total"
                  name="Valor Total"
                  fill="hsl(var(--muted))"
                  radius={[0, 4, 4, 0]}
                />
                <Bar dataKey="value" name="Valor Ponderado" radius={[0, 4, 4, 0]}>
                  {funnelData.map((entry, index) => (
                    <Cell key={index} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-section-title text-sm flex items-center gap-2">
              <Zap className="h-4 w-4 text-primary" />
              Distribuição do Pipeline
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.stages.map((stage, i) => {
                const pct =
                  data.totalPipeline > 0
                    ? Math.round((stage.total_value / data.totalPipeline) * 100)
                    : 0;
                return (
                  <div key={stage.stage} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: STAGE_COLORS[i] }}
                        />
                        <span className="font-medium">{stage.label}</span>
                        <Badge variant="outline" className="text-[10px] h-4">
                          {stage.count} deals
                        </Badge>
                      </div>
                      <div className="text-right">
                        <span className="font-semibold">
                          {formatBRL(stage.weighted_value)}
                        </span>
                        <span className="text-muted-foreground text-xs ml-1">
                          ({Math.round(stage.probability * 100)}%)
                        </span>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${pct}%`, backgroundColor: STAGE_COLORS[i] }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>Total: {formatBRL(stage.total_value)}</span>
                      <span>{pct}% do pipeline</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t border-border/50">
              <div className="text-center p-2 rounded-lg bg-muted/30">
                <p className="text-lg font-bold">{formatBRL(data.avgDealSize)}</p>
                <p className="text-[10px] text-muted-foreground">Ticket Médio</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-muted/30">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3 text-muted-foreground" />
                  <p className="text-lg font-bold">{data.avgCloseTime}d</p>
                </div>
                <p className="text-[10px] text-muted-foreground">Tempo Médio no Stage</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="text-section-title text-sm flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            IA Insight: Fatores de Impacto na Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {impactStatus === 'carregando' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          )}

          {impactStatus === 'erro' && (
            <p className="text-xs text-muted-foreground">
              Não foi possível carregar os fatores de impacto. Recarregue a página para
              tentar de novo.
            </p>
          )}

          {impactStatus === 'pronto' && impactFactors.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Nenhum fator de impacto calculado ainda.
            </p>
          )}

          {impactStatus === 'pronto' && impactFactors.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {impactFactors.map((f, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-background/50 border border-border/40"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      {f.factor_name}
                    </span>
                    <Badge
                      className={cn(
                        f.impact_score > 0
                          ? 'bg-success/20 text-success'
                          : 'bg-destructive/20 text-destructive'
                      )}
                    >
                      {f.impact_score > 0 ? '+' : ''}
                      {f.impact_score}%
                    </Badge>
                  </div>
                  <p className="text-xs text-foreground font-medium">{f.description}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <ForecastTopDeals deals={topDeals} />
    </div>
  );
}
