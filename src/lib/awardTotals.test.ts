import { describe, expect, it } from 'vitest';
import {
  countLegacyPercentageAwards,
  isLegacyPercentageAward,
  sumAwardsInBrl,
} from './awardTotals';

const fixed = { computed_amount: 500, bonus_kind: 'fixed' as const };
const percentageNovo = {
  computed_amount: 250,
  bonus_kind: 'percentage' as const,
  base_amount: 5000,
};
const percentageLegado = {
  computed_amount: 5,
  bonus_kind: 'percentage' as const,
  base_amount: null,
};

describe('awardTotals', () => {
  it('soma valores em reais e ignora percentual legado', () => {
    expect(sumAwardsInBrl([fixed, percentageNovo, percentageLegado])).toBe(750);
  });

  it('não soma percentual legado — evita R$ 5,00 no lugar de 5%', () => {
    expect(sumAwardsInBrl([percentageLegado])).toBe(0);
  });

  it('identifica percentual legado pela ausência da base', () => {
    expect(isLegacyPercentageAward(percentageLegado)).toBe(true);
    expect(isLegacyPercentageAward(percentageNovo)).toBe(false);
    expect(isLegacyPercentageAward(fixed)).toBe(false);
  });

  it('conta os registros legados para o aviso da tela', () => {
    expect(countLegacyPercentageAwards([fixed, percentageNovo, percentageLegado])).toBe(
      1
    );
  });
});
