/**
 * Limiares de alerta do SDR gravados em `sdr_alert_configs` (uma linha por
 * usuário e métrica, protegida por RLS). A tela que grava é
 * `src/components/activities/SDRAlertSettings.tsx`; quem lê e compara com a
 * taxa real é `src/components/activities/ActivityEffectiveness.tsx`.
 */

/** Métricas que a tela de alertas configura hoje. */
export type MetricaDeAlertaSDR = 'rejection_rate' | 'no_answer_rate' | 'low_activity';

export interface ConfigDeAlerta {
  active: boolean;
  threshold: number;
}

/** Valem enquanto o usuário não tiver gravado a sua própria linha. */
export const CONFIGS_PADRAO: Record<MetricaDeAlertaSDR, ConfigDeAlerta> = {
  rejection_rate: { active: true, threshold: 40 },
  no_answer_rate: { active: true, threshold: 60 },
  low_activity: { active: false, threshold: 20 },
};

export const METRICAS_DE_ALERTA: MetricaDeAlertaSDR[] = [
  'rejection_rate',
  'no_answer_rate',
  'low_activity',
];

export interface LinhaDeAlertaSDR {
  id: string;
  metric_type: string;
  threshold_value: number | null;
  is_active: boolean | null;
}

/** Limiar só vale se for número finito e não negativo; qualquer outra coisa cai no padrão. */
export function limiteValido(valor: unknown): number | null {
  const n = typeof valor === 'string' ? Number(valor.replace(',', '.')) : Number(valor);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function ehMetricaConhecida(valor: string): valor is MetricaDeAlertaSDR {
  return (METRICAS_DE_ALERTA as string[]).includes(valor);
}

/**
 * Converte as linhas do banco no estado da tela. Métrica sem linha mantém o
 * padrão — antes a tela usava literais fixos e perdia o que havia sido salvo.
 */
export function configsEfetivas(
  linhas: LinhaDeAlertaSDR[] | null | undefined
): Record<MetricaDeAlertaSDR, ConfigDeAlerta> {
  const efetivas: Record<MetricaDeAlertaSDR, ConfigDeAlerta> = {
    rejection_rate: { ...CONFIGS_PADRAO.rejection_rate },
    no_answer_rate: { ...CONFIGS_PADRAO.no_answer_rate },
    low_activity: { ...CONFIGS_PADRAO.low_activity },
  };
  for (const linha of linhas ?? []) {
    if (!ehMetricaConhecida(linha.metric_type)) continue;
    const limite = limiteValido(linha.threshold_value);
    efetivas[linha.metric_type] = {
      active: linha.is_active ?? CONFIGS_PADRAO[linha.metric_type].active,
      threshold: limite ?? CONFIGS_PADRAO[linha.metric_type].threshold,
    };
  }
  return efetivas;
}

/** Guarda o id da linha de cada métrica para atualizar em vez de duplicar. */
export function idsPorMetrica(
  linhas: LinhaDeAlertaSDR[] | null | undefined
): Partial<Record<MetricaDeAlertaSDR, string>> {
  const ids: Partial<Record<MetricaDeAlertaSDR, string>> = {};
  for (const linha of linhas ?? []) {
    if (!ehMetricaConhecida(linha.metric_type)) continue;
    if (!ids[linha.metric_type]) ids[linha.metric_type] = linha.id;
  }
  return ids;
}

/** O alerta só dispara com a métrica ligada e a taxa acima do limiar configurado. */
export function deveAlertar(taxa: number, config: ConfigDeAlerta | undefined): boolean {
  if (!config || !config.active) return false;
  return Number.isFinite(taxa) && taxa > config.threshold;
}
