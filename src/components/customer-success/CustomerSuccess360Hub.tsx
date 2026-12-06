import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { Tabs } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { useCustomerSuccess360 } from '@/hooks/customer-success/useCustomerSuccess360';
import { useFilteredCS360Data } from '@/hooks/customer-success/useFilteredCS360Data';

import { CS360Summary } from './CS360Summary';
import { CS360FiltersBar } from './CS360FiltersBar';
import { CS360Tabs } from './CS360Tabs';
import { useFiltroPeriodoCs360 } from '@/hooks/customer-success/useFiltroPeriodoCs360';
import { useOrdenacaoPorPedido } from '@/hooks/customer-success/useOrdenacaoPorPedido';
import {
  contarPedidosPorStatus,
  montarCoortesDeRetencao,
  ordenarSerieMensal,
  usePersistirEstadoCs360,
} from './cs360HubUtils';
import { CS360OrdersPanel } from './CS360OrdersPanel';
import { useEstadoPedidosCs360 } from '@/hooks/customer-success/useEstadoPedidosCs360';
import { CS360OrdersDialog } from './CS360OrdersDialog';
import type { WhitespaceAnalysis } from '@/hooks/customer-success/useFilteredCS360Data';

const EMPTY_WHITESPACE: WhitespaceAnalysis = {
  categories: [],
  matrix: [],
  rows: [],
  purchasedOrderCount: 0,
  totalAccounts: 0,
};

const fadeIn = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

export function CustomerSuccess360Hub() {
  const { data, isLoading, isError, error } = useCustomerSuccess360();

  const STORAGE_KEY = 'cs360_state';

  const { period, setPeriod, startDate, endDate, handleDateChange, handleResetFiltros } =
    useFiltroPeriodoCs360(STORAGE_KEY);
  const {
    orderModalStatus,
    setOrderModalStatus,
    orderSearch,
    setOrderSearch,
    orderPage,
    setOrderPage,
  } = useEstadoPedidosCs360(STORAGE_KEY);
  const { orderSortField, orderSortOrder, toggleSort } =
    useOrdenacaoPorPedido(STORAGE_KEY);
  const orderItemsPerPage = 10;

  usePersistirEstadoCs360(STORAGE_KEY, {
    period,
    startDate,
    endDate,
    orderModalStatus,
    orderSearch,
    orderPage,
    orderSortField,
    orderSortOrder,
  });

  const s = data?.summary;
  const accounts = useMemo(() => data?.accounts ?? [], [data]);
  const tickets = data?.tickets ?? [];
  const renewals = useMemo(() => data?.renewals ?? [], [data]);
  const usage = data?.usage ?? [];
  const onboarding = data?.onboarding ?? [];
  const expansion = data?.expansion ?? [];
  const surveys = data?.surveys ?? [];
  const qbrs = data?.qbrs ?? [];
  const orders = useMemo(() => data?.orders ?? [], [data]);

  const accountById = useMemo(() => {
    const map = new Map<string, (typeof accounts)[0]>();
    accounts.forEach(a => map.set(a.id, a));
    return map;
  }, [accounts]);

  const filteredData = useFilteredCS360Data(data, period, startDate, endDate);

  const evolutionData = useMemo(() => {
    const months: Record<string, { ltv: number; count: number }> = {};
    renewals.forEach(r => {
      const month = format(parseISO(r.renewal_date), 'MMM yy', { locale: ptBR });
      if (!months[month]) months[month] = { ltv: 0, count: 0 };
      months[month].ltv += Number(r.contract_value);
      months[month].count += 1;
    });

    return ordenarSerieMensal(
      Object.entries(months).map(([name, val]) => ({
        name,
        ltv: val.ltv,
        ticket: val.ltv / (val.count || 1),
      }))
    );
  }, [renewals]);

  const cohortData = useMemo(
    () => montarCoortesDeRetencao(accounts, orders),
    [accounts, orders]
  );

  const ordersByStatus = useMemo(
    () => contarPedidosPorStatus(filteredData?.orders || []),
    [filteredData?.orders]
  );

  if (isError)
    return (
      <div className="p-8 text-center text-destructive">
        Erro ao carregar dados: {(error as Error).message}
      </div>
    );

  return (
    <motion.div {...fadeIn} className="space-y-6 container mx-auto p-4 md:p-6 lg:p-8">
      <Helmet>
        <title>CS 360 Hub | Promo Champions</title>
      </Helmet>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-page-title uppercase italic">Customer Success 360</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Health, retenção, expansão e adoção em uma visão consolidada
          </p>
        </div>

        <CS360FiltersBar
          accounts={accounts}
          period={period}
          setPeriod={setPeriod}
          startDate={startDate}
          endDate={endDate}
          handleDateChange={handleDateChange}
          resetFilters={handleResetFiltros}
        />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        s && <CS360Summary s={s} />
      )}

      <Tabs defaultValue="overview" className="w-full">
        <CS360Tabs
          accounts={accounts}
          renewals={renewals}
          tickets={tickets}
          usage={usage}
          onboarding={onboarding}
          expansion={expansion}
          surveys={surveys}
          qbrs={qbrs}
          accountById={accountById}
          evolutionData={evolutionData}
          cohortData={cohortData}
          ordersByStatus={ordersByStatus}
          onStatusClick={setOrderModalStatus}
          whitespace={filteredData?.whitespace ?? EMPTY_WHITESPACE}
        />
      </Tabs>

      <CS360OrdersPanel
        orders={filteredData?.orders || []}
        ordersByStatus={ordersByStatus}
        orderModalStatus={orderModalStatus}
        setOrderModalStatus={setOrderModalStatus}
        orderSearch={orderSearch}
        setOrderSearch={setOrderSearch}
        orderPage={orderPage}
        setOrderPage={setOrderPage}
        orderSortField={orderSortField}
        orderSortOrder={orderSortOrder}
        toggleSort={toggleSort}
        accountById={accountById}
        itensPorPagina={orderItemsPerPage}
      />
    </motion.div>
  );
}
