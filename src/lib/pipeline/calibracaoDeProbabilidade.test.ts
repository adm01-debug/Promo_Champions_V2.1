import { describe, expect, it } from 'vitest';
import {
  calcularCalibracao,
  calibrar,
  classificarConfianca,
  classificarFlag,
  faixaDaProbabilidade,
  resumirFlags,
  type VendaFechada,
} from './calibracaoDeProbabilidade';

const probs = { lead: 0.1, proposal: 0.5, won: 1, lost: 0 };

describe('classificarConfianca / classificarFlag', () => {
  it('confiança sobe com a amostra', () => {
    expect(classificarConfianca(3)).toBe('low');
    expect(classificarConfianca(10)).toBe('medium');
    expect(classificarConfianca(30)).toBe('high');
  });

  it('flag usa o limiar de 10 pontos', () => {
    expect(classificarFlag(-10)).toBe('overconfident');
    expect(classificarFlag(10)).toBe('underconfident');
    expect(classificarFlag(9.99)).toBe('aligned');
  });
});

describe('faixaDaProbabilidade', () => {
  it('faixas de 20 pontos e 100 cai na última', () => {
    expect(faixaDaProbabilidade(0)).toEqual({ min: 0, max: 20 });
    expect(faixaDaProbabilidade(50)).toEqual({ min: 40, max: 60 });
    expect(faixaDaProbabilidade(100)).toEqual({ min: 80, max: 100 });
  });
});

describe('calibrar', () => {
  it('sem amostra mantém a declarada', () => {
    expect(calibrar(50, 10, 0)).toMatchObject({
      calibrada: 50,
      delta: 0,
      flag: 'aligned',
    });
  });

  it('com amostra cheia segue o histórico', () => {
    expect(calibrar(50, 20, 30)).toMatchObject({
      calibrada: 20,
      delta: -30,
      flag: 'overconfident',
      confianca: 'high',
    });
  });

  it('com amostra parcial faz média ponderada', () => {
    expect(calibrar(50, 20, 15).calibrada).toBe(35);
  });
});

describe('calcularCalibracao', () => {
  const fechadas: VendaFechada[] = [
    ...Array.from({ length: 6 }, (_, i) => ({
      id: `g${i}`,
      ganha: true,
      segmento: 'varejo',
      etapas: ['lead', 'proposal', 'won'],
    })),
    ...Array.from({ length: 14 }, (_, i) => ({
      id: `p${i}`,
      ganha: false,
      segmento: 'varejo',
      etapas: ['lead', 'proposal', 'lost'],
    })),
  ];

  it('gera faixas por etapa/segmento e ignora etapas terminais', () => {
    const { faixas } = calcularCalibracao(fechadas, [], probs);
    const etapas = new Set(faixas.map(f => f.stage));
    expect(etapas).toEqual(new Set(['lead', 'proposal']));
    const geral = faixas.find(f => f.stage === 'proposal' && f.segment === 'all');
    expect(geral).toMatchObject({
      actual_win_rate: 30,
      sample_size: 20,
      bucket_min: 40,
      bucket_max: 60,
    });
    expect(faixas.some(f => f.segment === 'varejo')).toBe(true);
  });

  it('calibra deal aberto: histórico 30% contra declarado 50% = otimista demais', () => {
    const { deals } = calcularCalibracao(
      fechadas,
      [{ id: 'd1', etapa: 'proposal', segmento: 'varejo', ownerId: 'o1' }],
      probs
    );
    expect(deals).toHaveLength(1);
    expect(deals[0]).toMatchObject({
      sale_id: 'd1',
      segment: 'varejo',
      declared_probability: 50,
      historical_win_rate: 30,
      sample_size: 20,
      confidence: 'medium',
      flag: 'overconfident',
    });
    expect(deals[0]!.calibrated_probability).toBeCloseTo(36.67, 1);
  });

  it('segmento sem histórico cai no geral; etapa sem probabilidade é ignorada', () => {
    const { deals } = calcularCalibracao(
      fechadas,
      [
        { id: 'd1', etapa: 'proposal', segmento: 'industria', ownerId: null },
        { id: 'd2', etapa: 'etapa-x', segmento: null, ownerId: null },
      ],
      probs
    );
    expect(deals.map(d => d.sale_id)).toEqual(['d1']);
    expect(deals[0]!.segment).toBe('all');
  });

  it('sem histórico mantém a declarada e confiança baixa', () => {
    const { deals } = calcularCalibracao(
      [],
      [{ id: 'd1', etapa: 'lead', segmento: null, ownerId: null }],
      probs
    );
    expect(deals[0]).toMatchObject({
      calibrated_probability: 10,
      confidence: 'low',
      flag: 'aligned',
      sample_size: 0,
    });
  });
});

describe('resumirFlags', () => {
  it('conta por flag', () => {
    expect(
      resumirFlags([{ flag: 'overconfident' }, { flag: 'aligned' }, { flag: 'aligned' }])
    ).toEqual({ overconfident: 1, underconfident: 0, aligned: 2, total: 3 });
  });
});
