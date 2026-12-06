import { lazy, Suspense } from 'react';
import { useBIGestor } from '@/hooks/bi/useBIGestor';
import { Helmet } from 'react-helmet-async';
import { SkeletonTransition } from '@/components/skeletons/SkeletonTransition';
import { AnalyticsLoadingSkeleton as BIGestorLoadingSkeleton } from '@/components/skeletons/PageLoadingSkeleton';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import {
  DollarSign,
  Target,
  TrendingUp,
  Users,
  AlertTriangle,
  BarChart3,
  PieChart as PieIcon,
  Activity,
  TrendingDown,
  Briefcase,
  Sparkles,
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { motion } from 'framer-motion';
import { PageTransition } from '@/components/transitions/PageTransition';
import { LazyVisible } from '@/components/common/LazyVisible';
import { BITopClientsSection } from '@/components/bi/BITopClientsSection';
import { BISalesInsights } from '@/components/bi/BISalesInsights';
import { BIVendasMacro } from '@/components/bi/BIVendasMacro';
import { BIGestorTeamSection } from '@/components/bi/BIGestorTeamSection';
import { ChurnTaskCompletionCard } from '@/components/bi/ChurnTaskCompletionCard';
import { ChurnOverdueRankingCard } from '@/components/bi/ChurnOverdueRankingCard';
import { MarkupOverviewCard } from '@/components/bi/MarkupOverviewCard';
import { CriticalMarkupAlertCard } from '@/components/bi/CriticalMarkupAlertCard';
import AbcPieChart, { ABC_COLORS } from '@/components/bi/charts/AbcPieChart';
import { CriticalMomentsFeed } from '@/components/conversational/CriticalMomentsFeed';
import { useNavigate } from 'react-router-dom';

import { formatBRL } from '@/lib/money';
const RevenueAreaChart = lazy(() => import('@/components/bi/charts/RevenueAreaChart'));
const SourceBarChart = lazy(() => import('@/components/bi/charts/SourceBarChart'));
const CohortRetentionHeatmap = lazy(() =>
  import('@/components/analytics/CohortRetentionHeatmap').then(m => ({
    default: m.CohortRetentionHeatmap,
  }))
);

const ChartFallback = ({ height = 250 }: { height?: number }) => (
  <Skeleton className="w-full" style={{ height }} />
);

const STAGE_LABELS: Record<string, string> = {
  pending: 'Lead',
  qualified: 'Qualificado',
  proposal: 'Proposta',
  negotiation: 'Negociação',
};

const BIGestor = () => {
  const { data, isLoading, isError, refetch } = useBIGestor();
  const navigate = useNavigate();
  const currentMonth = format(new Date(), "MMMM 'de' yyyy", { locale: ptBR });

  // Falha de leitura NAO pode virar painel zerado: o gestor leria receita 0,
  // pipeline 0 e meta 0% como fato do mes.
  if (isError) {
    return (
      <>
        <Helmet>
          <title>BI Gestão | Promo Champions</title>
        </Helmet>
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <Card className="max-w-md w-full border-dashed border-destructive/40">
            <CardContent className="p-8 text-center space-y-3">
              <AlertTriangle className="h-10 w-10 mx-auto text-destructive/50" />
              <h2 className="text-section-title text-destructive">
                Não foi possível carregar o BI do time
              </h2>
              <p className="text-sm text-muted-foreground">
                A leitura falhou agora. Os números não são zero — não foram lidos.
              </p>
              <Button variant="outline" onClick={() => refetch()}>
                Tentar novamente
              </Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>BI Gestão | Promo Champions</title>
        <meta name="description" content="Business Intelligence para Gestores" />
      </Helmet>
      <SkeletonTransition
        isLoading={isLoading}
        skeleton={<BIGestorLoadingSkeleton />}
        duration={400}
      >
        <PageTransition>
          <div className="min-h-screen bg-background">
            <div className="max-w-[1600px] mx-auto p-6 lg:p-8 space-y-6">
              {/* Header */}
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
              >
                <div className="glass-card rounded-2xl p-6 border-2 border-primary/20 relative overflow-hidden">
                  <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-accent/5 pointer-events-none" />
                  <div className="absolute top-0 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute bottom-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h1 className="text-display flex items-center gap-3">
                        <Sparkles className="h-8 w-8 text-primary" />
                        <span className="gradient-text">BI Gestão</span>
                      </h1>
                      <p className="text-muted-foreground font-medium mt-1">
                        {currentMonth} • Visão consolidada do time
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {data && data.stagnantDeals > 0 && (
                        <Badge className="bg-warning/10 text-warning border-warning/30 animate-pulse-glow">
                          <AlertTriangle className="h-3 w-3 mr-1" /> {data.stagnantDeals}{' '}
                          deals estagnados
                        </Badge>
                      )}
                      {data && data.missedGoals > 0 && (
                        <Badge className="bg-destructive/10 text-destructive border-destructive/30">
                          <TrendingDown className="h-3 w-3 mr-1" /> {data.missedGoals}{' '}
                          abaixo da meta
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  {
                    title: 'Faturamento Time',
                    value: formatBRL(data?.totalTeamRevenue || 0),
                    icon: DollarSign,
                    change: data?.teamRevenueChange,
                    variant: 'primary',
                  },
                  {
                    title: 'Meta Time',
                    value: formatBRL(data?.totalTeamGoal || 0),
                    icon: Target,
                    progress: data?.teamGoalProgress,
                  },
                  {
                    title: 'Pipeline Total',
                    value: formatBRL(data?.totalPipelineValue || 0),
                    icon: Briefcase,
                  },
                  {
                    title: 'Forecast Ponderado',
                    value: formatBRL(data?.weightedForecast || 0),
                    icon: TrendingUp,
                    variant: 'success',
                  },
                  {
                    title: 'Vendedores Ativos',
                    value: String(data?.activeSalespeople || 0),
                    icon: Users,
                  },
                  {
                    title: 'Performance Média',
                    value: `${(data?.avgPerformance || 0).toFixed(0)}%`,
                    icon: BarChart3,
                  },
                ].map((stat, index) => (
                  <div
                    key={stat.title}
                    className="animate-slide-up"
                    style={{ animationDelay: `${100 + index * 80}ms` }}
                  >
                    <Card
                      className={cn(
                        'glass-card hover-lift press-scale group relative overflow-hidden',
                        stat.variant === 'primary' && 'border-primary/30',
                        stat.variant === 'success' && 'border-success/30'
                      )}
                    >
                      <div
                        className={cn(
                          'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none',
                          stat.variant === 'primary' &&
                            'bg-linear-to-br from-primary/10 to-transparent',
                          stat.variant === 'success' &&
                            'bg-linear-to-br from-success/10 to-transparent'
                        )}
                      />
                      <CardContent className="p-4 relative">
                        <div className="flex items-center gap-2 mb-2">
                          <div
                            className={cn(
                              'p-2 rounded-xl transition-all duration-300 group-hover:scale-110',
                              stat.variant === 'primary'
                                ? 'bg-linear-to-br from-primary to-primary-glow'
                                : stat.variant === 'success'
                                  ? 'bg-linear-to-br from-success to-success/80'
                                  : 'bg-muted'
                            )}
                          >
                            <stat.icon
                              className={cn(
                                'h-4 w-4',
                                stat.variant
                                  ? 'text-primary-foreground'
                                  : 'text-muted-foreground'
                              )}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground font-medium truncate">
                            {stat.title}
                          </span>
                        </div>
                        <p
                          className={cn(
                            'text-lg font-bold',
                            stat.variant === 'primary' && 'gradient-text'
                          )}
                        >
                          {stat.value}
                        </p>
                        {stat.change !== undefined && (
                          <span
                            className={cn(
                              'text-xs font-medium',
                              stat.change > 0
                                ? 'text-success'
                                : stat.change < 0
                                  ? 'text-destructive'
                                  : 'text-muted-foreground'
                            )}
                          >
                            {stat.change > 0 && '+'}
                            {stat.change.toFixed(1)}% vs mês anterior
                          </span>
                        )}
                        {stat.progress !== undefined && (
                          <div className="mt-2">
                            <Progress
                              value={Math.min(stat.progress, 100)}
                              className="h-1.5"
                            />
                            <span className="text-xs text-muted-foreground">
                              {stat.progress.toFixed(0)}% da meta
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>

              <BIVendasMacro className="animate-slide-up" />

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card
                  className="lg:col-span-2 glass-card animate-slide-up"
                  style={{ animationDelay: '400ms' }}
                >
                  <CardHeader>
                    <CardTitle className="text-section-title flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-linear-to-br from-primary to-primary-glow">
                        <TrendingUp className="h-4 w-4 text-primary-foreground" />
                      </div>
                      Evolução de Receita (6 meses)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data?.revenueByMonth && data.revenueByMonth.length > 0 ? (
                      <LazyVisible
                        minHeight={250}
                        fallback={<ChartFallback height={250} />}
                      >
                        <Suspense fallback={<ChartFallback height={250} />}>
                          <RevenueAreaChart
                            data={data.revenueByMonth}
                            formatCurrency={formatBRL}
                          />
                        </Suspense>
                      </LazyVisible>
                    ) : (
                      <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                        <div className="text-center">
                          <BarChart3 className="h-12 w-12 mx-auto mb-2 text-muted-foreground/50" />
                          <p>Sem dados</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card
                  className="lg:col-span-2 glass-card animate-slide-up"
                  style={{ animationDelay: '420ms' }}
                >
                  <CardHeader>
                    <CardTitle className="text-section-title flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-linear-to-br from-primary to-primary-glow">
                        <TrendingUp className="h-4 w-4 text-primary-foreground" />
                      </div>
                      Taxa de Conversão por Mês (6 meses)
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data?.conversionByMonth && data.conversionByMonth.length > 0 ? (
                      <div className="space-y-3">
                        {data.conversionByMonth.map(mes => (
                          <div key={mes.month} className="space-y-1">
                            <div className="flex items-center justify-between text-sm">
                              <span className="font-medium capitalize">{mes.month}</span>
                              <span className="font-bold font-display">
                                {mes.rate.toFixed(1)}%
                              </span>
                            </div>
                            <Progress value={mes.rate} className="h-1.5" />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="h-[120px] flex items-center justify-center text-muted-foreground">
                        <div className="text-center">
                          <BarChart3 className="h-10 w-10 mx-auto mb-2 text-muted-foreground/50" />
                          <p>Sem dados</p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card
                  className="glass-card animate-slide-up"
                  style={{ animationDelay: '450ms' }}
                >
                  <CardHeader>
                    <CardTitle className="text-section-title flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-linear-to-br from-xp to-primary">
                        <PieIcon className="h-4 w-4 text-xp-foreground" />
                      </div>
                      Análise ABC
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data?.abcClients && data.abcClients.length > 0 ? (
                      <>
                        <LazyVisible
                          minHeight={160}
                          fallback={<ChartFallback height={160} />}
                        >
                          <Suspense fallback={<ChartFallback height={160} />}>
                            <AbcPieChart
                              data={data.abcClients}
                              formatCurrency={formatBRL}
                            />
                          </Suspense>
                        </LazyVisible>
                        <div className="space-y-2">
                          {data.abcClients.map(abc => (
                            <div
                              key={abc.classification}
                              className="flex items-center gap-2 text-sm hover-scale-sm cursor-default"
                            >
                              <div
                                className="w-3 h-3 rounded-full"
                                style={{
                                  backgroundColor:
                                    ABC_COLORS[
                                      abc.classification as keyof typeof ABC_COLORS
                                    ],
                                }}
                              />
                              <span className="font-semibold">
                                Classe {abc.classification}
                              </span>
                              <span className="text-muted-foreground">
                                • {abc.count} vendedores
                              </span>
                              <span className="ml-auto font-bold">
                                {formatBRL(abc.revenue)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="h-[160px] flex items-center justify-center text-muted-foreground">
                        Sem dados
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Pipeline & Deals */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card
                  className="glass-card animate-slide-up"
                  style={{ animationDelay: '500ms' }}
                >
                  <CardHeader>
                    <CardTitle className="text-section-title flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-linear-to-br from-primary to-primary-glow">
                        <Briefcase className="h-4 w-4 text-primary-foreground" />
                      </div>
                      Saúde do Pipeline
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      <div className="text-center p-3 rounded-xl glass hover-scale-sm">
                        <p className="text-2xl font-black gradient-text">
                          {data?.totalPipelineDeals || 0}
                        </p>
                        <p className="text-xs text-muted-foreground font-medium">Deals</p>
                      </div>
                      <div className="text-center p-3 rounded-xl bg-linear-to-br from-warning/10 to-transparent border border-warning/20 hover-scale-sm">
                        <p className="text-2xl font-black text-warning">
                          {data?.atRiskDeals || 0}
                        </p>
                        <p className="text-xs text-muted-foreground font-medium">
                          Em Risco
                        </p>
                      </div>
                      <div className="text-center p-3 rounded-xl glass hover-scale-sm">
                        <p className="text-2xl font-black">
                          {(data?.avgDaysInPipeline || 0).toFixed(0)}d
                        </p>
                        <p className="text-xs text-muted-foreground font-medium">Média</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      {data?.dealsByStage.map((stage, idx) => (
                        <div
                          key={stage.stage}
                          className="animate-slide-up"
                          style={{ animationDelay: `${550 + idx * 50}ms` }}
                        >
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="font-medium">
                              {STAGE_LABELS[stage.stage] || stage.stage}
                            </span>
                            <span className="text-muted-foreground">
                              {stage.count} •{' '}
                              <span className="font-semibold text-foreground">
                                {formatBRL(stage.value)}
                              </span>
                            </span>
                          </div>
                          <Progress
                            value={
                              stage.count > 0
                                ? (stage.value / (data?.totalPipelineValue || 1)) * 100
                                : 0
                            }
                            className="h-2"
                          />
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card
                  className="glass-card animate-slide-up"
                  style={{ animationDelay: '550ms' }}
                >
                  <CardHeader>
                    <CardTitle className="text-section-title flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-linear-to-br from-chart-2 to-success">
                        <Activity className="h-4 w-4 text-success-foreground" />
                      </div>
                      Deals por Fonte
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {data?.dealsBySource && data.dealsBySource.length > 0 ? (
                      <LazyVisible
                        minHeight={220}
                        fallback={<ChartFallback height={220} />}
                      >
                        <Suspense fallback={<ChartFallback height={220} />}>
                          <SourceBarChart
                            data={data.dealsBySource}
                            formatCurrency={formatBRL}
                          />
                        </Suspense>
                      </LazyVisible>
                    ) : (
                      <div className="h-[220px] flex items-center justify-center text-muted-foreground">
                        Sem dados
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Team Section */}
              <BIGestorTeamSection
                topPerformers={data?.topPerformers || []}
                underperformers={data?.underperformers || []}
                salespeoplePerformance={data?.salespeoplePerformance || []}
                formatCurrency={formatBRL}
              />

              <div className="grid gap-4 md:grid-cols-2 animate-slide-up">
                <ChurnTaskCompletionCard />
                <ChurnOverdueRankingCard />
                <MarkupOverviewCard />
                <CriticalMarkupAlertCard />
              </div>

              <BITopClientsSection className="animate-slide-up" />
              <BISalesInsights className="animate-slide-up" />

              <CriticalMomentsFeed
                onOpenRecording={() => navigate('/conversational-intelligence')}
              />

              {/* Cohort Retention M0-M12 */}
              <LazyVisible minHeight={320} fallback={<ChartFallback height={320} />}>
                <Suspense fallback={<ChartFallback height={320} />}>
                  <CohortRetentionHeatmap />
                </Suspense>
              </LazyVisible>
            </div>
          </div>
        </PageTransition>
      </SkeletonTransition>
    </>
  );
};

export default BIGestor;
