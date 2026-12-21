/**
 * Idade média por etapa do funil e a velocidade derivada dela.
 *
 * Existe porque `useFunnelData` já buscava `entered_at`/`exited_at` de
 * `deal_stage_history` e devolvia `averageTime: 0` e `velocityScore: 0` fixos
 * (cálculo nunca escrito). A tela `src/pages/FunnelAnalysis.tsx` usa esse
 * número para pintar a etapa como quente (`> 70`) ou fria (`< 30`) e para
 * escrever "Velocidade: X%": com o zero fixo, TODA etapa aparecia fria e com
 * 0%.
 *
 * Fica em arquivo próprio para ser testável sem subir o cliente do Supabase.
 */

/** Uma passagem de um negócio por uma etapa, como vem de `deal_stage_history`. */
export interface PassagemPorEtapa {
  stage: string;
  entered_at: string | null;
  exited_at: string | null;
}

/**
 * Dias em que o negócio ficou (ou está) na etapa.
 *
 * Negócio que ainda não saiu conta o tempo até `agora`: a pergunta de negócio
 * é "há quanto tempo o negócio está parado nesta etapa", e quem está parado
 * agora é justamente o caso que interessa. Devolve `null` quando a linha não
 * dá para medir (sem entrada, data inválida ou saída antes da entrada).
 */
export const diasNaEtapa = (
  passagem: PassagemPorEtapa,
  agora: Date = new Date()
): number | null => {
  if (!passagem.entered_at) return null;

  const entrada = new Date(passagem.entered_at).getTime();
  if (Number.isNaN(entrada)) return null;

  const saidaBruta = passagem.exited_at
    ? new Date(passagem.exited_at).getTime()
    : agora.getTime();
  if (Number.isNaN(saidaBruta)) return null;

  const dias = (saidaBruta - entrada) / 86_400_000;
  return dias < 0 ? null : dias;
};

/**
 * Dias de gargalo que o projeto já adota como referência.
 *
 * `src/hooks/deal-intelligence/useDealAnalyticsVelocity.ts` marca
 * `bottleneck: avgDays > 14`. Ancorar aqui no mesmo número mantém as duas
 * telas contando a mesma história.
 */
export const DIAS_DE_GARGALO = 14;

/**
 * Converte a idade média da etapa em velocidade de 0 a 100.
 *
 * Âncoras: 0 dia = 100 (passa na hora), `DIAS_DE_GARGALO` = 50 (exatamente o
 * limite de gargalo do projeto), o dobro do gargalo ou mais = 0. Assim a etapa
 * cai para "fria" (`< 30`, FunnelAnalysis.tsx:389) acima de ~19,6 dias e sobe
 * para "quente" (`> 70`, :388) abaixo de ~8,4 dias.
 */
export const velocidadeDaEtapa = (diasMedios: number): number => {
  if (!Number.isFinite(diasMedios) || diasMedios < 0) return 0;
  const bruto = 100 * (1 - diasMedios / (2 * DIAS_DE_GARGALO));
  return Math.max(0, Math.min(100, Math.round(bruto)));
};

/** Idade média (dias) e velocidade (0-100) de cada etapa, pela chave da etapa em minúsculas. */
export interface MetricaDeEtapa {
  averageTime: number;
  velocityScore: number;
}

/**
 * Agrupa as passagens por etapa e devolve a média de dias e a velocidade.
 *
 * Etapa sem nenhuma passagem medível não entra no mapa — quem consome decide o
 * que mostrar, em vez de receber um zero que mente dizendo "é rápido zero" ou
 * "está fria".
 */
export const metricasPorEtapa = (
  passagens: PassagemPorEtapa[],
  agora: Date = new Date()
): Map<string, MetricaDeEtapa> => {
  const acumulado = new Map<string, { soma: number; n: number }>();

  for (const passagem of passagens) {
    if (!passagem?.stage) continue;
    const dias = diasNaEtapa(passagem, agora);
    if (dias === null) continue;

    const chave = passagem.stage.toLowerCase();
    const atual = acumulado.get(chave) ?? { soma: 0, n: 0 };
    atual.soma += dias;
    atual.n += 1;
    acumulado.set(chave, atual);
  }

  const metricas = new Map<string, MetricaDeEtapa>();
  for (const [chave, { soma, n }] of acumulado) {
    const diasMedios = soma / n;
    metricas.set(chave, {
      averageTime: Math.round(diasMedios * 10) / 10,
      velocityScore: velocidadeDaEtapa(diasMedios),
    });
  }

  return metricas;
};
