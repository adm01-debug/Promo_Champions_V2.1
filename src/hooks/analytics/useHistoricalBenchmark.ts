import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type ArgsBenchmark = Database['public']['Functions']['get_historical_benchmark']['Args'];

export interface ComparativoDePeriodo {
  receitaAtual: number;
  receitaAnterior: number;
  negociosAtual: number;
  negociosAnterior: number;
  variacaoReceitaPct: number;
  variacaoNegociosPct: number;
}

export function mensagemDeErro(error: unknown): string {
  const bruto = (error as { message?: unknown })?.message;
  const texto = typeof bruto === 'string' ? bruto : '';
  if (/permission denied|row-level security/i.test(texto)) {
    return 'Você não tem permissão para ver o comparativo deste período.';
  }
  return 'Não foi possível carregar o comparativo com o período anterior.';
}

function numero(valor: unknown): number {
  const n = typeof valor === 'string' ? Number(valor) : valor;
  return typeof n === 'number' && Number.isFinite(n) ? n : 0;
}

export function interpretarComparativo(bruto: unknown): ComparativoDePeriodo | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const raiz = bruto as Record<string, unknown>;
  const atual = (raiz.current ?? {}) as Record<string, unknown>;
  const anterior = (raiz.previous ?? {}) as Record<string, unknown>;
  const crescimento = (raiz.growth ?? {}) as Record<string, unknown>;
  return {
    receitaAtual: numero(atual.revenue),
    receitaAnterior: numero(anterior.revenue),
    negociosAtual: numero(atual.deals),
    negociosAnterior: numero(anterior.deals),
    variacaoReceitaPct: numero(crescimento.revenue_pct),
    variacaoNegociosPct: numero(crescimento.deals_pct),
  };
}

export function useHistoricalBenchmark(
  inicio: Date | undefined,
  fim: Date | undefined,
  salespersonId: string | null = null
) {
  const de = inicio?.toISOString();
  const ate = fim?.toISOString();

  return useQuery({
    queryKey: ['historical-benchmark', de, ate, salespersonId],
    enabled: !!de && !!ate,
    staleTime: 60_000,
    queryFn: async (): Promise<ComparativoDePeriodo | null> => {
      // p_salesperson_id aceita NULL no SQL (toda a empresa), mas os tipos
      // gerados o declaram obrigatório; a asserção cobre só esse buraco.
      const args: ArgsBenchmark = {
        p_salesperson_id: salespersonId as string,
        p_start_date: de!,
        p_end_date: ate!,
      };

      const { data, error } = await supabase.rpc('get_historical_benchmark', args);
      if (error) throw error;
      return interpretarComparativo(data);
    },
  });
}
