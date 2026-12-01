import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/**
 * Comparacao "Cliente x Setor" com numero medido, nao mock.
 *
 * Antes: `client: 85` fixo com o comentario "Mock client value for now", e um
 * fallback inteiro fabricado (Volume 85 vs 72, Conversao 12.4 vs 10.8,
 * Frequencia 4.2 vs 3.5, Satisfacao 92 vs 88) quando a RPC nao devolvia nada —
 * que era sempre, porque a propria RPC era um stub de constantes. Esse numero
 * ia para a tela e para o dossie PDF do cliente.
 *
 * Agora as duas pontas saem da MESMA funcao
 * (public.get_industry_benchmark_stats, reescrita em 20261201220000):
 *   - lado cliente: chamada com ARRAY[clientId];
 *   - lado setor:   chamada com os clientes do mesmo ramo.
 * Mesma definicao de metrica nas duas pontas, entao a comparacao e valida.
 *
 * Metrica sem dado na janela nao volta da RPC e por isso nao entra na lista: o
 * painel mostra menos linhas em vez de uma linha inventada.
 */

/** Minimo de empresas no ramo para a media setorial dizer algo. */
const MIN_EMPRESAS_SETOR = 3;
/** Janela de apuracao, em dias (a RPC tem o mesmo default). */
const JANELA_DIAS = 180;

export interface ClientVsIndustryRow {
  metric: string;
  client: number;
  sector: number;
  unit: string;
  insight: string;
}

interface BenchmarkRow {
  metric_name: string;
  industry_avg: number | string | null;
  unit: string;
}

function numero(valor: number | string | null): number | null {
  if (valor === null) return null;
  const n = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(n) ? n : null;
}

/** Texto do insight a partir da diferenca real — sem frase decorativa fixa. */
export function montarInsight(metric: string, cliente: number, setor: number): string {
  if (setor === 0) {
    return `Sem base setorial comparavel para ${metric.toLowerCase()} nesta janela.`;
  }
  const diff = ((cliente - setor) / setor) * 100;
  const magnitude = Math.abs(diff).toFixed(1);
  if (Math.abs(diff) < 5)
    return `${metric} em linha com o setor (${magnitude}% de diferenca).`;
  return diff > 0
    ? `${metric} ${magnitude}% acima da media do setor.`
    : `${metric} ${magnitude}% abaixo da media do setor.`;
}

export function combinar(
  doCliente: BenchmarkRow[],
  doSetor: BenchmarkRow[]
): ClientVsIndustryRow[] {
  const setorPorMetrica = new Map(doSetor.map(r => [r.metric_name, r]));

  return doCliente.flatMap(linhaCliente => {
    const linhaSetor = setorPorMetrica.get(linhaCliente.metric_name);
    if (!linhaSetor) return [];

    const cliente = numero(linhaCliente.industry_avg);
    const setor = numero(linhaSetor.industry_avg);
    if (cliente === null || setor === null) return [];

    return [
      {
        metric: linhaCliente.metric_name,
        client: cliente,
        sector: setor,
        unit: linhaCliente.unit,
        insight: montarInsight(linhaCliente.metric_name, cliente, setor),
      },
    ];
  });
}

export const useClientVsIndustry = (clientId?: string, ramoAtividade?: string) => {
  return useQuery({
    queryKey: ['bi-cliente-vs-setor', clientId, ramoAtividade],
    enabled: !!clientId && !!ramoAtividade,
    queryFn: async (): Promise<ClientVsIndustryRow[]> => {
      if (!clientId || !ramoAtividade) return [];

      const { data: doRamo, error: erroRamo } = await supabase
        .from('clients')
        .select('id')
        .ilike('ramo_atividade', ramoAtividade)
        .neq('id', clientId)
        .is('deleted_at', null);
      if (erroRamo) throw erroRamo;

      const idsDoSetor = (doRamo ?? []).map(c => c.id);
      // Media de uma ou duas empresas nao e media de setor: sem base, o painel
      // fica vazio em vez de comparar o cliente com um numero sem significado.
      if (idsDoSetor.length < MIN_EMPRESAS_SETOR) return [];

      const [cliente, setor] = await Promise.all([
        supabase.rpc('get_industry_benchmark_stats', {
          _company_ids: [clientId],
          _days: JANELA_DIAS,
        }),
        supabase.rpc('get_industry_benchmark_stats', {
          _company_ids: idsDoSetor,
          _days: JANELA_DIAS,
        }),
      ]);
      if (cliente.error) throw cliente.error;
      if (setor.error) throw setor.error;

      return combinar(
        (cliente.data ?? []) as BenchmarkRow[],
        (setor.data ?? []) as BenchmarkRow[]
      );
    },
  });
};
