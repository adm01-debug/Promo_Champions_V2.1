/**
 * Leitura do ciclo de vendas a partir do tempo medido por estágio.
 *
 * POR QUE ISSO EXISTE
 *
 * `ClosingTimePage.tsx` trazia dois blocos escritos à mão ao lado do gráfico
 * real:
 *
 *  • "Benchmarks da Indústria" era o array `benchmarks` no código, com
 *    `{ SDR/Lead: 2, Qualificação: 5, Proposta: 7, Negociação: 10 }` dias e um
 *    `status` literal por linha (Negociação sempre em vermelho). Não existe
 *    nenhuma fonte de benchmark de indústria no sistema — e os estágios do
 *    array nem são os que `deal_stage_history` grava.
 *  • "Alerta de Gargalo" afirmava que Negociação "está levando 40% a mais que
 *    a média histórica". O 40% e o nome do estágio eram texto fixo: o alerta
 *    apontava Negociação mesmo quando o gargalo real era outro estágio.
 *
 * Aqui as duas coisas saem do que `useClosingTime` já mede: dias médios por
 * estágio em `deal_stage_history`. O que não dá para medir (benchmark de
 * indústria) deixou de ser afirmado.
 *
 * Módulo puro, para ter teste próprio.
 */

export interface EstagioMedido {
  stage: string;
  avgDays: number;
  deals: number;
}

export interface EstagioComparado extends EstagioMedido {
  /** Quanto o estágio está acima (+) ou abaixo (-) da média do pipeline, em %. */
  desvio: number;
  situacao: 'acima' | 'na_media' | 'abaixo';
}

/** Média simples de dias por estágio; `null` sem estágio medido. */
export function mediaDoPipeline(estagios: EstagioMedido[]): number | null {
  const validos = estagios.filter(e => Number.isFinite(e.avgDays) && e.avgDays > 0);
  if (validos.length === 0) return null;
  const soma = validos.reduce((s, e) => s + e.avgDays, 0);
  return Math.round((soma / validos.length) * 10) / 10;
}

/**
 * Cada estágio comparado com a média do pipeline.
 *
 * O limiar de 15% separa "acima" de "na média": com poucos negócios por
 * estágio, uma diferença de 5% é ruído, e pintar isso de vermelho treina o
 * usuário a ignorar o alerta.
 */
export function comparativoDeEstagios(estagios: EstagioMedido[]): EstagioComparado[] {
  const media = mediaDoPipeline(estagios);
  if (media === null) return [];
  return estagios
    .filter(e => Number.isFinite(e.avgDays) && e.avgDays > 0)
    .map(e => {
      const desvio = Math.round(((e.avgDays - media) / media) * 100);
      return {
        ...e,
        desvio,
        situacao: desvio > 15 ? 'acima' : desvio < -15 ? 'abaixo' : 'na_media',
      };
    });
}

export interface Gargalo {
  stage: string;
  avgDays: number;
  deals: number;
  /** Quanto acima da média do pipeline, em %. */
  acimaDaMedia: number;
}

/**
 * O estágio mais lento, quando está relevantemente acima da média.
 *
 * Devolve `null` quando não há gargalo a apontar: sem dado, com um estágio só
 * (média = ele mesmo), ou quando o mais lento está dentro da faixa de ruído.
 * Nesse caso a tela diz que não há gargalo, em vez de eleger um estágio à
 * força.
 */
export function gargalo(estagios: EstagioMedido[]): Gargalo | null {
  const comparados = comparativoDeEstagios(estagios);
  if (comparados.length < 2) return null;
  const pior = comparados.reduce((a, b) => (b.avgDays > a.avgDays ? b : a));
  if (pior.situacao !== 'acima') return null;
  return {
    stage: pior.stage,
    avgDays: pior.avgDays,
    deals: pior.deals,
    acimaDaMedia: pior.desvio,
  };
}
