/** Limite padrão de rejeição (%) antes de o SDR ter preferência salva. */
export const LIMITE_PADRAO_DE_REJEICAO = 40;
/** Chave antiga do localStorage, lida só como valor inicial até a 1ª gravação no banco. */
export const CHAVE_LOCAL_DO_LIMITE = 'sdr_rejection_threshold';

/** Aceita 1..100 (inclusive decimais); qualquer outra coisa vira null. */
export function limiteDeRejeicaoValido(valor: unknown): number | null {
  const n = typeof valor === 'string' ? Number(valor.replace(',', '.')) : Number(valor);
  if (!Number.isFinite(n) || n < 1 || n > 100) return null;
  return Math.round(n * 10) / 10;
}

export interface PreferenciasDoSDR {
  rejectionThreshold: number;
  mixAlertEnabled: boolean;
}

export function preferenciasEfetivas(
  linha: {
    rejection_rate_threshold: number | null;
    outcome_mix_alert_enabled: boolean | null;
  } | null,
  limiteLocal: string | null
): PreferenciasDoSDR {
  const doBanco = limiteDeRejeicaoValido(linha?.rejection_rate_threshold ?? null);
  const doLocal = linha ? null : limiteDeRejeicaoValido(limiteLocal);
  return {
    rejectionThreshold: doBanco ?? doLocal ?? LIMITE_PADRAO_DE_REJEICAO,
    mixAlertEnabled: linha?.outcome_mix_alert_enabled ?? true,
  };
}

/** O alerta de mix só dispara com a opção ligada e taxa acima do limite. */
export function deveAlertarRejeicao(taxa: number, prefs: PreferenciasDoSDR): boolean {
  return prefs.mixAlertEnabled && taxa > prefs.rejectionThreshold;
}
