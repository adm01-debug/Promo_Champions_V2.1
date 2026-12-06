import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/supabase/fetchAllRows';
import { CACHE_TIMES, OPEN_SALE_STATUSES } from '@/constants';
import { differenceInHours, parseISO } from 'date-fns';

export interface SLAConfig {
  stage: string;
  maxHours: number;
  escalationHours: number;
  label: string;
}

/**
 * Prazo por etapa ABERTA do pipeline, usado SO quando `sla_policies` nao
 * tem nenhuma politica ativa valida (base nova, ou gestor desativou todas).
 *
 * `won` e `lost` sairam daqui: negocio ganho ou perdido nao tem prazo a
 * cumprir, e com eles na tabela o painel marcava venda ja fechada como
 * "SLA estourado" (o numero que o gestor usava para priorizar nao servia
 * para nada).
 */
export const DEFAULT_SLA_CONFIGS: SLAConfig[] = [
  { stage: 'lead', maxHours: 24, escalationHours: 12, label: 'Lead' },
  { stage: 'qualified', maxHours: 48, escalationHours: 24, label: 'Qualificado' },
  { stage: 'proposal', maxHours: 72, escalationHours: 36, label: 'Proposta' },
  { stage: 'negotiation', maxHours: 96, escalationHours: 48, label: 'Negociação' },
];

export interface DealSLAStatus {
  dealId: string;
  clientName: string;
  stage: string;
  hoursInStage: number;
  maxHours: number;
  percentUsed: number;
  status: 'ok' | 'warning' | 'breached';
  daysRemaining: number;
}

/** Linha de `sla_policies` que o painel precisa para calcular o prazo. */
export interface PoliticaDeSla {
  stage: string;
  max_hours: number;
  warning_hours: number;
  is_active: boolean;
  description: string | null;
}

/**
 * Prazos em vigor. A tabela `sla_policies` manda: e o que o gestor edita em
 * SLATrackingPage.tsx (useSLATracking.ts:68 `useUpdateSLAPolicy`). Antes o
 * painel de SLA ignorava a tabela e usava so os prazos escritos no codigo,
 * entao mudar o prazo na tela nao mudava nada no painel.
 *
 * Politica inativa, sem etapa ou com `max_hours` nao positivo fica fora
 * (prazo zero faria o painel marcar 150% de uso em qualquer negocio). Sem
 * nenhuma politica utilizavel, caem os padroes de DEFAULT_SLA_CONFIGS.
 */
export function configsDeSla(politicas: PoliticaDeSla[]): SLAConfig[] {
  const daTabela = politicas
    .filter(p => p.is_active && p.stage)
    .filter(p => Number.isFinite(Number(p.max_hours)) && Number(p.max_hours) > 0)
    .map(p => ({
      stage: p.stage,
      maxHours: Number(p.max_hours),
      escalationHours: Number.isFinite(Number(p.warning_hours))
        ? Number(p.warning_hours)
        : Number(p.max_hours),
      label: p.description || p.stage,
    }));

  return daTabela.length > 0 ? daTabela : DEFAULT_SLA_CONFIGS;
}

export interface VendaParaSla {
  id: string;
  client_name: string;
  status: string;
  updated_at: string;
}

export interface EtapaDoHistorico {
  sale_id: string | null;
  stage: string;
  entered_at: string;
}

/**
 * Status de SLA de cada negocio aberto. Negocio em etapa sem prazo
 * definido (incluindo etapa final) fica fora da lista.
 */
export function statusesDeSla(
  vendas: VendaParaSla[],
  historico: EtapaDoHistorico[],
  agora: Date,
  configs: SLAConfig[] = DEFAULT_SLA_CONFIGS
): DealSLAStatus[] {
  const historyMap = new Map<string, { stage: string; entered_at: string }>();
  historico.forEach(h => {
    if (h.sale_id) {
      historyMap.set(h.sale_id, { stage: h.stage, entered_at: h.entered_at });
    }
  });

  return vendas
    .map(sale => {
      const config = configs.find(c => c.stage === sale.status);
      if (!config) return null;

      const historyEntry = historyMap.get(sale.id);
      const enteredAt = historyEntry
        ? parseISO(historyEntry.entered_at)
        : parseISO(sale.updated_at);

      const hoursInStage = differenceInHours(agora, enteredAt);
      const percentUsed = Math.min((hoursInStage / config.maxHours) * 100, 150);
      const hoursRemaining = config.maxHours - hoursInStage;

      let status: 'ok' | 'warning' | 'breached' = 'ok';
      if (hoursInStage >= config.maxHours) status = 'breached';
      else if (hoursInStage >= config.escalationHours) status = 'warning';

      return {
        dealId: sale.id,
        clientName: sale.client_name,
        stage: sale.status,
        hoursInStage,
        maxHours: config.maxHours,
        percentUsed,
        status,
        daysRemaining: Math.max(0, Math.ceil(hoursRemaining / 24)),
      };
    })
    .filter(Boolean) as DealSLAStatus[];
}

export const useDealSLAs = () => {
  const { data: policies } = useQuery({
    queryKey: ['sla-policies-for-deal-sla'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sla_policies')
        .select('stage, max_hours, warning_hours, is_active, description')
        .eq('is_active', true);
      if (error) throw error;
      return data || [];
    },
    staleTime: CACHE_TIMES.STALE_TIME,
  });

  const { data: stageHistory } = useQuery({
    queryKey: ['deal-stage-history-sla'],
    queryFn: async () => {
      // Etapa aberta de cada deal: 957 linhas em producao (medido 01/12/2026)
      // contra o teto de 1000 do PostgREST — nao trunca hoje, mas cresce com o
      // pipeline e passaria a truncar em silencio.
      return fetchAllRows(
        (from, to) =>
          supabase
            .from('deal_stage_history')
            .select('sale_id, stage, entered_at, exited_at')
            .is('exited_at', null)
            .order('entered_at', { ascending: false })
            .range(from, to),
        { label: 'useDealSLAs:stage-history' }
      );
    },
    staleTime: CACHE_TIMES.STALE_TIME,
  });

  const { data: sales } = useQuery({
    queryKey: ['sales-for-sla'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select('id, client_name, status, updated_at')
        .in('status', [...OPEN_SALE_STATUSES]);
      if (error) throw error;
      return data || [];
    },
    staleTime: CACHE_TIMES.STALE_TIME,
  });

  const configs = useMemo((): SLAConfig[] => configsDeSla(policies ?? []), [policies]);

  const slaStatuses = useMemo(
    (): DealSLAStatus[] =>
      statusesDeSla(sales ?? [], stageHistory ?? [], new Date(), configs),
    [sales, stageHistory, configs]
  );

  const summary = useMemo(() => {
    const breached = slaStatuses.filter(s => s.status === 'breached').length;
    const warning = slaStatuses.filter(s => s.status === 'warning').length;
    const ok = slaStatuses.filter(s => s.status === 'ok').length;
    return { breached, warning, ok, total: slaStatuses.length };
  }, [slaStatuses]);

  return { slaStatuses, summary };
};
