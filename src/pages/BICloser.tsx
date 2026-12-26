import { COMISSAO_PADRAO_PCT } from '@/lib/comissao';
import type { ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/contexts/AuthContext';
import { useBIFilters } from '@/hooks/bi/useBIFilters';
import { type BICloserData, useBICloser } from '@/hooks/bi/useBICloser';
import { SkeletonTransition } from '@/components/skeletons/SkeletonTransition';
import { VendedorDashboardLoadingSkeleton } from '@/components/skeletons/PageLoadingSkeleton';
import {
  PageTransition,
  StaggeredContainer,
} from '@/components/transitions/PageTransition';
import {
  BIFilterBar,
  BIMetricCard,
  BIMetricsGrid,
  BIProjectionCard,
  BIComparisonCard,
  BIClientList,
  BIPurchaseHistory,
} from '@/components/bi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  DollarSign,
  Target,
  TrendingUp,
  ShoppingBag,
  Clock,
  Trophy,
  Percent,
  Briefcase,
  CheckCircle,
  XCircle,
  Award,
} from 'lucide-react';
import { BICloserHeader } from '@/components/bi/BICloserHeader';
import { BICloserCharts } from '@/components/bi/BICloserCharts';

import { formatBRL } from '@/lib/money';
const STAGE_LABELS: Record<string, string> = {
  qualified: 'Qualificado',
  proposal: 'Proposta',
  negotiation: 'Negociação',
};
const DADOS_VAZIOS: Partial<BICloserData> = {
  totalRevenue: 0,
  revenueGoal: 0,
  commission: 0,
  commissionRate: 10,
  avgTicket: 0,
  conversionRate: 0,
  currentRank: 999,
  totalClosers: 0,
  wonDeals: 0,
  lostDeals: 0,
  winRate: 0,
  avgDaysToClose: 0,
  completedDeals: 0,
  projectedRevenue: 0,
  daysRemaining: 0,
  dailyRevenueNeeded: 0,
  goalProgress: 0,
  pipelineCount: 0,
  pipelineValue: 0,
  weightedPipeline: 0,
  pipelineByStage: [],
  topClients: [],
  highestTicketClients: [],
  clientPurchaseHistory: [],
  revenueByDay: [],
  dealsByCategory: [],
  revenueByMonth: [],
};

function comPadroes(dados?: Partial<BICloserData>): BICloserData {
  const definidos = Object.fromEntries(
    Object.entries(dados ?? {}).filter(([, valor]) => valor !== undefined)
  );
  return { ...DADOS_VAZIOS, ...definidos } as BICloserData;
}

function subObjetos(dados: BICloserData) {
  return {
    previousPeriod: dados.previousPeriod ?? {},
    sameLastYear: dados.sameLastYear ?? {},
  } as Pick<BICloserData, 'previousPeriod' | 'sameLastYear'>;
}

type VendedorCloser = NonNullable<ReturnType<typeof useAuth>['salesperson']>;
type RetornoFiltros = ReturnType<typeof useBIFilters>;

const BICloser = () => {
  const { salesperson } = useAuth();
  const filters = useBIFilters('this_month');
  const {
    data: dadosCloser,
    isLoading,
    refetch,
  } = useBICloser({ dateRange: filters.dateRange });
  const data = comPadroes(dadosCloser as Partial<BICloserData> | undefined);
  const { previousPeriod, sameLastYear } = subObjetos(data);

  return (
    <ConteudoBICloser
      data={data}
      previousPeriod={previousPeriod}
      sameLastYear={sameLastYear}
      filtros={filters}
      vendedor={salesperson}
      isLoading={isLoading}
      onRefresh={() => refetch()}
    />
  );
};

export default BICloser;

type ComparativosBICloserProps = {
  data: BICloserData;
  previousPeriod: NonNullable<BICloserData['previousPeriod']>;
  sameLastYear: NonNullable<BICloserData['sameLastYear']>;
};

function ComparativosBICloser({
  data,
  previousPeriod,
  sameLastYear,
}: ComparativosBICloserProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <BIComparisonCard
        title="Faturamento"
        currentValue={data?.totalRevenue || 0}
        previousValue={previousPeriod.revenue || 0}
        lastYearValue={sameLastYear.revenue || 0}
        format="currency"
      />
      <BIComparisonCard
        title="Deals Fechados"
        currentValue={data?.completedDeals || 0}
        previousValue={previousPeriod.deals || 0}
        lastYearValue={sameLastYear.deals || 0}
        format="number"
      />
      <BIComparisonCard
        title="Taxa de Conversão"
        currentValue={data?.conversionRate || 0}
        previousValue={previousPeriod.conversionRate || 0}
        lastYearValue={sameLastYear.conversionRate || 0}
        format="percent"
      />
    </div>
  );
}

type MetricasSecundariasBICloserProps = {
  data: BICloserData;
};

function MetricasSecundariasBICloser({ data }: MetricasSecundariasBICloserProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {[
        {
          icon: CheckCircle,
          color: 'success',
          value: data?.wonDeals || 0,
          label: 'Ganhos',
        },
        {
          icon: XCircle,
          color: 'destructive',
          value: data?.lostDeals || 0,
          label: 'Perdidos',
        },
        {
          icon: TrendingUp,
          color: 'primary',
          value: `${(data?.winRate || 0).toFixed(0)}%`,
          label: 'Win Rate',
        },
        {
          icon: Clock,
          color: 'warning',
          value: `${(data?.avgDaysToClose || 0).toFixed(0)}d`,
          label: 'Tempo p/ Fechar',
        },
      ].map(m => (
        <Card key={m.label} className="glass-card">
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`p-3 rounded-xl bg-${m.color}/15`}>
              <m.icon className={`h-5 w-5 text-${m.color}`} />
            </div>
            <div>
              <p className="text-metric">{m.value}</p>
              <p className="text-xs text-muted-foreground">{m.label}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

type ClientesBICloserProps = {
  data: BICloserData;
};

function ClientesBICloser({ data }: ClientesBICloserProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <BIClientList
        title="Top Clientes por Valor"
        clients={
          data?.topClients?.map(c => ({
            name: c.name,
            company: c.company,
            totalValue: c.totalValue,
            dealsCount: c.dealsCount,
            avgTicket: c.avgTicket,
          })) || []
        }
        type="top-value"
        maxItems={10}
      />
      <BIClientList
        title="Maior Ticket Médio"
        clients={
          data?.highestTicketClients?.map(c => ({
            name: c.name,
            totalValue: 0,
            avgTicket: c.avgTicket,
            dealsCount: c.totalPurchases,
          })) || []
        }
        type="top-ticket"
        maxItems={10}
      />
    </div>
  );
}

type MetricasPrincipaisBICloserProps = {
  data: BICloserData;
  previousPeriod: NonNullable<BICloserData['previousPeriod']>;
  sameLastYear: NonNullable<BICloserData['sameLastYear']>;
};

function MetricasPrincipaisBICloser({
  data,
  previousPeriod,
  sameLastYear,
}: MetricasPrincipaisBICloserProps) {
  return (
    <BIMetricsGrid cols={6}>
      <MetricaFaturamentoBICloser
        data={data}
        previousPeriod={previousPeriod}
        sameLastYear={sameLastYear}
      />
      <MetricaMetaBICloser data={data} />
      <MetricaComissaoBICloser data={data} />
      <MetricaTicketBICloser data={data} previousPeriod={previousPeriod} />
      <MetricaConversaoBICloser data={data} previousPeriod={previousPeriod} />
      <MetricaRankingBICloser data={data} />
    </BIMetricsGrid>
  );
}

type ProjecaoPipelineBICloserProps = {
  data: BICloserData;
};

function ProjecaoPipelineBICloser({ data }: ProjecaoPipelineBICloserProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <BIProjectionCard
        title="Projeção de Faturamento"
        currentValue={data?.totalRevenue || 0}
        projectedValue={data?.projectedRevenue || 0}
        goalValue={data?.revenueGoal || 0}
        daysRemaining={data?.daysRemaining || 0}
        dailyRequired={data?.dailyRevenueNeeded || 0}
        format="currency"
      />
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-section-title flex items-center gap-2">
            <div className="p-2 rounded-lg bg-linear-to-br from-primary to-primary-glow">
              <Briefcase className="h-4 w-4 text-primary-foreground" />
            </div>
            Pipeline de Vendas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 rounded-xl glass">
              <p className="text-lg font-bold gradient-text">
                {data?.pipelineCount || 0}
              </p>
              <p className="text-xs text-muted-foreground">Deals</p>
            </div>
            <div className="p-3 rounded-xl glass">
              <p className="text-lg font-bold">{formatBRL(data?.pipelineValue || 0)}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
            <div className="p-3 rounded-xl bg-success/10 border border-success/20">
              <p className="text-lg font-bold text-success">
                {formatBRL(data?.weightedPipeline || 0)}
              </p>
              <p className="text-xs text-muted-foreground">Ponderado</p>
            </div>
          </div>
          <div className="space-y-3">
            {data?.pipelineByStage?.map(stage => (
              <div key={stage.stage}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="font-medium">
                    {STAGE_LABELS[stage.stage] || stage.stage}
                  </span>
                  <span className="text-muted-foreground">
                    {stage.count} • {formatBRL(stage.value)} (
                    {(stage.probability * 100).toFixed(0)}%)
                  </span>
                </div>
                <Progress value={stage.probability * 100} className="h-2" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricaFaturamentoBICloser({
  data,
  previousPeriod,
  sameLastYear,
}: Pick<MetricasPrincipaisBICloserProps, 'data' | 'previousPeriod' | 'sameLastYear'>) {
  return (
    <BIMetricCard
      title="Faturamento"
      value={data?.totalRevenue || 0}
      icon={DollarSign}
      variant="primary"
      format="currency"
      comparison={{
        previousPeriod: {
          value: previousPeriod.revenue || 0,
          label: 'Período Anterior',
        },
        lastYear: {
          value: sameLastYear.revenue || 0,
          label: 'Mesmo Período Ano Anterior',
        },
        goal: { value: data?.revenueGoal || 0, label: 'Meta' },
      }}
      delay={0}
    />
  );
}

function MetricaMetaBICloser({ data }: Pick<MetricasPrincipaisBICloserProps, 'data'>) {
  return (
    <BIMetricCard
      title="Meta"
      value={data?.revenueGoal || 0}
      icon={Target}
      format="currency"
      delay={1}
    />
  );
}

function MetricaComissaoBICloser({
  data,
}: Pick<MetricasPrincipaisBICloserProps, 'data'>) {
  return (
    <BIMetricCard
      title="Comissão"
      value={data?.commission || 0}
      icon={Award}
      variant="success"
      format="currency"
      delay={2}
    />
  );
}

function MetricaTicketBICloser({
  data,
  previousPeriod,
}: Pick<MetricasPrincipaisBICloserProps, 'data' | 'previousPeriod'>) {
  return (
    <BIMetricCard
      title="Ticket Médio"
      value={data?.avgTicket || 0}
      icon={ShoppingBag}
      format="currency"
      comparison={{
        previousPeriod: {
          value: previousPeriod.avgTicket || 0,
          label: 'Período Anterior',
        },
      }}
      delay={3}
    />
  );
}

function MetricaConversaoBICloser({
  data,
  previousPeriod,
}: Pick<MetricasPrincipaisBICloserProps, 'data' | 'previousPeriod'>) {
  return (
    <BIMetricCard
      title="Conversão"
      value={data?.conversionRate || 0}
      icon={Percent}
      format="percent"
      comparison={{
        previousPeriod: {
          value: previousPeriod.conversionRate || 0,
          label: 'Período Anterior',
        },
      }}
      delay={4}
    />
  );
}

function MetricaRankingBICloser({ data }: Pick<MetricasPrincipaisBICloserProps, 'data'>) {
  return (
    <BIMetricCard
      title="Ranking"
      value={`#${data?.currentRank || '-'}`}
      icon={Trophy}
      variant={data && (data.currentRank ?? 999) <= 3 ? 'success' : 'default'}
      subtitle={`de ${data?.totalClosers || 0} Closers`}
      delay={5}
    />
  );
}
type SkeletonBIProps = {
  isLoading: boolean;
  children: ReactNode;
};

function SkeletonBI({ isLoading, children }: SkeletonBIProps) {
  return (
    <SkeletonTransition
      isLoading={isLoading}
      skeleton={<VendedorDashboardLoadingSkeleton />}
      duration={400}
    >
      {children}
    </SkeletonTransition>
  );
}

type ConteudoBICloserProps = {
  data: BICloserData;
  previousPeriod: NonNullable<BICloserData['previousPeriod']>;
  sameLastYear: NonNullable<BICloserData['sameLastYear']>;
  isLoading: boolean;
  onRefresh: () => void;
  filtros: RetornoFiltros;
  vendedor: VendedorCloser | null;
};

function ConteudoBICloser({
  data,
  previousPeriod,
  sameLastYear,
  isLoading,
  onRefresh,
  filtros,
  vendedor,
}: ConteudoBICloserProps) {
  const filters = filtros;
  const salesperson = vendedor;
  return (
    <>
      <Helmet>
        <title>BI Closer | Promo Champions</title>
        <meta name="description" content="Business Intelligence para Closers" />
      </Helmet>
      <SkeletonBI isLoading={isLoading}>
        <PageTransition>
          <div className="min-h-screen bg-background">
            <div className="max-w-[1600px] mx-auto p-6 lg:p-8 space-y-6">
              <BICloserHeader
                salesperson={salesperson}
                periodLabel={filters.periodLabel}
                goalProgress={data?.goalProgress || 0}
                commissionRate={data?.commissionRate ?? COMISSAO_PADRAO_PCT}
                currentRank={data?.currentRank || 999}
              />

              <BIFilterBar
                period={filters.period}
                onPeriodChange={filters.setPeriod}
                customRange={filters.customRange}
                onCustomRangeChange={filters.setCustomRange}
                onReset={filters.resetFilters}
                hasActiveFilters={filters.hasActiveFilters}
                isLoading={isLoading}
                onRefresh={onRefresh}
              />

              <StaggeredContainer delay={0.1}>
                <MetricasPrincipaisBICloser
                  data={data}
                  previousPeriod={previousPeriod}
                  sameLastYear={sameLastYear}
                />
              </StaggeredContainer>

              <MetricasSecundariasBICloser data={data} />

              <ProjecaoPipelineBICloser data={data} />

              <ComparativosBICloser
                data={data}
                previousPeriod={previousPeriod}
                sameLastYear={sameLastYear}
              />

              <BICloserCharts
                revenueByDay={data?.revenueByDay || []}
                dealsByCategory={data?.dealsByCategory || []}
                revenueByMonth={data?.revenueByMonth || []}
              />

              <ClientesBICloser data={data} />

              {data?.clientPurchaseHistory && data.clientPurchaseHistory.length > 0 && (
                <BIPurchaseHistory data={data.clientPurchaseHistory} />
              )}
            </div>
          </div>
        </PageTransition>
      </SkeletonBI>
    </>
  );
}
