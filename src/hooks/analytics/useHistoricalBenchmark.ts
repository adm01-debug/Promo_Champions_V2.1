import { endOfDay, startOfDay } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type ArgsBenchmark = Database['public']['Functions']['get_historical_benchmark']['Args'];

export interface ComparativoDePeriodo {
  receitaAtual: number;
  receitaAnterior: number;
  negociosAtual: number;
  negociosAnterior: number;
  variacaoReceitaPct: number | null;
  variacaoNegociosPct: number | null;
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

/**
 * Variacao percentual arredondada a duas casas a partir dos numeros exibidos.
 *
 * A RPC devolve `growth = 100` quando o periodo anterior fica em zero, e a
 * tela pintava "+100,0%" em verde mesmo sem base nenhuma. Por isso o calculo
 * sai daqui: `null` significa "sem base de comparacao" e a tela diz isso em
 * vez de inventar crescimento.
 */
function variacaoPct(atual: number, anterior: number): number | null {
  if (anterior === 0) return null;
  return Math.round(((atual - anterior) / anterior) * 10000) / 100;
}

export function interpretarComparativo(bruto: unknown): ComparativoDePeriodo | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const raiz = bruto as Record<string, unknown>;
  const atual = (raiz.current ?? {}) as Record<string, unknown>;
  const anterior = (raiz.previous ?? {}) as Record<string, unknown>;
  const receitaAtual = numero(atual.revenue);
  const receitaAnterior = numero(anterior.revenue);
  const negociosAtual = numero(atual.deals);
  const negociosAnterior = numero(anterior.deals);
  // Sem nada fechado no periodo atual nao ha comparativo a mostrar: devolver
  // null liga o estado vazio do card, que antes era inalcancavel.
  if (negociosAtual === 0 && receitaAtual === 0) return null;
  return {
    receitaAtual,
    receitaAnterior,
    negociosAtual,
    negociosAnterior,
    variacaoReceitaPct: variacaoPct(receitaAtual, receitaAnterior),
    variacaoNegociosPct: variacaoPct(negociosAtual, negociosAnterior),
  };
}

export function useHistoricalBenchmark(
  inicio: Date | undefined,
  fim: Date | undefined,
  salespersonId: string | null = null
) {
  // Mesma normalizacao do resto da tela (`useReportData`): o periodo vai do
  // inicio do primeiro dia ao fim do ultimo, senao o ultimo dia escolhido no
  // calendario ficava fora do comparativo e os totais nao batiam com os KPIs.
  const de = inicio ? startOfDay(inicio).toISOString() : undefined;
  const ate = fim ? endOfDay(fim).toISOString() : undefined;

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
