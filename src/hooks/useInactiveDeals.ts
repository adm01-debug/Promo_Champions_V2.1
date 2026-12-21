import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';
import { useCallback, useMemo } from 'react';
import { differenceInDays, parseISO } from 'date-fns';
import {
  CACHE_TIMES,
  LOST_SALE_STATUSES,
  OPEN_SALE_STATUSES_QUERY,
  WON_SALE_STATUSES,
} from '@/constants';

interface InactivityRule {
  stage: string;
  label: string;
  mildDays: number;
  moderateDays: number;
  criticalDays: number;
  enabled: boolean;
}

// Fallback defaults if the table is empty / unreachable.
export const INACTIVITY_RULES: InactivityRule[] = [
  {
    stage: 'lead',
    label: 'Lead',
    mildDays: 2,
    moderateDays: 3,
    criticalDays: 4,
    enabled: true,
  },
  {
    // Estágios de prospecção que existiam na coluna mas não tinham regra:
    // o deal ficava parado sem nunca aparecer na lista de inatividade.
    stage: 'prospecting',
    label: 'Prospecção',
    mildDays: 3,
    moderateDays: 5,
    criticalDays: 7,
    enabled: true,
  },
  {
    stage: 'pending',
    label: 'Pendente',
    mildDays: 3,
    moderateDays: 5,
    criticalDays: 7,
    enabled: true,
  },
  {
    stage: 'qualified',
    label: 'Qualificado',
    mildDays: 3,
    moderateDays: 5,
    criticalDays: 6,
    enabled: true,
  },
  {
    stage: 'proposal',
    label: 'Proposta',
    mildDays: 5,
    moderateDays: 8,
    criticalDays: 10,
    enabled: true,
  },
  {
    stage: 'negotiation',
    label: 'Negociação',
    mildDays: 7,
    moderateDays: 11,
    criticalDays: 14,
    enabled: true,
  },
  {
    stage: 'won',
    label: 'Ganho',
    mildDays: 15,
    moderateDays: 23,
    criticalDays: 30,
    enabled: true,
  },
  {
    stage: 'lost',
    label: 'Perdido',
    mildDays: 30,
    moderateDays: 45,
    criticalDays: 60,
    enabled: true,
  },
];

// Back-compat: some callers still read `.maxDaysInactive` (= mild threshold).
type LegacyInactivityRule = InactivityRule & { maxDaysInactive: number };
const withLegacy = (r: InactivityRule): LegacyInactivityRule => ({
  ...r,
  maxDaysInactive: r.mildDays,
});

interface InactiveDeal {
  id: string;
  clientName: string;
  stage: string;
  daysInactive: number;
  mildDays: number;
  moderateDays: number;
  criticalDays: number;
  severity: 'mild' | 'moderate' | 'critical';
  lastActivityDate: string;
  /** Nome do vendedor responsável (null se o deal não tem vendedor ou o RLS não expõe). */
  salespersonName: string | null;
  /** auth.users.id do vendedor — destino real da notificação; null = não notificável. */
  salespersonUserId: string | null;
}

const useStageInactivityRules = () =>
  useQuery<LegacyInactivityRule[]>({
    queryKey: ['stage-inactivity-rules'],
    staleTime: CACHE_TIMES.STALE_TIME,
    gcTime: CACHE_TIMES.GC_TIME,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stage_inactivity_rules')
        .select('stage, label, mild_days, moderate_days, critical_days, enabled')
        .order('mild_days', { ascending: true });
      if (error) throw error;
      if (!data?.length) return INACTIVITY_RULES.map(withLegacy);
      return data.map(r =>
        withLegacy({
          stage: r.stage,
          label: r.label,
          mildDays: r.mild_days,
          moderateDays: r.moderate_days,
          criticalDays: r.critical_days,
          enabled: r.enabled,
        })
      );
    },
  });

export const useInactiveDeals = () => {
  const { data: rules, isLoading: rulesLoading } = useStageInactivityRules();

  const {
    data: sales,
    isLoading: salesLoading,
    isError: salesError,
    refetch: refetchSales,
  } = useQuery({
    queryKey: ['sales-inactivity'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select(
          'id, client_name, status, updated_at, created_at, salesperson:salespeople!sales_salesperson_id_fkey(name, auth_user_id)'
        )
        // Allowlist no lugar do NOT IN ("closed"): os estágios que têm regra de
        // inatividade (abertos + ganho + perdido). O NOT IN antigo trazia
        // 'archived' e qualquer status novo da coluna sem regra, e não trazia
        // 'prospecting'/'pending' de forma explícita.
        .in('status', [
          ...OPEN_SALE_STATUSES_QUERY,
          ...WON_SALE_STATUSES,
          ...LOST_SALE_STATUSES,
        ])
        .order('updated_at', { ascending: true });
      if (error) throw error;
      return data || [];
    },
    staleTime: CACHE_TIMES.STALE_TIME,
  });

  const {
    data: activities,
    isLoading: activitiesLoading,
    isError: activitiesError,
    refetch: refetchActivities,
  } = useQuery({
    queryKey: ['activities-latest-per-sale'],
    queryFn: async () => {
      // Tabela inteira: 2.229 linhas vivas contra o teto de 1000 do PostgREST
      // — sem paginar, deal com atividade antiga era contado como inativo.
      return fetchAllRows(
        (from, to) =>
          supabase
            .from('activities')
            .select('sale_id, created_at')
            .is('deleted_at', null)
            .order('created_at', { ascending: false })
            .range(from, to),
        { label: 'useInactiveDeals:activities' }
      );
    },
    staleTime: CACHE_TIMES.STALE_TIME,
  });

  const inactiveDeals = useMemo((): InactiveDeal[] => {
    if (!sales) return [];
    const activeRules = (rules ?? INACTIVITY_RULES.map(withLegacy)).filter(
      r => r.enabled
    );
    const ruleByStage = new Map(activeRules.map(r => [r.stage, r]));
    const now = new Date();

    const latestActivity = new Map<string, string>();
    (activities || []).forEach(a => {
      if (a.sale_id && !latestActivity.has(a.sale_id)) {
        latestActivity.set(a.sale_id, a.created_at);
      }
    });

    const results: InactiveDeal[] = [];

    sales.forEach(sale => {
      const rule = ruleByStage.get(sale.status);
      if (!rule) return;

      const lastDate = latestActivity.get(sale.id) || sale.updated_at;
      const daysInactive = differenceInDays(now, parseISO(lastDate));

      if (daysInactive < rule.mildDays) return;

      let severity: InactiveDeal['severity'] = 'mild';
      if (daysInactive >= rule.criticalDays) severity = 'critical';
      else if (daysInactive >= rule.moderateDays) severity = 'moderate';

      results.push({
        id: sale.id,
        clientName: sale.client_name,
        stage: sale.status,
        daysInactive,
        mildDays: rule.mildDays,
        moderateDays: rule.moderateDays,
        criticalDays: rule.criticalDays,
        severity,
        lastActivityDate: lastDate,
        salespersonName: sale.salesperson?.name ?? null,
        salespersonUserId: sale.salesperson?.auth_user_id ?? null,
      });
    });

    return results.sort((a, b) => b.daysInactive - a.daysInactive);
  }, [sales, activities, rules]);

  const summary = useMemo(
    () => ({
      critical: inactiveDeals.filter(d => d.severity === 'critical').length,
      moderate: inactiveDeals.filter(d => d.severity === 'moderate').length,
      mild: inactiveDeals.filter(d => d.severity === 'mild').length,
      total: inactiveDeals.length,
    }),
    [inactiveDeals]
  );

  const refetch = useCallback(() => {
    void refetchSales();
    void refetchActivities();
  }, [refetchSales, refetchActivities]);

  return {
    inactiveDeals,
    summary,
    // Regras têm fallback local; sem vendas/atividades a lista não é confiável.
    isLoading: salesLoading || activitiesLoading || rulesLoading,
    isError: salesError || activitiesError,
    refetch,
  };
};
