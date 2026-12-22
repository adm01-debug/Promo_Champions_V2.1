import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Taxa de comissao que o banco vai aplicar nesta venda (etapa 042 / A-122).
 *
 * `private.fn_commission_rule_for` resolve vendedor > categoria > faixa de valor
 * > prioridade > global, e `public.fn_commission_rate_for` expoe o resultado.
 * A tela precisa estimar com a MESMA regra que paga: antes ela usava
 * `salespeople.commission_rate`, digitado a mao e com padrao 10, que podia ser o
 * dobro da regra vigente (padrao 5).
 *
 * `null` nao e zero: significa que nenhuma regra ativa casa com a venda, e a
 * etapa 100 decide o que fazer com ela. Quem consome deve tratar esse caso como
 * "sem regra", nunca como taxa zero silenciosa.
 */
export const useCommissionRate = (
  salespersonId?: string | null,
  options?: { category?: string | null; amount?: number | null }
) => {
  const category = options?.category ?? null;
  const amount = options?.amount ?? null;

  return useQuery({
    queryKey: ['commission-rate', salespersonId, category, amount],
    enabled: Boolean(salespersonId),
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('fn_commission_rate_for', {
        p_salesperson_id: salespersonId as string,
        ...(category ? { p_category: category } : {}),
        ...(amount != null ? { p_amount: amount } : {}),
      });
      if (error) throw error;
      return data == null ? null : Number(data);
    },
  });
};

/**
 * Versao em lote, para telas que listam varios vendedores de uma vez.
 * Consumida em `src/hooks/dashboard/useROIDashboard.ts` (ROI por Vendedor).
 * Tela de um vendedor so usa o `useCommissionRate` (singular) acima.
 *
 * O mapa so traz quem TEM regra ativa: `fn_commission_rates_for_salespeople`
 * resolve por LEFT JOIN LATERAL e devolve `percentage` nulo para quem nao casa
 * com nenhuma regra. Ausente no mapa = "sem regra", nunca taxa zero.
 */
export const useCommissionRates = (ids: string[]) => {
  const ordenados = [...ids].sort();
  return useQuery({
    queryKey: ['commission-rates', ordenados],
    enabled: ordenados.length > 0,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('fn_commission_rates_for_salespeople', {
        p_ids: ordenados,
      });
      if (error) throw error;
      const mapa = new Map<string, number>();
      for (const row of (data ?? []) as {
        salesperson_id: string;
        percentage: number | null;
      }[]) {
        // `Number(null)` e 0: vendedor sem regra viraria "comissao 0%" na tela.
        // Fica de fora do mapa para quem consome tratar como "sem regra".
        if (row.percentage == null) continue;
        mapa.set(row.salesperson_id, Number(row.percentage));
      }
      return mapa;
    },
  });
};
