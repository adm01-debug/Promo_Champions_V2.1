import { useQuery } from '@tanstack/react-query';
import { OPEN_SALE_STATUSES } from '@/constants';
import { supabase } from '@/integrations/supabase/client';

export interface NextBestWLDeal {
  saleId: string;
  accountId: string | null;
  clientName: string;
  reason: string;
  suggestedScript: string;
  amount: number | null;
}

export interface SaleRow {
  id: string;
  account_id: string | null;
  client_name: string | null;
  amount: number | null;
  status: string | null;
  category: string | null;
  updated_at: string | null;
  salesperson_id: string | null;
}

/**
 * Status elegiveis para a recomendacao: apenas negocio aberto.
 *
 * Antes o filtro era `.not('status','in','(won,lost)')`, que deixava passar
 * completed, closed e cancelled: o cartao podia mandar o vendedor reabrir
 * venda ja fechada ou cancelada e queimar a recomendacao do dia.
 */
export const STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR: readonly string[] = OPEN_SALE_STATUSES;

/** Monta o cartao a partir da venda escolhida. */
export function montarProximoMelhorNegocio(
  row: SaleRow | null,
  agora: Date
): NextBestWLDeal | null {
  if (!row) return null;

  const days = row.updated_at
    ? Math.round(
        (agora.getTime() - new Date(row.updated_at).getTime()) / (1000 * 60 * 60 * 24)
      )
    : 0;

  return {
    saleId: row.id,
    accountId: row.account_id,
    clientName: row.client_name ?? 'Cliente',
    reason: `Maior ticket parado há ${days} dias (${row.category ?? 'sem categoria'}).`,
    suggestedScript:
      "Reconectar com pergunta de valor: 'Desde nossa última conversa, o que mudou na prioridade desse projeto?' — depois reposicionar próximo passo concreto.",
    amount: row.amount,
  };
}

/**
 * Heuristic: highest-value open deal stagnated > 7d. Deterministic, no edge call.
 */
export function useNextBestWinLossDeal() {
  return useQuery({
    queryKey: ['wl-next-best-deal'],
    queryFn: async (): Promise<NextBestWLDeal | null> => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data, error } = await supabase
        .from('sales')
        .select(
          'id, account_id, client_name, amount, status, category, updated_at, salesperson_id'
        )
        .in('status', [...STATUS_ELEGIVEIS_PARA_PROXIMO_MELHOR])
        .lte('updated_at', sevenDaysAgo.toISOString())
        .order('amount', { ascending: false, nullsFirst: false })
        .limit(1);

      if (error) throw error;
      const row = ((data ?? [])[0] ?? null) as SaleRow | null;
      return montarProximoMelhorNegocio(row, new Date());
    },
    staleTime: 5 * 60_000,
  });
}
