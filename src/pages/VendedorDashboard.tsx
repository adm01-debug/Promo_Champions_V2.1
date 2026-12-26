import { COMISSAO_PADRAO_PCT } from '@/lib/comissao';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  DollarSign,
  Target,
  TrendingUp,
  ShoppingBag,
  AlertCircle,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VendedorDashboardLoadingSkeleton } from '@/components/skeletons/PageLoadingSkeleton';
import { SkeletonTransition } from '@/components/skeletons/SkeletonTransition';
import { startOfMonth, endOfMonth, format, subMonths } from 'date-fns';
import { NextBestActionCard } from '@/components/ai/NextBestActionCard';
import { VendedorHeader } from '@/components/vendedor/VendedorHeader';
import { VendedorCharts } from '@/components/vendedor/VendedorCharts';
import { VendedorBottomRow } from '@/components/vendedor/VendedorBottomRow';
import { PageTransition } from '@/components/transitions/PageTransition';
import { useCountUp } from '@/hooks/useCountUp';
import { useCommissionRate } from '@/hooks/sales/useCommissionRate';
import { RunRateProjectionCard } from '@/components/vendedor/RunRateProjectionCard';
import { EligibleBonusesCard } from '@/components/vendedor/EligibleBonusesCard';
import { CoachingProgressCard } from '@/components/conversational/CoachingProgressCard';
import { TelemetriaDoVendedorCard } from '@/components/vendedor/TelemetriaDoVendedorCard';
import { PersonalAssistantSummaryCard } from '@/components/dashboard/PersonalAssistantSummaryCard';
import { MyAssignedTasks } from '@/components/dashboard/MyAssignedTasks';
import { ClientContactAlertsWidget } from '@/components/vendedor/ClientContactAlertsWidget';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useUserRoles } from '@/hooks/useUserRoles';
import { decidirAcessoPainelVendedor } from '@/lib/vendedorAcesso';
import { AcessoPainelVendedor } from '@/components/vendedor/AcessoPainelVendedor';
import {
  StatCardsDoVendedor,
  type StatDoVendedor,
} from '@/components/vendedor/StatCardsDoVendedor';
import { calcularMetricasPainelVendedor } from '@/lib/vendedorMetricas';

import { formatBRL } from '@/lib/money';
interface Sale {
  id: string;
  client_name: string;
  product_name: string;
  amount: number;
  status: string;
  category: string;
  created_at: string;
}

const useVendedorData = (id: string, enabled = true) => {
  return useQuery({
    queryKey: ['vendedor-dashboard', id],
    queryFn: async () => {
      const { data: salesperson, error: spError } = await supabase
        .from('salespeople')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (spError) throw spError;
      if (!salesperson) throw new Error('Vendedor não encontrado');

      const currentMonth = format(new Date(), 'yyyy-MM') + '-01';
      const { data: goal } = await supabase
        .from('sales_goals')
        .select('*')
        .eq('salesperson_id', id)
        .eq('month', currentMonth)
        .maybeSingle();

      const monthStart = startOfMonth(new Date());
      const monthEnd = endOfMonth(new Date());
      const { data: currentSales } = await supabase
        .from('sales')
        .select('*')
        .or(`salesperson_id.eq.${id},sdr_id.eq.${id},closer_id.eq.${id}`)
        .gte('created_at', monthStart.toISOString())
        .lte('created_at', monthEnd.toISOString());

      const prevMonthStart = startOfMonth(subMonths(new Date(), 1));
      const prevMonthEnd = endOfMonth(subMonths(new Date(), 1));
      const { data: previousSales } = await supabase
        .from('sales')
        .select('*')
        .or(`salesperson_id.eq.${id},sdr_id.eq.${id},closer_id.eq.${id}`)
        .gte('created_at', prevMonthStart.toISOString())
        .lte('created_at', prevMonthEnd.toISOString());

      const { data: allSales } = await supabase
        .from('sales')
        .select('*')
        .or(`salesperson_id.eq.${id},sdr_id.eq.${id},closer_id.eq.${id}`)
        .order('created_at', { ascending: false });

      return {
        salesperson: salesperson as {
          id: string;
          name: string;
          email: string | null;
          avatar_url: string | null;
          commission_rate: number;
        },
        goal: goal?.goal_amount || 0,
        currentSales: (currentSales || []) as Sale[],
        previousSales: (previousSales || []) as Sale[],
        allSales: (allSales || []) as Sale[],
      };
    },
    enabled: enabled && !!id,
  });
};

const VendedorDashboard = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { salesperson: meuCadastro, isLoading: authLoading } = useAuth();
  const { isAdminOrManager, isLoadingCurrentRole } = useUserRoles();

  // Etapa 115 (A-82): a rota era só "autenticada" e abria o painel financeiro
  // de qualquer vendedor. Admin/gestor veem todos; os demais, só o próprio.
  const acesso = decidirAcessoPainelVendedor({
    id,
    meuSalespersonId: meuCadastro?.id,
    isAdminOrManager,
  });
  const aguardandoPapel = authLoading || isLoadingCurrentRole;
  const podeCarregar = acesso === 'ok';

  const { data, isLoading, error } = useVendedorData(id || '', podeCarregar);

  // Etapa 042 (A-122): a taxa que a tela estima tem de ser a mesma que o banco
  // paga. `commission_rate` digitado a mao podia ser o dobro da regra vigente.
  const { data: bankCommissionRate } = useCommissionRate(podeCarregar ? id : null);

  const { salesperson, goal, currentSales, previousSales, allSales } = data || {
    salesperson: null as never,
    goal: 0,
    currentSales: [] as Sale[],
    previousSales: [] as Sale[],
    allSales: [] as Sale[],
  };

  const effectiveCommissionRate = bankCommissionRate ?? COMISSAO_PADRAO_PCT;

  const {
    totalRevenue,
    revenueChange,
    goalProgress,
    commission,
    pipelineValue,
    chartData,
    categoryData,
    recentDeals,
    staleTasks,
    daysRemaining,
    dailyRequired,
  } = calcularMetricasPainelVendedor({
    goal,
    commissionRate: effectiveCommissionRate,
    currentSales,
    previousSales,
    allSales,
  });

  const animatedRevenue = useCountUp(totalRevenue, { duration: 1400 });
  const animatedCommission = useCountUp(commission, { duration: 1400 });
  const animatedPipeline = useCountUp(pipelineValue, { duration: 1400 });
  const animatedGoal = useCountUp(goal, { duration: 1400 });

  const stats: StatDoVendedor[] = [
    {
      title: 'Faturamento Mensal',
      value: animatedRevenue.toLocaleString('pt-BR'),
      numericValue: totalRevenue,
      change: Number(revenueChange.toFixed(1)),
      icon: DollarSign,
      variant: 'primary',
      delay: '100ms',
      isHero: true,
    },
    {
      title: 'Comissão Estimada',
      value: `${formatBRL(animatedCommission)}`,
      icon: TrendingUp,
      variant: 'success',
      delay: '200ms',
    },
    {
      title: 'Meta Individual',
      value: `${formatBRL(animatedGoal)}`,
      icon: Target,
      variant: 'default',
      delay: '150ms',
    },
    {
      title: 'Pipeline Ativo',
      value: `${formatBRL(animatedPipeline)}`,
      icon: ShoppingBag,
      variant: 'default',
      delay: '250ms',
    },
  ];

  if (!aguardandoPapel && !isLoading && podeCarregar && (error || !data)) {
    return (
      <div className="min-h-screen bg-background p-6 lg:p-8 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-section-title mb-2">Vendedor não encontrado</h2>
          <Link to="/vendedores">
            <Button variant="outline">Voltar para Vendedores</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AcessoPainelVendedor
      acesso={acesso}
      aguardandoPapel={aguardandoPapel}
      onVoltar={() => navigate(-1)}
    >
      <PageTransition>
        <Helmet>
          <title>Dashboard Vendedor | Promo Champions</title>
          <meta name="description" content="Painel de performance do vendedor" />
        </Helmet>
        <SkeletonTransition
          isLoading={isLoading}
          skeleton={<VendedorDashboardLoadingSkeleton />}
          duration={400}
        >
          <div className="min-h-screen bg-background p-6 lg:p-8">
            <div className="max-w-[1400px] mx-auto space-y-6">
              <VendedorHeader
                salesperson={{ ...salesperson, commission_rate: effectiveCommissionRate }}
                goalProgress={goalProgress}
                salespersonId={id}
              />

              <PersonalAssistantSummaryCard
                onOpenHub={() => navigate('/meu-assistente')}
              />

              {/* Tarefas que o gestor atribuiu a este vendedor. O componente se
                esconde sozinho quando nao ha atribuicao ativa. Fecha o fluxo do
                console de tarefas: antes o gestor atribuia e o vendedor nao
                tinha onde ver nem submeter, e por isso a fila de aprovacao
                (PendingApprovalsCard) nunca recebia nada. */}
              <MyAssignedTasks />

              <RunRateProjectionCard
                salespersonId={id}
                commissionRate={effectiveCommissionRate}
              />

              <EligibleBonusesCard salespersonId={id} />

              {id && <CoachingProgressCard salespersonId={id} />}

              <StatCardsDoVendedor stats={stats} />

              {dailyRequired > 0 && goalProgress < 100 && (
                <div
                  className="opacity-0 animate-fade-in-up glass rounded-xl p-4 border border-warning/30 bg-warning/5"
                  style={{ animationDelay: '300ms' }}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-warning/20">
                      <Calendar className="h-5 w-5 text-warning" />
                    </div>
                    <div>
                      <p className="font-medium">Para bater a meta</p>
                      <p className="text-sm text-muted-foreground">
                        Faltam{' '}
                        <span className="font-bold text-warning">
                          {daysRemaining} dias
                        </span>{' '}
                        • Você precisa vender{' '}
                        <span className="font-bold text-warning">
                          R${' '}
                          {dailyRequired.toLocaleString('pt-BR', {
                            maximumFractionDigits: 0,
                          })}
                          /dia
                        </span>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              <VendedorCharts chartData={chartData} categoryData={categoryData} />

              <div
                className="opacity-0 animate-fade-in-up"
                style={{ animationDelay: '430ms' }}
              >
                <NextBestActionCard salespersonId={id} />
              </div>

              <ClientContactAlertsWidget salespersonId={id} />

              {id && <TelemetriaDoVendedorCard salespersonId={id} />}

              <VendedorBottomRow recentDeals={recentDeals} staleTasks={staleTasks} />
            </div>
          </div>
        </SkeletonTransition>
      </PageTransition>
    </AcessoPainelVendedor>
  );
};

export default VendedorDashboard;
