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

/** Versao em lote, para telas que listam varios vendedores de uma vez. */
/**
 * SEM CONSUMIDOR em 2026-12-17: variante em lote. Quem a UI usa e o
 * `useCommissionRate` (singular) acima, em `src/pages/VendedorDashboard.tsx:243`.
 * Antes de ligar uma tela nova, confira qual das duas e a certa.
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
        percentage: number;
      }[]) {
        mapa.set(row.salesperson_id, Number(row.percentage));
      }
      return mapa;
    },
  });
};
