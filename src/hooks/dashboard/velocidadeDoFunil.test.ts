import { describe, expect, it } from 'vitest';
import {
  DIAS_DE_GARGALO,
  diasNaEtapa,
  metricasPorEtapa,
  velocidadeDaEtapa,
} from './velocidadeDoFunil';

const AGORA = new Date('2026-12-18T00:00:00.000Z');
const dias = (n: number) => new Date(AGORA.getTime() - n * 86_400_000).toISOString();

describe('diasNaEtapa', () => {
  it('mede a passagem fechada pela diferença entre entrada e saída', () => {
    expect(
      diasNaEtapa({ stage: 'proposal', entered_at: dias(10), exited_at: dias(4) }, AGORA)
    ).toBe(6);
  });

  it('conta até agora quando o negócio ainda não saiu da etapa', () => {
    expect(
      diasNaEtapa({ stage: 'proposal', entered_at: dias(3), exited_at: null }, AGORA)
    ).toBe(3);
  });

  it('descarta a linha sem data de entrada', () => {
    expect(
      diasNaEtapa({ stage: 'lead', entered_at: null, exited_at: dias(1) }, AGORA)
    ).toBeNull();
  });

  it('descarta data inválida', () => {
    expect(
      diasNaEtapa({ stage: 'lead', entered_at: 'não é data', exited_at: null }, AGORA)
    ).toBeNull();
  });

  it('descarta saída anterior à entrada em vez de devolver negativo', () => {
    expect(
      diasNaEtapa({ stage: 'lead', entered_at: dias(2), exited_at: dias(5) }, AGORA)
    ).toBeNull();
  });
});

describe('velocidadeDaEtapa', () => {
  it('dá 100 para quem passa na hora', () => {
    expect(velocidadeDaEtapa(0)).toBe(100);
  });

  it('dá exatamente 50 no limite de gargalo do projeto', () => {
    expect(velocidadeDaEtapa(DIAS_DE_GARGALO)).toBe(50);
  });

  it('não passa de 0 por mais lenta que a etapa seja', () => {
    expect(velocidadeDaEtapa(2 * DIAS_DE_GARGALO)).toBe(0);
    expect(velocidadeDaEtapa(500)).toBe(0);
  });

  it('fica quente (>70) abaixo de 8,4 dias e fria (<30) acima de 19,6', () => {
    expect(velocidadeDaEtapa(8)).toBeGreaterThan(70);
    expect(velocidadeDaEtapa(20)).toBeLessThan(30);
  });

  it('devolve 0 para entrada sem sentido em vez de NaN', () => {
    expect(velocidadeDaEtapa(Number.NaN)).toBe(0);
    expect(velocidadeDaEtapa(-1)).toBe(0);
  });
});

describe('metricasPorEtapa', () => {
  it('faz a média por etapa, normalizando maiúsculas', () => {
    const metricas = metricasPorEtapa(
      [
        { stage: 'Proposal', entered_at: dias(10), exited_at: dias(4) }, // 6 dias
        { stage: 'proposal', entered_at: dias(8), exited_at: dias(4) }, // 4 dias
        { stage: 'lead', entered_at: dias(1), exited_at: null }, // 1 dia
      ],
      AGORA
    );

    expect(metricas.get('proposal')).toEqual({ averageTime: 5, velocityScore: 82 });
    expect(metricas.get('lead')?.averageTime).toBe(1);
  });

  it('não cria entrada para etapa sem passagem medível', () => {
    const metricas = metricasPorEtapa(
      [{ stage: 'negotiation', entered_at: null, exited_at: null }],
      AGORA
    );

    expect(metricas.has('negotiation')).toBe(false);
  });

  it('ignora linha sem etapa sem quebrar', () => {
    const metricas = metricasPorEtapa(
      [
        { stage: '', entered_at: dias(2), exited_at: null },
        { stage: 'won', entered_at: dias(2), exited_at: null },
      ],
      AGORA
    );

    expect(metricas.size).toBe(1);
    expect(metricas.get('won')?.averageTime).toBe(2);
  });
});
