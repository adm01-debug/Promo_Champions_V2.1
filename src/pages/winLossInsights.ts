/**
 * Insights da lateral de /win-loss-analysis, calculados do dado medido.
 *
 * POR QUE ISSO EXISTE
 *
 * Os três cartões da lateral traziam texto literal, escrito à mão:
 *
 *   «A "Rapidez na Resposta" foi citada em 70% das vitórias deste mês.»
 *   «"Falta de Integração" é a principal razão de perda contra o Player Y
 *    (30% dos casos).»
 *   «Se reduzirmos as perdas por "Preço" em 10% ... o Win Rate geral subirá
 *    para 68%.»
 *
 * Nenhum dos números vinha do banco. "Player Y" não existe em tabela nenhuma.
 * Em produção isso aparecia como leitura do próprio negócio, ao lado de
 * gráficos de verdade — o que é pior que não mostrar nada, porque o vendedor
 * não tem como saber qual dos dois é real.
 *
 * Agora os três saem de `useWinLossAnalysis`, que já contava os motivos. Quando
 * não há dado, cada cartão diz que não há — nunca um número de enfeite.
 *
 * Módulo separado da página para o cálculo ter teste próprio.
 */

export interface MotivoContado {
  reason: string;
  count: number;
}

export interface EntradaDeInsights {
  totalWins: number;
  totalLosses: number;
  winRate: number;
  topWinReasons: MotivoContado[];
  topLossReasons: MotivoContado[];
}

export interface Insight {
  /** `null` = não há dado suficiente; a tela mostra o motivo, não um número. */
  motivo: string | null;
  /** Porcentagem do grupo (vitórias ou perdas) que cita o motivo. */
  percentual: number;
  /** Quantas ocorrências sustentam a porcentagem. */
  ocorrencias: number;
}

/** Arredonda para inteiro; 0 quando o total é 0 (sem divisão por zero). */
export function percentual(parte: number, total: number): number {
  if (!Number.isFinite(parte) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.round((parte / total) * 100);
}

/** Motivo mais citado nas vitórias e o quanto ele pesa. */
export function destaqueDeGanho(d: EntradaDeInsights): Insight {
  const top = d.topWinReasons[0];
  if (!top || d.totalWins <= 0) return { motivo: null, percentual: 0, ocorrencias: 0 };
  return {
    motivo: top.reason,
    percentual: percentual(top.count, d.totalWins),
    ocorrencias: top.count,
  };
}

/** Motivo mais citado nas perdas e o quanto ele pesa. */
export function vulnerabilidade(d: EntradaDeInsights): Insight {
  const top = d.topLossReasons[0];
  if (!top || d.totalLosses <= 0) return { motivo: null, percentual: 0, ocorrencias: 0 };
  return {
    motivo: top.reason,
    percentual: percentual(top.count, d.totalLosses),
    ocorrencias: top.count,
  };
}

export interface Projecao {
  motivo: string | null;
  /** Fração das perdas daquele motivo que a simulação assume recuperada. */
  reducao: number;
  /** Win rate de hoje, medido. */
  winRateAtual: number;
  /** Win rate se a redução acontecesse. `null` sem dado para simular. */
  winRateProjetado: number | null;
  /** Negócios que a redução recuperaria (arredondado para baixo). */
  negociosRecuperados: number;
}

/**
 * Simulação aritmética, não previsão: assume que `reducao` das perdas pelo
 * motivo mais citado teria virado ganho, e recalcula o win rate. O total de
 * negócios não muda — perda recuperada vira ganho.
 *
 * `Math.floor` nos negócios recuperados: meio negócio não existe, e arredondar
 * para cima inflaria a projeção.
 */
export function projecaoDeMelhoria(d: EntradaDeInsights, reducao = 0.1): Projecao {
  const top = d.topLossReasons[0];
  const total = d.totalWins + d.totalLosses;
  if (!top || total <= 0 || reducao <= 0) {
    return {
      motivo: top?.reason ?? null,
      reducao,
      winRateAtual: d.winRate,
      winRateProjetado: null,
      negociosRecuperados: 0,
    };
  }

  const recuperados = Math.floor(top.count * reducao);
  if (recuperados <= 0) {
    return {
      motivo: top.reason,
      reducao,
      winRateAtual: d.winRate,
      winRateProjetado: null,
      negociosRecuperados: 0,
    };
  }

  return {
    motivo: top.reason,
    reducao,
    winRateAtual: d.winRate,
    winRateProjetado: percentual(d.totalWins + recuperados, total),
    negociosRecuperados: recuperados,
  };
}
