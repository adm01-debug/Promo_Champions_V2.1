/**
 * Insights de desempenho calculados das vendas, não escritos à mão.
 *
 * POR QUE ISSO EXISTE
 *
 * `AIPerformanceInsights` montava três cartões sob o título "Insights de IA da
 * Elite" com o texto literal:
 *
 *   «O faturamento total de R$ X está 15% acima da projeção.»
 *   «O ciclo médio de fechamento aumentou 12% nos últimos 7 dias.»
 *   «A taxa de conversão de Leads -> MQL subiu para 45%.»
 *
 * Só o `formatBRL(totalRevenue)` da primeira frase vinha do banco. Os 15%, os
 * 12% e os 45% eram constantes no código — e "projeção" e "MQL" não existem em
 * nenhuma tabela. Apresentado como leitura de IA, ao lado do faturamento real.
 *
 * Aqui os três saem das mesmas vendas que a tela já carrega, comparando
 * período com período. Quando falta base para comparar, o insight diz isso em
 * vez de inventar número.
 */

import { isWonSaleStatus, isLostSaleStatus } from '@/constants';

export interface VendaParaInsight {
  status: string;
  valor: number;
  created_at: string;
  /** Data do fechamento/registro da venda. */
  data: string;
}

export interface Insight {
  id: 'faturamento' | 'ciclo' | 'conversao';
  titulo: string;
  texto: string;
  /** 'growth' | 'warning' | 'success' | 'neutral' — só para a cor do cartão. */
  tipo: 'growth' | 'warning' | 'success' | 'neutral';
}

const DIA = 24 * 60 * 60 * 1000;

function dentroDaJanela(iso: string, fim: number, dias: number): boolean {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return false;
  return t <= fim && t > fim - dias * DIA;
}

/** Variação percentual de `atual` sobre `anterior`; `null` sem base. */
export function variacao(atual: number, anterior: number): number | null {
  if (!Number.isFinite(atual) || !Number.isFinite(anterior) || anterior <= 0) return null;
  return Math.round(((atual - anterior) / anterior) * 100);
}

export function formatarVariacao(v: number): string {
  if (v > 0) return `${v}% acima`;
  if (v < 0) return `${Math.abs(v)}% abaixo`;
  return 'no mesmo nível';
}

/** Faturamento ganho na janela atual contra a janela anterior de igual tamanho. */
export function insightDeFaturamento(
  vendas: VendaParaInsight[],
  formatarDinheiro: (v: number) => string,
  agora: number,
  dias = 30
): Insight {
  const ganhas = vendas.filter(v => isWonSaleStatus(v.status));
  const atual = ganhas
    .filter(v => dentroDaJanela(v.data, agora, dias))
    .reduce((s, v) => s + (v.valor || 0), 0);
  const anterior = ganhas
    .filter(v => dentroDaJanela(v.data, agora - dias * DIA, dias))
    .reduce((s, v) => s + (v.valor || 0), 0);

  const v = variacao(atual, anterior);
  if (v === null) {
    return {
      id: 'faturamento',
      titulo: 'Faturamento do período',
      texto:
        atual > 0
          ? `${formatarDinheiro(atual)} ganhos nos últimos ${dias} dias. Sem ${dias} dias anteriores para comparar.`
          : `Nenhuma venda ganha nos últimos ${dias} dias.`,
      tipo: 'neutral',
    };
  }

  return {
    id: 'faturamento',
    titulo: 'Faturamento do período',
    texto: `${formatarDinheiro(atual)} ganhos nos últimos ${dias} dias — ${formatarVariacao(
      v
    )} dos ${dias} anteriores (${formatarDinheiro(anterior)}).`,
    tipo: v >= 0 ? 'growth' : 'warning',
  };
}

/** Dias médios entre criar e fechar, na janela atual contra a anterior. */
export function insightDeCiclo(
  vendas: VendaParaInsight[],
  agora: number,
  dias = 30
): Insight {
  const ciclo = (lista: VendaParaInsight[]) => {
    const dur = lista
      .map(v => (new Date(v.data).getTime() - new Date(v.created_at).getTime()) / DIA)
      .filter(d => Number.isFinite(d) && d >= 0);
    if (dur.length === 0) return null;
    return Math.round((dur.reduce((s, d) => s + d, 0) / dur.length) * 10) / 10;
  };

  const ganhas = vendas.filter(v => isWonSaleStatus(v.status));
  const atual = ciclo(ganhas.filter(v => dentroDaJanela(v.data, agora, dias)));
  const anterior = ciclo(
    ganhas.filter(v => dentroDaJanela(v.data, agora - dias * DIA, dias))
  );

  if (atual === null) {
    return {
      id: 'ciclo',
      titulo: 'Ciclo de fechamento',
      texto: `Nenhuma venda fechada nos últimos ${dias} dias para medir o ciclo.`,
      tipo: 'neutral',
    };
  }

  if (anterior === null) {
    return {
      id: 'ciclo',
      titulo: 'Ciclo de fechamento',
      texto: `${atual} dia(s) em média nos últimos ${dias} dias. Sem período anterior para comparar.`,
      tipo: 'neutral',
    };
  }

  const v = variacao(atual, anterior);
  return {
    id: 'ciclo',
    titulo: 'Ciclo de fechamento',
    texto: `${atual} dia(s) em média, contra ${anterior} no período anterior${
      v === null ? '' : ` (${formatarVariacao(v)})`
    }.`,
    // Ciclo maior é pior: aqui "acima" vira alerta.
    tipo: v !== null && v > 0 ? 'warning' : 'success',
  };
}

/** Ganhas sobre ganhas+perdidas na janela — taxa de conversão medida. */
export function insightDeConversao(
  vendas: VendaParaInsight[],
  agora: number,
  dias = 30
): Insight {
  const naJanela = vendas.filter(v => dentroDaJanela(v.data, agora, dias));
  const ganhas = naJanela.filter(v => isWonSaleStatus(v.status)).length;
  const perdidas = naJanela.filter(v => isLostSaleStatus(v.status)).length;
  const decididas = ganhas + perdidas;

  if (decididas === 0) {
    return {
      id: 'conversao',
      titulo: 'Taxa de conversão',
      texto: `Nenhum negócio decidido (ganho ou perdido) nos últimos ${dias} dias.`,
      tipo: 'neutral',
    };
  }

  const taxa = Math.round((ganhas / decididas) * 100);
  return {
    id: 'conversao',
    titulo: 'Taxa de conversão',
    texto: `${taxa}% dos ${decididas} negócios decididos nos últimos ${dias} dias foram ganhos (${ganhas} ganho(s), ${perdidas} perdido(s)).`,
    tipo: taxa >= 50 ? 'success' : 'warning',
  };
}

export function insightsDeDesempenho(
  vendas: VendaParaInsight[],
  formatarDinheiro: (v: number) => string,
  agora: number,
  dias = 30
): Insight[] {
  return [
    insightDeFaturamento(vendas, formatarDinheiro, agora, dias),
    insightDeCiclo(vendas, agora, dias),
    insightDeConversao(vendas, agora, dias),
  ];
}
