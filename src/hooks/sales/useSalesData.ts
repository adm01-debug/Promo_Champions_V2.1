import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useSystemSoundSettings } from '@/hooks/useSystemSoundSettings';
import { useRetryMutation } from '@/hooks/useRetryMutation';
import { useIndexEntity } from '@/hooks/semantic/useIndexEntity';
import { triggerRaceEvent } from '@/hooks/race/useRaceTrigger';
import { salesService } from '@/services/salesService';
import type { SalesListFilters, SalesPageQuery } from '@/services/salesService';
import { CreateSaleInput } from '@/types/sales';
import type { SemanticEntityType } from '@/components/semantic/semanticSearchHelpers';

const LEAD_STATUSES = new Set(['lead', 'prospecting', 'qualified']);

function saleEntityType(status?: string | null): SemanticEntityType {
  return status && LEAD_STATUSES.has(status) ? 'lead' : 'deal';
}

export const useSalesData = (searchTerm?: string) => {
  return useQuery({
    queryKey: ['sales-list', searchTerm],
    queryFn: () => salesService.getSales(searchTerm),
    staleTime: 30000,
    gcTime: 1000 * 60 * 5,
  });
};

/** Página server-side da lista /vendas (range + count no PostgREST). */
export const useSalesPage = (query: SalesPageQuery) => {
  return useQuery({
    queryKey: ['sales-list', 'page', query],
    queryFn: () => salesService.getSalesPage(query),
    staleTime: 30000,
    gcTime: 1000 * 60 * 5,
    placeholderData: prev => prev,
  });
};

/** Resumo de markup sobre TODAS as linhas do filtro atual (não só a página). */
export const useSalesMarkupSummary = (filters: SalesListFilters) => {
  return useQuery({
    queryKey: ['sales-list', 'markup-summary', filters],
    queryFn: () => salesService.getSalesMarkupSummary(filters),
    staleTime: 30000,
    gcTime: 1000 * 60 * 5,
    placeholderData: prev => prev,
  });
};

/**
 * Liga o disjuntor da cria??o de venda.
 *
 * Por que existe: `useRetryMutation` j? aceita `circuitBreaker`, e
 * `CircuitBreakerDashboard` j? est? montado em `/admin` e em `/configuracoes`,
 * mas nenhum chamador em `src/` passava a configura??o ? o painel s? podia
 * mostrar o estado vazio e `circuit_breaker_events` ficava com 0 linhas
 * (medido em 31/12/2026). Este ? o primeiro chamador.
 *
 * Nasce DESLIGADO (`false`) porque a cria??o de venda ? caminho de dinheiro:
 * ligar muda o comportamento em produ??o e isso ? decis?o do dono. Para ligar,
 * defina `VITE_DISJUNTOR_VENDA=on` (`.env.example`).
 */
export const disjuntorDaVendaLigado = (): boolean =>
  (import.meta.env.VITE_DISJUNTOR_VENDA ?? '').toString().toLowerCase() === 'on';

export const CIRCUITO_CRIACAO_DE_VENDA = 'criacao-de-venda';

export const useCreateSale = () => {
  const queryClient = useQueryClient();
  const { playSoundForCategory } = useSystemSoundSettings();
  const { index } = useIndexEntity();

  return useRetryMutation((input: CreateSaleInput) => salesService.createSale(input), {
    retryConfig: { maxRetries: 3, baseDelay: 1000 },
    circuitBreaker: {
      enabled: disjuntorDaVendaLigado(),
      name: CIRCUITO_CRIACAO_DE_VENDA,
    },
    onSuccess: data => {
      queryClient.invalidateQueries({ queryKey: ['sales-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] });
      toast.success('Venda criada com sucesso!');
      playSoundForCategory('newSale');
      if (data?.id) {
        index(saleEntityType(data.status), data.id);
        triggerRaceEvent(data.id);
      }
    },
    onError: error => {
      if (import.meta.env.DEV) {
        console.error('Error creating sale:', error);
      }
      toast.error('Erro ao criar venda após múltiplas tentativas');
    },
  });
};

/** Exclusão lógica da venda; a restauração passa pela Lixeira do admin. */
export const useDeleteSale = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      salesService.softDeleteSale(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-list'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-kpis'] });
      queryClient.invalidateQueries({ queryKey: ['deleted-records', 'sales'] });
      toast.success('Venda excluída. Admin pode restaurar na Lixeira.');
    },
    onError: (err: Error) => toast.error(`Erro ao excluir venda: ${err.message}`),
  });
};
