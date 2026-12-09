import { describe, expect, it } from 'vitest';
import {
  corDaRetencao,
  montarMatrizDeRetencao,
  payloadDaAnalise,
  periodosDaAnalise,
  validarAnalise,
} from './coortesDeRetencao';

describe('validarAnalise', () => {
  it('aceita análise válida', () => {
    expect(
      validarAnalise({
        name: 'Retenção 2026',
        description: '',
        period_type: 'month',
        periods: 12,
      })
    ).toEqual([]);
  });

  it('rejeita nome curto e janela fora do limite', () => {
    expect(
      validarAnalise({ name: 'ab', description: '', period_type: 'month', periods: 99 })
    ).toHaveLength(2);
  });
});

describe('payloadDaAnalise / periodosDaAnalise', () => {
  it('grava descritores fixos e a janela em config', () => {
    const p = payloadDaAnalise(
      { name: ' Coorte ', description: ' ', period_type: 'quarter', periods: 6 },
      'u1'
    );
    expect(p).toMatchObject({
      owner_id: 'u1',
      name: 'Coorte',
      description: null,
      period_type: 'quarter',
      config: { periods: 6 },
    });
    expect(periodosDaAnalise({ config: p.config })).toBe(6);
  });

  it('config inválida cai no padrão de 12', () => {
    expect(periodosDaAnalise({ config: {} })).toBe(12);
    expect(periodosDaAnalise({ config: null })).toBe(12);
    expect(periodosDaAnalise({ config: { periods: 500 } })).toBe(12);
  });
});

describe('montarMatrizDeRetencao', () => {
  it('pivota cohort × período e preenche lacunas com null', () => {
    const { cohorts, maxOffset } = montarMatrizDeRetencao([
      {
        cohort_period: '2026-02-01',
        period_offset: 0,
        customers: 10,
        retention_pct: 100,
      },
      { cohort_period: '2026-02-01', period_offset: 2, customers: 4, retention_pct: 40 },
      { cohort_period: '2026-01-01', period_offset: 0, customers: 8, retention_pct: 100 },
      { cohort_period: '2026-01-01', period_offset: 1, customers: 6, retention_pct: 75 },
    ]);
    expect(maxOffset).toBe(2);
    expect(cohorts[0]).toEqual({
      cohort_period: '2026-02-01',
      tamanho: 10,
      retencao: [100, null, 40],
    });
    expect(cohorts[1]!.retencao).toEqual([100, 75, null]);
  });

  it('lista vazia gera matriz vazia', () => {
    expect(montarMatrizDeRetencao([])).toEqual({ cohorts: [], maxOffset: 0 });
  });
});

describe('corDaRetencao', () => {
  it('escolhe a faixa de cor', () => {
    expect(corDaRetencao(null)).toContain('muted');
    expect(corDaRetencao(80)).toContain('success');
    expect(corDaRetencao(40)).toContain('warning');
    expect(corDaRetencao(5)).toContain('destructive');
  });
});
