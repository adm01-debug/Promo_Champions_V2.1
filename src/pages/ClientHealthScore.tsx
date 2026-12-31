import { useMemo } from 'react';
import { isWonSaleStatus } from '@/constants';
import { Helmet } from 'react-helmet-async';
import { PageTransition, itemVariants } from '@/components/transitions/PageTransition';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  HeartPulse,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Users,
  Ticket,
  RefreshCw,
  Calendar,
} from 'lucide-react';
import { ProductUsageEventsPanel } from '@/components/customer-success/ProductUsageEventsPanel';
import { useAccounts } from '@/hooks/abm/useAccounts';
import { differenceInDays, format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { formatBRL, formatBRLCompact } from '@/lib/money';
// Vocabulário de renovação e de ticket já usado pelo Customer Success 360
// (src/components/customer-success/CS360Tabs.tsx). As abas abaixo leem as mesmas
// tabelas, então reaproveitam os mesmos rótulos em vez de criar um segundo dicionário.
import {
  daysUntil,
  RENEWAL_STATUS_LABEL,
  TICKET_STATUS_LABEL,
} from '@/components/customer-success/cs360Helpers';
import { PageHeader } from '@/components/shared/PageHeader';

interface ClientHealth {
  id: string;
  name: string;
  company: string | null;
  totalValue: number;
  score: number;
  tier: 'healthy' | 'at_risk' | 'critical';
  factors: { label: string; value: number; max: number }[];
}

const tierConfig = {
  healthy: {
    label: 'Saudável',
    color: 'text-status-success',
    bg: 'bg-status-success/10',
    border: 'border-status-success/30',
    icon: CheckCircle,
  },
  at_risk: {
    label: 'Em Risco',
    color: 'text-status-warning',
    bg: 'bg-status-warning/10',
    border: 'border-status-warning/30',
    icon: AlertTriangle,
  },
  critical: {
    label: 'Crítico',
    color: 'text-destructive',
    bg: 'bg-destructive/10',
    border: 'border-destructive/30',
    icon: TrendingDown,
  },
};

const ClientHealthScore = () => {
  const { data: clients, isLoading: clientsLoading } = useQuery({
    queryKey: ['clients-health'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, name, company, total_value, updated_at, created_at');
      if (error) throw error;
      return data || [];
    },
  });

  const { data: sales } = useQuery({
    queryKey: ['sales-health'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select('id, client_name, amount, status, created_at');
      if (error) throw error;
      return data || [];
    },
  });

  const healthData = useMemo((): ClientHealth[] => {
    if (!clients?.length) return [];

    return clients
      .map(client => {
        const clientSales = (sales || []).filter(s => s.client_name === client.name);
        const wonSales = clientSales.filter(s => isWonSaleStatus(s.status));

        // Factor 1: Revenue (0-30)
        const revenue = wonSales.reduce((s, sale) => s + (sale.amount || 0), 0);
        const revScore = Math.min(30, (revenue / 100000) * 30);

        // Factor 2: Recency (0-30)
        const lastActivity =
          clientSales.length > 0
            ? Math.min(
                ...clientSales.map(s =>
                  differenceInDays(new Date(), new Date(s.created_at))
                )
              )
            : 999;
        const recencyScore =
          lastActivity < 7 ? 30 : lastActivity < 30 ? 20 : lastActivity < 90 ? 10 : 0;

        // Factor 3: Frequency (0-20)
        const freqScore = Math.min(20, wonSales.length * 5);

        // Factor 4: Win ratio (0-20)
        const total = clientSales.length;
        const winRatio = total > 0 ? wonSales.length / total : 0;
        const winScore = winRatio * 20;

        const totalScore = Math.round(revScore + recencyScore + freqScore + winScore);
        const tier: ClientHealth['tier'] =
          totalScore >= 60 ? 'healthy' : totalScore >= 30 ? 'at_risk' : 'critical';

        return {
          id: client.id,
          name: client.name,
          company: client.company,
          totalValue: revenue,
          score: totalScore,
          tier,
          factors: [
            { label: 'Receita', value: Math.round(revScore), max: 30 },
            { label: 'Recência', value: Math.round(recencyScore), max: 30 },
            { label: 'Frequência', value: Math.round(freqScore), max: 20 },
            { label: 'Win Rate', value: Math.round(winScore), max: 20 },
          ],
        };
      })
      .sort((a, b) => a.score - b.score);
  }, [clients, sales]);

  const summary = useMemo(() => {
    const healthy = healthData.filter(c => c.tier === 'healthy').length;
    const atRisk = healthData.filter(c => c.tier === 'at_risk').length;
    const critical = healthData.filter(c => c.tier === 'critical').length;
    return { healthy, atRisk, critical, total: healthData.length };
  }, [healthData]);

  return (
    <>
      <Helmet>
        <title>Customer Success 360 | Promo Champions</title>
        <meta
          name="description"
          content="Gestão completa de pós-venda, renovações, tickets e saúde do cliente."
        />
      </Helmet>
      <PageTransition>
        <div className="container max-w-6xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
          <motion.div variants={itemVariants}>
            <PageHeader
              className="sm:flex-wrap"
              title={
                <>
                  <HeartPulse className="h-8 w-8 text-primary" />
                  Customer Success 360
                </>
              }
              titleClassName="flex items-center gap-2"
              subtitle="Visão holística da saúde, renovações e engajamento da base."
              actions={
                <>
                  <Badge
                    variant="outline"
                    className="bg-status-success/5 text-status-success border-status-success/30"
                  >
                    {summary.healthy} Saudáveis
                  </Badge>
                  <Badge
                    variant="outline"
                    className="bg-status-warning/5 text-status-warning border-status-warning/30"
                  >
                    {summary.atRisk} Em Risco
                  </Badge>
                  <Badge
                    variant="outline"
                    className="bg-destructive/5 text-destructive border-destructive/30"
                  >
                    {summary.critical} Críticos
                  </Badge>
                </>
              }
            />
          </motion.div>

          <Tabs defaultValue="health" className="space-y-6">
            <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full md:w-[600px] h-auto p-1 bg-muted/50 rounded-xl">
              <TabsTrigger value="health" className="rounded-lg py-2">
                Health Score
              </TabsTrigger>
              <TabsTrigger value="renewals" className="rounded-lg py-2">
                Renovações
              </TabsTrigger>
              <TabsTrigger value="usage" className="rounded-lg py-2">
                Adoção (Uso)
              </TabsTrigger>
              <TabsTrigger value="support" className="rounded-lg py-2">
                Tickets
              </TabsTrigger>
            </TabsList>

            <TabsContent value="health" className="space-y-4">
              {clientsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 rounded-xl" />
                  ))}
                </div>
              ) : healthData.length === 0 ? (
                <Card className="p-12 text-center glass border-border/40">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-20" />
                  <p className="text-muted-foreground">
                    Nenhum dado de saúde disponível ainda.
                  </p>
                </Card>
              ) : (
                <div className="grid gap-3">
                  {healthData.map(client => {
                    const cfg = tierConfig[client.tier];
                    return (
                      <motion.div key={client.id} variants={itemVariants}>
                        <Card
                          className={cn(
                            'p-4 glass border-border/40 hover:border-primary/20 transition-all group'
                          )}
                        >
                          <div className="flex items-center gap-4">
                            <div
                              className={cn(
                                'relative w-14 h-14 rounded-full flex items-center justify-center shrink-0 shadow-inner',
                                cfg.bg
                              )}
                            >
                              <span
                                className={cn(
                                  'font-display font-bold text-lg',
                                  cfg.color
                                )}
                              >
                                {client.score}
                              </span>
                              <svg
                                className="absolute inset-0 w-full h-full -rotate-90"
                                viewBox="0 0 56 56"
                              >
                                <circle
                                  cx="28"
                                  cy="28"
                                  r="24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3"
                                  className="opacity-10"
                                />
                                <motion.circle
                                  cx="28"
                                  cy="28"
                                  r="24"
                                  fill="none"
                                  stroke="currentColor"
                                  className={cfg.color}
                                  strokeWidth="3"
                                  initial={{ strokeDasharray: '0 150.8' }}
                                  animate={{
                                    strokeDasharray: `${(client.score / 100) * 150.8} 150.8`,
                                  }}
                                  strokeLinecap="round"
                                />
                              </svg>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-bold text-sm truncate">
                                  {client.name}
                                </p>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    'text-[9px] font-bold h-4 px-1.5 uppercase',
                                    cfg.color,
                                    cfg.border
                                  )}
                                >
                                  {cfg.label}
                                </Badge>
                              </div>
                              <div className="flex gap-3 mt-2">
                                {client.factors.map(f => (
                                  <div key={f.label} className="flex-1">
                                    <div className="flex justify-between text-[9px] text-muted-foreground mb-1">
                                      <span>{f.label}</span>
                                      <span className="font-bold">{f.value}</span>
                                    </div>
                                    <div className="h-1 bg-muted rounded-full overflow-hidden">
                                      <div
                                        className={cn(
                                          'h-full rounded-full transition-all',
                                          f.value / f.max >= 0.7
                                            ? 'bg-status-success'
                                            : f.value / f.max >= 0.4
                                              ? 'bg-status-warning'
                                              : 'bg-destructive'
                                        )}
                                        style={{ width: `${(f.value / f.max) * 100}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="font-display font-bold text-sm text-primary">
                                {formatBRLCompact(client.totalValue)}
                              </p>
                              <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">
                                LTV
                              </p>
                            </div>
                          </div>
                        </Card>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="renewals">
              <RenewalView />
            </TabsContent>

            <TabsContent value="usage">
              <UsageAnalyticsView />
            </TabsContent>

            <TabsContent value="support">
              <SupportTicketsView />
            </TabsContent>
          </Tabs>
        </div>
      </PageTransition>
    </>
  );
};

// Lê public.renewals, cadastrada na aba Renovações do Customer Success 360. A
// renewal-automation só lê essa tabela (e muda o status via detect_renewal_risks); a
// customer-success-360 também a consome. Até aqui esta aba lia public.client_renewals, que
// nunca teve escritor nenhum (a RLS dela só tem policy de SELECT), ou seja: estava
// vazia por construção e continuaria vazia para sempre.
function RenewalView() {
  const {
    data: renewals,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['cs-renewals'],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from('renewals')
        .select(
          'id, renewal_date, contract_value, status, auto_renew, notice_period_days, accounts(name)'
        )
        .order('renewal_date', { ascending: true });
      if (queryError) throw queryError;
      return data;
    },
  });

  if (isLoading)
    return (
      <div className="space-y-2">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );

  if (error)
    return (
      <p className="text-center text-sm text-destructive py-12 border-2 border-dashed border-destructive/30 rounded-xl">
        Não foi possível carregar as renovações.
      </p>
    );

  return (
    <div className="grid gap-4">
      {renewals?.length === 0 && (
        <p className="text-center text-muted-foreground py-12 border-2 border-dashed rounded-xl">
          Nenhuma renovação pendente.
        </p>
      )}
      {renewals?.map(ren => {
        const dias = daysUntil(ren.renewal_date);
        return (
          <Card
            key={ren.id}
            className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors border-l-4 border-l-primary"
          >
            <div className="flex items-center gap-4">
              <div className="p-2 bg-primary/10 rounded-lg">
                <RefreshCw className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="font-bold text-sm">
                  {(ren.accounts as { name: string } | null)?.name ?? 'Conta sem nome'}
                </p>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Renova em{' '}
                  {format(parseISO(ren.renewal_date), "dd 'de' MMM, yyyy", {
                    locale: ptBR,
                  })}
                  {dias !== null && (
                    <span className="font-bold">
                      {dias < 0
                        ? `· venceu há ${Math.abs(dias)} d`
                        : `· faltam ${dias} d`}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm font-bold">{formatBRL(ren.contract_value)}</p>
                <Badge
                  variant={
                    ren.status === 'at_risk' ||
                    ren.status === 'churned' ||
                    ren.status === 'lost'
                      ? 'destructive'
                      : ren.status === 'renewed'
                        ? 'outline'
                        : 'secondary'
                  }
                  className="text-[10px] h-4"
                >
                  {RENEWAL_STATUS_LABEL[ren.status] ?? ren.status}
                </Badge>
              </div>
              <div className="w-24 text-right">
                <p className="text-[10px] text-muted-foreground font-bold uppercase leading-tight">
                  {ren.auto_renew ? 'Renovação automática' : 'Renovação manual'}
                </p>
                <p className="text-[10px] text-muted-foreground leading-tight">
                  Aviso prévio {ren.notice_period_days} d
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Uso de produto.
 *
 * POR QUE LÊ EVENTO, E NÃO `product_usage`: esta aba consultava
 * `public.product_usage` (grão client_id + feature_name + usage_count), que
 * NUNCA teve escritor — nem tela, nem hook, nem function, nem trigger; só
 * CREATE TABLE (supabase/schema.sql:3354), FK, índice, RLS e grants. A aba
 * estava permanentemente vazia, e com um agravante: só havia skeleton de
 * carregando, nenhum estado de vazio, então parecia defeito de carregamento.
 *
 * O dado de uso que existe de verdade é `public.product_usage_events` (grão
 * account_id + feature_key), gravado por `trackProductUsage`
 * (src/hooks/customer-success/useProductUsage.ts:110, chamado de
 * src/pages/AccountDetail.tsx:20). Mesmo assunto em duas tabelas com grãos
 * diferentes: construir um segundo pipeline de coleta por cliente para
 * alimentar a tabela legada seria mais caro e deixaria dois números de uso
 * divergentes no sistema. A aba passa a mostrar o dado que existe, com o mesmo
 * painel já usado no CS 360 (CS360Tabs.tsx:326).
 *
 * `product_usage` fica sem leitor nenhum depois desta mudança — a remoção da
 * tabela é DDL e decisão do dono (AGENTS §5.8), então está em "Próximos passos",
 * não nesta PR.
 */
function UsageAnalyticsView() {
  const { data: contas, isLoading, isError, refetch } = useAccounts();

  const nomePorConta = useMemo(
    () => new Map((contas ?? []).map(c => [c.id, c.name] as const)),
    [contas]
  );

  if (isLoading)
    return (
      <div className="space-y-2">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );

  if (isError)
    return (
      <div role="alert" className="text-center py-8 space-y-2">
        <p className="text-sm text-destructive">
          Não foi possível carregar as contas para montar o uso de produto.
        </p>
        <button type="button" className="text-xs underline" onClick={() => refetch()}>
          Tentar novamente
        </button>
      </div>
    );

  return (
    <ProductUsageEventsPanel
      nomeDaConta={id => nomePorConta.get(id) ?? 'Conta sem nome'}
    />
  );
}

// Lê public.support_tickets — a tabela que a helpdesk-sync realmente alimenta
// (supabase/functions/helpdesk-sync/index.ts) e que a customer-success-hub usa no fator
// "Suporte". Antes esta aba lia public.cs_tickets, o par órfão por cliente: mesmo a
// migration de origem (20260513175936) só criou policy de SELECT, e o helpdesk nunca foi
// ligado nela.
function SupportTicketsView() {
  const {
    data: tickets,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['cs-tickets'],
    queryFn: async () => {
      const { data, error: queryError } = await supabase
        .from('support_tickets')
        .select('id, subject, description, status, source, created_at, accounts(name)')
        .order('created_at', { ascending: false });
      if (queryError) throw queryError;
      return data;
    },
  });

  if (isLoading)
    return (
      <div className="space-y-2">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );

  if (error)
    return (
      <p className="text-center text-sm text-destructive py-12 border-2 border-dashed border-destructive/30 rounded-xl">
        Não foi possível carregar os tickets de suporte.
      </p>
    );

  return (
    <div className="grid gap-3">
      {tickets?.length === 0 && (
        <p className="text-center text-muted-foreground py-12 border-2 border-dashed rounded-xl">
          Nenhum ticket de suporte registrado.
        </p>
      )}
      {tickets?.map(t => (
        <Card
          key={t.id}
          className="p-4 hover:bg-muted/20 transition-all border-l-4 border-l-amber-500"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex gap-3">
              <Ticket className="h-5 w-5 text-muted-foreground mt-1" />
              <div>
                <p className="text-xs font-bold text-primary">
                  {(t.accounts as { name: string } | null)?.name ?? 'Conta sem nome'} ·{' '}
                  {t.source}
                </p>
                <h4 className="font-bold text-sm mt-0.5">{t.subject}</h4>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                  {t.description}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge
                className={cn(
                  'text-[10px] uppercase font-black px-2',
                  t.status === 'open' || t.status === 'pending'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                )}
              >
                {TICKET_STATUS_LABEL[t.status] ?? t.status}
              </Badge>
              <span className="text-[10px] text-muted-foreground">
                {t.created_at ? format(parseISO(t.created_at), 'dd/MM HH:mm') : '—'}
              </span>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

export default ClientHealthScore;
