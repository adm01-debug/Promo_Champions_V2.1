/**
 * Calibração da probabilidade declarada por etapa contra o histórico real.
 * Alimenta public.win_calibration_buckets e public.win_probability_deal_calibrations.
 * Módulo puro; escala sempre 0-100 (igual a declared_probability/actual_win_rate).
 *
 * Método:
 *  - histórico = vendas fechadas (ganhas/perdidas) e as etapas pelas quais cada
 *    uma passou (deal_stage_history); a taxa histórica de uma etapa é
 *    ganhas / (ganhas + perdidas) entre as que passaram por ela;
 *  - probabilidade declarada de uma etapa = stage_probabilities (fração → 0-100);
 *  - calibrada = declarada·(1−c) + histórica·c, com c = min(amostra/30, 1)
 *    (encolhimento: com pouca amostra manda a declarada);
 *  - delta = calibrada − declarada; flag: delta ≤ −10 'overconfident' (o time
 *    declara mais do que o histórico sustenta), ≥ +10 'underconfident', senão 'aligned';
 *  - confiança pela amostra: < 10 low, < 30 medium, senão high.
 */

export const SEGMENTO_GERAL = 'all';
export const AMOSTRA_PARA_CONFIANCA_TOTAL = 30;
export const LIMIAR_DE_DESALINHAMENTO = 10;
export const LARGURA_DA_FAIXA = 20;

export type Confianca = 'low' | 'medium' | 'high';
export type FlagDeCalibracao = 'overconfident' | 'underconfident' | 'aligned';

export const ROTULO_DA_FLAG: Record<FlagDeCalibracao, string> = {
  overconfident: 'Otimista demais',
  underconfident: 'Conservador demais',
  aligned: 'Alinhado',
};

export const ROTULO_DA_CONFIANCA: Record<Confianca, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
};

export interface VendaFechada {
  id: string;
  ganha: boolean;
  segmento: string | null;
  /** Etapas distintas pelas quais a venda passou. */
  etapas: string[];
}

export interface VendaAberta {
  id: string;
  etapa: string;
  segmento: string | null;
  ownerId: string | null;
}

export interface FaixaCalibrada {
  stage: string;
  segment: string;
  bucket_min: number;
  bucket_max: number;
  actual_win_rate: number;
  sample_size: number;
}

export interface CalibracaoDoDeal {
  sale_id: string;
  stage: string;
  segment: string;
  owner_id: string | null;
  declared_probability: number;
  historical_win_rate: number;
  calibrated_probability: number;
  confidence: Confianca;
  flag: FlagDeCalibracao;
  sample_size: number;
}

export function classificarConfianca(amostra: number): Confianca {
  if (amostra < 10) return 'low';
  if (amostra < AMOSTRA_PARA_CONFIANCA_TOTAL) return 'medium';
  return 'high';
}

export function classificarFlag(delta: number): FlagDeCalibracao {
  if (delta <= -LIMIAR_DE_DESALINHAMENTO) return 'overconfident';
  if (delta >= LIMIAR_DE_DESALINHAMENTO) return 'underconfident';
  return 'aligned';
}

const arredondar = (n: number) => Math.round(n * 100) / 100;

export function faixaDaProbabilidade(p: number): { min: number; max: number } {
  const limitada = Math.max(0, Math.min(100, p));
  // 100 cai na última faixa [80, 100], não numa faixa "100-120".
  const indice = Math.min(
    Math.floor(limitada / LARGURA_DA_FAIXA),
    100 / LARGURA_DA_FAIXA - 1
  );
  return { min: indice * LARGURA_DA_FAIXA, max: (indice + 1) * LARGURA_DA_FAIXA };
}

export function calibrar(declarada: number, taxaHistorica: number, amostra: number) {
  const c = Math.min(amostra / AMOSTRA_PARA_CONFIANCA_TOTAL, 1);
  const calibrada = arredondar(declarada * (1 - c) + taxaHistorica * c);
  const delta = arredondar(calibrada - declarada);
  return {
    calibrada,
    delta,
    flag: classificarFlag(delta),
    confianca: classificarConfianca(amostra),
  };
}

interface Contagem {
  ganhas: number;
  perdidas: number;
}

function contar(fechadas: VendaFechada[], segmento: string | null) {
  const mapa = new Map<string, Contagem>();
  for (const v of fechadas) {
    if (segmento !== null && v.segmento !== segmento) continue;
    for (const etapa of new Set(v.etapas)) {
      const c = mapa.get(etapa) ?? { ganhas: 0, perdidas: 0 };
      if (v.ganha) c.ganhas++;
      else c.perdidas++;
      mapa.set(etapa, c);
    }
  }
  return mapa;
}

export interface ResultadoDaCalibracao {
  faixas: FaixaCalibrada[];
  deals: CalibracaoDoDeal[];
}

/**
 * @param probabilidadesPorEtapa fração 0-1 (stage_probabilities)
 */
export function calcularCalibracao(
  fechadas: VendaFechada[],
  abertas: VendaAberta[],
  probabilidadesPorEtapa: Record<string, number>
): ResultadoDaCalibracao {
  const segmentos = [
    SEGMENTO_GERAL,
    ...new Set(fechadas.map(v => v.segmento).filter((s): s is string => !!s)),
  ];

  const faixas: FaixaCalibrada[] = [];
  const taxa = new Map<string, { taxa: number; amostra: number }>();

  for (const segmento of segmentos) {
    const contagens = contar(fechadas, segmento === SEGMENTO_GERAL ? null : segmento);
    for (const [etapa, c] of contagens) {
      const amostra = c.ganhas + c.perdidas;
      const declaradaFracao = probabilidadesPorEtapa[etapa];
      // Etapa sem probabilidade cadastrada ou terminal (0 = perdida, 1 = ganha)
      // não é previsão: calibrá-la só reproduziria o resultado.
      if (amostra === 0 || declaradaFracao === undefined) continue;
      if (declaradaFracao <= 0 || declaradaFracao >= 1) continue;
      const taxaHistorica = arredondar((c.ganhas / amostra) * 100);
      taxa.set(`${segmento}|${etapa}`, { taxa: taxaHistorica, amostra });
      const declarada = declaradaFracao * 100;
      const faixa = faixaDaProbabilidade(declarada);
      faixas.push({
        stage: etapa,
        segment: segmento,
        bucket_min: faixa.min,
        bucket_max: faixa.max,
        actual_win_rate: taxaHistorica,
        sample_size: amostra,
      });
    }
  }

  const deals: CalibracaoDoDeal[] = [];
  for (const venda of abertas) {
    const declaradaFracao = probabilidadesPorEtapa[venda.etapa];
    if (declaradaFracao === undefined) continue; // etapa sem probabilidade cadastrada
    const declarada = declaradaFracao * 100;
    // Segmento específico só quando há histórico dele nessa etapa; senão o geral.
    const especifico = venda.segmento
      ? taxa.get(`${venda.segmento}|${venda.etapa}`)
      : undefined;
    const base = especifico ?? taxa.get(`${SEGMENTO_GERAL}|${venda.etapa}`);
    const segmentoUsado = especifico && venda.segmento ? venda.segmento : SEGMENTO_GERAL;
    const amostra = base?.amostra ?? 0;
    const historica = base?.taxa ?? declarada;
    const r = calibrar(declarada, historica, amostra);
    deals.push({
      sale_id: venda.id,
      stage: venda.etapa,
      segment: segmentoUsado,
      owner_id: venda.ownerId,
      declared_probability: arredondar(declarada),
      historical_win_rate: arredondar(historica),
      calibrated_probability: r.calibrada,
      confidence: r.confianca,
      flag: r.flag,
      sample_size: amostra,
    });
  }

  return { faixas, deals };
}

export interface ResumoDasFlags {
  overconfident: number;
  underconfident: number;
  aligned: number;
  total: number;
}

export function resumirFlags(deals: Array<{ flag: string }>): ResumoDasFlags {
  const r: ResumoDasFlags = {
    overconfident: 0,
    underconfident: 0,
    aligned: 0,
    total: deals.length,
  };
  for (const d of deals) {
    if (d.flag === 'overconfident') r.overconfident++;
    else if (d.flag === 'underconfident') r.underconfident++;
    else r.aligned++;
  }
  return r;
}
