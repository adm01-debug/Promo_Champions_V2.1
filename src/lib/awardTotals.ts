/**
 * Prêmios percentuais gravados antes da etapa 074 guardam o PERCENTUAL em
 * `computed_amount` (a RPC antiga copiava `bonus_amount` sem olhar o tipo).
 * Somar esses registros com valores em reais infla/distorce o total.
 * `base_amount` só existe nos prêmios calculados no servidor, então ele é o
 * marcador de "valor em reais" para prêmios percentuais.
 */
export interface AwardAmountRow {
  computed_amount: number | string | null;
  bonus_kind: string;
  base_amount?: number | string | null;
}

export function isLegacyPercentageAward(row: AwardAmountRow): boolean {
  return row.bonus_kind === 'percentage' && row.base_amount == null;
}

/** Soma apenas grandezas em reais, ignorando percentuais legados. */
export function sumAwardsInBrl(rows: readonly AwardAmountRow[]): number {
  return rows.reduce(
    (acc, row) =>
      isLegacyPercentageAward(row) ? acc : acc + Number(row.computed_amount || 0),
    0
  );
}

export function countLegacyPercentageAwards(rows: readonly AwardAmountRow[]): number {
  return rows.filter(isLegacyPercentageAward).length;
}
