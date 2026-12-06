import { describe, expect, it } from 'vitest';

import { confiancaPelaAcuracia, projecaoPonderada } from './salesForecast';

const PESOS = {
  lead: 0.05,
  pending: 0.1,
  prospecting: 0.15,
  qualified: 0.25,
  proposal: 0.5,
  negotiation: 0.75,
  completed: 1,
  closed: 1,
  won: 1,
  cancelled: 0,
  lost: 0,
};

describe('projecaoPonderada', () => {
  it('pondera cada negócio aberto pela probabilidade do estágio', () => {
    const total = projecaoPonderada(
      [
        { amount: 1000, status: 'negotiation' },
        { amount: 1000, status: 'proposal' },
        { amount: 1000, status: 'lead' },
      ],
      PESOS
    );
    expect(total).toBe(750 + 500 + 50);
  });

  it('ignora won, closed e cancelled, que a consulta antiga deixava passar', () => {
    const total = projecaoPonderada(
      [
        { amount: 1000, status: 'negotiation' },
        { amount: 500000, status: 'won' },
        { amount: 500000, status: 'closed' },
        { amount: 500000, status: 'cancelled' },
      ],
      PESOS
    );
    expect(total).toBe(750);
  });

  it('não soma 15% da receita ganha histórica', () => {
    const abertos = [{ amount: 1000, status: 'negotiation' }];
    const ganhoHistorico = 1_000_000;
    const total = projecaoPonderada(abertos, PESOS);
    expect(total).toBe(750);
    expect(total).not.toBe(750 + ganhoHistorico * 0.15);
  });

  it('trata estágio sem peso como zero em vez de 0,1 chutado', () => {
    expect(projecaoPonderada([{ amount: 1000, status: 'qualified' }], {})).toBe(0);
  });

  it('aguenta amount e status nulos', () => {
    expect(
      projecaoPonderada(
        [
          { amount: null, status: 'negotiation' },
          { amount: 1000, status: null },
        ],
        PESOS
      )
    ).toBe(0);
  });

  it('devolve zero sem negócio aberto', () => {
    expect(projecaoPonderada([], PESOS)).toBe(0);
  });
});

describe('confiancaPelaAcuracia', () => {
  it('usa 100 menos o MAPE médio das apurações', () => {
    expect(confiancaPelaAcuracia([10, 20, 30])).toBe(80);
  });

  it('devolve null sem apuração, em vez de 50% fixo', () => {
    expect(confiancaPelaAcuracia([])).toBeNull();
    expect(confiancaPelaAcuracia([null])).toBeNull();
  });

  it('não desce de zero com MAPE acima de 100', () => {
    expect(confiancaPelaAcuracia([250])).toBe(0);
  });

  it('não depende do número de negócios', () => {
    // A fórmula antiga era 40 + 0,5 x nº de negócios: 100 negócios davam 90%.
    expect(confiancaPelaAcuracia([40])).toBe(60);
  });
});
